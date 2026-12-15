'use strict';

/**
 * CMA Routes — /api/v1/cma
 * ============================================
 * GET /  — Generate Comparative Market Analysis
 *   Query: listing_id?  (isi otomatis dari data listing + koordinat)
 *       atau input manual: tipe, status_transaksi, kecamatan, kota?,
 *                          luas_tanah?, luas_bangunan?, harga?, lat?, lng?
 *   radius? (km, default 1) — filter pembanding by Haversine distance
 *
 * Sumber pembanding: LISTING (CRM) + MARKET_COMPS (data portal manual)
 * Prioritas: dalam radius → kecamatan (fallback jika coords tidak ada / kurang)
 * Log disimpan ke CMA_LOG.
 */

const express = require('express');
const router  = express.Router();
const { v4: uuidv4 } = require('uuid');
const { authMiddleware } = require('../middleware/auth.middleware');
const sheetsService = require('../services/sheets.service');
const { SHEETS, COLUMNS } = require('../config/sheets.config');

router.use(authMiddleware);

const fmtRp = (n) => `Rp ${Number(n).toLocaleString('id-ID')}`;

function calcStats(arr) {
  if (!arr.length) return null;
  const sorted = [...arr].sort((a, b) => a - b);
  const mean   = Math.round(arr.reduce((s, x) => s + x, 0) / arr.length);
  const mid    = arr.length / 2;
  const median = arr.length % 2 === 0
    ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
    : sorted[Math.floor(mid)];
  return { mean, median, min: sorted[0], max: sorted[sorted.length - 1] };
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R    = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a    = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(a));
}

router.get('/', async (req, res) => {
  try {
    const {
      listing_id, tipe, status_transaksi,
      kecamatan, kota,
      luas_tanah, luas_bangunan, harga,
      lat: qLat, lng: qLng,
      radius: qRadius,
    } = req.query;

    const radiusKm = Math.min(parseFloat(qRadius) || 1, 20);

    const lC  = COLUMNS.LISTING;
    const iOf = (name) => lC.indexOf(name);
    const toObj = (row) => Object.fromEntries(lC.map((c, i) => [c, row[i] ?? '']));

    // Parallel fetch LISTING + MARKET_COMPS
    const [listingRows, mcRows] = await Promise.all([
      sheetsService.getRows(SHEETS.LISTING),
      sheetsService.getRange(SHEETS.MARKET_COMPS).catch(() => null),
    ]);

    // ── Resolve subyek ──────────────────────────────────────
    let subyek = {};

    if (listing_id) {
      const row = listingRows.find(r => r[iOf('ID')] === listing_id);
      if (!row) return res.status(404).json({ success: false, message: 'Listing tidak ditemukan' });
      const l = toObj(row);
      subyek = {
        listing_id:        l.ID,
        kode_listing:      l.Kode_Listing,
        judul:             l.Judul || `${l.Tipe_Properti} ${l.Kecamatan}`,
        tipe_properti:     l.Tipe_Properti,
        status_transaksi:  l.Status_Transaksi,
        kecamatan:         l.Kecamatan,
        kota:              l.Kota,
        luas_tanah:        l.Luas_Tanah     ? Number(l.Luas_Tanah)     : null,
        luas_bangunan:     l.Luas_Bangunan  ? Number(l.Luas_Bangunan)  : null,
        harga:             l.Harga          ? Number(l.Harga)          : null,
        harga_format:      l.Harga_Format   || null,
        harga_permeter:    l.Harga_Permeter ? Number(l.Harga_Permeter) : null,
        nama_pemilik:      l.Nama_Pemilik   || null,
        alamat:            [l.Alamat, l.Kecamatan, l.Kota].filter(Boolean).join(', '),
        sertifikat:        l.Sertifikat     || null,
        kondisi:           l.Kondisi        || null,
        lat:               l.Koordinat_Lat  ? parseFloat(l.Koordinat_Lat)  : null,
        lng:               l.Koordinat_Lng  ? parseFloat(l.Koordinat_Lng)  : null,
      };
    } else {
      if (!tipe || !status_transaksi || !kecamatan) {
        return res.status(400).json({
          success: false,
          message: 'Parameter wajib: listing_id  atau  (tipe, status_transaksi, kecamatan)',
        });
      }
      subyek = {
        listing_id:       null,
        tipe_properti:    tipe,
        status_transaksi,
        kecamatan,
        kota:             kota || '',
        luas_tanah:       luas_tanah    ? Number(luas_tanah)    : null,
        luas_bangunan:    luas_bangunan ? Number(luas_bangunan) : null,
        harga:            harga         ? Number(harga)         : null,
        lat:              qLat          ? parseFloat(qLat)      : null,
        lng:              qLng          ? parseFloat(qLng)      : null,
      };
    }

    const subjTipe   = (subyek.tipe_properti    || '').toLowerCase().trim();
    const subjStatus = (subyek.status_transaksi || '').toLowerCase().trim();
    const subjKec    = (subyek.kecamatan        || '').toLowerCase().trim();
    const subjKota   = (subyek.kota             || '').toLowerCase().trim();
    const subjLT     = subyek.luas_tanah;
    const hasCoords  = !!(subyek.lat && subyek.lng);

    // ── Konversi baris LISTING ke kandidat ───────────────────
    const listingToKandidat = (l) => {
      const h    = Number(l.Harga);
      const lt   = Number(l.Luas_Tanah)    || null;
      const lb   = Number(l.Luas_Bangunan) || null;
      const hpmT = lt ? Math.round(h / lt) : null;
      const hpmB = lb ? Math.round(h / lb) : null;
      const lat  = l.Koordinat_Lat ? parseFloat(l.Koordinat_Lat) : null;
      const lng  = l.Koordinat_Lng ? parseFloat(l.Koordinat_Lng) : null;
      const jarak = (hasCoords && lat && lng)
        ? Math.round(haversineKm(subyek.lat, subyek.lng, lat, lng) * 100) / 100
        : null;
      return {
        id:               l.ID,
        kode_listing:     l.Kode_Listing,
        judul:            l.Judul || `${l.Tipe_Properti} ${l.Kecamatan}`,
        kecamatan:        l.Kecamatan,
        kota:             l.Kota,
        luas_tanah:       lt,
        luas_bangunan:    lb,
        harga:            h,
        harga_format:     l.Harga_Format || fmtRp(h),
        hpm_tanah:        l.Harga_Permeter ? Number(l.Harga_Permeter) : hpmT,
        hpm_tanah_format: l.Harga_Permeter_Format || (hpmT ? fmtRp(hpmT) + '/m²' : null),
        hpm_bgn:          hpmB,
        hpm_bgn_format:   hpmB ? fmtRp(hpmB) + '/m²' : null,
        sertifikat:       l.Sertifikat    || '-',
        tanggal_input:    l.Tanggal_Input || l.Created_At || '-',
        sama_kecamatan:   (l.Kecamatan || '').toLowerCase().trim() === subjKec,
        sumber:           'CRM',
        url_sumber:       null,
        jarak_km:         jarak,
      };
    };

    // ── Konversi baris MARKET_COMPS ke kandidat ──────────────
    const mcC       = COLUMNS.MARKET_COMPS;
    const mcIdx_fn  = (name) => mcC.indexOf(name);
    const mcCol     = (row, name) => row[mcIdx_fn(name)] || '';
    const mcToKandidat = (r) => {
      const h    = Number(mcCol(r, 'Harga')) || 0;
      const lt   = Number(mcCol(r, 'Luas_Tanah'))    || null;
      const lb   = Number(mcCol(r, 'Luas_Bangunan')) || null;
      if (!h) return null;
      const hpmT = lt ? Math.round(h / lt) : null;
      const hpmB = lb ? Math.round(h / lb) : null;
      const lat  = mcCol(r, 'Koordinat_Lat') ? parseFloat(mcCol(r, 'Koordinat_Lat')) : null;
      const lng  = mcCol(r, 'Koordinat_Lng') ? parseFloat(mcCol(r, 'Koordinat_Lng')) : null;
      const jarak = (hasCoords && lat && lng)
        ? Math.round(haversineKm(subyek.lat, subyek.lng, lat, lng) * 100) / 100
        : null;
      const kec = mcCol(r, 'Kecamatan');
      return {
        id:               r[0],
        kode_listing:     null,
        judul:            mcCol(r, 'Judul') || `${mcCol(r, 'Tipe_Properti')} ${kec}`,
        kecamatan:        kec,
        kota:             mcCol(r, 'Kota'),
        luas_tanah:       lt,
        luas_bangunan:    lb,
        harga:            h,
        harga_format:     fmtRp(h),
        hpm_tanah:        hpmT,
        hpm_tanah_format: hpmT ? fmtRp(hpmT) + '/m²' : null,
        hpm_bgn:          hpmB,
        hpm_bgn_format:   hpmB ? fmtRp(hpmB) + '/m²' : null,
        sertifikat:       '-',
        tanggal_input:    mcCol(r, 'Tanggal_Input') || '-',
        sama_kecamatan:   kec.toLowerCase().trim() === subjKec,
        sumber:           mcCol(r, 'Sumber') || 'Portal',
        url_sumber:       mcCol(r, 'URL_Sumber') || null,
        jarak_km:         jarak,
      };
    };

    // ── Filter tipe + status dari kedua sumber ───────────────
    const listingKandidats = listingRows
      .map(r => toObj(r))
      .filter(l => {
        if (!l.ID || !l.Harga || Number(l.Harga) <= 0) return false;
        if (l.ID === subyek.listing_id) return false;
        const sameTipe   = (l.Tipe_Properti    || '').toLowerCase().trim() === subjTipe;
        const sameStatus = (l.Status_Transaksi || '').toLowerCase().trim() === subjStatus;
        return sameTipe && sameStatus;
      })
      .map(listingToKandidat);

    const mcKandidats = (mcRows?.slice(1) || [])
      .filter(r => {
        if (!r[0]) return false;
        const sameTipe   = (mcCol(r, 'Tipe_Properti')    || '').toLowerCase().trim() === subjTipe;
        const sameStatus = (mcCol(r, 'Status_Transaksi') || '').toLowerCase().trim() === subjStatus;
        return sameTipe && sameStatus;
      })
      .map(mcToKandidat)
      .filter(Boolean);

    const all = [...listingKandidats, ...mcKandidats];

    // ── Filter LT ±30% ───────────────────────────────────────
    const filterLT = (arr) => {
      if (!subjLT) return arr;
      const lo = subjLT * 0.70, hi = subjLT * 1.30;
      return arr.filter(k => !k.luas_tanah || (k.luas_tanah >= lo && k.luas_tanah <= hi));
    };

    const sortByLT = (arr) => {
      if (!subjLT) return arr;
      return [...arr].sort((a, b) =>
        Math.abs((a.luas_tanah || 0) - subjLT) - Math.abs((b.luas_tanah || 0) - subjLT)
      );
    };

    // ── Gabungkan dengan prioritas radius ───────────────────
    let combined;
    if (hasCoords) {
      // Strict 1km — tidak ada fallback kecamatan untuk data CRM
      const inRadius = filterLT(all.filter(k => k.jarak_km !== null && k.jarak_km <= radiusKm))
        .sort((a, b) => a.jarak_km - b.jarak_km);
      // Portal (MARKET_COMPS) tanpa koordinat tetap inklusif per kecamatan
      const portalNoCoord = sortByLT(filterLT(
        all.filter(k => k.jarak_km === null && k.sumber !== 'CRM' && k.sama_kecamatan)
      ));
      combined = [...inRadius, ...portalNoCoord].slice(0, 10);
    } else {
      const byKec  = sortByLT(filterLT(all.filter(k => k.sama_kecamatan)));
      const byKota = sortByLT(filterLT(all.filter(k =>
        !k.sama_kecamatan && subjKota && (k.kota || '').toLowerCase().trim() === subjKota
      )));
      combined = [...byKec, ...byKota].slice(0, 10);
    }

    // ── Statistik ───────────────────────────────────────────
    const arrH   = combined.map(p => p.harga).filter(Boolean);
    const arrHpT = combined.map(p => p.hpm_tanah).filter(Boolean);
    const arrHpB = combined.map(p => p.hpm_bgn).filter(Boolean);

    const withFmt = (st) => {
      if (!st) return null;
      return {
        ...st,
        format: {
          mean:   fmtRp(st.mean),
          median: fmtRp(st.median),
          min:    fmtRp(st.min),
          max:    fmtRp(st.max),
        },
      };
    };

    const statsHarga = withFmt(calcStats(arrH));
    const statsHpmT  = withFmt(calcStats(arrHpT));
    const statsHpmB  = withFmt(calcStats(arrHpB));

    const rekoMin    = statsHarga ? Math.round(statsHarga.median * 0.90) : null;
    const rekoMax    = statsHarga ? Math.round(statsHarga.median * 1.10) : null;
    const rekoHpmMin = (statsHpmT && subjLT) ? Math.round(statsHpmT.median * 0.90 * subjLT) : null;
    const rekoHpmMax = (statsHpmT && subjLT) ? Math.round(statsHpmT.median * 1.10 * subjLT) : null;

    // ── Simpan ke CMA_LOG ───────────────────────────────────
    const cmaId = uuidv4();
    const now   = new Date().toISOString();
    await sheetsService.appendRow(SHEETS.CMA_LOG, [
      cmaId,
      subyek.listing_id    || '',
      req.user.id,
      req.user.nama        || req.user.name || '',
      now,
      subyek.tipe_properti,
      subyek.status_transaksi,
      subyek.kecamatan,
      subyek.kota          || '',
      subyek.luas_tanah    || '',
      subyek.luas_bangunan || '',
      subyek.harga         || '',
      combined.length,
      statsHpmT  ? statsHpmT.mean    : '',
      statsHpmB  ? statsHpmB.mean    : '',
      statsHarga ? statsHarga.median : '',
      statsHarga ? statsHarga.min    : '',
      statsHarga ? statsHarga.max    : '',
      rekoMin || '',
      rekoMax || '',
      '',
    ]);

    return res.json({
      success: true,
      data: {
        cma_id:            cmaId,
        subyek,
        pembanding:        combined,
        jumlah_pembanding: combined.length,
        radius_km:         hasCoords ? radiusKm : null,
        has_coords:        hasCoords,
        statistik: {
          harga:     statsHarga,
          hpm_tanah: statsHpmT,
          hpm_bgn:   statsHpmB,
        },
        rekomendasi: {
          harga_min:         rekoMin,
          harga_max:         rekoMax,
          harga_min_format:  rekoMin    ? fmtRp(rekoMin)    : null,
          harga_max_format:  rekoMax    ? fmtRp(rekoMax)    : null,
          per_m2_min:        rekoHpmMin,
          per_m2_max:        rekoHpmMax,
          per_m2_min_format: rekoHpmMin ? fmtRp(rekoHpmMin) : null,
          per_m2_max_format: rekoHpmMax ? fmtRp(rekoHpmMax) : null,
          catatan: hasCoords
            ? `Pembanding dalam radius ${radiusKm} km + data portal kecamatan yang sama. Kisaran ±10% dari median.`
            : 'Kisaran ±10% dari median harga pembanding.',
        },
        generated_at: now,
      },
    });

  } catch (err) {
    console.error('[CMA] error:', err.message);
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
