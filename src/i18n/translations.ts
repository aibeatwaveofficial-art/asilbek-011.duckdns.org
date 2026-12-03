import type { LanguageCode } from '../types/gios';

export interface TranslationDict {
  nav: {
    feed: string;
    analytics: string;
    upload: string;
    drive: string;
    monetization: string;
    account: string;
    architecture: string;
  };
  navShort: {
    feed: string;
    analytics: string;
    drive: string;
    monetization: string;
    account: string;
  };
  topics: {
    all: string;
    architecture: string;
    craft: string;
    nature: string;
    culinary: string;
    design: string;
  };
  feed: {
    views: string;
    likes: string;
    comments: string;
    shares: string;
    mostReplayed: string;
    peakSegment: string;
    antiFatigueActive: string;
    refreshCycle: string;
    viewCounted: string;
    viewDeduped: string;
    signInToLike: string;
    inspectMedia: string;
    scenes: string;
    codec: string;
    resolution: string;
    loudness: string;
    nextVideo: string;
    prevVideo: string;
    emptyFeed: string;
  };
  upload: {
    title: string;
    subtitle: string;
    pickVideo: string;
    pickHint: string;
    changeVideo: string;
    videoTitle: string;
    videoTitlePlaceholder: string;
    caption: string;
    captionPlaceholder: string;
    hashtags: string;
    hashtagsPlaceholder: string;
    topic: string;
    language: string;
    submitBtn: string;
    uploading: string;
    processing: string;
    uploadSuccess: string;
    signInRequired: string;
    fileTooLarge: string;
    invalidFile: string;
    durationLabel: string;
    recommendationNote: string;
  };
  monetization: {
    studioTitle: string;
    studioSubtitle: string;
    adBadge: string;
    totalViews: string;
    estimatedRevenue: string;
    rpmLabel: string;
    adImpressionsCtr: string;
    eligibilityTitle: string;
    eligibilityAccount: string;
    eligibilityVideos: string;
    eligibilityAntiAbuse: string;
    eligibilityNetwork: string;
    statusActive: string;
    statusPending: string;
    videosTableTitle: string;
    myVideosTab: string;
    allVideosTab: string;
    noMyVideos: string;
    colVideo: string;
    colViews: string;
    colLikes: string;
    colImpressions: string;
    colRevenue: string;
    colStatus: string;
    eligibleBadge: string;
    reviewBadge: string;
    pacingTitle: string;
    pacingSubtitle: string;
    enableAdsToggle: string;
    feedIntervalLabel: string;
    everyNShort: string;
    everyNDetail: string;
    inVideoToggle: string;
    inVideoModeLabel: string;
    softCard: string;
    pauseOverlay: string;
    rpmInputLabel: string;
    saveSettingsBtn: string;
    savedToast: string;
    signInToSave: string;
    pluginsTitle: string;
    pluginsSubtitle: string;
    adsenseTitle: string;
    adsenseClientId: string;
    adsenseFeedSlot: string;
    adsenseVideoSlot: string;
    adsenseSnippetHint: string;
    monetagTitle: string;
    monetagZoneId: string;
    monetagFormat: string;
    monetagScriptUrl: string;
    customPluginTitle: string;
    pluginName: string;
    pluginScriptUrl: string;
    pluginCodeLabel: string;
    pluginCodePlaceholder: string;
    parseSnippetBtn: string;
    snippetParsedToast: string;
    fallbackTitleLabel: string;
    fallbackCtaLabel: string;
    fallbackUrlLabel: string;
    sandboxNote: string;
    feedSlotDesc: string;
    feedSlotFooter: string;
    configureNetworksBtn: string;
    inVideoSoftNotice: string;
    inVideoPauseNotice: string;
    resumeIn: string;
    resumeNow: string;
    learnMore: string;
  };
  comments: {
    title: string;
    placeholder: string;
    send: string;
    signInPrompt: string;
    empty: string;
  };
  share: {
    title: string;
    copyLink: string;
    copied: string;
    nativeShare: string;
    telegram: string;
    whatsapp: string;
  };
  account: {
    title: string;
    subtitle: string;
    loginTab: string;
    signOut: string;
    immutableId: string;
    mutableUsername: string;
    saveUsername: string;
    usernameAvailable: string;
    usernameTaken: string;
    usernameInvalid: string;
    usernameUpdated: string;
    renameHistory: string;
    apiKeysTitle: string;
    apiKeysDesc: string;
    keyNamePlaceholder: string;
    createKeyBtn: string;
    copyKeyOnce: string;
    revoke: string;
    revoked: string;
    openSourceTier: string;
    commercialTier: string;
    noKeys: string;
    openArchitecture: string;
  };
  arch: {
    title: string;
    subtitle: string;
    copyCode: string;
    copiedCode: string;
    editionLabel: string;
    openSourceDesc: string;
    commercialDesc: string;
  };
  common: {
    lightMarble: string;
    darkObsidian: string;
    close: string;
    loading: string;
  };
  google: {
    googleLinkedTitle: string;
    googleLinkedDesc: string;
    connectedAs: string;
    signOutGoogle: string;
    refresh: string;
    cancelBtn: string;
    confirmBtn: string;
  };
  firebase: {
    bookmarkSave: string;
    bookmarkSaved: string;
    bookmarkSignIn: string;
    savedVideosTitle: string;
    savedVideosEmpty: string;
    cloudNotesTitle: string;
    cloudNotesDesc: string;
    notePlaceholder: string;
    addNoteBtn: string;
    noteSignInPrompt: string;
    noNotes: string;
    archiveNote: string;
  };
  drive: {
    title: string;
    subtitle: string;
    connectPrompt: string;
    filterAll: string;
    filterVideos: string;
    filterFolders: string;
    filterStarred: string;
    searchPlaceholder: string;
    uploadFile: string;
    newFolder: string;
    exportSponsorKit: string;
    folderNamePlaceholder: string;
    emptyFiles: string;
    openInDrive: string;
    rename: string;
    renamePlaceholder: string;
    star: string;
    unstar: string;
    trash: string;
    confirmTitle: string;
    confirmUploadDesc: string;
    confirmFolderDesc: string;
    confirmRenameDesc: string;
    confirmStarDesc: string;
    confirmTrashDesc: string;
    confirmBriefDesc: string;
    uploadedSuccess: string;
    folderCreated: string;
    renamedSuccess: string;
    updatedSuccess: string;
    trashedSuccess: string;
  };
  analytics: {
    title: string;
    subtitle: string;
    scopeAll: string;
    scopeMine: string;
    range7d: string;
    range30d: string;
    rangeAll: string;
    exportCsv: string;
    exportedCsv: string;
    kpiViews: string;
    kpiEngagementRate: string;
    kpiInteractions: string;
    kpiRevenue: string;
    kpiVideosCount: string;
    kpiAvgDuration: string;
    trendTitle: string;
    trendSubtitle: string;
    metricViews: string;
    metricInteractions: string;
    metricRevenue: string;
    topicBreakdownTitle: string;
    languageReachTitle: string;
    retentionTitle: string;
    retentionPeak: string;
    retentionSubtitle: string;
    leaderboardTitle: string;
    searchPlaceholder: string;
    sortViews: string;
    sortEngagement: string;
    sortLikes: string;
    sortRevenue: string;
    colVideo: string;
    colViews: string;
    colLikes: string;
    colComments: string;
    colShares: string;
    colEngagement: string;
    colRevenue: string;
    emptyTitle: string;
    emptyDesc: string;
    uploadFirstBtn: string;
    openMonetization: string;
    openAnalytics: string;
  };
}

export const LANGUAGES: Array<{ code: LanguageCode; label: string; native: string }> = [
  { code: 'uz', label: 'UZ', native: "O'zbekcha" },
  { code: 'kg', label: 'KG', native: 'Кыргызча' },
  { code: 'ru', label: 'RU', native: 'Русский' },
  { code: 'en', label: 'EN', native: 'English' },
];

export const TRANSLATIONS: Record<LanguageCode, TranslationDict> = {
  uz: {
    nav: {
      feed: 'Lenta',
      analytics: 'Analitika',
      upload: 'Video yuklash',
      drive: 'Drive',
      monetization: 'Monetizatsiya',
      account: 'Profil & Kalit',
      architecture: 'Arxitektura',
    },
    navShort: {
      feed: 'Lenta',
      analytics: 'Analitika',
      drive: 'Drive',
      monetization: 'Monetizatsiya',
      account: 'Profil',
    },
    topics: {
      all: 'Barchasi',
      architecture: 'Meʼmorchilik',
      craft: 'Hunarmandchilik',
      nature: 'Tabiat',
      culinary: 'Qahva & Taom',
      design: 'Dizayn',
    },
    feed: {
      views: 'ko‘rish',
      likes: 'Layk',
      comments: 'Izoh',
      shares: 'Ulashish',
      mostReplayed: 'Eng ko‘p ko‘rilgan qism',
      peakSegment: 'Asosiy qism',
      antiFatigueActive: 'Takrorsiz lenta',
      refreshCycle: 'Yangi sikl',
      viewCounted: 'Halol 1 ta ko‘rish hisoblandi',
      viewDeduped: 'Takroriy ko‘rish cheklandi',
      signInToLike: 'Layk bosish uchun Google / Gmail orqali kiring',
      inspectMedia: 'Media hisobot',
      scenes: 'Sahnalar',
      codec: 'Kodek',
      resolution: 'O‘lcham',
      loudness: 'Ovoz balandligi',
      nextVideo: 'Keyingi video',
      prevVideo: 'Oldingi video',
      emptyFeed: 'Bu mavzuda videolar tugadi',
    },
    upload: {
      title: 'Yangi video yuklash',
      subtitle: 'Telefon galereyasi, xotira yoki brauzerdan video tanlab GIO.S lentasiga joylang.',
      pickVideo: 'Galereya yoki fayldan video tanlash',
      pickHint: 'MP4, MOV, WebM · 120 MB gacha (9:16 tavsiya etiladi)',
      changeVideo: 'Boshqa video tanlash',
      videoTitle: 'Video nomi',
      videoTitlePlaceholder: 'Masalan: Samarqand tongi — marmar soyalar',
      caption: 'Tavsif / izoh',
      captionPlaceholder: 'Video haqida qisqacha izoh yozing...',
      hashtags: 'Hashtaglar (#)',
      hashtagsPlaceholder: '#memor #uzbekistan #minimal',
      topic: 'Kategoriya / Mavzu',
      language: 'Rekomendatsiya tili',
      submitBtn: 'Serverga yuklash va chop etish',
      uploading: 'Yuklanmoqda...',
      processing: 'Lentaga qo‘shilmoqda...',
      uploadSuccess: 'Video yuklandi va GIO.S lentasiga qo‘shildi',
      signInRequired: 'Video yuklash uchun avval Google Account / Gmail orqali kiring.',
      fileTooLarge: 'Video hajmi 120 MB dan oshmasligi kerak.',
      invalidFile: 'Iltimos, haqiqiy video fayl (.mp4, .mov, .webm) tanlang.',
      durationLabel: 'Davomiylik',
      recommendationNote: 'Kategoriya, til va hashtaglar lentadagi tavsiya algoritmida qo‘llaniladi.',
    },
    monetization: {
      studioTitle: 'Monetizatsiya Studio',
      studioSubtitle: 'YouTube Studio uslubida prosmotrlar, daromad, reklama intervali va AdSense / Monetag plaginlari boshqaruvi.',
      adBadge: 'Reklama',
      totalViews: 'Jami prosmotrlar',
      estimatedRevenue: 'Taxminiy daromad',
      rpmLabel: 'O‘rtacha RPM',
      adImpressionsCtr: 'Ko‘rsatish & CTR',
      eligibilityTitle: 'Monetizatsiya shartlari va holati',
      eligibilityAccount: 'Google Account / Gmail tasdiqlangan',
      eligibilityVideos: 'Kamida 1 ta video joylangan',
      eligibilityAntiAbuse: 'Halol 1 ko‘rish / 1 layk himoyasi faol',
      eligibilityNetwork: 'Reklama tarmog‘i yoki plagin ulangan',
      statusActive: 'Monetizatsiya faol',
      statusPending: 'Sozlash kutilmoqda',
      videosTableTitle: 'Videolar bo‘yicha daromad va prosmotrlar',
      myVideosTab: 'Mening videolarim',
      allVideosTab: 'Barcha videolar',
      noMyVideos: 'Siz hali video yuklamadingiz. Pastdagi "+" tugmasi orqali birinchi videoni yuklang.',
      colVideo: 'Video',
      colViews: 'Prosmotr',
      colLikes: 'Layk',
      colImpressions: 'Reklama',
      colRevenue: 'Daromad',
      colStatus: 'Holat',
      eligibleBadge: 'Faol',
      reviewBadge: 'Tayyor',
      pacingTitle: 'Lenta va Video Ichi Reklama Intervali',
      pacingSubtitle: 'Lentada har necha videodan keyin reklama bloki chiqishi va video ichidagi ko‘rinishini tanlang.',
      enableAdsToggle: 'Monetizatsiya reklamalarini yoqish',
      feedIntervalLabel: 'Lentada reklama chiqish intervali (videolar soni)',
      everyNShort: 'Har {n} videoda',
      everyNDetail: 'Har {n} ta videodan keyin bitta reklama bloki ko‘rsatiladi',
      inVideoToggle: 'Video ichidagi reklama bloki (Mid-roll)',
      inVideoModeLabel: 'Video ichidagi ko‘rsatish rejimi',
      softCard: 'Yumshoq pastki blok',
      pauseOverlay: '3 soniyali pauza oynasi',
      rpmInputLabel: 'Hisobiy RPM ($ / 1000 ko‘rish)',
      saveSettingsBtn: 'Sozlamalarni saqlash',
      savedToast: 'Monetizatsiya sozlamalari va plaginlar saqlandi',
      signInToSave: 'Sozlamalarni saqlash uchun Google Account / Gmail orqali kiring',
      pluginsTitle: 'Reklama tarmoqlari va Plaginlar',
      pluginsSubtitle: 'Google AdSense, Monetag va boshqa reklama skriptlarini xavfsiz izolyatsiyalangan konteynerda ulang.',
      adsenseTitle: 'Google AdSense',
      adsenseClientId: 'Publisher ID (ca-pub-...)',
      adsenseFeedSlot: 'Lenta Slot ID',
      adsenseVideoSlot: 'Video ichi Slot ID',
      adsenseSnippetHint: 'AdSense kodidan ca-pub ID va slot raqamini qo‘lda yoki pastdagi ajratgich orqali kiriting.',
      monetagTitle: 'Monetag',
      monetagZoneId: 'Zone ID',
      monetagFormat: 'Reklama formati',
      monetagScriptUrl: 'Monetag Script URL (https://...)',
      customPluginTitle: 'Boshqa tarmoq / Plagin kodi',
      pluginName: 'Tarmoq / Plagin nomi',
      pluginScriptUrl: 'HTTPS Skript URL',
      pluginCodeLabel: 'Reklama skripti yoki plagin HTML kodi',
      pluginCodePlaceholder: '<script async src="https://..." data-zone="123456"></script>',
      parseSnippetBtn: 'Koddan parametrlarni ajratish',
      snippetParsedToast: 'Reklama kodidagi maʼlumotlar muvaffaqiyatli ajratib olindi',
      fallbackTitleLabel: 'Zaxira reklama sarlavhasi',
      fallbackCtaLabel: 'Tugma matni',
      fallbackUrlLabel: 'Hamkor havolasi (URL)',
      sandboxNote: 'Barcha tashqi plagin skriptlari sahifa tuzilmasini buzmasligi uchun izolyatsiyalangan konteynerda ishlaydi.',
      feedSlotDesc: 'Ushbu blok ulangan reklama tarmog‘i (Google AdSense, Monetag yoki maxsus plagin) orqali avtomatik daromad keltiradi.',
      feedSlotFooter: 'GIO.S Monetization Slot · 9:16 Layout-Safe Container',
      configureNetworksBtn: 'Monetizatsiya tarmog‘ini ulash',
      inVideoSoftNotice: 'Ulangan reklama plagini',
      inVideoPauseNotice: 'GIO.S Monetizatsiya tanaffusi',
      resumeIn: 'Davom etish:',
      resumeNow: 'Davom ettirish',
      learnMore: 'Batafsil',
    },
    comments: {
      title: 'Izohlar',
      placeholder: 'Fikringizni yozing...',
      send: 'Yuborish',
      signInPrompt: 'Izoh qoldirish uchun Google Account / Gmail orqali kiring.',
      empty: 'Hozircha izohlar yo‘q. Birinchi bo‘ling.',
    },
    share: {
      title: 'Videoni ulashish',
      copyLink: 'Havolani nusxalash',
      copied: 'Havola nusxalandi',
      nativeShare: 'Qurilma orqali ulashish',
      telegram: 'Telegram',
      whatsapp: 'WhatsApp',
    },
    account: {
      title: 'Profil, Username & API Kalitlar',
      subtitle: 'Google Account / Gmail orqali kirish, o‘zgarmas ID va UNIQUE username boshqaruvi.',
      loginTab: 'Google orqali kirish',
      signOut: 'Chiqish',
      immutableId: 'O‘zgarmas GIO.S ID',
      mutableUsername: 'O‘zgaruvchan UNIQUE Username',
      saveUsername: 'Yangilash',
      usernameAvailable: 'Username bo‘sh',
      usernameTaken: 'Bu username band',
      usernameInvalid: '3–24 belgi (a-z, 0-9, _ yoki .)',
      usernameUpdated: 'Username muvaffaqiyatli yangilandi',
      renameHistory: 'O‘zgarishlar tarixi',
      apiKeysTitle: 'Dasturchi API Kalitlari',
      apiKeysDesc: 'Open Source Core va Tijoriy reklama modullari uchun ajratilgan kalitlar.',
      keyNamePlaceholder: 'Masalan: Android WebView Client',
      createKeyBtn: 'Kalit yaratish',
      copyKeyOnce: 'Kalit faqat bir marta ko‘rsatiladi — hozir nusxalab oling:',
      revoke: 'Bekor qilish',
      revoked: 'Bekor qilingan',
      openSourceTier: 'Open Source',
      commercialTier: 'Tijoriy',
      noKeys: 'Hali API kalit yaratilmagan.',
      openArchitecture: 'Server Arxitekturasi & Kodlar',
    },
    arch: {
      title: 'Server Arxitekturasi & Kodlar',
      subtitle: 'EC2 Ubuntu, Caddy SSL, PostgreSQL 18, Redis, Go API va Python FastAPI + video_inspect.py.',
      copyCode: 'Nusxalash',
      copiedCode: 'Nusxalandi',
      editionLabel: 'Modulli tuzilma',
      openSourceDesc: 'Ochiq SDK: Vertikal pleyer, Auth, Username va Halol engagement.',
      commercialDesc: 'Tijoriy qatlam: Sponsor bannerlar, Mid-roll boshqaruvi va Tijoriy API kalitlar.',
    },
    common: {
      lightMarble: 'Oq Marmar',
      darkObsidian: 'Qora Grafit',
      close: 'Yopish',
      loading: 'Yuklanmoqda...',
    },
    google: {
      googleLinkedTitle: 'Google Account / Gmail bilan kirish',
      googleLinkedDesc: 'Bir bosish bilan Google / Gmail orqali GIO.S hisobingizga kiring yoki yangi hisob oching.',
      connectedAs: 'Ulangan Gmail',
      signOutGoogle: 'Google’dan chiqish',
      refresh: 'Yangilash',
      cancelBtn: 'Bekor qilish',
      confirmBtn: 'Tasdiqlash',
    },
    firebase: {
      bookmarkSave: 'Saqlash',
      bookmarkSaved: 'Saqlandi',
      bookmarkSignIn: 'Bulutda saqlash uchun Google orqali kiring',
      savedVideosTitle: 'Saqlangan videolar (Firestore)',
      savedVideosEmpty: 'Hozircha saqlangan videolar yo‘q.',
      cloudNotesTitle: 'Sponsor Eslatmalari (Firestore)',
      cloudNotesDesc: 'Google hisobingiz bilan sinxronlanadigan shaxsiy kampaniya qaydlari.',
      notePlaceholder: 'Hamkorlik yoki muddat haqida qayd yozing...',
      addNoteBtn: 'Qayd qo‘shish',
      noteSignInPrompt: 'Firestore qaydlarni sinxronlash uchun Google orqali kiring.',
      noNotes: 'Hozircha qaydlar yo‘q.',
      archiveNote: 'Arxivlash',
    },
    drive: {
      title: 'Google Drive Media & Sponsor Fayllari',
      subtitle: 'Videolar, media hisobotlar va sponsor materiallarini Google Drive’da saqlang.',
      connectPrompt: 'Google Drive fayllaringizni ko‘rish, yuklash va boshqarish uchun Google hisobingizni ulang.',
      filterAll: 'Barchasi',
      filterVideos: 'Videolar',
      filterFolders: 'Papkalar',
      filterStarred: 'Tanlangan',
      searchPlaceholder: 'Drive fayllari bo‘yicha qidirish...',
      uploadFile: 'Fayl yuklash',
      newFolder: 'Yangi papka',
      exportSponsorKit: 'Sponsor brifini saqlash',
      folderNamePlaceholder: 'Papka nomi (masalan: GIO.S Media)',
      emptyFiles: 'Mos keladigan Drive fayllari topilmadi.',
      openInDrive: 'Drive’da ochish',
      rename: 'Nomini o‘zgartirish',
      renamePlaceholder: 'Yangi fayl nomi...',
      star: 'Belgilash',
      unstar: 'Belgisini olish',
      trash: 'Savatga o‘tkazish',
      confirmTitle: 'Google Drive amalini tasdiqlang',
      confirmUploadDesc: 'Tanlangan faylni Google Drive’ga yuklashni tasdiqlaysizmi?',
      confirmFolderDesc: 'Google Drive’da yangi papka yaratishni tasdiqlaysizmi?',
      confirmRenameDesc: 'Ushbu Google Drive fayli nomini o‘zgartirishni tasdiqlaysizmi?',
      confirmStarDesc: 'Faylning tanlangan (starred) holatini o‘zgartirishni tasdiqlaysizmi?',
      confirmTrashDesc: 'Ushbu faylni Google Drive savatiga (Trash) ko‘chirishni tasdiqlaysizmi?',
      confirmBriefDesc: 'Faol Sponsor brifini Google Drive’ga matn fayl sifatida yuklashni tasdiqlaysizmi?',
      uploadedSuccess: 'Fayl Google Drive’ga yuklandi',
      folderCreated: 'Google Drive papkasi yaratildi',
      renamedSuccess: 'Fayl nomi yangilandi',
      updatedSuccess: 'Drive fayli yangilandi',
      trashedSuccess: 'Fayl Google Drive savatiga o‘tkazildi',
    },
    analytics: {
      title: 'Analitika & O‘sish',
      subtitle: 'Halol ko‘rishlar, auditoriya faolligi, eng ko‘p qayta ko‘rilgan nuqtalar va daromad dinamikasi.',
      scopeAll: 'Butun platforma',
      scopeMine: 'Mening videolarim',
      range7d: '7 kun',
      range30d: '30 kun',
      rangeAll: 'Barchasi',
      exportCsv: 'CSV yuklash',
      exportedCsv: 'Analitika CSV fayli yuklab olindi',
      kpiViews: 'Jami ko‘rishlar',
      kpiEngagementRate: 'Faollik darajasi',
      kpiInteractions: 'Reaksiyalar (Layk/Izoh/Ulashish)',
      kpiRevenue: 'Hisobiy daromad',
      kpiVideosCount: 'videolar',
      kpiAvgDuration: 'O‘rtacha davomiylik',
      trendTitle: 'Kunlik o‘sish dinamikasi',
      trendSubtitle: 'Grafik ustiga bosing yoki olib boring — aniq kunlik ko‘rsatkichlar chiqadi.',
      metricViews: 'Ko‘rishlar',
      metricInteractions: 'Faollik',
      metricRevenue: 'Daromad ($)',
      topicBreakdownTitle: 'Mavzular bo‘yicha ulush',
      languageReachTitle: 'Tillar bo‘yicha qamrov',
      retentionTitle: 'Auditoriya diqqat egri chizig‘i',
      retentionPeak: 'Eng yuqori qiziqish',
      retentionSubtitle: 'Barcha videolar bo‘yicha 0%–100% oralig‘idagi o‘rtacha qayta ko‘rish intensivligi.',
      leaderboardTitle: 'Eng yaxshi videolar reytingi',
      searchPlaceholder: 'Video yoki muallifni qidirish...',
      sortViews: 'Ko‘rish',
      sortEngagement: 'Faollik %',
      sortLikes: 'Layk',
      sortRevenue: 'Daromad',
      colVideo: 'Video',
      colViews: 'Ko‘rish',
      colLikes: 'Layk',
      colComments: 'Izoh',
      colShares: 'Ulashish',
      colEngagement: 'Faollik',
      colRevenue: 'Daromad',
      emptyTitle: 'Analitika uchun videolar topilmadi',
      emptyDesc: 'Shaxsiy statistikangizni ko‘rish uchun birinchi videoni yuklang yoki "Butun platforma" rejimini tanlang.',
      uploadFirstBtn: 'Video yuklash',
      openMonetization: 'Monetizatsiya',
      openAnalytics: 'Analitika',
    },
  },
  kg: {
    nav: {
      feed: 'Лента',
      analytics: 'Аналитика',
      upload: 'Видео жүктөө',
      drive: 'Drive',
      monetization: 'Монетизация',
      account: 'Профиль & Ачкыч',
      architecture: 'Архитектура',
    },
    navShort: {
      feed: 'Лента',
      analytics: 'Аналитика',
      drive: 'Drive',
      monetization: 'Монетизация',
      account: 'Профиль',
    },
    topics: {
      all: 'Баары',
      architecture: 'Архитектура',
      craft: 'Кол өнөрчүлүк',
      nature: 'Жаратылыш',
      culinary: 'Кофе & Даам',
      design: 'Дизайн',
    },
    feed: {
      views: 'көрүү',
      likes: 'Лайк',
      comments: 'Пикир',
      shares: 'Бөлүшүү',
      mostReplayed: 'Эң көп көрүлгөн бөлүк',
      peakSegment: 'Негизги бөлүк',
      antiFatigueActive: 'Кайталанбас лента',
      refreshCycle: 'Жаңы цикл',
      viewCounted: '1 таза көрүү эсептелди',
      viewDeduped: 'Кайталанган көрүү чектелди',
      signInToLike: 'Лайк басуу үчүн Google / Gmail аркылуу кириңиз',
      inspectMedia: 'Медиа отчёт',
      scenes: 'Сахналар',
      codec: 'Кодек',
      resolution: 'Өлчөмү',
      loudness: 'Үн деңгээли',
      nextVideo: 'Кийинки видео',
      prevVideo: 'Мурунку видео',
      emptyFeed: 'Бул темада видеолор бүттү',
    },
    upload: {
      title: 'Жаңы видео жүктөө',
      subtitle: 'Телефон галереясынан, эс тутумдан же браузерден видео тандап GIO.S лентасына жүктөңүз.',
      pickVideo: 'Галерея же файлдан видео тандоо',
      pickHint: 'MP4, MOV, WebM · 120 МБ чейин (9:16 сунушталат)',
      changeVideo: 'Башка видео тандоо',
      videoTitle: 'Видеонун аталышы',
      videoTitlePlaceholder: 'Мисалы: Ала-Тоо таңы — мрамор көлөкөлөр',
      caption: 'Сүрөттөмө / пикир',
      captionPlaceholder: 'Видео тууралуу кыскача жазыңыз...',
      hashtags: 'Хэштегдер (#)',
      hashtagsPlaceholder: '#alatoo #kyrgyzstan #minimal',
      topic: 'Категория / Тема',
      language: 'Сунуштоо тили',
      submitBtn: 'Серверге жүктөө жана жарыялоо',
      uploading: 'Жүктөлүүдө...',
      processing: 'Лентага кошулууда...',
      uploadSuccess: 'Видео жүктөлүп, GIO.S лентасына кошулду',
      signInRequired: 'Видео жүктөө үчүн адегенде Google Account / Gmail аркылуу кириңиз.',
      fileTooLarge: 'Видеонун көлөмү 120 МБдан ашпашы керек.',
      invalidFile: 'Туура видео файл (.mp4, .mov, .webm) тандаңыз.',
      durationLabel: 'Узактыгы',
      recommendationNote: 'Категория, тил жана хэштегдер лентадагы сунуштоо алгоритмине кирет.',
    },
    monetization: {
      studioTitle: 'Монетизация Studio',
      studioSubtitle: 'YouTube Studio стилинде көрүүлөр, киреше, жарнама интервалы жана AdSense / Monetag плагиндери.',
      adBadge: 'Жарнама',
      totalViews: 'Жалпы көрүүлөр',
      estimatedRevenue: 'Болжолдуу киреше',
      rpmLabel: 'Орточо RPM',
      adImpressionsCtr: 'Көрсөтүү & CTR',
      eligibilityTitle: 'Монетизация шарттары',
      eligibilityAccount: 'Google Account / Gmail ырасталган',
      eligibilityVideos: 'Кем дегенде 1 видео жүктөлгөн',
      eligibilityAntiAbuse: '1 таза көрүү / 1 лайк коргоосу активдүү',
      eligibilityNetwork: 'Жарнама тармагы туташкан',
      statusActive: 'Монетизация активдүү',
      statusPending: 'Тууралоо күтүлүүдө',
      videosTableTitle: 'Ар бир видео боюнча киреше',
      myVideosTab: 'Менин видеолорум',
      allVideosTab: 'Бардык видеолор',
      noMyVideos: 'Азырынча видео жүктөй элексиз. "+" баскычы аркылуу биринчи видеону жүктөңүз.',
      colVideo: 'Видео',
      colViews: 'Көрүү',
      colLikes: 'Лайк',
      colImpressions: 'Жарнама',
      colRevenue: 'Киреше',
      colStatus: 'Абал',
      eligibleBadge: 'Активдүү',
      reviewBadge: 'Даяр',
      pacingTitle: 'Лента жана Видео Ичи Жарнама Интервалы',
      pacingSubtitle: 'Лентада ар канча видеодон кийин жарнама чыгаарын тандаңыз.',
      enableAdsToggle: 'Монетизация жарнамаларын күйгүзүү',
      feedIntervalLabel: 'Лентада жарнама интервалы (видео саны)',
      everyNShort: 'Ар {n} видеодо',
      everyNDetail: 'Ар {n} видеодон кийин жарнама блогу көрсөтүлөт',
      inVideoToggle: 'Видео ичиндеги жарнама (Mid-roll)',
      inVideoModeLabel: 'Видео ичиндеги режим',
      softCard: 'Жумшак төмөнкү блок',
      pauseOverlay: '3 секунддук тыныгуу терезеси',
      rpmInputLabel: 'Эсептик RPM ($ / 1000 көрүү)',
      saveSettingsBtn: 'Сактоо',
      savedToast: 'Монетизация тууралоолору сакталды',
      signInToSave: 'Сактоо үчүн Google Account / Gmail аркылуу кириңиз',
      pluginsTitle: 'Жарнама тармактары & Плагиндер',
      pluginsSubtitle: 'Google AdSense, Monetag жана башка жарнама скрипттерин коопсуз контейнерде туташтырыңыз.',
      adsenseTitle: 'Google AdSense',
      adsenseClientId: 'Publisher ID (ca-pub-...)',
      adsenseFeedSlot: 'Лента Slot ID',
      adsenseVideoSlot: 'Видео ичи Slot ID',
      adsenseSnippetHint: 'AdSense ca-pub ID жана slot номерин киргизиңиз.',
      monetagTitle: 'Monetag',
      monetagZoneId: 'Zone ID',
      monetagFormat: 'Формат',
      monetagScriptUrl: 'Monetag Script URL (https://...)',
      customPluginTitle: 'Башка тармак / Плагин коду',
      pluginName: 'Тармак / Плагин аты',
      pluginScriptUrl: 'HTTPS Скрипт URL',
      pluginCodeLabel: 'Жарнама скрипти же HTML коду',
      pluginCodePlaceholder: '<script async src="https://..." data-zone="123456"></script>',
      parseSnippetBtn: 'Коддон параметрлерди алуу',
      snippetParsedToast: 'Жарнама кодунан маалыматтар алынды',
      fallbackTitleLabel: 'Резервдик аталыш',
      fallbackCtaLabel: 'Баскыч тексти',
      fallbackUrlLabel: 'Шилтеме (URL)',
      sandboxNote: 'Бардык тышкы плагиндер баракчанын түзүмүн бузбай турган изоляцияланган контейнерде иштейт.',
      feedSlotDesc: 'Бул блок туташкан жарнама тармагы аркылуу автоматтык түрдө киреше алып келет.',
      feedSlotFooter: 'GIO.S Monetization Slot · 9:16 Layout-Safe Container',
      configureNetworksBtn: 'Жарнама тармагын туташтыруу',
      inVideoSoftNotice: 'Туташкан жарнама плагини',
      inVideoPauseNotice: 'GIO.S Монетизация тыныгуусу',
      resumeIn: 'Улантуу:',
      resumeNow: 'Улантуу',
      learnMore: 'Кененирээк',
    },
    comments: {
      title: 'Пикирлер',
      placeholder: 'Пикириңизди жазыңыз...',
      send: 'Жөнөтүү',
      signInPrompt: 'Пикир калтыруу үчүн Google Account / Gmail аркылуу кириңиз.',
      empty: 'Азырынча пикир жок. Биринчи болуңуз.',
    },
    share: {
      title: 'Видеону бөлүшүү',
      copyLink: 'Шилтемени көчүрүү',
      copied: 'Шилтеме көчүрүлдү',
      nativeShare: 'Түзмөк аркылуу бөлүшүү',
      telegram: 'Telegram',
      whatsapp: 'WhatsApp',
    },
    account: {
      title: 'Профиль, Username & API Ачкычтар',
      subtitle: 'Google Account / Gmail аркылуу кирүү, туруктуу ID жана UNIQUE username башкаруусу.',
      loginTab: 'Google аркылуу кирүү',
      signOut: 'Чыгуу',
      immutableId: 'Туруктуу GIO.S ID',
      mutableUsername: 'Өзгөрүүчү UNIQUE Username',
      saveUsername: 'Сактоо',
      usernameAvailable: 'Username бош',
      usernameTaken: 'Бул username бош эмес',
      usernameInvalid: '3–24 белги (a-z, 0-9, _ же .)',
      usernameUpdated: 'Username ийгиликтүү жаңыланды',
      renameHistory: 'Өзгөртүү тарыхы',
      apiKeysTitle: 'Иштеп чыгуучу API Ачкычтары',
      apiKeysDesc: 'Open Source Core жана Коммерциялык жарнама модулдары үчүн ачкычтар.',
      keyNamePlaceholder: 'Мисалы: Android WebView Client',
      createKeyBtn: 'Ачкыч түзүү',
      copyKeyOnce: 'Ачкыч бир гана жолу көрсөтүлөт — азыр көчүрүп алыңыз:',
      revoke: 'Жокко чыгаруу',
      revoked: 'Жокко чыгарылган',
      openSourceTier: 'Open Source',
      commercialTier: 'Коммерциялык',
      noKeys: 'Азырынча API ачкыч түзүлө элек.',
      openArchitecture: 'Сервер Архитектурасы & Коддор',
    },
    arch: {
      title: 'Сервер Архитектурасы & Коддор',
      subtitle: 'EC2 Ubuntu, Caddy SSL, PostgreSQL 18, Redis, Go API жана Python FastAPI + video_inspect.py.',
      copyCode: 'Көчүрүү',
      copiedCode: 'Көчүрүлдү',
      editionLabel: 'Модулдук түзүлүш',
      openSourceDesc: 'Ачык SDK: Вертикалдуу плеер, Auth, Username жана Таза engagement.',
      commercialDesc: 'Коммерциялык бөлүк: Sponsor баннерлер, Mid-roll башкаруу жана API ачкычтар.',
    },
    common: {
      lightMarble: 'Ак Мрамор',
      darkObsidian: 'Кара Графит',
      close: 'Жабуу',
      loading: 'Жүктөлүүдө...',
    },
    google: {
      googleLinkedTitle: 'Google Account / Gmail кирүү',
      googleLinkedDesc: 'Google / Gmail аркылуу бир басуу менен GIO.S аккаунтуңузга кириңиз же жаңы аккаунт ачыңыз.',
      connectedAs: 'Туташкан Gmail',
      signOutGoogle: 'Google’дан чыгуу',
      refresh: 'Жаңылоо',
      cancelBtn: 'Жокко чыгаруу',
      confirmBtn: 'Ырастоо',
    },
    firebase: {
      bookmarkSave: 'Сактоо',
      bookmarkSaved: 'Сакталды',
      bookmarkSignIn: 'Булутта сактоо үчүн Google аркылуу кириңиз',
      savedVideosTitle: 'Сакталган видеолор (Firestore)',
      savedVideosEmpty: 'Азырынча сакталган видеолор жок.',
      cloudNotesTitle: 'Sponsor Жазуулары (Firestore)',
      cloudNotesDesc: 'Google аккаунтуңуз менен синхрондолгон жеке кампания жазуулары.',
      notePlaceholder: 'Өнөктөштүк тууралуу жазуу кошуңуз...',
      addNoteBtn: 'Жазуу кошуу',
      noteSignInPrompt: 'Firestore жазууларын ачуу үчүн Google аркылуу кириңиз.',
      noNotes: 'Азырынча жазуулар жок.',
      archiveNote: 'Архивдөө',
    },
    drive: {
      title: 'Google Drive Медиа & Sponsor Файлдары',
      subtitle: 'Видеолорду, медиа отчётторду жана спонсор материалдарын Google Drive’да башкарыңыз.',
      connectPrompt: 'Google Drive файлдарыңызды көрүү, жүктөө жана башкаруу үчүн Google аккаунтуңузду туташтырыңыз.',
      filterAll: 'Баары',
      filterVideos: 'Видеолор',
      filterFolders: 'Папкалар',
      filterStarred: 'Тандалган',
      searchPlaceholder: 'Drive файлдарын издөө...',
      uploadFile: 'Файл жүктөө',
      newFolder: 'Жаңы папка',
      exportSponsorKit: 'Sponsor брифин сактоо',
      folderNamePlaceholder: 'Папка аты (мисалы: GIO.S Media)',
      emptyFiles: 'Ылайыктуу Drive файлдары табылган жок.',
      openInDrive: 'Drive’да ачуу',
      rename: 'Атын өзгөртүү',
      renamePlaceholder: 'Жаңы файл аты...',
      star: 'Белгилөө',
      unstar: 'Белгини алуу',
      trash: 'Себетке салуу',
      confirmTitle: 'Google Drive аракетин ырастаңыз',
      confirmUploadDesc: 'Тандалган файлды Google Drive’га жүктөөнү ырастайсызбы?',
      confirmFolderDesc: 'Google Drive’да жаңы папка түзүүнү ырастайсызбы?',
      confirmRenameDesc: 'Бул Google Drive файлынын атын өзгөртүүнү ырастайсызбы?',
      confirmStarDesc: 'Файлдын тандалган абалын өзгөртүүнү ырастайсызбы?',
      confirmTrashDesc: 'Бул файлды Google Drive себетине (Trash) жылдырууну ырастайсызбы?',
      confirmBriefDesc: 'Активдүү Sponsor брифин Google Drive’га файл катары жүктөөнү ырастайсызбы?',
      uploadedSuccess: 'Файл Google Drive’га жүктөлдү',
      folderCreated: 'Google Drive папкасы түзүлдү',
      renamedSuccess: 'Файлдын аты жаңыртылды',
      updatedSuccess: 'Drive файлы жаңыртылды',
      trashedSuccess: 'Файл Google Drive себетине жылдырылды',
    },
    analytics: {
      title: 'Аналитика & Өсүш',
      subtitle: 'Таза көрүүлөр, аудитория активдүүлүгү, эң көп кайра көрүлгөн учурлар жана киреше динамикасы.',
      scopeAll: 'Бүт платформа',
      scopeMine: 'Менин видеолорум',
      range7d: '7 күн',
      range30d: '30 күн',
      rangeAll: 'Баары',
      exportCsv: 'CSV жүктөө',
      exportedCsv: 'Аналитика CSV файлы жүктөлдү',
      kpiViews: 'Жалпы көрүүлөр',
      kpiEngagementRate: 'Активдүүлүк',
      kpiInteractions: 'Аракеттер (Лайк/Пикир/Бөлүшүү)',
      kpiRevenue: 'Болжолдуу киреше',
      kpiVideosCount: 'видео',
      kpiAvgDuration: 'Орточо узактык',
      trendTitle: 'Күндүк өсүш графиги',
      trendSubtitle: 'Так күндүк көрсөткүчтөрдү көрүү үчүн графикти басыңыз.',
      metricViews: 'Көрүүлөр',
      metricInteractions: 'Активдүүлүк',
      metricRevenue: 'Киреше ($)',
      topicBreakdownTitle: 'Темалар боюнча үлүш',
      languageReachTitle: 'Тилдер боюнча камтуу',
      retentionTitle: 'Көрүүчүлөрдүн кармалышы',
      retentionPeak: 'Эң жогорку кызыгуу',
      retentionSubtitle: 'Видеолордун 0%–100% убакыт аралыгындагы орточо кайра көрүү деңгээли.',
      leaderboardTitle: 'Эң мыкты видеолор рейтинги',
      searchPlaceholder: 'Видео же автор издөө...',
      sortViews: 'Көрүү',
      sortEngagement: 'Активд. %',
      sortLikes: 'Лайк',
      sortRevenue: 'Киреше',
      colVideo: 'Видео',
      colViews: 'Көрүү',
      colLikes: 'Лайк',
      colComments: 'Пикир',
      colShares: 'Бөлүшүү',
      colEngagement: 'Активд.',
      colRevenue: 'Киреше',
      emptyTitle: 'Аналитика үчүн видеолор табылган жок',
      emptyDesc: 'Жеке статистиканы көрүү үчүн биринчи видеону жүктөңүз же "Бүт платформа" режимин тандаңыз.',
      uploadFirstBtn: 'Видео жүктөө',
      openMonetization: 'Монетизация',
      openAnalytics: 'Аналитика',
    },
  },
  ru: {
    nav: {
      feed: 'Лента',
      analytics: 'Аналитика',
      upload: 'Загрузить видео',
      drive: 'Диск',
      monetization: 'Монетизация',
      account: 'Профиль и Ключи',
      architecture: 'Архитектура',
    },
    navShort: {
      feed: 'Лента',
      analytics: 'Аналитика',
      drive: 'Диск',
      monetization: 'Монетизация',
      account: 'Профиль',
    },
    topics: {
      all: 'Все',
      architecture: 'Архитектура',
      craft: 'Ремесло',
      nature: 'Природа',
      culinary: 'Кофе и Еда',
      design: 'Дизайн',
    },
    feed: {
      views: 'просмотров',
      likes: 'Лайк',
      comments: 'Коммент.',
      shares: 'Поделиться',
      mostReplayed: 'Самый популярный фрагмент',
      peakSegment: 'Пик просмотров',
      antiFatigueActive: 'Лента без повторов',
      refreshCycle: 'Новый цикл',
      viewCounted: 'Засчитан 1 честный просмотр',
      viewDeduped: 'Повторный просмотр отфильтрован',
      signInToLike: 'Войдите через Google / Gmail, чтобы поставить лайк',
      inspectMedia: 'Отчёт медиа',
      scenes: 'Сцены',
      codec: 'Кодек',
      resolution: 'Разрешение',
      loudness: 'Громкость',
      nextVideo: 'Следующее видео',
      prevVideo: 'Предыдущее видео',
      emptyFeed: 'В этой теме ролики закончились',
    },
    upload: {
      title: 'Загрузить видео',
      subtitle: 'Выберите видео из галереи, памяти телефона или браузера и опубликуйте в ленте GIO.S.',
      pickVideo: 'Выбрать видео из галереи или файла',
      pickHint: 'MP4, MOV, WebM · до 120 МБ (рекомендуется 9:16)',
      changeVideo: 'Выбрать другое видео',
      videoTitle: 'Название видео',
      videoTitlePlaceholder: 'Например: Утро в Самарканде — линии света',
      caption: 'Описание / комментарий',
      captionPlaceholder: 'Краткое описание ролика...',
      hashtags: 'Хэштеги (#)',
      hashtagsPlaceholder: '#minimal #architecture #uzbekistan',
      topic: 'Категория / Тема',
      language: 'Язык рекомендаций',
      submitBtn: 'Загрузить и опубликовать',
      uploading: 'Загрузка...',
      processing: 'Добавление в ленту...',
      uploadSuccess: 'Видео загружено и добавлено в ленту GIO.S',
      signInRequired: 'Войдите через Google Account / Gmail, чтобы загрузить видео.',
      fileTooLarge: 'Размер файла не должен превышать 120 МБ.',
      invalidFile: 'Пожалуйста, выберите видеофайл (.mp4, .mov, .webm).',
      durationLabel: 'Длительность',
      recommendationNote: 'Категория, язык и хэштеги используются в рекомендательном алгоритме ленты.',
    },
    monetization: {
      studioTitle: 'Монетизация Studio',
      studioSubtitle: 'Статистика просмотров и дохода в стиле YouTube Studio, интервал рекламы в ленте и плагины AdSense / Monetag.',
      adBadge: 'Реклама',
      totalViews: 'Всего просмотров',
      estimatedRevenue: 'Расчётный доход',
      rpmLabel: 'Средний RPM',
      adImpressionsCtr: 'Показы и CTR',
      eligibilityTitle: 'Условия и статус монетизации',
      eligibilityAccount: 'Аккаунт Google / Gmail подтверждён',
      eligibilityVideos: 'Опубликовано минимум 1 видео',
      eligibilityAntiAbuse: 'Защита 1 просмотр / 1 лайк активна',
      eligibilityNetwork: 'Подключена рекламная сеть',
      statusActive: 'Монетизация активна',
      statusPending: 'Ожидает настройки',
      videosTableTitle: 'Доход и просмотры по видео',
      myVideosTab: 'Мои видео',
      allVideosTab: 'Все видео',
      noMyVideos: 'У вас пока нет загруженных видео. Нажмите "+" для первой публикации.',
      colVideo: 'Видео',
      colViews: 'Просмотры',
      colLikes: 'Лайки',
      colImpressions: 'Показы',
      colRevenue: 'Доход',
      colStatus: 'Статус',
      eligibleBadge: 'Активно',
      reviewBadge: 'Готово',
      pacingTitle: 'Интервал рекламы в ленте и видео',
      pacingSubtitle: 'Укажите, через сколько видео в ленте показывать рекламный слот.',
      enableAdsToggle: 'Включить рекламную монетизацию',
      feedIntervalLabel: 'Интервал в ленте (через N видео)',
      everyNShort: 'Каждые {n} видео',
      everyNDetail: 'Рекламный блок появляется после каждых {n} роликов',
      inVideoToggle: 'Рекламный блок внутри видео',
      inVideoModeLabel: 'Режим внутри видео',
      softCard: 'Мягкая нижняя карточка',
      pauseOverlay: 'Пауза-оверлей на 3 сек.',
      rpmInputLabel: 'Расчётный RPM ($ / 1000 просм.)',
      saveSettingsBtn: 'Сохранить настройки',
      savedToast: 'Настройки монетизации сохранены',
      signInToSave: 'Войдите через Google Account / Gmail, чтобы сохранить настройки',
      pluginsTitle: 'Рекламные сети и Плагины',
      pluginsSubtitle: 'Подключайте Google AdSense, Monetag и сторонние рекламные скрипты в изолированном контейнере.',
      adsenseTitle: 'Google AdSense',
      adsenseClientId: 'Publisher ID (ca-pub-...)',
      adsenseFeedSlot: 'Slot ID для ленты',
      adsenseVideoSlot: 'Slot ID для видео',
      adsenseSnippetHint: 'Введите ca-pub ID и Slot ID или вставьте код ниже для авторазбора.',
      monetagTitle: 'Monetag',
      monetagZoneId: 'Zone ID',
      monetagFormat: 'Формат рекламы',
      monetagScriptUrl: 'Monetag Script URL (https://...)',
      customPluginTitle: 'Другая сеть / Код плагина',
      pluginName: 'Название сети / плагина',
      pluginScriptUrl: 'HTTPS URL скрипта',
      pluginCodeLabel: 'Рекламный скрипт или HTML-код плагина',
      pluginCodePlaceholder: '<script async src="https://..." data-zone="123456"></script>',
      parseSnippetBtn: 'Извлечь параметры из кода',
      snippetParsedToast: 'Параметры рекламного кода извлечены',
      fallbackTitleLabel: 'Заголовок резервного блока',
      fallbackCtaLabel: 'Текст кнопки',
      fallbackUrlLabel: 'Партнёрская ссылка (URL)',
      sandboxNote: 'Внешние скрипты запускаются в изолированном контейнере и не ломают вёрстку ленты.',
      feedSlotDesc: 'Этот слот приносит доход через подключённую рекламную сеть (Google AdSense, Monetag или плагин).',
      feedSlotFooter: 'GIO.S Monetization Slot · 9:16 Layout-Safe Container',
      configureNetworksBtn: 'Подключить рекламную сеть',
      inVideoSoftNotice: 'Подключённый рекламный плагин',
      inVideoPauseNotice: 'Пауза монетизации GIO.S',
      resumeIn: 'Продолжение:',
      resumeNow: 'Продолжить',
      learnMore: 'Подробнее',
    },
    comments: {
      title: 'Комментарии',
      placeholder: 'Напишите комментарий...',
      send: 'Отправить',
      signInPrompt: 'Войдите через Google Account / Gmail, чтобы оставить комментарий.',
      empty: 'Пока нет комментариев. Будьте первым.',
    },
    share: {
      title: 'Поделиться видео',
      copyLink: 'Копировать ссылку',
      copied: 'Ссылка скопирована',
      nativeShare: 'Поделиться через устройство',
      telegram: 'Telegram',
      whatsapp: 'WhatsApp',
    },
    account: {
      title: 'Профиль, Username и API-ключи',
      subtitle: 'Вход через Google Account / Gmail, постоянный ID и изменяемый UNIQUE username.',
      loginTab: 'Вход через Google',
      signOut: 'Выйти',
      immutableId: 'Постоянный GIO.S ID',
      mutableUsername: 'Изменяемый UNIQUE Username',
      saveUsername: 'Обновить',
      usernameAvailable: 'Username свободен',
      usernameTaken: 'Username уже занят',
      usernameInvalid: '3–24 символа (a-z, 0-9, _ или .)',
      usernameUpdated: 'Username успешно обновлён',
      renameHistory: 'История изменений',
      apiKeysTitle: 'API-ключи разработчика',
      apiKeysDesc: 'Раздельные ключи для Open Source Core и коммерческих рекламных модулей.',
      keyNamePlaceholder: 'Например: Android WebView Client',
      createKeyBtn: 'Создать ключ',
      copyKeyOnce: 'Ключ показывается один раз — скопируйте его сейчас:',
      revoke: 'Отозвать',
      revoked: 'Отозван',
      openSourceTier: 'Open Source',
      commercialTier: 'Commercial',
      noKeys: 'API-ключи ещё не созданы.',
      openArchitecture: 'Архитектура сервера и Blueprints',
    },
    arch: {
      title: 'Архитектура сервера и Blueprints',
      subtitle: 'EC2 Ubuntu, Caddy SSL, PostgreSQL 18, Redis, Go API и Python FastAPI + video_inspect.py.',
      copyCode: 'Копировать',
      copiedCode: 'Скопировано',
      editionLabel: 'Модульная структура',
      openSourceDesc: 'Открытый SDK: Вертикальный плеер, Auth, Username и честные метрики.',
      commercialDesc: 'Коммерческий слой: Sponsor-блоки, Mid-roll кампания и коммерческие API-ключи.',
    },
    common: {
      lightMarble: 'Белый Мрамор',
      darkObsidian: 'Чёрный Графит',
      close: 'Закрыть',
      loading: 'Загрузка...',
    },
    google: {
      googleLinkedTitle: 'Вход через Google Account / Gmail',
      googleLinkedDesc: 'Войдите или создайте аккаунт GIO.S в один клик через Google / Gmail.',
      connectedAs: 'Подключённый Gmail',
      signOutGoogle: 'Выйти из Google',
      refresh: 'Обновить',
      cancelBtn: 'Отмена',
      confirmBtn: 'Подтвердить',
    },
    firebase: {
      bookmarkSave: 'Сохранить',
      bookmarkSaved: 'Сохранено',
      bookmarkSignIn: 'Войдите через Google для сохранения в облако',
      savedVideosTitle: 'Сохранённые видео (Firestore)',
      savedVideosEmpty: 'Пока нет сохранённых видео.',
      cloudNotesTitle: 'Заметки Sponsor (Firestore)',
      cloudNotesDesc: 'Личные заметки по кампаниям, синхронизируемые с вашим Google-аккаунтом.',
      notePlaceholder: 'Добавьте заметку по кампании...',
      addNoteBtn: 'Добавить заметку',
      noteSignInPrompt: 'Войдите через Google для синхронизации заметок в Firestore.',
      noNotes: 'Заметок пока нет.',
      archiveNote: 'В архив',
    },
    drive: {
      title: 'Google Диск: Медиа и Sponsor-файлы',
      subtitle: 'Управляйте роликами, медиа-отчётами и материалами кампаний в Google Диске.',
      connectPrompt: 'Подключите аккаунт Google, чтобы просматривать, загружать и организовывать файлы Google Диска.',
      filterAll: 'Все файлы',
      filterVideos: 'Видео',
      filterFolders: 'Папки',
      filterStarred: 'Избранные',
      searchPlaceholder: 'Поиск файлов на Google Диске...',
      uploadFile: 'Загрузить файл',
      newFolder: 'Новая папка',
      exportSponsorKit: 'Сохранить Sponsor-бриф',
      folderNamePlaceholder: 'Имя папки (напр., GIO.S Media)',
      emptyFiles: 'Подходящие файлы на Диске не найдены.',
      openInDrive: 'Открыть на Диске',
      rename: 'Переименовать',
      renamePlaceholder: 'Новое имя файла...',
      star: 'В избранное',
      unstar: 'Убрать из избранного',
      trash: 'В корзину',
      confirmTitle: 'Подтвердите действие в Google Диске',
      confirmUploadDesc: 'Загрузить выбранный файл на ваш Google Диск?',
      confirmFolderDesc: 'Создать новую папку в вашем Google Диске?',
      confirmRenameDesc: 'Переименовать выбранный файл на Google Диске?',
      confirmStarDesc: 'Изменить статус избранного для этого файла?',
      confirmTrashDesc: 'Переместить этот файл в корзину Google Диска?',
      confirmBriefDesc: 'Сохранить бриф активной Sponsor-кампании на ваш Google Диск?',
      uploadedSuccess: 'Файл загружен на Google Диск',
      folderCreated: 'Папка создана на Google Диске',
      renamedSuccess: 'Файл переименован',
      updatedSuccess: 'Файл на Диске обновлён',
      trashedSuccess: 'Файл перемещён в корзину Google Диска',
    },
    analytics: {
      title: 'Аналитика и Рост',
      subtitle: 'Честные просмотры, вовлечённость, кривая удержания и динамика дохода по роликам.',
      scopeAll: 'Вся платформа',
      scopeMine: 'Мои видео',
      range7d: '7 дней',
      range30d: '30 дней',
      rangeAll: 'Всё время',
      exportCsv: 'Экспорт CSV',
      exportedCsv: 'CSV-отчёт аналитики скачан',
      kpiViews: 'Всего просмотров',
      kpiEngagementRate: 'Вовлечённость',
      kpiInteractions: 'Реакции (Лайки/Комм./Репосты)',
      kpiRevenue: 'Расчётный доход',
      kpiVideosCount: 'видео',
      kpiAvgDuration: 'Средняя длительность',
      trendTitle: 'Динамика роста по дням',
      trendSubtitle: 'Наведите или нажмите на точку графика для детальных значений.',
      metricViews: 'Просмотры',
      metricInteractions: 'Вовлечённость',
      metricRevenue: 'Доход ($)',
      topicBreakdownTitle: 'Распределение по темам',
      languageReachTitle: 'Охват по языкам',
      retentionTitle: 'Кривая удержания и повторов',
      retentionPeak: 'Пик интереса',
      retentionSubtitle: 'Средняя интенсивность пересмотра фрагментов от 0% до 100% длительности.',
      leaderboardTitle: 'Рейтинг лучших видео',
      searchPlaceholder: 'Поиск видео или автора...',
      sortViews: 'Просмотры',
      sortEngagement: 'ER %',
      sortLikes: 'Лайки',
      sortRevenue: 'Доход',
      colVideo: 'Видео',
      colViews: 'Просмотры',
      colLikes: 'Лайки',
      colComments: 'Комм.',
      colShares: 'Репосты',
      colEngagement: 'ER %',
      colRevenue: 'Доход',
      emptyTitle: 'Нет видео для анализа',
      emptyDesc: 'Загрузите первое видео, чтобы отслеживать личную статистику, или выберите «Вся платформа».',
      uploadFirstBtn: 'Загрузить видео',
      openMonetization: 'Монетизация',
      openAnalytics: 'Аналитика',
    },
  },
  en: {
    nav: {
      feed: 'Feed',
      analytics: 'Analytics',
      upload: 'Upload Video',
      drive: 'Drive',
      monetization: 'Monetization',
      account: 'Account & Keys',
      architecture: 'Architecture',
    },
    navShort: {
      feed: 'Feed',
      analytics: 'Stats',
      drive: 'Drive',
      monetization: 'Monetize',
      account: 'Profile',
    },
    topics: {
      all: 'All',
      architecture: 'Architecture',
      craft: 'Craft',
      nature: 'Nature',
      culinary: 'Culinary',
      design: 'Design',
    },
    feed: {
      views: 'views',
      likes: 'Like',
      comments: 'Comments',
      shares: 'Share',
      mostReplayed: 'Most Replayed',
      peakSegment: 'Peak segment',
      antiFatigueActive: 'Anti-fatigue feed',
      refreshCycle: 'Fresh cycle',
      viewCounted: '1 verified view recorded',
      viewDeduped: 'Repeat view deduplicated',
      signInToLike: 'Sign in with Google / Gmail to like videos',
      inspectMedia: 'Media Report',
      scenes: 'Scenes',
      codec: 'Codec',
      resolution: 'Resolution',
      loudness: 'Loudness',
      nextVideo: 'Next video',
      prevVideo: 'Previous video',
      emptyFeed: 'No unseen videos left in this topic',
    },
    upload: {
      title: 'Upload Video',
      subtitle: 'Pick a vertical clip from your phone gallery, device storage, or browser and publish to GIO.S.',
      pickVideo: 'Choose video from gallery or files',
      pickHint: 'MP4, MOV, WebM · up to 120 MB (9:16 recommended)',
      changeVideo: 'Choose another video',
      videoTitle: 'Video Title',
      videoTitlePlaceholder: 'e.g. Morning Light Study — Marble Hall',
      caption: 'Description / Caption',
      captionPlaceholder: 'Write a short note about this video...',
      hashtags: 'Hashtags (#)',
      hashtagsPlaceholder: '#minimal #architecture #cinema',
      topic: 'Category / Topic',
      language: 'Recommendation Language',
      submitBtn: 'Upload & Publish to Feed',
      uploading: 'Uploading...',
      processing: 'Publishing to feed...',
      uploadSuccess: 'Video uploaded and published to the GIO.S feed',
      signInRequired: 'Sign in with your Google Account / Gmail first to upload videos.',
      fileTooLarge: 'Video file size must be 120 MB or smaller.',
      invalidFile: 'Please select a valid video file (.mp4, .mov, .webm).',
      durationLabel: 'Duration',
      recommendationNote: 'Category, language, and hashtags feed directly into GIO.S feed recommendations.',
    },
    monetization: {
      studioTitle: 'Monetization Studio',
      studioSubtitle: 'YouTube Studio style views, estimated earnings, N-video feed pacing, and AdSense / Monetag plugins.',
      adBadge: 'Ad',
      totalViews: 'Total Views',
      estimatedRevenue: 'Estimated Revenue',
      rpmLabel: 'Average RPM',
      adImpressionsCtr: 'Impressions & CTR',
      eligibilityTitle: 'Monetization Eligibility & Status',
      eligibilityAccount: 'Google Account / Gmail verified',
      eligibilityVideos: 'At least 1 video published',
      eligibilityAntiAbuse: 'Honest 1-view / 1-like guard active',
      eligibilityNetwork: 'Ad network or plugin connected',
      statusActive: 'Monetization Active',
      statusPending: 'Setup Pending',
      videosTableTitle: 'Per-Video Views & Earnings',
      myVideosTab: 'My Videos',
      allVideosTab: 'All Videos',
      noMyVideos: 'You have not uploaded any videos yet. Tap "+" below to publish your first video.',
      colVideo: 'Video',
      colViews: 'Views',
      colLikes: 'Likes',
      colImpressions: 'Ad Impr.',
      colRevenue: 'Revenue',
      colStatus: 'Status',
      eligibleBadge: 'Active',
      reviewBadge: 'Ready',
      pacingTitle: 'Feed & In-Video Ad Pacing',
      pacingSubtitle: 'Configure how many videos play before an ad slot appears in the feed and inside videos.',
      enableAdsToggle: 'Enable monetization ads',
      feedIntervalLabel: 'Feed ad interval (every N videos)',
      everyNShort: 'Every {n} videos',
      everyNDetail: 'An ad slot appears after every {n} videos in the feed',
      inVideoToggle: 'In-video ad slot (Mid-roll)',
      inVideoModeLabel: 'In-video display mode',
      softCard: 'Soft Bottom Card',
      pauseOverlay: '3s Pause Overlay',
      rpmInputLabel: 'Estimated RPM ($ / 1K views)',
      saveSettingsBtn: 'Save Settings',
      savedToast: 'Monetization settings saved',
      signInToSave: 'Sign in with Google Account / Gmail to save settings',
      pluginsTitle: 'Ad Networks & Plugins',
      pluginsSubtitle: 'Connect Google AdSense, Monetag, or custom ad scripts inside a layout-isolated container.',
      adsenseTitle: 'Google AdSense',
      adsenseClientId: 'Publisher ID (ca-pub-...)',
      adsenseFeedSlot: 'Feed Slot ID',
      adsenseVideoSlot: 'In-Video Slot ID',
      adsenseSnippetHint: 'Enter your AdSense ca-pub ID and Slot ID or paste your tag below to auto-extract.',
      monetagTitle: 'Monetag',
      monetagZoneId: 'Zone ID',
      monetagFormat: 'Ad Format',
      monetagScriptUrl: 'Monetag Script URL (https://...)',
      customPluginTitle: 'Custom Network / Ad Plugin',
      pluginName: 'Network / Plugin Name',
      pluginScriptUrl: 'HTTPS Script URL',
      pluginCodeLabel: 'Ad Script or Plugin HTML Code',
      pluginCodePlaceholder: '<script async src="https://..." data-zone="123456"></script>',
      parseSnippetBtn: 'Extract from Code',
      snippetParsedToast: 'Ad code parameters extracted successfully',
      fallbackTitleLabel: 'Fallback Ad Headline',
      fallbackCtaLabel: 'Button Label',
      fallbackUrlLabel: 'Target URL',
      sandboxNote: 'External ad scripts execute in a layout-locked sandbox container so feed scrolling stays smooth.',
      feedSlotDesc: 'This slot monetizes automatically via your connected AdSense, Monetag, or custom ad plugin.',
      feedSlotFooter: 'GIO.S Monetization Slot · 9:16 Layout-Safe Container',
      configureNetworksBtn: 'Connect Ad Network',
      inVideoSoftNotice: 'Connected ad plugin',
      inVideoPauseNotice: 'GIO.S Monetization Break',
      resumeIn: 'Resuming in:',
      resumeNow: 'Resume now',
      learnMore: 'Learn more',
    },
    comments: {
      title: 'Comments',
      placeholder: 'Write a comment...',
      send: 'Post',
      signInPrompt: 'Sign in with Google Account / Gmail to post a comment.',
      empty: 'No comments yet. Start the conversation.',
    },
    share: {
      title: 'Share Video',
      copyLink: 'Copy Link',
      copied: 'Link copied',
      nativeShare: 'Share via Device',
      telegram: 'Telegram',
      whatsapp: 'WhatsApp',
    },
    account: {
      title: 'Profile, Username & API Keys',
      subtitle: 'Google Account / Gmail sign-in linked to your immutable GIO.S ID and editable UNIQUE username.',
      loginTab: 'Sign in with Google',
      signOut: 'Sign Out',
      immutableId: 'Immutable GIO.S ID',
      mutableUsername: 'Mutable UNIQUE Username',
      saveUsername: 'Update',
      usernameAvailable: 'Username available',
      usernameTaken: 'Username already taken',
      usernameInvalid: '3–24 chars (a-z, 0-9, _ or .)',
      usernameUpdated: 'Username updated successfully',
      renameHistory: 'Rename History',
      apiKeysTitle: 'Developer API Keys',
      apiKeysDesc: 'Scoped tokens separated between Open Source Core and Commercial Ads tiers.',
      keyNamePlaceholder: 'e.g. Android WebView Client',
      createKeyBtn: 'Generate Key',
      copyKeyOnce: 'Shown once only — copy this secret key now:',
      revoke: 'Revoke',
      revoked: 'Revoked',
      openSourceTier: 'Open Source',
      commercialTier: 'Commercial',
      noKeys: 'No API keys created yet.',
      openArchitecture: 'Server Architecture & Blueprints',
    },
    arch: {
      title: 'Server Architecture & Blueprints',
      subtitle: 'EC2 Ubuntu, Caddy SSL, PostgreSQL 18, Redis, Go API, and Python FastAPI + video_inspect.py.',
      copyCode: 'Copy',
      copiedCode: 'Copied',
      editionLabel: 'Modular Separation',
      openSourceDesc: 'Open SDK: Vertical player, Auth, Username, and Honest engagement.',
      commercialDesc: 'Commercial Layer: Sponsor cards, Mid-roll pacing, and Commercial API keys.',
    },
    common: {
      lightMarble: 'White Marble',
      darkObsidian: 'Obsidian',
      close: 'Close',
      loading: 'Loading...',
    },
    google: {
      googleLinkedTitle: 'Google Account / Gmail Sign-In',
      googleLinkedDesc: 'Sign in or create your GIO.S account in one tap with Google / Gmail.',
      connectedAs: 'Signed in Gmail',
      signOutGoogle: 'Sign out Google',
      refresh: 'Refresh',
      cancelBtn: 'Cancel',
      confirmBtn: 'Confirm',
    },
    firebase: {
      bookmarkSave: 'Save',
      bookmarkSaved: 'Saved',
      bookmarkSignIn: 'Sign in with Google to save bookmarks to Firestore',
      savedVideosTitle: 'Saved Bookmarks (Firestore)',
      savedVideosEmpty: 'No saved bookmarks yet.',
      cloudNotesTitle: 'Sponsor Outreach Notes (Firestore)',
      cloudNotesDesc: 'Private campaign notes synced across devices with your Google account.',
      notePlaceholder: 'Add a note about outreach or deadlines...',
      addNoteBtn: 'Save Note',
      noteSignInPrompt: 'Sign in with Google to sync Sponsor notes in Firestore.',
      noNotes: 'No notes saved yet.',
      archiveNote: 'Archive',
    },
    drive: {
      title: 'Google Drive Media & Sponsor Assets',
      subtitle: 'Browse, upload, and organize creator videos and sponsor briefs in Google Drive.',
      connectPrompt: 'Connect your Google account to browse, upload, and manage files in Google Drive.',
      filterAll: 'All Files',
      filterVideos: 'Videos',
      filterFolders: 'Folders',
      filterStarred: 'Starred',
      searchPlaceholder: 'Search Google Drive files...',
      uploadFile: 'Upload File',
      newFolder: 'New Folder',
      exportSponsorKit: 'Save Sponsor Brief',
      folderNamePlaceholder: 'Folder name (e.g. GIO.S Media)',
      emptyFiles: 'No matching Drive files found.',
      openInDrive: 'Open in Drive',
      rename: 'Rename',
      renamePlaceholder: 'New file name...',
      star: 'Star',
      unstar: 'Unstar',
      trash: 'Move to Trash',
      confirmTitle: 'Confirm Google Drive Action',
      confirmUploadDesc: 'Are you sure you want to upload this file to your Google Drive?',
      confirmFolderDesc: 'Are you sure you want to create a new folder in your Google Drive?',
      confirmRenameDesc: 'Confirm renaming this Google Drive file?',
      confirmStarDesc: 'Confirm updating the starred status on this Google Drive file?',
      confirmTrashDesc: 'Are you sure you want to move this file to Google Drive Trash?',
      confirmBriefDesc: 'Save the active Sponsor campaign brief as a document in your Google Drive?',
      uploadedSuccess: 'File uploaded to Google Drive',
      folderCreated: 'Folder created in Google Drive',
      renamedSuccess: 'File renamed in Google Drive',
      updatedSuccess: 'Drive file updated',
      trashedSuccess: 'File moved to Google Drive Trash',
    },
    analytics: {
      title: 'Analytics & Growth',
      subtitle: 'Honest views, audience engagement rate, replay retention curve, and revenue momentum.',
      scopeAll: 'All Platform',
      scopeMine: 'My Videos',
      range7d: '7D',
      range30d: '30D',
      rangeAll: 'All Time',
      exportCsv: 'Export CSV',
      exportedCsv: 'Analytics CSV exported',
      kpiViews: 'Total Views',
      kpiEngagementRate: 'Engagement Rate',
      kpiInteractions: 'Interactions (Likes/Comments/Shares)',
      kpiRevenue: 'Estimated Revenue',
      kpiVideosCount: 'videos',
      kpiAvgDuration: 'Avg. duration',
      trendTitle: 'Daily Growth Trajectory',
      trendSubtitle: 'Hover or tap any point to inspect exact daily metrics.',
      metricViews: 'Views',
      metricInteractions: 'Interactions',
      metricRevenue: 'Revenue ($)',
      topicBreakdownTitle: 'Topic Distribution',
      languageReachTitle: 'Language Reach',
      retentionTitle: 'Audience Replay & Retention Curve',
      retentionPeak: 'Peak attention',
      retentionSubtitle: 'Averaged replay intensity from 0% to 100% across active videos.',
      leaderboardTitle: 'Top Performing Videos',
      searchPlaceholder: 'Search video title or @author...',
      sortViews: 'Views',
      sortEngagement: 'ER %',
      sortLikes: 'Likes',
      sortRevenue: 'Revenue',
      colVideo: 'Video',
      colViews: 'Views',
      colLikes: 'Likes',
      colComments: 'Comments',
      colShares: 'Shares',
      colEngagement: 'ER %',
      colRevenue: 'Revenue',
      emptyTitle: 'No videos in this analytics view',
      emptyDesc: 'Upload your first vertical video to track personal growth, or switch to All Platform.',
      uploadFirstBtn: 'Upload Video',
      openMonetization: 'Monetization',
      openAnalytics: 'Analytics',
    },
  },
};
