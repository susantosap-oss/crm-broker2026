/**
 * Knowledge Insight Service
 * Generate konten edukasi properti via Groq AI + kirim ke WAG via Fonnte
 */
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const sheetsService = require('./sheets.service');
const { SHEETS } = require('../config/sheets.config');

const GROQ_URL   = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'openai/gpt-oss-120b';

const INSIGHT_ROLES = ['superadmin', 'principal', 'kantor', 'admin'];

function _systemPrompt(kategori) {
  const base = `FORMAT WAJIB — gunakan WhatsApp markdown:
• *teks bold* untuk istilah penting & poin utama
• _teks italic_ untuk tips/catatan di akhir
• Gunakan emoji sebagai bullet (contoh: 🔑 📋 ✅ ⚠️ 💡) — JANGAN pakai penomoran 1) 2) 3)
• Struktur konten: pembuka singkat → 3-4 poin utama (masing2 diawali emoji) → tips agen di baris terakhir
• Panjang konten: 150-200 kata
• Bahasa Indonesia profesional, judul max 60 karakter

Balas HANYA dengan JSON valid (array), tanpa markdown code block, tanpa teks lain di luar JSON:
[
  {"judul":"...","preview":"2 kalimat pertama tanpa formatting...","konten":"konten dengan WhatsApp markdown..."},
  {"judul":"...","preview":"...","konten":"..."},
  {"judul":"...","preview":"...","konten":"..."}
]`;

  if (kategori === 'aset') {
    return `Kamu adalah trainer properti Indonesia spesialis aset lelang perbankan.
Buat 3 konten edukasi BERBEDA untuk meningkatkan pengetahuan agen tentang aset lelang/eksekusi bank.
Topik: proses lelang KPKNL, risiko & peluang NPL, balik nama aset lelang, due diligence, AYDA, Hak Tanggungan, verifikasi SHM/SHGB, strategi penawaran lelang, dll.
Konten untuk AGEN — bukan pembeli/investor.
${base}`;
  }
  return `Kamu adalah trainer properti Indonesia profesional.
Buat 3 konten edukasi BERBEDA untuk meningkatkan pengetahuan agen properti umum.
Topik: sertifikat (SHM, SHGB, HP, SHSRS), proses KPR & syarat bank, regulasi properti terbaru, teknik marketing listing, negosiasi properti, due diligence, pajak jual-beli (BPHTB, PPh), AJB & PPAT, IMB/PBG, dll.
Konten untuk AGEN — fokus menambah kapasitas pengetahuan.
${base}`;
}

async function generateInsight(kategori, hint = '') {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY belum dikonfigurasi');

  const userMsg = hint?.trim()
    ? `Buat 3 konten insight properti dengan fokus topik: "${hint.trim()}"`
    : 'Buat 3 konten insight properti yang beragam dan relevan';

  const { data } = await axios.post(
    GROQ_URL,
    {
      model:       GROQ_MODEL,
      messages:    [
        { role: 'system', content: _systemPrompt(kategori) },
        { role: 'user',   content: userMsg },
      ],
      temperature: 0.75,
      max_tokens:  4000,
    },
    { headers: { Authorization: `Bearer ${key}` }, timeout: 30000 }
  );

  const raw = data.choices?.[0]?.message?.content || '';
  const clean = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();

  let options;
  try {
    options = JSON.parse(clean);
  } catch {
    // Fallback: coba ekstrak array dari string
    const match = clean.match(/\[[\s\S]*\]/);
    if (!match) throw new Error('Format respons Groq tidak valid');
    options = JSON.parse(match[0]);
  }

  if (!Array.isArray(options) || !options.length) throw new Error('Respons Groq kosong');
  return options.slice(0, 3).map(o => ({
    judul:   String(o.judul   || '').trim(),
    preview: String(o.preview || '').trim(),
    konten:  String(o.konten  || '').trim(),
  }));
}

async function sendToWAG(jid, message) {
  const token = process.env.FONNTE_TOKEN;
  if (!token) throw new Error('FONNTE_TOKEN belum dikonfigurasi');

  const form = new FormData();
  form.append('target',      jid);
  form.append('message',     message);
  form.append('countryCode', '62');

  const res = await fetch('https://api.fonnte.com/send', {
    method:  'POST',
    headers: { Authorization: token },
    body:    form,
  });
  const result = await res.json();
  if (!result.status) throw new Error(result.reason || 'Fonnte kirim gagal');
  return result;
}

async function logInsight({ namaAgen, agenId, kategori, hint, judul, konten, grupJid, grupNama, status }) {
  const row = [
    uuidv4(),
    new Date().toISOString(),
    namaAgen  || '',
    agenId    || '',
    kategori  || '',
    hint      || '',
    judul     || '',
    konten    || '',
    grupJid   || '',
    grupNama  || '',
    status    || 'sent',
  ];
  await sheetsService.appendRow(SHEETS.KNOWLEDGE_LOG, row);
}

async function getWagGroups() {
  const rows = await sheetsService.getRows(SHEETS.WAG_CONFIG);
  return (rows || [])
    .filter(r => r[3] === 'TRUE')
    .map(r => ({ id: r[0], jid: r[1], nama: r[2] }));
}

async function getLogs(limit = 50) {
  const rows = await sheetsService.getRows(SHEETS.KNOWLEDGE_LOG);
  return (rows || [])
    .reverse()
    .slice(0, limit)
    .map(r => ({
      id:        r[0],
      timestamp: r[1],
      namaAgen:  r[2],
      kategori:  r[4],
      hint:      r[5],
      judul:     r[6],
      grupNama:  r[9],
      status:    r[10],
    }));
}

module.exports = { generateInsight, sendToWAG, logInsight, getWagGroups, getLogs, INSIGHT_ROLES };
