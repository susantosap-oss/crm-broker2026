/**
 * Open House Routes — /api/v1/open-house
 * ============================================
 * POST /         — buat event Open House / Showing
 * GET  /         — list events (agen: milik sendiri; admin+: semua / filter)
 * GET  /:id      — detail event
 * PATCH /:id     — update event
 * DELETE /:id    — hapus event (admin+)
 */

const express  = require('express');
const router   = express.Router();
const { v4: uuidv4 } = require('uuid');
const crypto   = require('crypto');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');
const sheetsService = require('../services/sheets.service');
const { SHEETS, COLUMNS } = require('../config/sheets.config');

const MGMT = ['superadmin', 'principal', 'kantor', 'admin', 'business_manager'];

router.use(authMiddleware);

function rowToObj(row) {
  return COLUMNS.OPEN_HOUSE.reduce((o, c, i) => { o[c] = row[i] || ''; return o; }, {});
}

// ── POST / — buat event ───────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { listing_id, tipe, tanggal, jam_mulai, jam_selesai, lokasi, catatan } = req.body;
    if (!listing_id || !tipe || !tanggal) {
      return res.status(400).json({ success: false, message: 'listing_id, tipe, dan tanggal wajib diisi' });
    }
    if (!['Open_House', 'Showing'].includes(tipe)) {
      return res.status(400).json({ success: false, message: 'Tipe harus Open_House atau Showing' });
    }

    const id    = uuidv4();
    const token = crypto.randomBytes(8).toString('hex'); // 16-char token
    const now   = new Date().toISOString();

    await sheetsService.appendRow(SHEETS.OPEN_HOUSE, [
      id, listing_id, req.user.id, req.user.nama,
      tipe, tanggal, jam_mulai || '', jam_selesai || '',
      lokasi || '', token, '0', 'Aktif', catatan || '', now,
    ]);

    return res.json({ success: true, data: { ID: id, Token: token, Tanggal: tanggal, Tipe: tipe } });
  } catch (err) {
    console.error('[OH] create error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET / — list events ───────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { listing_id, agen_id } = req.query;
    const normalRole = (req.user.role || '').toLowerCase();

    const rows = await sheetsService.getRange(SHEETS.OPEN_HOUSE);
    if (!rows || rows.length < 2) return res.json({ success: true, data: [] });

    let events = rows.slice(1).map(rowToObj).filter(e => e.ID);

    if (!MGMT.includes(normalRole)) {
      events = events.filter(e => e.Agen_ID === req.user.id);
    } else if (agen_id) {
      events = events.filter(e => e.Agen_ID === agen_id);
    }

    if (listing_id) events = events.filter(e => e.Listing_ID === listing_id);

    // Sort terbaru dulu
    events.sort((a, b) => (b.Tanggal || '').localeCompare(a.Tanggal || ''));

    return res.json({ success: true, data: events });
  } catch (err) {
    console.error('[OH] list error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /:id — detail event ───────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const rows = await sheetsService.getRange(SHEETS.OPEN_HOUSE);
    if (!rows || rows.length < 2) return res.status(404).json({ success: false, message: 'Event tidak ditemukan' });

    const row = rows.slice(1).find(r => r[0] === req.params.id);
    if (!row) return res.status(404).json({ success: false, message: 'Event tidak ditemukan' });

    const doc = rowToObj(row);
    const normalRole = (req.user.role || '').toLowerCase();
    if (!MGMT.includes(normalRole) && doc.Agen_ID !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Akses ditolak' });
    }

    return res.json({ success: true, data: doc });
  } catch (err) {
    console.error('[OH] detail error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── PATCH /:id — update event ─────────────────────────────────
router.patch('/:id', async (req, res) => {
  try {
    const rows = await sheetsService.getRange(SHEETS.OPEN_HOUSE);
    if (!rows || rows.length < 2) return res.status(404).json({ success: false, message: 'Event tidak ditemukan' });

    const rowIdx = rows.findIndex((r, i) => i > 0 && r[0] === req.params.id);
    if (rowIdx === -1) return res.status(404).json({ success: false, message: 'Event tidak ditemukan' });

    const doc = rowToObj(rows[rowIdx]);
    const normalRole = (req.user.role || '').toLowerCase();
    if (!MGMT.includes(normalRole) && doc.Agen_ID !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Akses ditolak' });
    }

    const cols = COLUMNS.OPEN_HOUSE;
    const updates = {};
    const colMap = {
      tipe:         'Tipe',
      tanggal:      'Tanggal',
      jam_mulai:    'Jam_Mulai',
      jam_selesai:  'Jam_Selesai',
      lokasi:       'Lokasi',
      catatan:      'Catatan',
      status:       'Status',
      jumlah_tamu:  'Jumlah_Tamu',
    };
    for (const [key, col] of Object.entries(colMap)) {
      if (req.body[key] !== undefined) updates[cols.indexOf(col)] = req.body[key];
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'Tidak ada field yang diupdate' });
    }

    await sheetsService.updateRowCells(SHEETS.OPEN_HOUSE, rowIdx + 1, updates);
    return res.json({ success: true, message: 'Event diperbarui' });
  } catch (err) {
    console.error('[OH] patch error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── DELETE /:id — hapus event (admin+) ───────────────────────
router.delete('/:id', requireRole(...MGMT), async (req, res) => {
  try {
    const rows = await sheetsService.getRange(SHEETS.OPEN_HOUSE);
    if (!rows || rows.length < 2) return res.status(404).json({ success: false, message: 'Event tidak ditemukan' });

    const rowIdx = rows.findIndex((r, i) => i > 0 && r[0] === req.params.id);
    if (rowIdx === -1) return res.status(404).json({ success: false, message: 'Event tidak ditemukan' });

    await sheetsService.updateRow(SHEETS.OPEN_HOUSE, rowIdx + 1, Array(COLUMNS.OPEN_HOUSE.length).fill(''));
    return res.json({ success: true, message: 'Event dihapus' });
  } catch (err) {
    console.error('[OH] delete error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
