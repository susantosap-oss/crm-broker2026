/**
 * CRM Broker Properti
 * Server Entry Point — v2.0
 * ============================================
 * Roles: superadmin | principal | business_manager | admin | agen
 */

require('dotenv').config({ path: require('path').join(__dirname, '.env') });

// Baileys internal timeouts fire AFTER our race-timeout, causing orphaned rejections.
// Suppress them to prevent Node.js from crashing the container.
process.on('unhandledRejection', (reason) => {
  if (reason?.isBoom && reason?.output?.statusCode === 408) return; // Baileys Timed Out
  console.error('[UnhandledRejection]', reason?.message || reason);
});

const express = require('express');
const cors        = require('cors');
const helmet      = require('helmet');
const morgan      = require('morgan');
const compression = require('compression');
const rateLimit   = require('express-rate-limit');
const path    = require('path');
const fs      = require('fs');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Version Injection ───────────────────────────────────────
// Satu sumber kebenaran: APP_VERSION di .env
// sw.js dan index.html pakai placeholder __APP_VERSION__ → diganti saat startup
const APP_VERSION = process.env.APP_VERSION || '1.0.0';
const _frontendDir = path.join(__dirname, '../frontend');

function _injectVersion(raw) {
  return raw.replace(/__APP_VERSION__/g, APP_VERSION);
}

const _swJsContent     = _injectVersion(fs.readFileSync(path.join(_frontendDir, 'sw.js'), 'utf8'));
const _indexHtmlContent = _injectVersion(fs.readFileSync(path.join(_frontendDir, 'index.html'), 'utf8'));

console.log(`[Server] APP_VERSION = ${APP_VERSION}`);

// Cloud Run / Cloudflare proxy — trust 1 hop supaya rate-limit dapat IP asli
app.set('trust proxy', 1);

// ── Middleware ─────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());

// General rate limit: 200 req/menit per IP
const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Terlalu banyak request, coba lagi dalam 1 menit' }
});
app.use('/api/', generalLimiter);
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
    ? [process.env.APP_URL, process.env.WEBSITE_URL]
    : '*',
  credentials: true
}));
app.use(morgan('dev'));
app.use(express.json({
  limit: '10mb',
  verify: (req, _res, buf) => { req.rawBody = buf; },  // untuk verifikasi signature Meta webhook
}));
app.use(express.urlencoded({ extended: true }));

// ── Static Files ───────────────────────────────────────────
// JS & HTML: no-cache agar browser selalu fetch terbaru saat query string berubah
// Assets (gambar, icon): 7 hari cache aman karena nama file tidak berubah
app.use('/js', express.static(path.join(__dirname, '../frontend/js'), {
  setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache, must-revalidate'),
}));
app.get('/sw.js', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  res.setHeader('Content-Type', 'application/javascript');
  res.send(_swJsContent);
});
// Serve index.html yang sudah di-inject versi — HARUS sebelum express.static
// agar tidak di-bypass oleh static middleware
const _serveIndex = (req, res) => {
  res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  res.setHeader('Content-Type', 'text/html');
  res.send(_indexHtmlContent);
};
app.get('/', _serveIndex);
app.get('/index.html', _serveIndex);
// Halaman publik buku tamu (tidak perlu auth, serve langsung dari frontend/)
app.get('/guest-book', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  res.setHeader('Content-Type', 'text/html');
  res.sendFile(path.join(_frontendDir, 'guest-book.html'));
});

app.use(express.static(path.join(__dirname, '../frontend'), {
  index: false, // Jangan auto-serve index.html — sudah dihandle di atas
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
    }
  },
}));

// ── Internal API Routes ────────────────────────────────────
app.use('/api/v1/auth',          require('./routes/auth.routes'));
app.use('/api/v1/listings',      require('./routes/listings.routes'));
app.use('/api/v1/favourites',    require('./routes/favourites.routes'));
app.use('/api/v1/leads',         require('./routes/leads.routes'));
app.use('/api/v1/agents',        require('./routes/agents.routes'));
app.use('/api/v1/teams',         require('./routes/teams.routes'));
app.use('/api/v1/notifications', require('./routes/notifications.routes'));
app.use('/api/v1/whatsapp',      require('./routes/whatsapp.routes'));
app.use('/api/v1/media',         require('./routes/media.routes'));
app.use('/api/v1/dashboard',     require('./routes/dashboard.routes'));
app.use('/api/v1/captions',      require('./routes/captions.routes'));
app.use('/api/v1/tasks',         require('./routes/tasks.routes'));
app.use('/api/v1/komisi',        require('./routes/komisi.routes'));
app.use('/api/v1/projects',  require('./routes/projects.routes'));
app.use('/api/v1/laporan',       require('./routes/laporan.routes'));
app.use('/api/v1/share-log',     require('./routes/share-log.routes'));
app.use('/api/v1/listing-agents', require('./routes/listing_agents.routes'));
app.use('/api/v1/aktivitas',      require('./routes/aktivitas.routes'));
app.use('/api/v1/push',           require('./routes/push.routes'));
// ★ Fitur 2 — PA (OpenClaw) + ViGen (Video Engine)
// PA routes: /api/v1/pa/*  |  ViGen routes: /api/v1/pa/vigen/*
app.use('/api/v1/pa',             require('./routes/pa.routes'));
// ★ Fitur 3 — Legal Dokumen + Status Sewa
app.use('/api/v1/legal',          require('./routes/legal.routes'));
app.use('/api/v1/rental',         require('./routes/rental.routes'));
// ★ Fitur 4 — Buku Kontak WA (AES-256-GCM encrypted)
app.use('/api/v1/wa-contacts',    require('./routes/wa-contacts.routes'));
// ★ SEO — Bulk Title Generator
app.use('/api/v1/seo',            require('./routes/seo.routes'));
// ★ AI Script — Voice Over Generator (Groq)
app.use('/api/v1/ai-script',      require('./routes/ai-script.routes'));
// ★ Voice — TTS (Google Cloud TTS) + Voice Enhancement (FFmpeg)
app.use('/api/v1/voice',          require('./routes/voice.routes'));
// ★ Excel Export
app.use('/api/v1/export',         require('./routes/export.routes'));
// ★ Payment Stages
app.use('/api/v1/payment',        require('./routes/payment.routes'));
// ★ Canvasing
app.use('/api/v1/canvasing',      require('./routes/canvasing.routes'));
// ★ Fitur Asset — Properti Lelang / Eksekusi
app.use('/api/v1/assets',         require('./routes/assets.routes'));
// ★ Knowledge Center — Dokumen Template
app.use('/api/v1/knowledge',      require('./routes/knowledge.routes'));
// ★ Property Search Engine (Phase 1: Structured Search)
app.use('/api/v1/search',         require('./routes/search.routes'));
// ★ WAG Autopost — Auto-share ke WhatsApp Group Internal
app.use('/api/v1/wag',            require('./routes/wag-autopost.routes'));
// ★ RPL — Portofolio Bukti KKNI VI untuk pengajuan RPL
app.use('/api/v1/rpl',            require('./routes/rpl.routes'));
// ★ Materi Training — PDF dari Google Drive
app.use('/api/v1/training',       require('./routes/training.routes'));
// ★ ELITE Partner System
app.use('/api/v1/elite',              require('./routes/elite.routes'));
app.use('/api/v1/elite-transactions', require('./routes/elite-transactions.routes'));
// ★ Form E-1 — Permohonan Migrasi Tim ELITE (public, no auth)
app.use('/api/v1/form-e1',            require('./routes/form-e1.routes'));
// ★ ELITE Qualification Test — submit & baca hasil EQT
app.use('/api/v1/elite-quiz',         require('./routes/elite-quiz.routes'));
// ★ Kontrak ELITE — Surat Perjanjian ELITE Program (public, no auth)
app.use('/api/v1/elite-kontrak',      require('./routes/elite-kontrak.routes'));
app.use('/api/v1/camera-roll',        require('./routes/camera-roll.routes'));
app.use('/api/v1/email-targets',      require('./routes/email-targets.routes'));
app.use('/api/v1/email-penawaran',    require('./routes/email-penawaran.routes'));
app.use('/api/v1/berita',            require('./routes/berita.routes'));
// ★ Buyer Request Matching — database + webhook infrastruktur
app.use('/api/v1/buyer-requests',    require('./routes/buyer-requests.routes'));
// ★ Caption Sosmed — Generate caption AIDA manual untuk akun kantor
app.use('/api/v1/sosmed-caption',    require('./routes/sosmed-caption.routes'));
// ★ CMA — Comparative Market Analysis (LSP portofolio)
app.use('/api/v1/cma',               require('./routes/cma.routes'));
// ★ Market Comps — Data harga pembanding manual dari portal properti
app.use('/api/v1/market-comps',      require('./routes/market-comps.routes'));
// ★ Listing Agreement — Perjanjian Jasa Pemasaran + Lembar Inspeksi (LSP Dok 1)
app.use('/api/v1/listing-agreement', require('./routes/listing-agreement.routes'));
// ★ Open House / Showing events (LSP Dok 3)
app.use('/api/v1/open-house',  require('./routes/open-house.routes'));
// ★ Guest Book — public form + list (LSP Dok 3)
app.use('/api/v1/guest-book',  require('./routes/guest-book.routes'));
// ★ Marketing Report — aggregate aktivitas pemasaran per listing (LSP Dok 4)
app.use('/api/v1/marketing-report', require('./routes/marketing-report.routes'));
// ★ LSP Portfolio — cek kelengkapan 6 dokumen + Dok 6 CRM leads
app.use('/api/v1/lsp-portfolio',    require('./routes/lsp-portfolio.routes'));
// ★ Admin: manual trigger cron jobs (superadmin only)
app.post('/api/v1/admin/trigger-rental-reminder', require('./middleware/auth.middleware').authMiddleware, async (req, res) => {
  if (req.user.role !== 'superadmin') return res.status(403).json({ success: false, message: 'Forbidden' });
  try {
    const { checkRentalReminders } = require('./services/cron.service');
    await checkRentalReminders();
    res.json({ success: true, message: 'Rental reminder check selesai' });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ★ Admin: backfill SHARE_LOG dari PA_JOBS historis (superadmin only, one-time)
app.post('/api/v1/admin/backfill-share-log', require('./middleware/auth.middleware').authMiddleware, async (req, res) => {
  if (!['superadmin', 'principal'].includes(req.user.role)) return res.status(403).json({ success: false, message: 'Forbidden' });
  try {
    const sheetsService = require('./services/sheets.service');
    const { SHEETS, COLUMNS } = require('./config/sheets.config');
    const { v4: uuidv4 } = require('uuid');

    const platformMap = { ig_reels: 'instagram', ig_story: 'instagram', fb_post: 'facebook', threads_post: 'threads' };
    const socialTypes = new Set(Object.keys(platformMap));

    const [paRows, shareRows] = await Promise.all([
      sheetsService.getRows(SHEETS.PA_JOBS),
      sheetsService.getRange(SHEETS.SHARE_LOG).catch(() => null),
    ]);

    // Fingerprint existing SHARE_LOG: "AgenID|KontenID|platform|YYYY-MM-DD"
    const sCols = COLUMNS.SHARE_LOG;
    const existing = new Set(
      (shareRows?.slice(1) || []).map(r => {
        const o = sCols.reduce((acc, c, i) => { acc[c] = r[i] || ''; return acc; }, {});
        const day = (o.Timestamp || '').slice(0, 10);
        return `${o.Agen_ID}|${o.Konten_ID}|${o.Platform}|${day}`;
      })
    );

    const paCols = COLUMNS.PA_JOBS;
    const toPA   = (row) => paCols.reduce((o, c, i) => { o[c] = row[i] || ''; return o; }, {});

    const toAdd = paRows
      .map(toPA)
      .filter(j => socialTypes.has(j.Type) && j.Status === 'completed' && j.Listing_ID && j.Agen_ID);

    let added = 0;
    for (const job of toAdd) {
      const platform = platformMap[job.Type];
      const day      = (job.Finished_At || job.Created_At || '').slice(0, 10);
      const key      = `${job.Agen_ID}|${job.Listing_ID}|${platform}|${day}`;
      if (existing.has(key)) continue;

      const ts  = job.Finished_At || job.Created_At || new Date().toISOString();
      const row = sCols.map(col => {
        if (col === 'ID')          return uuidv4();
        if (col === 'Timestamp')   return ts;
        if (col === 'Agen_ID')     return job.Agen_ID;
        if (col === 'Agen_Nama')   return job.Agen_Nama || '';
        if (col === 'Tipe_Konten') return 'listing';
        if (col === 'Konten_ID')   return job.Listing_ID;
        if (col === 'Konten_Nama') return job.Listing_Title || '';
        if (col === 'Platform')    return platform;
        return '';
      });
      await sheetsService.appendRow(SHEETS.SHARE_LOG, row);
      existing.add(key);
      added++;
    }

    res.json({ success: true, message: `Backfill selesai: ${added} entri ditambahkan dari ${toAdd.length} PA jobs.`, added, total_pa_jobs: toAdd.length });
  } catch (e) {
    console.error('[backfill-share-log]', e.message);
    res.status(500).json({ success: false, message: e.message });
  }
});

// ★ Cloud Scheduler endpoints — dipanggil GCP Cloud Scheduler, bukan user
const schedulerAuth = require('./middleware/scheduler.middleware');

app.post('/api/v1/scheduler/check-jadwal-harian', schedulerAuth, async (req, res) => {
  try {
    const { checkJadwalHarian } = require('./services/cron.service');
    await checkJadwalHarian();
    res.json({ success: true, message: 'Jadwal harian check selesai' });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/v1/scheduler/check-rental-reminders', schedulerAuth, async (req, res) => {
  try {
    const { checkRentalReminders } = require('./services/cron.service');
    await checkRentalReminders();
    res.json({ success: true, message: 'Rental reminder check selesai' });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/v1/scheduler/poll-vigen', schedulerAuth, async (req, res) => {
  try {
    const vigenService = require('./services/vigen.service');
    await vigenService.pollPendingJobs();
    res.json({ success: true, message: 'ViGen poll selesai' });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/v1/scheduler/wag-autopost', schedulerAuth, async (req, res) => {
  try {
    const wagService = require('./services/wag-autopost.service');
    // Scheduler boleh tunggu reconnect hingga 25 detik sebelum kirim
    // listing → internal only (default), aset → tanpa filter kategori
    const result = await wagService.autoPost(req.body?.type, 25_000, false, req.body?.kategori ?? null);
    res.json({ success: true, message: 'WAG autopost selesai', result });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/v1/scheduler/wag-autopost-external', schedulerAuth, async (req, res) => {
  try {
    const wagService = require('./services/wag-autopost.service');
    // Khusus listing external — jam 12:00 + 19:00 WIB
    const result = await wagService.autoPost('listing', 25_000, false, 'external');
    res.json({ success: true, message: 'WAG autopost external selesai', result });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// WA Blast Berita/News — Senin & Sabtu 10:00 WIB (03:00 UTC)
// Cron GCP: 0 3 * * 1,6
app.post('/api/v1/scheduler/wag-berita', schedulerAuth, async (req, res) => {
  try {
    const wagService = require('./services/wag-autopost.service');
    const result = await wagService.autoPost('news', 25_000, false, null);
    res.json({ success: true, message: 'WAG blast berita selesai', result });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/v1/scheduler/elite-check', schedulerAuth, async (req, res) => {
  try {
    const eliteSvc = require('./services/elite.service');
    const results = await eliteSvc.runEliteCheck();
    // EQT: notif WA "Q Test aktif kembali" untuk agen yang masa tunggu 14 harinya selesai
    const retake = await require('./services/elite-quiz.service').runRetakeNotif()
      .catch(e => [{ action: 'retake_notif_error', error: e.message }]);
    res.json({ success: true, message: 'Elite check selesai', results, retake });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/v1/scheduler/elite-kinerja', schedulerAuth, async (req, res) => {
  try {
    const eliteSvc = require('./services/elite.service');
    const results = await eliteSvc.runEliteKinerja();
    res.json({ success: true, message: 'Elite kinerja check selesai', results });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.post('/api/v1/scheduler/sync-zkomisi-elite', schedulerAuth, async (req, res) => {
  try {
    const eliteSvc = require('./services/elite.service');
    const results = await eliteSvc.syncZKomisiElite();
    res.json({ success: true, message: 'Sync ZKomisi → ELITE_TRANSACTIONS selesai', results });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Threads token auto-refresh — tiap hari 02:00 WIB, hanya refresh token yang sudah > 30 hari
// Cron GCP: 0 19 * * *  (UTC = 02:00 WIB)
app.post('/api/v1/scheduler/refresh-threads-tokens', schedulerAuth, async (req, res) => {
  try {
    const paSvc  = require('./services/pa.service');
    const results = await paSvc.refreshAllThreadsTokens();
    const refreshed = results.filter(r => r.action === 'refreshed').length;
    const errors    = results.filter(r => r.action === 'error').length;
    res.json({ success: true, message: `Threads token refresh selesai: ${refreshed} refreshed, ${errors} error`, results });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ★ Fitur 2 — Meta/Zapier Webhook + Config API
// Semua rute webhook (meta, zapier, config) dihandle satu router
const webhookRouter = require('./routes/meta-webhook.routes');
app.use('/api/v1/webhook',        webhookRouter);

// Config endpoints
app.get('/api/v1/config/cloudinary', (req, res) => {
  res.json({
    success: true,
    cloudName:    process.env.CLOUDINARY_CLOUD_NAME,
    uploadPreset: process.env.CLOUDINARY_UPLOAD_PRESET || 'crm_unsigned',
  });
});

// ── PUBLIC API ─────────────────────────────────────────────
const publicApiLimiter = require('express-rate-limit')({
  windowMs: 60 * 1000, max: 60,
  message: { success: false, message: 'Too many requests.' },
  standardHeaders: true, legacyHeaders: false,
  keyGenerator: (req) => req.headers['x-forwarded-for']?.split(',')[0] || req.ip,
});
app.use('/public/api/v1', publicApiLimiter);
app.use('/public/api/v1', require('./routes/public.routes'));

// ── Health Check ───────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'OK', app: process.env.APP_NAME, timestamp: new Date().toISOString(), version: APP_VERSION });
});

// ── Version Check (unauthenticated, ringan untuk polling PWA) ──
app.get('/api/version', (req, res) => {
  res.json({ version: APP_VERSION });
});

// ── Global Error Handler ───────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.stack);
  if (req.path.startsWith('/api/') || req.path.startsWith('/public/')) {
    return res.status(err.status || 500).json({
      success: false, message: err.message || 'Internal Server Error',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
  }
  next(err);
});

// ── SPA Fallback ───────────────────────────────────────────
app.use('/p', require('./routes/shortlink.routes'));

app.get('*', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  res.setHeader('Content-Type', 'text/html');
  res.send(_indexHtmlContent);
});

// ── Auto-migrate: ensure new sheet headers exist ──────────
async function migrateHeaders() {
  const sheetsService = require('./services/sheets.service');
  const { SHEETS, COLUMNS } = require('./config/sheets.config');

  const sheetsToMigrate = [
    { sheet: SHEETS.LEADS,          cols: COLUMNS.LEADS },
    { sheet: SHEETS.LISTING,        cols: COLUMNS.LISTING },
    { sheet: SHEETS.AGENTS,         cols: COLUMNS.AGENTS },
    { sheet: SHEETS.RENTAL_STATUS,  cols: COLUMNS.RENTAL_STATUS },
    { sheet: SHEETS.VIGEN_JOBS,     cols: COLUMNS.VIGEN_JOBS },
    { sheet: SHEETS.CAMERA_ROLL,    cols: COLUMNS.CAMERA_ROLL },
    { sheet: SHEETS.ELITE_QUIZ_RESULTS, cols: COLUMNS.ELITE_QUIZ_RESULTS },
    { sheet: SHEETS.PA_CREDENTIALS, cols: COLUMNS.PA_CREDENTIALS },
  ];

  // PROJECTS: enforce exact header (bukan append-only) agar tidak ada kolom duplikat
  try {
    const projRows = await sheetsService.getRange(SHEETS.PROJECTS);
    if (projRows?.[0]) {
      const existing = projRows[0];
      const exactLen = COLUMNS.PROJECTS.length;
      const mismatch = existing.length !== exactLen ||
        COLUMNS.PROJECTS.some((col, i) => existing[i] !== col);
      if (mismatch) {
        // Tulis exact header; jika header lama lebih panjang, isi sisa dengan '' untuk hapus kolom ekstra
        const writeHeader = existing.length > exactLen
          ? [...COLUMNS.PROJECTS, ...new Array(existing.length - exactLen).fill('')]
          : [...COLUMNS.PROJECTS];
        await sheetsService.updateRow(SHEETS.PROJECTS, 1, writeHeader);
        console.log(`✅ [Migrate] PROJECTS header corrected (was ${existing.length} cols → ${exactLen} cols)`);
      }
    }
  } catch (e) {
    console.warn('[Migrate] PROJECTS skipped:', e.message);
  }

  // PAYMENT_STAGES: schema redesign — force replace header row (no production data yet)
  try {
    await sheetsService.updateRow(SHEETS.PAYMENT_STAGES, 1, COLUMNS.PAYMENT_STAGES);
    console.log('✅ [Migrate] PAYMENT_STAGES headers force-updated');
  } catch (e) {
    console.warn('[Migrate] PAYMENT_STAGES force update skipped:', e.message);
  }

  for (const { sheet, cols } of sheetsToMigrate) {
    try {
      const rows = await sheetsService.getRange(sheet);
      if (!rows?.[0]) continue;
      const existing = rows[0];
      let updated = false;
      const newHeaders = [...existing];
      cols.forEach(col => {
        if (!existing.includes(col)) {
          newHeaders.push(col);
          updated = true;
          console.log(`📊 [Migrate] ${sheet}: +${col}`);
        }
      });
      if (updated) {
        await sheetsService.updateRow(sheet, 1, newHeaders);
        console.log(`✅ [Migrate] ${sheet} headers updated`);
      }
    } catch (e) {
      console.warn(`[Migrate] ${sheet} skipped:`, e.message);
    }
  }

  // Ensure new sheets exist (buat tab + headers jika belum ada)
  for (const { sheet, cols } of [
    { sheet: SHEETS.TEAMS,            cols: COLUMNS.TEAMS },
    { sheet: SHEETS.NOTIFICATIONS,    cols: COLUMNS.NOTIFICATIONS },
    { sheet: SHEETS.KOMISI_REQUEST,   cols: COLUMNS.KOMISI_REQUEST },
    { sheet: SHEETS.LAPORAN_HARIAN,   cols: COLUMNS.LAPORAN_HARIAN },
    { sheet: SHEETS.PROJECTS,         cols: COLUMNS.PROJECTS },
    { sheet: SHEETS.PROJECT_REFS,     cols: COLUMNS.PROJECT_REFS },
    { sheet: SHEETS.LISTING_AGENTS,   cols: COLUMNS.LISTING_AGENTS },
    { sheet: SHEETS.AKTIVITAS_HARIAN, cols: COLUMNS.AKTIVITAS_HARIAN },
    // ★ Fitur 2 — PA + ViGen + Meta Ads + Webhook Config
    { sheet: SHEETS.PA_CREDENTIALS,   cols: COLUMNS.PA_CREDENTIALS },
    { sheet: SHEETS.PA_JOBS,          cols: COLUMNS.PA_JOBS },
    { sheet: SHEETS.META_ADS_LOG,     cols: COLUMNS.META_ADS_LOG },
    { sheet: SHEETS.VIGEN_JOBS,       cols: COLUMNS.VIGEN_JOBS },
    { sheet: SHEETS.WEBHOOK_CONFIG,      cols: COLUMNS.WEBHOOK_CONFIG },
    { sheet: SHEETS.PUSH_SUBSCRIPTIONS, cols: COLUMNS.PUSH_SUBSCRIPTIONS },
    // ★ Fitur 5 — Laporan Transaksi
    { sheet: SHEETS.LEGAL_DOCS,      cols: COLUMNS.LEGAL_DOCS },
    { sheet: SHEETS.PAYMENT_STAGES,  cols: COLUMNS.PAYMENT_STAGES },
    // ★ Fitur 6 — Canvasing
    { sheet: SHEETS.CANVASING,       cols: COLUMNS.CANVASING },
    // ★ Fitur Asset — Properti Lelang
    { sheet: SHEETS.ASSETS,          cols: COLUMNS.ASSETS },
    { sheet: SHEETS.ASSET_EDITORS,   cols: COLUMNS.ASSET_EDITORS },
    { sheet: SHEETS.ASSET_EDIT_LOG,  cols: COLUMNS.ASSET_EDIT_LOG },
    // ★ WAG Autopost
    { sheet: SHEETS.WAG_CONFIG,      cols: COLUMNS.WAG_CONFIG },
    { sheet: SHEETS.WAG_POST_LOG,    cols: COLUMNS.WAG_POST_LOG },
    // ★ Materi Training — Product Knowledge
    { sheet: SHEETS.PRODUCT_KNOWLEDGE, cols: COLUMNS.PRODUCT_KNOWLEDGE },
    // ★ Knowledge Insight — Log konten edukasi WAG
    { sheet: SHEETS.KNOWLEDGE_LOG,     cols: COLUMNS.KNOWLEDGE_LOG },
    // ★ ELITE Partner System
    { sheet: SHEETS.ELITE_PROGRAM,      cols: COLUMNS.ELITE_PROGRAM },
    { sheet: SHEETS.ELITE_TRANSACTIONS, cols: COLUMNS.ELITE_TRANSACTIONS },
    { sheet: SHEETS.ELITE_CONTENT,      cols: COLUMNS.ELITE_CONTENT },
    // ★ Form E-1 — Permohonan Migrasi Tim ELITE
    { sheet: SHEETS.FORM_E1,            cols: COLUMNS.FORM_E1 },
    // ★ ELITE Qualification Test — hasil ujian
    { sheet: SHEETS.ELITE_QUIZ_RESULTS, cols: COLUMNS.ELITE_QUIZ_RESULTS },
    // ★ Kontrak ELITE — Surat Perjanjian ELITE Program
    { sheet: SHEETS.ELITE_KONTRAK,      cols: COLUMNS.ELITE_KONTRAK },
    // ★ CameraX — Camera Roll per-agen
    { sheet: SHEETS.CAMERA_ROLL,        cols: COLUMNS.CAMERA_ROLL },
    // ★ Email Target Manager
    { sheet: SHEETS.EMAIL_TARGETS,      cols: COLUMNS.EMAIL_TARGETS },
    { sheet: SHEETS.EMAIL_LOG,          cols: COLUMNS.EMAIL_LOG },
    // ★ News — tab sudah ada di GSheet, ensureSheet hanya tambah kolom baru jika perlu
    { sheet: SHEETS.NEWS,               cols: COLUMNS.NEWS },
    // ★ Buyer Request Matching — database permintaan properti
    { sheet: SHEETS.BUYER_REQUESTS,     cols: COLUMNS.BUYER_REQUESTS },
    // ★ LSP — CMA log
    { sheet: SHEETS.CMA_LOG,            cols: COLUMNS.CMA_LOG },
    // ★ LSP — Perjanjian Jasa Pemasaran + Inspeksi
    { sheet: SHEETS.LISTING_AGREEMENT,  cols: COLUMNS.LISTING_AGREEMENT },
    // ★ LSP — Open House / Showing + Buku Tamu
    { sheet: SHEETS.OPEN_HOUSE,    cols: COLUMNS.OPEN_HOUSE },
    { sheet: SHEETS.GUEST_BOOK,    cols: COLUMNS.GUEST_BOOK },
    // ★ CMA — Data pasar manual dari portal properti
    { sheet: SHEETS.MARKET_COMPS,  cols: COLUMNS.MARKET_COMPS },
  ]) {
    try {
      // Pastikan tab ada di spreadsheet (buat jika belum)
      await sheetsService.ensureSheet(sheet, cols);
      // Jika tab sudah ada tapi headers kosong, isi headers
      const rows = await sheetsService.getRange(sheet);
      if (!rows?.[0] || rows[0].length === 0) {
        await sheetsService.updateRow(sheet, 1, cols);
        console.log(`✅ [Migrate] ${sheet} headers created`);
      }
    } catch (e) {
      console.warn(`[Migrate] ${sheet} skipped:`, e.message);
    }
  }
}

// ── Start Server ───────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🏢 CRM Broker Properti v2.0`);
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`👥 Roles: superadmin | principal | kantor | business_manager | admin | agen`);
  console.log(`📊 Google Sheets SSoT connected\n`);

  // Jalankan migrasi di background — tidak blocking startup Cloud Run
  setTimeout(() => {
    migrateHeaders().catch(e => console.warn('[Migrate] Error:', e.message));
  }, 3000);

  // EQT auto-sync backfill — sinkronkan hasil quiz (Persen/Status) yang sudah ada
  // di ELITE_QUIZ_RESULTS ke EQT_Nilai/EQT_Verified di ELITE_PROGRAM. Idempotent,
  // aman dijalankan tiap startup/deploy (no-op kalau sudah sinkron).
  setTimeout(() => {
    require('./services/elite-quiz.service').backfillEQTSync()
      .then(synced => console.log(`[EQT] Startup backfill: ${synced.length} program disinkronkan`, synced))
      .catch(e => console.warn('[EQT] Startup backfill gagal:', e.message));
  }, 5000);

  // Load push subscriptions dari Sheets ke memory cache
  require('./services/push.service').loadSubscriptions().catch(() => {});

  // Auto-reconnect WAG bot dari GCS session (non-blocking, delay 10s biar server warm dulu)
  setTimeout(() => {
    const wagService = require('./services/wag-autopost.service');
    wagService.connect()
      .then(r => console.log('[WAG] Auto-connect:', r.status))
      .catch(e => console.log('[WAG] Auto-connect skip:', e.message));
  }, 10_000);

  // Cron jobs dan ViGen polling dipindah ke Cloud Scheduler
  // Endpoint: /api/v1/scheduler/check-jadwal-harian (19:00 WIB)
  //           /api/v1/scheduler/check-rental-reminders (08:00 WIB)
  //           /api/v1/scheduler/poll-vigen (tiap 2 menit)
});

// ── Telegram Bot Webhook Endpoint ──────────────────────────
// HARUS sebelum SPA fallback, SETELAH semua /api routes
if (process.env.TELEGRAM_BOT_TOKEN) {
  const telegramBot = require('./telegram-bot');
  if (telegramBot) {
    // Endpoint yang menerima update dari Telegram
    app.post('/api/telegram-webhook', (req, res) => {
      try {
        telegramBot.processUpdate(req.body);
        res.sendStatus(200);
      } catch(e) {
        console.error('[Webhook] processUpdate error:', e.message);
        res.sendStatus(200); // tetap 200 agar Telegram tidak retry spam
      }
    });
    console.log('🤖 Telegram Bot aktif (webhook mode) — endpoint: POST /api/telegram-webhook');
  }
}

module.exports = app;
