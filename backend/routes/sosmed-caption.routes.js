/**
 * Sosmed Caption Routes — /api/v1/sosmed-caption
 * ============================================
 * Generate caption AIDA via Groq untuk posting manual ke sosmed kantor.
 * Akses: admin | principal | superadmin | kantor
 *
 * GET  /                 → List konten (listing|aset|primary|news) siap sosmed
 * POST /generate         → Generate AIDA caption via Groq (4 platform sekaligus)
 */

const express  = require('express');
const router   = express.Router();
const axios    = require('axios');
const { authMiddleware } = require('../middleware/auth.middleware');
const listingsService    = require('../services/listings.service');
const assetsService      = require('../services/assets.service');
const projectsService    = require('../services/projects.service');
const sheetsService      = require('../services/sheets.service');
const { SHEETS, COLUMNS } = require('../config/sheets.config');

const ALLOWED_ROLES = ['admin', 'principal', 'superadmin', 'kantor'];
const WEB_BASE      = 'https://www.mansionpro.id';
const GROQ_URL      = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL    = 'openai/gpt-oss-120b';

router.use(authMiddleware);

function requireRole(req, res, next) {
  if (!ALLOWED_ROLES.includes(req.user?.role)) {
    return res.status(403).json({ success: false, message: 'Akses ditolak' });
  }
  next();
}

function slugify(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[àáâãäå]/g, 'a').replace(/[èéêë]/g, 'e')
    .replace(/[ìíîï]/g, 'i').replace(/[òóôõö]/g, 'o')
    .replace(/[ùúûü]/g, 'u').replace(/[ñ]/g, 'n')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

function buildCtaUrl(type, item) {
  if (type === 'aset') return `${WEB_BASE}/asset-bank`;
  if (type === 'news') {
    const ts = item.Timestamp || '';
    // YYMMDD dari "2026-12-11T..." → "261211"
    const yymmdd = ts.length >= 10
      ? ts.substring(2, 4) + ts.substring(5, 7) + ts.substring(8, 10)
      : '';
    const slug = slugify(item.Judul);
    return `${WEB_BASE}/news/${slug}${yymmdd ? '-' + yymmdd : ''}`;
  }
  if (type === 'listing') {
    return `${WEB_BASE}/listings/${slugify(item.Judul)}-${(item.ID || '').slice(-6)}`;
  }
  if (type === 'primary') {
    return `${WEB_BASE}/projects/${slugify(item.Nama_Proyek)}-${(item.Kode_Proyek || '').slice(-6).toLowerCase()}`;
  }
  return WEB_BASE;
}

function newsRowToObj(row) {
  const obj = {};
  COLUMNS.NEWS.forEach((col, i) => { obj[col] = row[i] || ''; });
  return obj;
}

// ── GET / — List konten siap sosmed ─────────────────────────
router.get('/', requireRole, async (req, res) => {
  try {
    const { type = 'listing', search = '', page = 1, limit = 12 } = req.query;
    const pg = Math.max(1, parseInt(page));
    const lm = Math.min(50, Math.max(1, parseInt(limit)));

    let items = [];

    if (type === 'listing') {
      let listings = await listingsService.getAll({ tampilkan_di_web: true, status: 'Aktif' });
      if (search) {
        const q = search.toLowerCase();
        listings = listings.filter(l =>
          [l.Judul, l.Kota, l.Kecamatan, l.Tipe_Properti].join(' ').toLowerCase().includes(q)
        );
      }
      items = listings.map(l => ({
        id:               l.ID,
        foto:             l.Foto_Utama_URL || '',
        judul_display:    l.Judul || '',
        harga_format:     l.Harga_Format || '',
        lokasi:           [l.Kecamatan, l.Kota].filter(Boolean).join(', '),
        spek_singkat:     [
          l.Luas_Tanah    ? `LT ${l.Luas_Tanah}m²`    : '',
          l.Luas_Bangunan ? `LB ${l.Luas_Bangunan}m²`  : '',
          l.Sertifikat    || '',
        ].filter(Boolean).join(' · '),
        tipe:             l.Tipe_Properti || '',
        deskripsi:        (l.Deskripsi || '').slice(0, 600),
        existing_caption: l.Caption_Sosmed || '',
        cta_url:          buildCtaUrl('listing', l),
      }));

    } else if (type === 'aset') {
      let assets = await assetsService.getAll({ status: 'Publish' });
      assets = assets.filter(a => a.Tampilkan_di_Web === 'TRUE');
      if (search) {
        const q = search.toLowerCase();
        assets = assets.filter(a =>
          [a.Nama_Asset, a.Kota, a.Kecamatan, a.Tipe_Properti].join(' ').toLowerCase().includes(q)
        );
      }
      items = assets.map(a => ({
        id:               a.ID,
        foto:             a.Foto_1_URL || '',
        judul_display:    a.Nama_Asset || '',
        harga_format:     a.Harga_Limit_Format || '',
        lokasi:           [a.Kecamatan, a.Kota].filter(Boolean).join(', '),
        spek_singkat:     [
          a.Luas_Tanah    ? `LT ${a.Luas_Tanah}m²`    : '',
          a.Luas_Bangunan ? `LB ${a.Luas_Bangunan}m²`  : '',
          a.Sertifikat    || '',
        ].filter(Boolean).join(' · '),
        tipe:             a.Tipe_Properti || '',
        deskripsi:        [
          a.Bank_Kreditur     ? `Bank: ${a.Bank_Kreditur}` : '',
          a.Keterangan_Debitur || '',
          a.Label_Asset        || '',
        ].filter(Boolean).join('. ').slice(0, 400),
        existing_caption: a.Caption_Sosmed || '',
        cta_url:          buildCtaUrl('aset', a),
      }));

    } else if (type === 'primary') {
      let projects = await projectsService.getAll({ status: 'Publish' });
      if (search) {
        const q = search.toLowerCase();
        projects = projects.filter(p =>
          [p.Nama_Proyek, p.Kota, p.Nama_Developer].join(' ').toLowerCase().includes(q)
        );
      }
      items = projects.map(p => ({
        id:               p.ID,
        foto:             p.Foto_1_URL || '',
        judul_display:    p.Nama_Proyek || '',
        harga_format:     p.Harga_Format || '',
        lokasi:           [p.Kecamatan, p.Kota].filter(Boolean).join(', '),
        spek_singkat:     p.Tipe_Properti || '',
        tipe:             p.Tipe_Properti || '',
        deskripsi:        (p.Deskripsi || '').slice(0, 600),
        developer:        p.Nama_Developer || '',
        existing_caption: p.Caption_Sosmed || '',
        cta_url:          buildCtaUrl('primary', p),
      }));

    } else if (type === 'news') {
      const rows = await sheetsService.getRows(SHEETS.NEWS);
      let news = (rows || []).map(r => newsRowToObj(r)).filter(n => n.Judul);
      if (search) {
        const q = search.toLowerCase();
        news = news.filter(n =>
          [n.Judul, n.Kategori, n.Tags].join(' ').toLowerCase().includes(q)
        );
      }
      news.reverse(); // terbaru dulu
      items = news.map((n, idx) => ({
        id:               `news-${idx}`,
        foto:             n.Foto_URL || '',
        judul_display:    n.Judul || '',
        harga_format:     '',
        lokasi:           n.Kategori || '',
        spek_singkat:     n.Tags || '',
        tipe:             'News',
        ringkasan:        n.Ringkasan || '',
        deskripsi:        (n.Konten || n.Ringkasan || '').slice(0, 500),
        existing_caption: n.Ringkasan || '',
        cta_url:          buildCtaUrl('news', n),
        timestamp:        n.Timestamp || '',
      }));
    }

    const total  = items.length;
    const start  = (pg - 1) * lm;
    const paged  = items.slice(start, start + lm);

    res.json({
      success: true,
      data: paged,
      pagination: { total, page: pg, limit: lm, total_pages: Math.ceil(total / lm) || 1 },
    });

  } catch (e) {
    console.error('[SOSMED-CAPTION GET]', e.message);
    res.status(500).json({ success: false, message: e.message });
  }
});

// ── POST /generate — AIDA caption via Groq ───────────────────
router.post('/generate', requireRole, async (req, res) => {
  const { type, item_data } = req.body;
  if (!type || !item_data) {
    return res.status(400).json({ success: false, message: 'type dan item_data wajib diisi' });
  }

  const key = process.env.GROQ_API_KEY;
  if (!key) return res.status(503).json({ success: false, message: 'GROQ_API_KEY belum dikonfigurasi' });

  const { judul, harga, lokasi, spek, deskripsi, cta_url, ringkasan, developer } = item_data;

  let systemPrompt, userPrompt;

  if (type === 'news') {
    systemPrompt = `Kamu adalah editor konten properti Indonesia yang ahli membuat caption sosial media yang engaging. Buat caption AIDA singkat untuk mempromosikan artikel properti.

Balas HANYA dengan JSON valid (tanpa markdown code block, tanpa teks lain di luar JSON):
{"ig":"...","fb":"...","tiktok":"...","threads":"..."}`;

    userPrompt = `Judul artikel: ${judul}
Kategori: ${lokasi || 'Properti'}
Ringkasan: ${ringkasan || deskripsi?.slice(0, 300) || ''}
Link artikel: ${cta_url}

Buat 4 versi caption posting artikel ini:
- ig: 100-150 karakter. Hook menarik yang bikin penasaran. Tutup: "Link di bio 🔗" (JANGAN tulis URL-nya)
- fb: 150-220 karakter + tulis link: ${cta_url}
- tiktok: 80-120 karakter. Hook catchy/trending. Pakai 2-3 hashtag relevan.
- threads: 150-220 karakter. Conversational, ajak diskusi. Tutup dengan link: ${cta_url}`;

  } else {
    const tipeLabel  = type === 'primary' ? 'proyek properti developer' : (type === 'aset' ? 'properti lelang/eksekusi bank' : 'properti');
    const hargaLabel = type === 'aset' ? `Harga Limit Lelang: ${harga}` : `Harga: ${harga}`;
    const ctaLabel   = type === 'aset' ? `Halaman Aset: ${cta_url}` : `Link Detail: ${cta_url}`;
    const devLine    = developer ? `Developer: ${developer}\n` : '';

    // Pilih opening hook style secara acak agar caption tidak monoton
    const HOOK_STYLES = [
      'Mulai dengan pertanyaan retoris yang menyentuh kebutuhan pembaca (contoh: "Sudah berapa lama kamu menunda punya properti sendiri?")',
      'Mulai dengan fakta atau kontras mengejutkan tentang lokasi/pasar properti',
      'Mulai dengan pernyataan bold dan langsung (contoh: "Ini properti yang selalu habis duluan.")',
      'Mulai dengan narasi kedua orang "kamu" — ajak pembaca membayangkan dirinya di sana',
      'Mulai dengan angka atau data singkat yang memancing rasa ingin tahu (contoh: "1 dari 3 orang di [lokasi]...")',
      'Mulai dengan emosi nostalgia atau impian keluarga',
      'Mulai dengan FOMO — rasa urgensi bahwa kesempatan ini terbatas',
      'Mulai dengan pernyataan empati terhadap masalah pembaca (contoh: "Capek sewa? Khawatir cicilan?")',
      'Mulai dengan kalimat singkat yang langsung menyebut keunggulan terbesar properti ini',
      'Mulai dengan storytelling singkat — sebuah momen yang bisa terjadi di properti ini',
    ];
    const hookStyle = HOOK_STYLES[Math.floor(Math.random() * HOOK_STYLES.length)];

    systemPrompt = `Kamu adalah copywriter properti Indonesia profesional yang ahli membuat caption AIDA (Attention-Interest-Desire-Action) untuk sosial media. Gunakan format story narasi — BUKAN bullet list kecuali untuk IG. Bahasa Indonesia yang emosional, persuasif, dan natural. Tambahkan emoji yang relevan dan sesuai.

Balas HANYA dengan JSON valid (tanpa markdown code block, tanpa teks lain di luar JSON):
{"ig":"...","fb":"...","tiktok":"...","threads":"..."}`;

    userPrompt = `Buat 4 versi caption AIDA untuk ${tipeLabel} berikut:

Nama: ${judul}
${devLine}${hargaLabel}
Lokasi: ${lokasi}
Spesifikasi: ${spek || '-'}
Deskripsi: ${(deskripsi || '').slice(0, 500)}
${ctaLabel}

PENTING — Gaya opening kalimat pertama yang WAJIB digunakan untuk semua platform:
"${hookStyle}"
Jangan gunakan pola "Bayangkan pagi/malam di..." atau frasa klise serupa.

Format per platform (WAJIB format story AIDA, bukan daftar bullet):
- ig: 400-700 karakter. 3-4 paragraf pendek. A: opening hook emosional. I: spek/lokasi menarik. D: manfaat/mimpi. A: CTA tutup "Info lengkap → link di bio 📲" (JANGAN tulis URL)
- fb: 600-1200 karakter. Story lebih detail dan emosional. Tutup dengan: ${cta_url}
- tiktok: 150-280 karakter. Hook pendek & energik ala trending. Tutup "Cek link di bio! 🔥" (JANGAN tulis URL)
- threads: 200-420 karakter. Gaya conversational dan relatable. Tutup dengan: ${cta_url}`;
  }

  try {
    const { data } = await axios.post(
      GROQ_URL,
      {
        model:       GROQ_MODEL,
        messages:    [
          { role: 'system', content: systemPrompt },
          { role: 'user',   content: userPrompt   },
        ],
        temperature: 0.72,
        max_tokens:  3000,
      },
      { headers: { Authorization: `Bearer ${key}` }, timeout: 30000 }
    );

    const raw   = (data.choices?.[0]?.message?.content || '').trim();
    const clean = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

    let captions;
    try {
      captions = JSON.parse(clean);
    } catch {
      const match = clean.match(/\{[\s\S]*\}/);
      if (!match) throw new Error('Format respons Groq tidak valid');
      captions = JSON.parse(match[0]);
    }

    if (!captions.ig && !captions.fb) throw new Error('Respons Groq tidak lengkap');

    res.json({ success: true, data: captions });

  } catch (e) {
    console.error('[SOSMED-CAPTION GENERATE]', e.message);
    res.status(500).json({ success: false, message: 'Gagal generate caption: ' + e.message });
  }
});

module.exports = router;
