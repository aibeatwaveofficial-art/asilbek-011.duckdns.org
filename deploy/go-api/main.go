package main

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"log"
	"net/http"
	"os"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
	"golang.org/x/crypto/bcrypt"
)

type Config struct {
	Port          string
	DatabaseURL   string
	RedisURL      string
	JWTSecret     []byte
	APIKeyPepper  string
	Edition       string // "open_source" | "commercial"
	EnableAds     bool
	AllowedOrigin string
}

type App struct {
	cfg Config
	db  *pgxpool.Pool
	rdb *redis.Client
}

type Claims struct {
	UserID   string `json:"uid"`
	Username string `json:"username"`
	Role     string `json:"role"`
	jwt.RegisteredClaims
}

var usernameRe = regexp.MustCompile(`^[a-z0-9_.]{3,24}$`)

func loadConfig() Config {
	secret := os.Getenv("GIO_JWT_SECRET")
	if secret == "" {
		buf := make([]byte, 32)
		_, _ = rand.Read(buf)
		secret = hex.EncodeToString(buf)
	}
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	edition := os.Getenv("GIO_EDITION")
	if edition == "" {
		edition = "commercial"
	}
	origin := os.Getenv("APP_URL")
	if origin == "" {
		origin = "https://asilbek-011.duckdns.org"
	}
	return Config{
		Port:          port,
		DatabaseURL:   os.Getenv("DATABASE_URL"),
		RedisURL:      os.Getenv("REDIS_URL"),
		JWTSecret:     []byte(secret),
		APIKeyPepper:  os.Getenv("GIO_API_KEY_PEPPER"),
		Edition:       edition,
		EnableAds:     os.Getenv("GIO_ENABLE_ADS") != "false" && edition == "commercial",
		AllowedOrigin: origin,
	}
}

func main() {
	cfg := loadConfig()
	ctx := context.Background()

	db, err := pgxpool.New(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("postgres connect failed: %v", err)
	}
	defer db.Close()

	opt, err := redis.ParseURL(cfg.RedisURL)
	if err != nil {
		log.Fatalf("redis url parse failed: %v", err)
	}
	rdb := redis.NewClient(opt)
	if err := rdb.Ping(ctx).Err(); err != nil {
		log.Fatalf("redis ping failed: %v", err)
	}

	app := &App{cfg: cfg, db: db, rdb: rdb}

	r := gin.New()
	r.Use(gin.Recovery())
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{cfg.AllowedOrigin},
		AllowMethods:     []string{"GET", "POST", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization", "X-API-Key"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	r.GET("/healthz", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok", "edition": cfg.Edition})
	})

	v1 := r.Group("/api/v1")
	{
		// Open Source Core Auth & Identity
		v1.POST("/auth/register", app.handleRegister)
		v1.POST("/auth/login", app.handleLogin)
		v1.GET("/feed", app.optionalAuth(), app.handleFeed)
		v1.GET("/videos/:id/comments", app.handleListComments)

		// Authenticated Core Endpoints
		auth := v1.Group("/")
		auth.Use(app.requireAuth())
		{
			auth.PATCH("/users/username", app.handleUpdateUsername)
			auth.POST("/keys", app.handleCreateAPIKey)
			auth.DELETE("/keys/:id", app.handleRevokeAPIKey)
			auth.POST("/videos/:id/like", app.handleToggleLike)
			auth.POST("/videos/:id/comment", app.handleCreateComment)
		}

		// Public + Session-Deduplicated Telemetry
		v1.POST("/videos/:id/view", app.optionalAuth(), app.handleRecordView)
		v1.POST("/videos/:id/share", app.optionalAuth(), app.handleShare)

		// Commercial Advertising & Mid-Roll Module (Edition-Gated)
		ads := v1.Group("/ads")
		ads.Use(app.requireCommercialAds())
		{
			ads.GET("/sponsor-banner", app.handleGetSponsorBanner)
			ads.GET("/midroll", app.handleGetMidrollAd)
			ads.POST("/track", app.handleTrackAdEvent)
		}
	}

	log.Printf("GIO.S Go API listening on :%s (edition=%s)", cfg.Port, cfg.Edition)
	if err := r.Run(":" + cfg.Port); err != nil {
		log.Fatal(err)
	}
}

func (a *App) issueJWT(userID, username, role string) (string, error) {
	claims := Claims{
		UserID:   userID,
		Username: username,
		Role:     role,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(7 * 24 * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			Issuer:    "gios-api",
		},
	}
	return jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(a.cfg.JWTSecret)
}

func (a *App) requireCommercialAds() gin.HandlerFunc {
	return func(c *gin.Context) {
		if !a.cfg.EnableAds {
			c.AbortWithStatusJSON(http.StatusNotFound, gin.H{"error": "commercial ads disabled in open_source edition"})
			return
		}
		c.Next()
	}
}

func (a *App) parseBearer(c *gin.Context) (*Claims, bool) {
	header := c.GetHeader("Authorization")
	if !strings.HasPrefix(header, "Bearer ") {
		return nil, false
	}
	tokenStr := strings.TrimPrefix(header, "Bearer ")
	tok, err := jwt.ParseWithClaims(tokenStr, &Claims{}, func(t *jwt.Token) (interface{}, error) {
		if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, errors.New("unexpected signing method")
		}
		return a.cfg.JWTSecret, nil
	})
	if err != nil || !tok.Valid {
		return nil, false
	}
	claims, ok := tok.Claims.(*Claims)
	return claims, ok
}

func (a *App) optionalAuth() gin.HandlerFunc {
	return func(c *gin.Context) {
		if claims, ok := a.parseBearer(c); ok {
			c.Set("user_id", claims.UserID)
			c.Set("username", claims.Username)
			c.Set("role", claims.Role)
		}
		c.Next()
	}
}

func (a *App) requireAuth() gin.HandlerFunc {
	return func(c *gin.Context) {
		claims, ok := a.parseBearer(c)
		if !ok {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "valid bearer token required"})
			return
		}
		c.Set("user_id", claims.UserID)
		c.Set("username", claims.Username)
		c.Set("role", claims.Role)
		c.Next()
	}
}

func (a *App) handleRegister(c *gin.Context) {
	var req struct {
		Username    string `json:"username" binding:"required"`
		DisplayName string `json:"display_name"`
		Password    string `json:"password" binding:"required,min=8"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	uname := strings.ToLower(strings.TrimSpace(req.Username))
	if !usernameRe.MatchString(uname) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "username must be 3-24 chars [a-z0-9_.]"})
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "hash failure"})
		return
	}
	display := strings.TrimSpace(req.DisplayName)
	if display == "" {
		display = uname
	}
	var userID, role string
	err = a.db.QueryRow(c.Request.Context(),
		`INSERT INTO users (username, display_name, password_hash, role)
		 VALUES ($1, $2, $3, 'creator')
		 RETURNING id::text, role`,
		uname, display, string(hash),
	).Scan(&userID, &role)
	if err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "username already taken"})
		return
	}
	tok, _ := a.issueJWT(userID, uname, role)
	c.JSON(http.StatusCreated, gin.H{"token": tok, "user": gin.H{"id": userID, "username": uname, "display_name": display, "role": role}})
}

func (a *App) handleLogin(c *gin.Context) {
	var req struct {
		Username string `json:"username" binding:"required"`
		Password string `json:"password" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "username and password required"})
		return
	}
	var userID, uname, display, passHash, role string
	err := a.db.QueryRow(c.Request.Context(),
		`SELECT id::text, username, display_name, password_hash, role
		 FROM users WHERE LOWER(username) = LOWER($1)`,
		strings.TrimSpace(req.Username),
	).Scan(&userID, &uname, &display, &passHash, &role)
	if err != nil || bcrypt.CompareHashAndPassword([]byte(passHash), []byte(req.Password)) != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "invalid credentials"})
		return
	}
	tok, _ := a.issueJWT(userID, uname, role)
	c.JSON(http.StatusOK, gin.H{"token": tok, "user": gin.H{"id": userID, "username": uname, "display_name": display, "role": role}})
}

func (a *App) handleUpdateUsername(c *gin.Context) {
	userID := c.GetString("user_id")
	var req struct {
		Username string `json:"username" binding:"required"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "username required"})
		return
	}
	nextName := strings.ToLower(strings.TrimSpace(req.Username))
	if !usernameRe.MatchString(nextName) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid username format"})
		return
	}
	tx, err := a.db.Begin(c.Request.Context())
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "tx failed"})
		return
	}
	defer tx.Rollback(c.Request.Context())

	var oldName string
	if err := tx.QueryRow(c.Request.Context(), `SELECT username FROM users WHERE id = $1::uuid`, userID).Scan(&oldName); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "user not found"})
		return
	}
	if _, err := tx.Exec(c.Request.Context(), `UPDATE users SET username = $1, updated_at = NOW() WHERE id = $2::uuid`, nextName, userID); err != nil {
		c.JSON(http.StatusConflict, gin.H{"error": "username already exists"})
		return
	}
	_, _ = tx.Exec(c.Request.Context(),
		`INSERT INTO username_history (user_id, old_username, new_username) VALUES ($1::uuid, $2, $3)`,
		userID, oldName, nextName,
	)
	if err := tx.Commit(c.Request.Context()); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "commit failed"})
		return
	}
	tok, _ := a.issueJWT(userID, nextName, c.GetString("role"))
	c.JSON(http.StatusOK, gin.H{"id": userID, "username": nextName, "token": tok})
}

func (a *App) handleCreateAPIKey(c *gin.Context) {
	userID := c.GetString("user_id")
	var req struct {
		Name        string   `json:"name" binding:"required"`
		EditionTier string   `json:"edition_tier"`
		Scopes      []string `json:"scopes"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "name required"})
		return
	}
	tier := "open_source"
	prefix := "gios_os_"
	if req.EditionTier == "commercial" && a.cfg.Edition == "commercial" {
		tier = "commercial"
		prefix = "gios_cm_"
	}
	rawBytes := make([]byte, 24)
	_, _ = rand.Read(rawBytes)
	plaintext := prefix + hex.EncodeToString(rawBytes)
	sum := sha256.Sum256([]byte(plaintext + a.cfg.APIKeyPepper))
	hashHex := hex.EncodeToString(sum[:])

	var keyID string
	err := a.db.QueryRow(c.Request.Context(),
		`INSERT INTO api_keys (user_id, name, key_prefix, key_hash, edition_tier, scopes)
		 VALUES ($1::uuid, $2, $3, $4, $5, $6) RETURNING id::text`,
		userID, req.Name, plaintext[:12], hashHex, tier, req.Scopes,
	).Scan(&keyID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "key creation failed"})
		return
	}
	c.JSON(http.StatusCreated, gin.H{"id": keyID, "name": req.Name, "prefix": plaintext[:12], "api_key": plaintext, "edition_tier": tier})
}

func (a *App) handleRevokeAPIKey(c *gin.Context) {
	userID := c.GetString("user_id")
	keyID := c.Param("id")
	tag, err := a.db.Exec(c.Request.Context(),
		`UPDATE api_keys SET revoked_at = NOW() WHERE id = $1::uuid AND user_id = $2::uuid AND revoked_at IS NULL`,
		keyID, userID,
	)
	if err != nil || tag.RowsAffected() == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "key not found"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"revoked": true})
}

func (a *App) handleFeed(c *gin.Context) {
	ctx := c.Request.Context()
	viewerKey := c.GetString("user_id")
	if viewerKey == "" {
		viewerKey = c.Query("session_id")
	}
	seenKey := "gios:seen:" + viewerKey
	seenIDs, _ := a.rdb.SMembers(ctx, seenKey).Result()

	limit := 12
	rows, err := a.db.Query(ctx,
		`SELECT v.video_id::text, v.author_id::text, u.username, u.display_name, v.title, v.topic,
		        v.media_url, v.thumb_url, v.duration_sec, v.views_count, v.likes_count,
		        v.comments_count, v.shares_count, v.most_replayed_start_sec, v.most_replayed_end_sec
		 FROM videos v
		 JOIN users u ON u.id = v.author_id
		 WHERE v.status = 'published' AND NOT (v.video_id::text = ANY($1))
		 ORDER BY v.created_at DESC
		 LIMIT $2`,
		seenIDs, limit*2,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "feed query failed"})
		return
	}
	defer rows.Close()

	type VideoItem struct {
		VideoID            string  `json:"video_id"`
		AuthorID           string  `json:"author_id"`
		AuthorUsername     string  `json:"author_username"`
		AuthorDisplayName  string  `json:"author_display_name"`
		Title              string  `json:"title"`
		Topic              string  `json:"topic"`
		MediaURL           string  `json:"media_url"`
		ThumbURL           string  `json:"thumb_url"`
		DurationSec        float64 `json:"duration_sec"`
		ViewsCount         int64   `json:"views_count"`
		LikesCount         int64   `json:"likes_count"`
		CommentsCount      int64   `json:"comments_count"`
		SharesCount        int64   `json:"shares_count"`
		MostReplayedStart  float64 `json:"most_replayed_start_sec"`
		MostReplayedEnd    float64 `json:"most_replayed_end_sec"`
	}

	var candidates []VideoItem
	for rows.Next() {
		var v VideoItem
		if err := rows.Scan(&v.VideoID, &v.AuthorID, &v.AuthorUsername, &v.AuthorDisplayName,
			&v.Title, &v.Topic, &v.MediaURL, &v.ThumbURL, &v.DurationSec,
			&v.ViewsCount, &v.LikesCount, &v.CommentsCount, &v.SharesCount,
			&v.MostReplayedStart, &v.MostReplayedEnd); err == nil {
			candidates = append(candidates, v)
		}
	}

	// Anti-fatigue diversity pass: avoid consecutive same-author or same-topic videos
	ordered := make([]VideoItem, 0, limit)
	used := make([]bool, len(candidates))
	var lastAuthor, lastTopic string
	for len(ordered) < limit && len(ordered) < len(candidates) {
		picked := -1
		for i, cand := range candidates {
			if !used[i] && cand.AuthorID != lastAuthor && cand.Topic != lastTopic {
				picked = i
				break
			}
		}
		if picked == -1 {
			for i := range candidates {
				if !used[i] {
					picked = i
					break
				}
			}
		}
		used[picked] = true
		ordered = append(ordered, candidates[picked])
		lastAuthor = candidates[picked].AuthorID
		lastTopic = candidates[picked].Topic
	}

	c.JSON(http.StatusOK, gin.H{"items": ordered, "anti_fatigue": true})
}

func (a *App) handleToggleLike(c *gin.Context) {
	ctx := c.Request.Context()
	userID := c.GetString("user_id")
	videoID := c.Param("id")

	tx, err := a.db.Begin(ctx)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "tx failed"})
		return
	}
	defer tx.Rollback(ctx)

	var deletedID int64
	err = tx.QueryRow(ctx,
		`DELETE FROM likes WHERE user_id = $1::uuid AND video_id = $2::uuid RETURNING id`,
		userID, videoID,
	).Scan(&deletedID)

	liked := false
	delta := -1
	if errors.Is(err, pgx.ErrNoRows) {
		if _, insErr := tx.Exec(ctx, `INSERT INTO likes (user_id, video_id) VALUES ($1::uuid, $2::uuid)`, userID, videoID); insErr != nil {
			c.JSON(http.StatusBadRequest, gin.H{"error": "like failed"})
			return
		}
		liked = true
		delta = 1
	}

	var likesCount int64
	if err := tx.QueryRow(ctx,
		`UPDATE videos SET likes_count = GREATEST(0, likes_count + $1) WHERE video_id = $2::uuid RETURNING likes_count`,
		delta, videoID,
	).Scan(&likesCount); err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "video not found"})
		return
	}
	_ = tx.Commit(ctx)
	c.JSON(http.StatusOK, gin.H{"liked": liked, "likes_count": likesCount})
}

func (a *App) handleRecordView(c *gin.Context) {
	ctx := c.Request.Context()
	videoID := c.Param("id")
	var req struct {
		SessionID      string  `json:"session_id"`
		WatchedSec     float64 `json:"watched_sec"`
		ReplayedBucket *int    `json:"replayed_bucket"`
	}
	_ = c.ShouldBindJSON(&req)

	viewerKey := c.GetString("user_id")
	if viewerKey == "" {
		viewerKey = req.SessionID + ":" + c.ClientIP()
	}

	// Honest 1-view deduplication via Redis 30-minute window
	dedupKey := "gios:view:" + videoID + ":" + viewerKey
	isFirstView, _ := a.rdb.SetNX(ctx, dedupKey, "1", 30*time.Minute).Result()

	if viewerKey != "" {
		_ = a.rdb.SAdd(ctx, "gios:seen:"+viewerKey, videoID).Err()
		_ = a.rdb.Expire(ctx, "gios:seen:"+viewerKey, 24*time.Hour).Err()
	}

	var viewsCount int64
	if isFirstView {
		_ = a.db.QueryRow(ctx,
			`UPDATE videos SET views_count = views_count + 1 WHERE video_id = $1::uuid RETURNING views_count`,
			videoID,
		).Scan(&viewsCount)
		_, _ = a.db.Exec(ctx,
			`INSERT INTO video_views (video_id, viewer_key, watched_sec, replayed_bucket) VALUES ($1::uuid, $2, $3, $4)`,
			videoID, viewerKey, req.WatchedSec, req.ReplayedBucket,
		)
	} else {
		_ = a.db.QueryRow(ctx, `SELECT views_count FROM videos WHERE video_id = $1::uuid`, videoID).Scan(&viewsCount)
	}

	c.JSON(http.StatusOK, gin.H{"counted": isFirstView, "views_count": viewsCount})
}

func (a *App) handleListComments(c *gin.Context) {
	videoID := c.Param("id")
	rows, err := a.db.Query(c.Request.Context(),
		`SELECT cm.id::text, u.username, cm.body, cm.created_at
		 FROM comments cm JOIN users u ON u.id = cm.user_id
		 WHERE cm.video_id = $1::uuid ORDER BY cm.created_at DESC LIMIT 50`,
		videoID,
	)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "query failed"})
		return
	}
	defer rows.Close()
	out := make([]gin.H, 0)
	for rows.Next() {
		var id, uname, body string
		var ts time.Time
		if err := rows.Scan(&id, &uname, &body, &ts); err == nil {
			out = append(out, gin.H{"id": id, "username": uname, "body": body, "created_at": ts})
		}
	}
	c.JSON(http.StatusOK, gin.H{"comments": out})
}

func (a *App) handleCreateComment(c *gin.Context) {
	ctx := c.Request.Context()
	videoID := c.Param("id")
	userID := c.GetString("user_id")
	var req struct {
		Body string `json:"body" binding:"required,min=1,max=500"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	var commentID string
	_ = a.db.QueryRow(ctx,
		`INSERT INTO comments (video_id, user_id, body) VALUES ($1::uuid, $2::uuid, $3) RETURNING id::text`,
		videoID, userID, strings.TrimSpace(req.Body),
	).Scan(&commentID)
	_, _ = a.db.Exec(ctx, `UPDATE videos SET comments_count = comments_count + 1 WHERE video_id = $1::uuid`, videoID)
	c.JSON(http.StatusCreated, gin.H{"id": commentID})
}

func (a *App) handleShare(c *gin.Context) {
	videoID := c.Param("id")
	var req struct {
		Channel string `json:"channel"`
	}
	_ = c.ShouldBindJSON(&req)
	if req.Channel == "" {
		req.Channel = "copy_link"
	}
	var shares int64
	_, _ = a.db.Exec(c.Request.Context(), `INSERT INTO shares (video_id, channel) VALUES ($1::uuid, $2)`, videoID, req.Channel)
	_ = a.db.QueryRow(c.Request.Context(),
		`UPDATE videos SET shares_count = shares_count + 1 WHERE video_id = $1::uuid RETURNING shares_count`, videoID,
	).Scan(&shares)
	c.JSON(http.StatusOK, gin.H{"shares_count": shares})
}

func (a *App) handleGetSponsorBanner(c *gin.Context) {
	var id, brand, headline, body, cta, url, visual string
	err := a.db.QueryRow(c.Request.Context(),
		`SELECT id::text, brand_name, headline, body_copy, cta_label, target_url, visual_url
		 FROM sponsor_campaigns WHERE placement = 'feed_card' AND status = 'active'
		 ORDER BY RANDOM() LIMIT 1`,
	).Scan(&id, &brand, &headline, &body, &cta, &url, &visual)
	if err != nil {
		c.JSON(http.StatusNoContent, nil)
		return
	}
	c.JSON(http.StatusOK, gin.H{"id": id, "brand_name": brand, "headline": headline, "body_copy": body, "cta_label": cta, "target_url": url, "visual_url": visual})
}

func (a *App) handleGetMidrollAd(c *gin.Context) {
	var id, brand, headline, cta, url, mode string
	err := a.db.QueryRow(c.Request.Context(),
		`SELECT id::text, brand_name, headline, cta_label, target_url, midroll_mode
		 FROM sponsor_campaigns WHERE placement = 'midroll' AND status = 'active'
		 ORDER BY RANDOM() LIMIT 1`,
	).Scan(&id, &brand, &headline, &cta, &url, &mode)
	if err != nil {
		c.JSON(http.StatusNoContent, nil)
		return
	}
	c.JSON(http.StatusOK, gin.H{"id": id, "brand_name": brand, "headline": headline, "cta_label": cta, "target_url": url, "midroll_mode": mode})
}

func (a *App) handleTrackAdEvent(c *gin.Context) {
	var req struct {
		CampaignID string `json:"campaign_id" binding:"required"`
		VideoID    string `json:"video_id"`
		EventType  string `json:"event_type" binding:"required"`
		ViewerKey  string `json:"viewer_key"`
	}
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	switch req.EventType {
	case "impression":
		_, _ = a.db.Exec(c.Request.Context(),
			`INSERT INTO ad_events (campaign_id, video_id, viewer_key, event_type)
			 VALUES ($1::uuid, NULLIF($2, '')::uuid, $3, $4)`,
			req.CampaignID, req.VideoID, req.ViewerKey+strconv.FormatInt(time.Now().Unix(), 10), req.EventType,
		)
		_, _ = a.db.Exec(c.Request.Context(), `UPDATE sponsor_campaigns SET impressions = impressions + 1 WHERE id = $1::uuid`, req.CampaignID)
	case "click":
		_, _ = a.db.Exec(c.Request.Context(),
			`INSERT INTO ad_events (campaign_id, video_id, viewer_key, event_type)
			 VALUES ($1::uuid, NULLIF($2, '')::uuid, $3, $4)`,
			req.CampaignID, req.VideoID, req.ViewerKey+strconv.FormatInt(time.Now().Unix(), 10), req.EventType,
		)
		_, _ = a.db.Exec(c.Request.Context(), `UPDATE sponsor_campaigns SET clicks = clicks + 1 WHERE id = $1::uuid`, req.CampaignID)
	case "midroll_complete":
		_, _ = a.db.Exec(c.Request.Context(),
			`INSERT INTO ad_events (campaign_id, video_id, viewer_key, event_type)
			 VALUES ($1::uuid, NULLIF($2, '')::uuid, $3, $4)`,
			req.CampaignID, req.VideoID, req.ViewerKey+strconv.FormatInt(time.Now().Unix(), 10), req.EventType,
		)
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid event_type"})
		return
	}
	c.JSON(http.StatusOK, gin.H{"tracked": true})
}
