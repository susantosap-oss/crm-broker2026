/**
 * Marketing Report Routes — /api/v1/marketing-report
 * ============================================
 * GET /:listingId — Aggregate semua aktivitas pemasaran untuk 1 listing:
 *   SHARE_LOG, WAG_POST_LOG, EMAIL_LOG, VIGEN_JOBS,
 *   OPEN_HOUSE, GUEST_BOOK, LISTING_AGREEMENT
 *
 * Dipakai untuk generate "Laporan Aktivitas Pemasaran ke Pemilik" (LSP Dok 4)
 */

const express = require('express');
const router  = express.Router();
const { authMiddleware } = require('../middleware/auth.middleware');
const sheetsService = require('../services/sheets.service');
const { SHEETS, COLUMNS } = require('../config/sheets.config');

const MGMT = ['superadmin', 'principal', 'kantor', 'admin', 'business_manager'];

router.use(authMiddleware);

function rowToObj(cols, row) {
  return cols.reduce((o, c, i) => { o[c] = row[i] || ''; return o; }, {});
}

router.get('/:listingId', async (req, res) => {
  try {
    const { listingId } = req.params;
    const normalRole = (req.user.role || '').toLowerCase();

    // ── 1. Get listing ──────────────────────────────────────
    const lRows = await sheetsService.getRange(SHEETS.LISTING);
    if (!lRows || lRows.length < 2) {
      return res.status(404).json({ success: false, message: 'Listing tidak ditemukan' });
    }
    const lRow = lRows.slice(1).find(r => r[0] === listingId);
    if (!lRow) return res.status(404).json({ success: false, message: 'Listing tidak ditemukan' });
    const listing = rowToObj(COLUMNS.LISTING, lRow);

    // ── 2. Auth check: agen hanya bisa akses listing sendiri / co-own ──
    if (!MGMT.includes(normalRole) && listing.Agen_ID !== req.user.id) {
      const laRows = await sheetsService.getRange(SHEETS.LISTING_AGENTS).catch(() => null);
      const isCoOwner = laRows && laRows.slice(1)
        .some(r => r[COLUMNS.LISTING_AGENTS.indexOf('Listing_ID')] === listingId &&
                   r[COLUMNS.LISTING_AGENTS.indexOf('Agen_ID')]   === req.user.id);
      if (!isCoOwner) return res.status(403).json({ success: false, message: 'Akses ditolak' });
    }

    const kode = listing.Kode_Listing || '';

    // ── 3. Parallel fetch semua activity sheets ───────────────
    const [
      shareRows, wagRows, emailRows, vigenRows,
      ohRows, gbRows, agreementRows,
    ] = await Promise.all([
      sheetsService.getRange(SHEETS.SHARE_LOG).catch(() => null),
      sheetsService.getRange(SHEETS.WAG_POST_LOG).catch(() => null),
      sheetsService.getRange(SHEETS.EMAIL_LOG).catch(() => null),
      sheetsService.getRange(SHEETS.VIGEN_JOBS).catch(() => null),
      sheetsService.getRange(SHEETS.OPEN_HOUSE).catch(() => null),
      sheetsService.getRange(SHEETS.GUEST_BOOK).catch(() => null),
      sheetsService.getRange(SHEETS.LISTING_AGREEMENT).catch(() => null),
    ]);

    // ── SHARE_LOG — filter Konten_ID = listingId ──────────────
    const sCols  = COLUMNS.SHARE_LOG;
    const shares = (shareRows?.slice(1) || [])
      .filter(r => r[sCols.indexOf('Konten_ID')] === listingId)
      .map(r => rowToObj(sCols, r));

    const shareByPlatform = {};
    for (const s of shares) {
      const p = (s.Platform || 'lainnya').toLowerCase();
      shareByPlatform[p] = (shareByPlatform[p] || 0) + 1;
    }

    // ── WAG_POST_LOG — filter Kode_Konten = kode listing ─────
    const wCols   = COLUMNS.WAG_POST_LOG;
    const wagPosts = (wagRows?.slice(1) || [])
      .filter(r => r[wCols.indexOf('Kode_Konten')] === kode && r[0])
      .map(r => rowToObj(wCols, r));

    // ── EMAIL_LOG — filter Ref_ID = listingId ────────────────
    const eCols  = COLUMNS.EMAIL_LOG;
    const emails = (emailRows?.slice(1) || [])
      .filter(r => r[eCols.indexOf('Ref_ID')] === listingId && r[0])
      .map(r => rowToObj(eCols, r));

    // ── VIGEN_JOBS — filter Listing_ID = listingId ───────────
    const vCols  = COLUMNS.VIGEN_JOBS;
    const videos = (vigenRows?.slice(1) || [])
      .filter(r => r[vCols.indexOf('Listing_ID')] === listingId && r[0])
      .map(r => rowToObj(vCols, r));

    // ── OPEN_HOUSE + GUEST_BOOK ───────────────────────────────
    const ohCols    = COLUMNS.OPEN_HOUSE;
    const openHouses = (ohRows?.slice(1) || [])
      .filter(r => r[ohCols.indexOf('Listing_ID')] === listingId && r[0])
      .map(r => rowToObj(ohCols, r));

    const gbCols  = COLUMNS.GUEST_BOOK;
    const ohIds   = new Set(openHouses.map(oh => oh.ID));
    const guests  = (gbRows?.slice(1) || [])
      .filter(r => r[0] && ohIds.has(r[gbCols.indexOf('Event_ID')]))
      .map(r => rowToObj(gbCols, r));

    // ── LISTING_AGREEMENT — latest ────────────────────────────
    const agCols     = COLUMNS.LISTING_AGREEMENT;
    const agreements = (agreementRows?.slice(1) || [])
      .filter(r => r[agCols.indexOf('Listing_ID')] === listingId && r[0])
      .map(r => rowToObj(agCols, r));
    const agreement  = agreements.length ? agreements[agreements.length - 1] : null;

    // ── Summary ───────────────────────────────────────────────
    const summary = {
      total_share:       shares.length,
      share_by_platform: shareByPlatform,
      total_wag_post:    wagPosts.length,
      total_wag_sent:    wagPosts.reduce((s, w) => s + (parseInt(w.Sent) || 0), 0),
      total_email:       emails.length,
      total_email_sent:  emails.filter(e => e.Status === 'Terkirim').length,
      total_video:       videos.length,
      total_video_done:  videos.filter(v => v.Status === 'done').length,
      total_oh:          openHouses.length,
      total_tamu:        guests.length,
    };

    return res.json({
      success: true,
      data: { listing, summary, agreement, shares, wag_posts: wagPosts, emails, videos, open_houses: openHouses, guests },
    });
  } catch (err) {
    console.error('[MR] error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
