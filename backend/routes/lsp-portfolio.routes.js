/**
 * LSP Portfolio Routes — /api/v1/lsp-portfolio
 * ============================================
 * GET /check/:listingId — Cek kelengkapan 6 Dokumen LSP untuk 1 listing
 * GET /crm-leads        — Data leads + canvasing agen (untuk Dok 6 PDF)
 *
 * Status per dokumen: complete | partial | missing
 */

const express = require('express');
const router  = express.Router();
const { authMiddleware } = require('../middleware/auth.middleware');
const sheetsService = require('../services/sheets.service');
const { SHEETS, COLUMNS } = require('../config/sheets.config');

const MGMT = ['superadmin', 'principal', 'kantor', 'admin', 'business_manager'];

router.use(authMiddleware);

function idx(cols, name) { return cols.indexOf(name); }
function col(row, cols, name) { return row[idx(cols, name)] || ''; }

function dokStatus(items) {
  const done  = items.filter(i => i.done).length;
  if (done === items.length)  return 'complete';
  if (done > 0)               return 'partial';
  return 'missing';
}

// ── GET /check/:listingId ─────────────────────────────────────
router.get('/check/:listingId', async (req, res) => {
  try {
    const { listingId } = req.params;
    const normalRole = (req.user.role || '').toLowerCase();

    // Get listing + auth
    const lRows = await sheetsService.getRange(SHEETS.LISTING);
    if (!lRows || lRows.length < 2) return res.status(404).json({ success: false, message: 'Listing tidak ditemukan' });
    const lRow = lRows.slice(1).find(r => r[0] === listingId);
    if (!lRow) return res.status(404).json({ success: false, message: 'Listing tidak ditemukan' });

    const lCols  = COLUMNS.LISTING;
    const listing = {
      ID:              lRow[0],
      Kode_Listing:    col(lRow, lCols, 'Kode_Listing'),
      Judul:           col(lRow, lCols, 'Judul'),
      Alamat:          col(lRow, lCols, 'Alamat'),
      Harga:           col(lRow, lCols, 'Harga'),
      Harga_Format:    col(lRow, lCols, 'Harga_Format'),
      Tipe_Properti:   col(lRow, lCols, 'Tipe_Properti'),
      Status_Transaksi:col(lRow, lCols, 'Status_Transaksi'),
      Agen_ID:         col(lRow, lCols, 'Agen_ID'),
      Agen_Nama:       col(lRow, lCols, 'Agen_Nama'),
      Kota:            col(lRow, lCols, 'Kota'),
    };

    // Auth check: agen hanya bisa akses listing sendiri
    if (!MGMT.includes(normalRole) && listing.Agen_ID !== req.user.id) {
      const laRows = await sheetsService.getRange(SHEETS.LISTING_AGENTS).catch(() => null);
      const laCols = COLUMNS.LISTING_AGENTS;
      const isCoOwner = laRows && laRows.slice(1)
        .some(r => col(r, laCols, 'Listing_ID') === listingId && col(r, laCols, 'Agen_ID') === req.user.id);
      if (!isCoOwner) return res.status(403).json({ success: false, message: 'Akses ditolak' });
    }

    const agenId = req.user.id;
    const kode   = listing.Kode_Listing;

    // ── Parallel fetch ───────────────────────────────────────
    const [
      agRows, cmaRows, shareRows, wagRows, vigenRows,
      ohRows, gbRows, legalRows, leadsRows, canvasRows,
    ] = await Promise.all([
      sheetsService.getRange(SHEETS.LISTING_AGREEMENT).catch(() => null),
      sheetsService.getRange(SHEETS.CMA_LOG).catch(() => null),
      sheetsService.getRange(SHEETS.SHARE_LOG).catch(() => null),
      sheetsService.getRange(SHEETS.WAG_POST_LOG).catch(() => null),
      sheetsService.getRange(SHEETS.VIGEN_JOBS).catch(() => null),
      sheetsService.getRange(SHEETS.OPEN_HOUSE).catch(() => null),
      sheetsService.getRange(SHEETS.GUEST_BOOK).catch(() => null),
      sheetsService.getRange(SHEETS.LEGAL_DOCS).catch(() => null),
      sheetsService.getRange(SHEETS.LEADS).catch(() => null),
      sheetsService.getRange(SHEETS.CANVASING).catch(() => null),
    ]);

    // ── Computed data ────────────────────────────────────────

    // Dok 1: LISTING_AGREEMENT
    const agCols  = COLUMNS.LISTING_AGREEMENT;
    const agreements = (agRows?.slice(1) || []).filter(r => col(r, agCols, 'Listing_ID') === listingId && r[0]);
    const ag = agreements.length ? agreements[agreements.length - 1] : null;
    const hasPerjanjian = !!(ag && col(ag, agCols, 'Perjanjian_URL'));
    const hasInspeksi   = !!(ag && col(ag, agCols, 'Inspeksi_URL'));

    // Dok 2: CMA_LOG
    const cmaCols = COLUMNS.CMA_LOG;
    const cmaList = (cmaRows?.slice(1) || []).filter(r => col(r, cmaCols, 'Listing_ID') === listingId && r[0]);
    const hasCma  = cmaList.length > 0;

    // Dok 3a: Open House
    const ohCols  = COLUMNS.OPEN_HOUSE;
    const ohList  = (ohRows?.slice(1) || []).filter(r => col(r, ohCols, 'Listing_ID') === listingId && r[0]);
    const hasOH   = ohList.length > 0;

    // Dok 3b: Share sosmed (non-WA platforms → IG, FB, Threads, TikTok)
    const sCols   = COLUMNS.SHARE_LOG;
    const socialPlatforms = new Set(['instagram','facebook','threads','tiktok']);
    const shareList = (shareRows?.slice(1) || []).filter(r => col(r, sCols, 'Konten_ID') === listingId && r[0]);
    const shareCount = shareList.length;
    const socialCount = shareList.filter(r => socialPlatforms.has((col(r, sCols, 'Platform') || '').toLowerCase())).length;
    const hasSosmed = socialCount > 0;

    // Dok 3c: Video
    const vCols  = COLUMNS.VIGEN_JOBS;
    const videoList = (vigenRows?.slice(1) || []).filter(r => col(r, vCols, 'Listing_ID') === listingId && r[0]);
    const hasVideo  = videoList.some(v => col(v, vCols, 'Status') === 'done');

    // Dok 4a: Buku Tamu (GUEST_BOOK)
    const gbCols  = COLUMNS.GUEST_BOOK;
    const ohIds   = new Set(ohList.map(oh => oh[0]));
    const guestList = (gbRows?.slice(1) || []).filter(r => r[0] && ohIds.has(col(r, gbCols, 'Event_ID')));
    const hasBukuTamu = guestList.length > 0;

    // Dok 4b: Penawaran Minat (LEGAL_DOCS)
    const ldCols = COLUMNS.LEGAL_DOCS;
    const legalList = (legalRows?.slice(1) || []).filter(r => r[0] && col(r, ldCols, 'Agen_ID') === agenId);
    const pmDocs    = legalList.filter(r => col(r, ldCols, 'Kategori') === 'Penawaran_Minat');
    const hasPM     = pmDocs.length > 0;

    // Dok 5: Transaksi docs (Dok_Akad, PJB, Sewa, SPR — by agen)
    const transaksiDocs = legalList.filter(r => ['Dok_Akad','PJB','Sewa','SPR'].includes(col(r, ldCols, 'Kategori')));
    const hasDokTrx   = transaksiDocs.filter(r => ['Dok_Akad','PJB','Sewa'].includes(col(r, ldCols, 'Kategori'))).length > 0;
    const hasBuktiKom = transaksiDocs.filter(r => col(r, ldCols, 'Kategori') === 'SPR').length > 0;

    // Dok 6: Leads + Canvasing (by agen)
    const ldsCols = COLUMNS.LEADS;
    const leadsList  = (leadsRows?.slice(1) || []).filter(r => r[0] && col(r, ldsCols, 'Agen_ID') === agenId);
    const cvsCols = COLUMNS.CANVASING;
    const canvasList = (canvasRows?.slice(1) || []).filter(r => r[0] && col(r, cvsCols, 'Agen_ID') === agenId);
    const hasLeads   = leadsList.length > 0;
    const hasCanvas  = canvasList.length > 0;

    // ── Build 6 Dokumen ──────────────────────────────────────
    const wagList = (wagRows?.slice(1) || []).filter(r => col(r, COLUMNS.WAG_POST_LOG, 'Kode_Konten') === kode && r[0]);

    const docs = [
      {
        no: 1,
        judul: 'Perjanjian Jasa Pemasaran + Lembar Inspeksi',
        items: [
          { label: 'Perjanjian Jasa Pemasaran', done: hasPerjanjian,
            note: hasPerjanjian ? col(ag, agCols, 'Jenis') + ' · s/d ' + col(ag, agCols, 'Tanggal_Berakhir').substring(0,10) : '',
            url:  hasPerjanjian ? col(ag, agCols, 'Perjanjian_URL') : '' },
          { label: 'Lembar Inspeksi Properti', done: hasInspeksi,
            note: hasInspeksi ? 'Tersimpan' : '',
            url:  hasInspeksi ? col(ag, agCols, 'Inspeksi_URL') : '' },
        ],
        action: 'openPerjanjianModal',
        action_label: 'Buat Perjanjian + Inspeksi',
      },
      {
        no: 2,
        judul: 'Laporan CMA (Comparative Market Analysis)',
        items: [
          { label: 'CMA tersimpan & dapat di-generate', done: hasCma,
            note: hasCma ? `${cmaList.length} laporan` : '' },
        ],
        action: 'openCmaModal',
        action_label: 'Buat CMA',
      },
      {
        no: 3,
        judul: 'Laporan Aktivitas Promosi',
        items: [
          { label: 'Gelar Griya / Open House / Showing', done: hasOH,
            note: hasOH ? `${ohList.length} event · ${guestList.length} tamu` : '' },
          { label: 'Share Digital (IG, FB, Threads, TikTok)', done: hasSosmed,
            note: hasSosmed ? `${socialCount} kali · total ${shareCount} share` : '' },
          { label: 'Video Marketing', done: hasVideo,
            note: hasVideo ? `${videoList.filter(v=>col(v,vCols,'Status')==='done').length} video selesai` : '' },
        ],
        action: 'openOhModal',
        action_label: 'Buat Event OH/Showing',
      },
      {
        no: 4,
        judul: 'Laporan Proses Pemasaran ke Pemilik',
        items: [
          { label: 'Buku Tamu Open House / Showing', done: hasBukuTamu,
            note: hasBukuTamu ? `${guestList.length} tamu terdaftar` : '' },
          { label: 'Bukti Penawaran Minat (upload PDF)', done: hasPM,
            note: hasPM ? `${pmDocs.length} dokumen` : '' },
        ],
        action: 'openMarketingReport',
        action_label: 'Lap. Pemasaran + Upload Bukti',
      },
      {
        no: 5,
        judul: 'Laporan Proses Transaksi',
        items: [
          { label: 'Dok. Transaksi (AJB/PPJB/TTD/Sewa)', done: hasDokTrx,
            note: hasDokTrx ? `${transaksiDocs.filter(r=>['Dok_Akad','PJB','Sewa'].includes(col(r,ldCols,'Kategori'))).length} dokumen` : '' },
          { label: 'Invoice Komisi / SPR', done: hasBuktiKom,
            note: hasBuktiKom ? `${transaksiDocs.filter(r=>col(r,ldCols,'Kategori')==='SPR').length} dokumen` : '' },
        ],
        action: 'openLspDok5Upload',
        action_label: 'Upload Dok. Transaksi',
      },
      {
        no: 6,
        judul: 'Laporan CRM (Database Customer & Leads)',
        items: [
          { label: 'Database Leads / Buyer', done: hasLeads,
            note: hasLeads ? `${leadsList.length} leads` : '' },
          { label: 'Data Canvasing (Calon Vendor)', done: hasCanvas,
            note: hasCanvas ? `${canvasList.length} data` : '' },
        ],
        action: 'openLspDok6',
        action_label: 'Lihat & Export Laporan CRM',
      },
    ];

    docs.forEach(d => { d.status = dokStatus(d.items); });

    const summary = {
      complete: docs.filter(d => d.status === 'complete').length,
      partial:  docs.filter(d => d.status === 'partial').length,
      missing:  docs.filter(d => d.status === 'missing').length,
    };

    return res.json({ success: true, data: { listing, docs, summary } });
  } catch (err) {
    console.error('[LSP] check error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET /crm-leads — Data Dok 6 ──────────────────────────────
router.get('/crm-leads', async (req, res) => {
  try {
    const agenId = req.user.id;
    const ldsCols  = COLUMNS.LEADS;
    const cvsCols  = COLUMNS.CANVASING;

    const [leadsRows, canvasRows] = await Promise.all([
      sheetsService.getRange(SHEETS.LEADS).catch(() => null),
      sheetsService.getRange(SHEETS.CANVASING).catch(() => null),
    ]);

    const leads = (leadsRows?.slice(1) || [])
      .filter(r => r[0] && col(r, ldsCols, 'Agen_ID') === agenId)
      .map(r => ({
        ID:           r[0],
        Nama:         col(r, ldsCols, 'Nama'),
        No_WA:        col(r, ldsCols, 'No_WA'),
        Sumber:       col(r, ldsCols, 'Sumber'),
        Status_Lead:  col(r, ldsCols, 'Status_Lead'),
        Minat_Tipe:   col(r, ldsCols, 'Minat_Tipe'),
        Closing_Tipe: col(r, ldsCols, 'Closing_Tipe'),
        Tanggal:      col(r, ldsCols, 'Tanggal'),
        Keterangan:   col(r, ldsCols, 'Keterangan'),
      }));

    const canvasing = (canvasRows?.slice(1) || [])
      .filter(r => r[0] && col(r, cvsCols, 'Agen_ID') === agenId)
      .map(r => ({
        ID:               r[0],
        Tanggal:          col(r, cvsCols, 'Tanggal_Canvasing'),
        Alamat:           col(r, cvsCols, 'Alamat'),
        Nama_Pemilik:     col(r, cvsCols, 'Nama_Pemilik'),
        Tipe_Properti:    col(r, cvsCols, 'Tipe_Properti'),
        Estimasi_Harga:   col(r, cvsCols, 'Estimasi_Harga'),
        Hasil:            col(r, cvsCols, 'Hasil'),
        Status:           col(r, cvsCols, 'Status'),
      }));

    // Categorize leads
    const closing = leads.filter(l => l.Closing_Tipe);
    const aktif   = leads.filter(l => !l.Closing_Tipe && ['Baru','Proses','Hot','Warm'].includes(l.Status_Lead));
    const lainnya = leads.filter(l => !l.Closing_Tipe && !['Baru','Proses','Hot','Warm'].includes(l.Status_Lead));

    return res.json({
      success: true,
      data: {
        leads,
        canvasing,
        summary: {
          total_leads:    leads.length,
          total_closing:  closing.length,
          total_aktif:    aktif.length,
          total_lainnya:  lainnya.length,
          total_canvasing:canvasing.length,
        },
        kategorized: { closing, aktif, lainnya },
      },
    });
  } catch (err) {
    console.error('[LSP] crm-leads error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
