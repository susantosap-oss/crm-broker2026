/**
 * Guest Book Routes — /api/v1/guest-book
 * ============================================
 * GET  /event/:token     — PUBLIC: info event untuk form tamu
 * POST /submit           — PUBLIC + rate-limit: submit registrasi tamu, auto-create LEAD
 * GET  /list/:eventId    — AUTH: list tamu per event
 */

const express  = require('express');
const router   = express.Router();
const { v4: uuidv4 } = require('uuid');
const { authMiddleware } = require('../middleware/auth.middleware');
const sheetsService = require('../services/sheets.service');
const { SHEETS, COLUMNS } = require('../config/sheets.config');

// ── Simple in-memory rate limit: 5 submit per IP per 10 menit ───
const _rateMap = new Map();
function _rateLimit(req, res, next) {
  const ip  = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const ent = _rateMap.get(ip);
  if (ent && ent.resetAt > now) {
    if (ent.count >= 5) {
      return res.status(429).json({ success: false, message: 'Terlalu banyak percobaan. Coba lagi dalam 10 menit.' });
    }
    ent.count++;
  } else {
    _rateMap.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
  }
  next();
}

function ohRowToObj(row) {
  return COLUMNS.OPEN_HOUSE.reduce((o, c, i) => { o[c] = row[i] || ''; return o; }, {});
}
function gbRowToObj(row) {
  return COLUMNS.GUEST_BOOK.reduce((o, c, i) => { o[c] = row[i] || ''; return o; }, {});
}

// ── GET /event/:token — PUBLIC ────────────────────────────────
router.get('/event/:token', async (req, res) => {
  try {
    const rows = await sheetsService.getRange(SHEETS.OPEN_HOUSE);
    if (!rows || rows.length < 2) {
      return res.status(404).json({ success: false, message: 'Event tidak ditemukan' });
    }

    // Token ada di index 9
    const row = rows.slice(1).find(r => r[9] === req.params.token);
    if (!row) return res.status(404).json({ success: false, message: 'Token tidak valid' });

    const event = ohRowToObj(row);
    if (event.Status === 'Dibatalkan') {
      return res.status(410).json({ success: false, message: 'Event ini telah dibatalkan' });
    }

    // Ambil info listing (judul + alamat)
    let listing = { judul: '', alamat: '', tipe: '' };
    try {
      const lrows = await sheetsService.getRange(SHEETS.LISTING);
      if (lrows && lrows.length > 1) {
        const lrow = lrows.slice(1).find(r => r[0] === event.Listing_ID);
        if (lrow) {
          const lCols = COLUMNS.LISTING;
          listing.judul  = lrow[lCols.indexOf('Judul')]         || '';
          listing.alamat = lrow[lCols.indexOf('Alamat')]        || '';
          listing.tipe   = lrow[lCols.indexOf('Tipe_Properti')] || '';
          listing.kota   = lrow[lCols.indexOf('Kota')]          || '';
        }
      }
    } catch {}

    return res.json({
      success: true,
      data: {
        event_id:    event.ID,
        tipe:        event.Tipe,
        tanggal:     event.Tanggal,
        jam_mulai:   event.Jam_Mulai,
        jam_selesai: event.Jam_Selesai,
        lokasi:      event.Lokasi || listing.alamat,
        status:      event.Status,
        listing,
      },
    });
  } catch (err) {
    console.error('[GB] event info error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST /submit — PUBLIC + rate-limit ───────────────────────
router.post('/submit', _rateLimit, async (req, res) => {
  try {
    const { token, nama_tamu, no_wa, email, asal_kota, minat, catatan } = req.body;

    if (!token || !nama_tamu || !no_wa) {
      return res.status(400).json({ success: false, message: 'Token, nama, dan nomor WA wajib diisi' });
    }

    // Cari event berdasarkan token
    const ohRows = await sheetsService.getRange(SHEETS.OPEN_HOUSE);
    if (!ohRows || ohRows.length < 2) {
      return res.status(404).json({ success: false, message: 'Event tidak ditemukan' });
    }
    const ohRowIdx = ohRows.findIndex((r, i) => i > 0 && r[9] === token);
    if (ohRowIdx === -1) return res.status(404).json({ success: false, message: 'Token tidak valid' });

    const event = ohRowToObj(ohRows[ohRowIdx]);
    if (event.Status === 'Dibatalkan') {
      return res.status(410).json({ success: false, message: 'Event telah dibatalkan' });
    }

    const now = new Date().toISOString();

    // Cek duplikat: no_wa yang sama di event ini
    const gbRows = await sheetsService.getRange(SHEETS.GUEST_BOOK);
    if (gbRows && gbRows.length > 1) {
      const dup = gbRows.slice(1).find(r => r[1] === event.ID && r[4] === no_wa);
      if (dup) {
        return res.status(409).json({ success: false, message: 'Nomor WA ini sudah terdaftar di event ini' });
      }
    }

    // Auto-create/reuse LEAD
    let leadId = '';
    try {
      const leadsRows = await sheetsService.getRange(SHEETS.LEADS);
      const lCols = COLUMNS.LEADS;
      const noWaIdx = lCols.indexOf('No_WA'); // index 3

      if (leadsRows && leadsRows.length > 1) {
        const existingLead = leadsRows.slice(1).find(r => r[noWaIdx] === no_wa);
        if (existingLead) {
          leadId = existingLead[0]; // ID di index 0
        } else {
          leadId = uuidv4();
          const sumber  = event.Tipe === 'Showing' ? 'Showing' : 'Open_House';
          const leadsRow = new Array(lCols.length).fill('');
          leadsRow[lCols.indexOf('ID')]          = leadId;
          leadsRow[lCols.indexOf('Tanggal')]     = now.substring(0, 10);
          leadsRow[lCols.indexOf('Nama')]        = nama_tamu;
          leadsRow[lCols.indexOf('No_WA')]       = no_wa;
          leadsRow[lCols.indexOf('Email')]       = email || '';
          leadsRow[lCols.indexOf('Sumber')]      = sumber;
          leadsRow[lCols.indexOf('Status_Lead')] = 'Baru';
          leadsRow[lCols.indexOf('Agen_ID')]     = event.Agen_ID;
          leadsRow[lCols.indexOf('Agen_Nama')]   = event.Agen_Nama;
          leadsRow[lCols.indexOf('Created_At')]  = now;
          leadsRow[lCols.indexOf('Updated_At')]  = now;
          await sheetsService.appendRow(SHEETS.LEADS, leadsRow);
        }
      }
    } catch (leadErr) {
      console.warn('[GB] lead creation failed:', leadErr.message);
    }

    // Simpan ke GUEST_BOOK
    const guestId = uuidv4();
    await sheetsService.appendRow(SHEETS.GUEST_BOOK, [
      guestId, event.ID, event.Listing_ID,
      nama_tamu, no_wa, email || '', asal_kota || '',
      minat || 'Lihat', catatan || '', leadId, now,
    ]);

    // Update counter Jumlah_Tamu di OPEN_HOUSE
    const jumlahIdx = COLUMNS.OPEN_HOUSE.indexOf('Jumlah_Tamu');
    const newCount  = String(parseInt(event.Jumlah_Tamu || '0') + 1);
    await sheetsService.updateRowCells(SHEETS.OPEN_HOUSE, ohRowIdx + 1, { [jumlahIdx]: newCount });

    return res.json({ success: true, message: 'Terima kasih! Pendaftaran berhasil dicatat.', guest_id: guestId });
  } catch (err) {
    console.error('[GB] submit error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /list/:eventId — AUTH ─────────────────────────────────
router.get('/list/:eventId', authMiddleware, async (req, res) => {
  try {
    const rows = await sheetsService.getRange(SHEETS.GUEST_BOOK);
    if (!rows || rows.length < 2) return res.json({ success: true, data: [] });

    const guests = rows.slice(1)
      .map(gbRowToObj)
      .filter(g => g.ID && g.Event_ID === req.params.eventId);

    return res.json({ success: true, data: guests });
  } catch (err) {
    console.error('[GB] list error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
