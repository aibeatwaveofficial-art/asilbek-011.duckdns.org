# GIO.S Production Deployment Guide (https://asilbek-011.duckdns.org)

## 1. Quick Single-Server Launch (Ready Out-of-the-Box on Port 3000)
```bash
sudo mkdir -p /opt/gios && sudo chown -R $USER:$USER /opt/gios
# Copy repository files into /opt/gios, then:
cd /opt/gios
cp .env.example .env
# Edit .env and set strong random values for GIO_JWT_SECRET and GIO_API_KEY_PEPPER
npm ci
npm run build
sudo cp /opt/gios/deploy/systemd/gios-web.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now gios-web
```

## 2. Caddy Automatic HTTPS (https://asilbek-011.duckdns.org)
```bash
sudo systemctl stop nginx 2>/dev/null || true
sudo systemctl disable nginx 2>/dev/null || true
sudo cp /opt/gios/deploy/caddy/Caddyfile /etc/caddy/Caddyfile
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```
Verify live health endpoint:
`curl -s https://asilbek-011.duckdns.org/api/health`

## 3. Firebase Auth & Google Drive OAuth Domain Binding
1. Open **Firebase Console → Authentication → Settings → Authorized domains** and add `asilbek-011.duckdns.org`.
2. Open **Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client** and add `https://asilbek-011.duckdns.org` to **Authorized JavaScript origins**.

## 4. Optional High-Scale Go + PostgreSQL 18 + Python FastAPI Blueprint
```bash
sudo -u postgres psql -c "CREATE USER gios WITH PASSWORD 'STRONG_DB_PASSWORD';"
sudo -u postgres psql -c "CREATE DATABASE gios_prod OWNER gios;"
sudo -u postgres psql -d gios_prod -f /opt/gios/deploy/postgres/001_schema.sql
sudo systemctl enable --now redis-server
cd /opt/gios/deploy/go-api && go mod tidy && go build -o /opt/gios/go-api/gios-api .
sudo cp /opt/gios/deploy/systemd/gios-api.service /etc/systemd/system/
sudo cp /opt/gios/deploy/systemd/gios-worker.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now gios-api gios-worker
```

## 5. Android APK (WebView / Capacitor)
- Set `viewport-fit=cover`, `domStorageEnabled = true`, and `mediaPlaybackRequiresUserGesture = false` in Android `WebViewSettings`.
- Load `https://asilbek-011.duckdns.org` directly over HTTPS so Google Sign-In, video uploads, `navigator.clipboard`, and `navigator.share` operate natively.

