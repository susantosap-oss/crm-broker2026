'use strict';

/**
 * Market Comps Routes — /api/v1/market-comps
 * ============================================
 * POST /        — Tambah data harga pembanding dari portal (manual input)
 * GET  /        — List data pasar (filter: tipe, status_transaksi, kecamatan, kota)
 * DELETE /:id   — Hapus entry (pemilik atau admin+)
 */

const express = require('express');
const router  = express.Router();
const { v4: uuidv4 } = require('uuid');
const { authMiddleware } = require('../middleware/auth.middleware');
const sheetsService = require('../services/sheets.service');
const { SHEETS, COLUMNS } = require('../config/sheets.config');

router.use(authMiddleware);

const mcC   = COLUMNS.MARKET_COMPS;
const mcIdx = (name) => mcC.indexOf(name);
const mcCol = (row, name) => row[mcIdx(name)] || '';

const MGMT = ['superadmin', 'principal', 'kantor', 'admin', 'business_manager'];

// ── POST / — Tambah data pasar ───────────────────────────────
router.post('/', async (req, res) => {
  try {
    const {
      sumber, judul, alamat, kecamatan, kota,
      tipe_properti, status_transaksi,
      harga, luas_tanah, luas_bangunan,
      kamar_tidur, kamar_mandi,
      koordinat_lat, koordinat_lng,
      url_sumber, catatan,
    } = req.body;

    if (!tipe_properti || !status_transaksi || !kecamatan || !harga) {
      return res.status(400).json({
        success: false,
        message: 'Field wajib: tipe_properti, status_transaksi, kecamatan, harga',
      });
    }

    const id  = uuidv4();
    const now = new Date().toISOString();
    await sheetsService.appendRow(SHEETS.MARKET_COMPS, [
      id,
      new Date().toISOString().substring(0, 10),
      sumber        || 'Lainnya',
      judul         || '',
      alamat        || '',
      kecamatan,
      kota          || '',
      tipe_properti,
      status_transaksi,
      Number(harga),
      luas_tanah    ? Number(luas_tanah)    : '',
      luas_bangunan ? Number(luas_bangunan) : '',
      kamar_tidur   ? Number(kamar_tidur)   : '',
      kamar_mandi   ? Number(kamar_mandi)   : '',
      koordinat_lat || '',
      koordinat_lng || '',
      url_sumber    || '',
      catatan       || '',
      req.user.id,
      req.user.nama || req.user.name || '',
      now,
    ]);

    return res.status(201).json({ success: true, data: { id } });
  } catch (err) {
    console.error('[MC] post error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET / — List data pasar ──────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { tipe, status_transaksi, kecamatan, kota } = req.query;
    const rows = await sheetsService.getRange(SHEETS.MARKET_COMPS).catch(() => null);
    let list = (rows?.slice(1) || []).filter(r => r[0]);

    if (tipe)             list = list.filter(r => (mcCol(r, 'Tipe_Properti') || '').toLowerCase() === tipe.toLowerCase());
    if (status_transaksi) list = list.filter(r => (mcCol(r, 'Status_Transaksi') || '').toLowerCase() === status_transaksi.toLowerCase());
    if (kecamatan)        list = list.filter(r => (mcCol(r, 'Kecamatan') || '').toLowerCase().includes(kecamatan.toLowerCase()));
    if (kota)             list = list.filter(r => (mcCol(r, 'Kota') || '').toLowerCase().includes(kota.toLowerCase()));

    const data = list.map(r => ({
      id:               r[0],
      tanggal_input:    mcCol(r, 'Tanggal_Input'),
      sumber:           mcCol(r, 'Sumber'),
      judul:            mcCol(r, 'Judul'),
      alamat:           mcCol(r, 'Alamat'),
      kecamatan:        mcCol(r, 'Kecamatan'),
      kota:             mcCol(r, 'Kota'),
      tipe_properti:    mcCol(r, 'Tipe_Properti'),
      status_transaksi: mcCol(r, 'Status_Transaksi'),
      harga:            Number(mcCol(r, 'Harga')) || 0,
      harga_format:     'Rp ' + (Number(mcCol(r, 'Harga')) || 0).toLocaleString('id-ID'),
      luas_tanah:       Number(mcCol(r, 'Luas_Tanah'))    || null,
      luas_bangunan:    Number(mcCol(r, 'Luas_Bangunan')) || null,
      kamar_tidur:      mcCol(r, 'Kamar_Tidur'),
      kamar_mandi:      mcCol(r, 'Kamar_Mandi'),
      koordinat_lat:    mcCol(r, 'Koordinat_Lat'),
      koordinat_lng:    mcCol(r, 'Koordinat_Lng'),
      url_sumber:       mcCol(r, 'URL_Sumber'),
      catatan:          mcCol(r, 'Catatan'),
      agen_id:          mcCol(r, 'Agen_ID'),
      agen_nama:        mcCol(r, 'Agen_Nama'),
    }));

    return res.json({ success: true, data, total: data.length });
  } catch (err) {
    console.error('[MC] get error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── DELETE /:id ──────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const rows = await sheetsService.getRange(SHEETS.MARKET_COMPS).catch(() => null);
    if (!rows || rows.length < 2) return res.status(404).json({ success: false, message: 'Data tidak ditemukan' });

    const rowIdx = rows.findIndex(r => r[0] === req.params.id);
    if (rowIdx < 1) return res.status(404).json({ success: false, message: 'Data tidak ditemukan' });

    const row        = rows[rowIdx];
    const normalRole = (req.user.role || '').toLowerCase();
    if (!MGMT.includes(normalRole) && mcCol(row, 'Agen_ID') !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Akses ditolak' });
    }

    await sheetsService.deleteRow(SHEETS.MARKET_COMPS, rowIdx + 1);
    return res.json({ success: true });
  } catch (err) {
    console.error('[MC] delete error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
