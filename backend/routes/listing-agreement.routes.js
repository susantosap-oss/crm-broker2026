'use strict';

/**
 * Listing Agreement Routes — /api/v1/listing-agreement
 * ============================================
 * POST /           — Simpan record perjanjian + inspeksi (PDF sudah diupload terpisah)
 * GET  /           — List (filter: ?listing_id= | ?agen_id=)
 * GET  /:id        — Detail satu record
 * PATCH /:id/pdfs  — Update referensi PDF setelah upload selesai
 *
 * Akses: semua role (agen hanya milik sendiri)
 */

const express = require('express');
const router  = express.Router();
const { v4: uuidv4 } = require('uuid');
const { authMiddleware, requireRole } = require('../middleware/auth.middleware');
const sheetsService = require('../services/sheets.service');
const { SHEETS, COLUMNS } = require('../config/sheets.config');

router.use(authMiddleware);

const MGMT = ['superadmin', 'principal', 'kantor', 'admin', 'business_manager'];

function rowToObj(row) {
  return COLUMNS.LISTING_AGREEMENT.reduce((o, c, i) => { o[c] = row[i] ?? ''; return o; }, {});
}

// ── POST / — Buat perjanjian baru ─────────────────────────────
router.post('/', async (req, res) => {
  try {
    const {
      listing_id,
      jenis              = 'Eksklusif',
      tanggal_mulai,
      tanggal_berakhir,
      komisi_persen,
      nama_pemilik       = '',
      no_wa_pemilik      = '',
      alamat_properti    = '',
      harga_listing      = '',
      kondisi_atap       = 'Tidak_Dicek',
      kondisi_dinding    = 'Tidak_Dicek',
      kondisi_lantai     = 'Tidak_Dicek',
      kondisi_listrik    = 'Tidak_Dicek',
      kondisi_air        = 'Tidak_Dicek',
      sertifikat_ada     = 'FALSE',
      imb_pbg_ada        = 'FALSE',
      catatan_inspeksi   = '',
      foto_inspeksi_urls = '[]',
      perjanjian_doc_id  = '',
      perjanjian_url     = '',
      inspeksi_doc_id    = '',
      inspeksi_url       = '',
      catatan            = '',
    } = req.body;

    if (!listing_id) return res.status(400).json({ success: false, message: 'listing_id wajib diisi' });
    if (!tanggal_mulai || !tanggal_berakhir) return res.status(400).json({ success: false, message: 'tanggal_mulai dan tanggal_berakhir wajib diisi' });

    const normalRole = (req.user.role || '').toLowerCase();
    const isAdmin    = MGMT.includes(normalRole);
    const agenId     = req.user.id;
    const agenNama   = req.user.nama || '';

    const id  = uuidv4();
    const now = new Date().toISOString();

    await sheetsService.appendRow(SHEETS.LISTING_AGREEMENT, [
      id,
      listing_id,
      agenId,
      agenNama,
      jenis,
      tanggal_mulai,
      tanggal_berakhir,
      komisi_persen || '',
      nama_pemilik,
      no_wa_pemilik,
      alamat_properti,
      harga_listing || '',
      kondisi_atap,
      kondisi_dinding,
      kondisi_lantai,
      kondisi_listrik,
      kondisi_air,
      sertifikat_ada,
      imb_pbg_ada,
      catatan_inspeksi,
      foto_inspeksi_urls,
      'Aktif',
      perjanjian_doc_id,
      perjanjian_url,
      inspeksi_doc_id,
      inspeksi_url,
      catatan,
      now,
      now,
    ]);

    return res.json({
      success: true,
      data: {
        ID: id, Listing_ID: listing_id, Agen_ID: agenId, Agen_Nama: agenNama,
        Jenis: jenis, Tanggal_Mulai: tanggal_mulai, Tanggal_Berakhir: tanggal_berakhir,
        Status: 'Aktif', Created_At: now,
      },
    });
  } catch (err) {
    console.error('[LA] create error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET / — List perjanjian ───────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { listing_id, agen_id } = req.query;
    const normalRole = (req.user.role || '').toLowerCase();
    const isAdmin    = MGMT.includes(normalRole);

    const rows = await sheetsService.getRange(SHEETS.LISTING_AGREEMENT);
    if (!rows || rows.length < 2) return res.json({ success: true, data: [] });

    let docs = rows.slice(1).map(rowToObj).filter(d => d.ID);

    if (!isAdmin) {
      docs = docs.filter(d => d.Agen_ID === req.user.id);
    }
    if (listing_id) docs = docs.filter(d => d.Listing_ID === listing_id);
    if (agen_id && isAdmin) docs = docs.filter(d => d.Agen_ID === agen_id);

    return res.json({ success: true, data: docs });
  } catch (err) {
    console.error('[LA] list error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /:id — Detail ─────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const rows = await sheetsService.getRange(SHEETS.LISTING_AGREEMENT);
    if (!rows || rows.length < 2) return res.status(404).json({ success: false, message: 'Tidak ditemukan' });

    const row = rows.slice(1).find(r => r[0] === req.params.id);
    if (!row) return res.status(404).json({ success: false, message: 'Tidak ditemukan' });

    const doc = rowToObj(row);
    const normalRole = (req.user.role || '').toLowerCase();
    if (!MGMT.includes(normalRole) && doc.Agen_ID !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Akses ditolak' });
    }

    return res.json({ success: true, data: doc });
  } catch (err) {
    console.error('[LA] detail error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── PATCH /:id/pdfs — Update PDF references ──────────────────
router.patch('/:id/pdfs', async (req, res) => {
  try {
    const { perjanjian_doc_id, perjanjian_url, inspeksi_doc_id, inspeksi_url } = req.body;
    const rows = await sheetsService.getRange(SHEETS.LISTING_AGREEMENT);
    if (!rows || rows.length < 2) return res.status(404).json({ success: false, message: 'Tidak ditemukan' });

    const rowIdx = rows.findIndex((r, i) => i > 0 && r[0] === req.params.id);
    if (rowIdx === -1) return res.status(404).json({ success: false, message: 'Tidak ditemukan' });

    const doc = rowToObj(rows[rowIdx]);
    const normalRole = (req.user.role || '').toLowerCase();
    if (!MGMT.includes(normalRole) && doc.Agen_ID !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Akses ditolak' });
    }

    const cols = COLUMNS.LISTING_AGREEMENT;
    const updates = {};
    if (perjanjian_doc_id !== undefined) updates[cols.indexOf('Perjanjian_Doc_ID')] = perjanjian_doc_id;
    if (perjanjian_url    !== undefined) updates[cols.indexOf('Perjanjian_URL')]    = perjanjian_url;
    if (inspeksi_doc_id   !== undefined) updates[cols.indexOf('Inspeksi_Doc_ID')]   = inspeksi_doc_id;
    if (inspeksi_url      !== undefined) updates[cols.indexOf('Inspeksi_URL')]      = inspeksi_url;
    updates[cols.indexOf('Updated_At')] = new Date().toISOString();

    await sheetsService.updateRowCells(SHEETS.LISTING_AGREEMENT, rowIdx + 1, updates);

    return res.json({ success: true, message: 'PDF references updated' });
  } catch (err) {
    console.error('[LA] patch pdfs error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
