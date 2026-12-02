/**
 * Knowledge Routes — /api/v1/knowledge
 * ============================================
 * Endpoints (Docs):
 *   GET  /docs              → List dokumen aktif (semua role)
 *   GET  /docs/all          → List semua dokumen incl. Draft (admin+)
 *   POST /docs              → Tambah dokumen baru (admin+)
 *   PUT  /docs/:id          → Update dokumen (admin+)
 *   DELETE /docs/:id        → Nonaktifkan dokumen (admin+)
 *
 * Endpoints (Insight AI):
 *   GET  /insight/wag-groups → List grup WAG aktif
 *   POST /insight/generate   → Generate 3 pilihan konten via Groq
 *   POST /insight/send       → Kirim ke WAG + log ke sheet
 *   GET  /insight/logs       → Riwayat pengiriman
 */

const express = require('express');
const router  = express.Router();
const { authMiddleware } = require('../middleware/auth.middleware');
const kSvc    = require('../services/knowledge.service');
const iSvc    = require('../services/knowledge-insight.service');

const MANAGE_ROLES = ['superadmin', 'principal', 'kantor', 'admin'];

router.use(authMiddleware);

// ── GET /docs — semua role bisa lihat dokumen aktif
router.get('/docs', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const { docs, error } = await kSvc.getDocs({ includeAll: false });
    if (error && !docs.length) return res.status(503).json({ success: false, message: error });
    res.json({ success: true, data: docs });
  } catch(e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ── GET /docs/all — admin+ saja
router.get('/docs/all', async (req, res) => {
  if (!MANAGE_ROLES.includes(req.user?.role)) {
    return res.status(403).json({ success: false, message: 'Akses ditolak' });
  }
  try {
    const { docs, error } = await kSvc.getDocs({ includeAll: true });
    if (error && !docs.length) return res.status(503).json({ success: false, message: error });
    res.json({ success: true, data: docs });
  } catch(e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ── POST /docs — tambah dokumen baru
router.post('/docs', async (req, res) => {
  if (!MANAGE_ROLES.includes(req.user?.role)) {
    return res.status(403).json({ success: false, message: 'Akses ditolak' });
  }
  try {
    const doc = await kSvc.addDoc(req.body);
    res.status(201).json({ success: true, data: doc });
  } catch(e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

// ── PUT /docs/:id — update dokumen
router.put('/docs/:id', async (req, res) => {
  if (!MANAGE_ROLES.includes(req.user?.role)) {
    return res.status(403).json({ success: false, message: 'Akses ditolak' });
  }
  try {
    const doc = await kSvc.updateDoc(req.params.id, req.body);
    res.json({ success: true, data: doc });
  } catch(e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

// ── DELETE /docs/:id — nonaktifkan (set Draft)
router.delete('/docs/:id', async (req, res) => {
  if (!MANAGE_ROLES.includes(req.user?.role)) {
    return res.status(403).json({ success: false, message: 'Akses ditolak' });
  }
  try {
    await kSvc.deleteDoc(req.params.id);
    res.json({ success: true, message: 'Dokumen dinonaktifkan' });
  } catch(e) {
    res.status(400).json({ success: false, message: e.message });
  }
});

// ══════════════════════════════════════════════════════════
// INSIGHT AI — Generate & Send konten edukasi ke WAG
// ══════════════════════════════════════════════════════════

function requireInsightRole(req, res, next) {
  if (!iSvc.INSIGHT_ROLES.includes(req.user?.role)) {
    return res.status(403).json({ success: false, message: 'Akses ditolak' });
  }
  next();
}

// ── GET /insight/wag-groups
router.get('/insight/wag-groups', requireInsightRole, async (req, res) => {
  try {
    const groups = await iSvc.getWagGroups();
    res.json({ success: true, data: groups });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ── POST /insight/generate
router.post('/insight/generate', requireInsightRole, async (req, res) => {
  const { kategori, hint } = req.body;
  if (!['umum', 'aset'].includes(kategori)) {
    return res.status(400).json({ success: false, message: 'kategori harus umum atau aset' });
  }
  try {
    const options = await iSvc.generateInsight(kategori, hint);
    res.json({ success: true, data: options });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ── POST /insight/send
router.post('/insight/send', requireInsightRole, async (req, res) => {
  const { targets, judul, konten, kategori, hint } = req.body;
  if (!judul || !konten) {
    return res.status(400).json({ success: false, message: 'judul dan konten wajib diisi' });
  }
  const message     = `📌 *${judul}*\n\n${konten}\n\n—\n_🏢 Mansion Property Academy_`;
  const targetList  = Array.isArray(targets) ? targets.slice(0, 3) : [];
  const previewOnly = targetList.length === 0;
  try {
    if (previewOnly) {
      await iSvc.logInsight({
        namaAgen: req.user.nama, agenId: req.user.id,
        kategori, hint, judul, konten,
        grupJid: '', grupNama: 'Preview Only', status: 'preview_only',
      });
    } else {
      await Promise.all(targetList.map(t =>
        iSvc.sendToWAG(t.jid, message)
          .then(() => iSvc.logInsight({
            namaAgen: req.user.nama, agenId: req.user.id,
            kategori, hint, judul, konten,
            grupJid: t.jid, grupNama: t.nama || '', status: 'sent',
          }))
          .catch(err => iSvc.logInsight({
            namaAgen: req.user.nama, agenId: req.user.id,
            kategori, hint, judul, konten,
            grupJid: t.jid, grupNama: t.nama || '', status: 'failed: ' + err.message,
          }))
      ));
    }
    res.json({ success: true, message: previewOnly ? 'Log disimpan' : `Insight dikirim ke ${targetList.length} grup` });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ── GET /insight/logs
router.get('/insight/logs', requireInsightRole, async (req, res) => {
  try {
    const logs = await iSvc.getLogs(50);
    res.json({ success: true, data: logs });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

module.exports = router;
