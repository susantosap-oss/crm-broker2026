/**
 * Google Sheets - Single Source of Truth (SSoT)
 * ============================================
 * SHEET TABS (10 tabs):
 *  1. LISTING          → Data properti utama
 *  2. LEADS            → Data calon pembeli/penyewa
 *  3. AGENTS           → Data agen & akun (5 role)
 *  4. TEAMS            → ★ Struktur tim
 *  5. NOTIFICATIONS    → ★ Notifikasi in-app
 *  6. ACTIVITY_LOG     → Log semua aktivitas CRM
 *  7. WA_QUEUE         → Antrean pesan WhatsApp
 *  8. TASKS            → Jadwal visit / meeting / follow-up
 *  9. PIPELINE_STAGES  → Definisi stage pipeline
 * 10. CONFIG           → Konfigurasi sistem
 *
 * ROLES: superadmin | principal | business_manager | agen | admin | koordinator
 */

const NodeCache = require('node-cache');
const _sheetsCache = new NodeCache({ stdTTL: 30, checkperiod: 60 });

const { google } = require('googleapis');

// ── Sheet Tab Names ────────────────────────────────────────
const SHEETS = {
  LISTING:           'LISTING',
  LEADS:             'LEADS',
  AGENTS:            'AGENTS',
  TEAMS:             'TEAMS',
  NOTIFICATIONS:     'NOTIFICATIONS',
  ACTIVITY_LOG:      'ACTIVITY_LOG',
  WA_QUEUE:          'WA_QUEUE',
  TASKS:             'TASKS',
  PIPELINE_STAGES:   'PIPELINE_STAGES',
  CONFIG:            'CONFIG',
  KOMISI_REQUEST:    'KOMISI_REQUEST',
  LAPORAN_HARIAN:    'LAPORAN_HARIAN',
  FAVOURITES:        'FAVOURITES',
  PROJECTS:          'PROJECTS',
  PROJECT_REFS:      'PROJECT_REFS',
  SHARE_LOG:         'SHARE_LOG',
  LISTING_AGENTS:    'LISTING_AGENTS',
  AKTIVITAS_HARIAN:  'AKTIVITAS_HARIAN',
  // ★ Fitur 2 — PA + ViGen + Meta Ads
  PA_CREDENTIALS:    'PA_CREDENTIALS',
  PA_JOBS:           'PA_JOBS',
  META_ADS_LOG:      'META_ADS_LOG',
  VIGEN_JOBS:        'VIGEN_JOBS',
  WEBHOOK_CONFIG:    'WEBHOOK_CONFIG',  // KV store konfigurasi webhook global
  // ★ Push Notifications
  PUSH_SUBSCRIPTIONS: 'PUSH_SUBSCRIPTIONS',
  // ★ Fitur 3 — Legal Dokumen + Status Sewa
  LEGAL_DOCS:    'LEGAL_DOCS',
  RENTAL_STATUS: 'RENTAL_STATUS',
  // ★ Fitur 4 — Buku Kontak WA
  WA_CONTACTS:   'WA_CONTACTS',
  // ★ Fitur 5 — Laporan Transaksi
  PAYMENT_STAGES: 'PAYMENT_STAGES',
  CANVASING:      'CANVASING',
  // ★ Fitur Asset — Properti Lelang / Eksekusi
  ASSETS:         'ASSETS',
  ASSET_EDITORS:  'ASSET_EDITORS',
  ASSET_EDIT_LOG: 'ASSET_EDIT_LOG',
  // ★ WAG Autopost — Auto-share ke WhatsApp Group Internal
  WAG_CONFIG:     'WAG_CONFIG',
  WAG_POST_LOG:   'WAG_POST_LOG',
  // ★ Materi Training — Product Knowledge files (Cloudinary)
  PRODUCT_KNOWLEDGE: 'PRODUCT_KNOWLEDGE',
  // ★ Knowledge Insight — Log konten edukasi yang dikirim ke WAG
  KNOWLEDGE_LOG: 'KNOWLEDGE_LOG',
  // ★ ELITE Partner System
  ELITE_PROGRAM:      'ELITE_PROGRAM',
  ELITE_TRANSACTIONS: 'ELITE_TRANSACTIONS',
  ELITE_CONTENT:      'ELITE_CONTENT',
  // ★ Form E-1 — Permohonan Migrasi Tim ELITE
  FORM_E1:            'FORM_E1',
  // ★ ELITE Qualification Test — Hasil ujian per agen
  ELITE_QUIZ_RESULTS: 'ELITE_QUIZ_RESULTS',
  // ★ Kontrak ELITE — Surat Perjanjian ELITE Program (public form submission)
  ELITE_KONTRAK: 'ELITE_KONTRAK',
  // ★ CameraX — Camera Roll per-agen (foto belum/sudah di-assign ke listing)
  CAMERA_ROLL:  'CAMERA_ROLL',
  // ★ Email Target Manager — database prospek email untuk Surat Penawaran
  EMAIL_TARGETS: 'EMAIL_TARGETS',
  // ★ Email Log — history pengiriman Surat Penawaran
  EMAIL_LOG:     'EMAIL_LOG',
  // ★ News — Konten berita/artikel untuk WA Blast & web
  NEWS:          'NEWS',
  // ★ Buyer Request Matching — database permintaan properti dari leads / Web Mansion
  BUYER_REQUESTS: 'BUYER_REQUESTS',
  // ★ LSP — Comparative Market Analysis log
  CMA_LOG: 'CMA_LOG',
  // ★ LSP — Perjanjian Jasa Pemasaran + Lembar Inspeksi
  LISTING_AGREEMENT: 'LISTING_AGREEMENT',
  // ★ LSP — Open House / Showing events + Buku Tamu
  OPEN_HOUSE: 'OPEN_HOUSE',
  GUEST_BOOK: 'GUEST_BOOK',
  // ★ CMA — Data Pasar Manual dari Portal (Rumah123, OLX, Lamudi, PinHome, dll)
  MARKET_COMPS: 'MARKET_COMPS',
};

// ── Column Definitions ─────────────────────────────────────
const COLUMNS = {

  LISTING: [
    'ID',                 // A
    'Tanggal_Input',      // B
    'Kode_Listing',       // C
    'Tipe_Properti',      // D
    'Status_Transaksi',   // E
    'Status_Listing',     // F
    'Judul',              // G
    'Deskripsi',          // H
    'Caption_Sosmed',     // I
    'Harga',              // J
    'Harga_Format',       // K
    'Harga_Permeter',     // K2 ★ Harga per m2
    'Harga_Permeter_Format', // K3 ★ Format harga per m2
    'Alamat',             // L
    'Kecamatan',          // M
    'Kota',               // N
    'Provinsi',           // O
    'Luas_Tanah',         // P
    'Luas_Bangunan',      // Q
    'Kamar_Tidur',        // R
    'Kamar_Mandi',        // S
    'Lantai',             // T
    'Garasi',             // U
    'Sertifikat',         // V
    'Kondisi',            // W
    'Fasilitas',          // X
    'Foto_Utama_URL',     // Y
    'Foto_2_URL',         // Z  ★ NEW
    'Foto_3_URL',         // AA ★ NEW
    'Foto_Gallery',       // AB
    'Cloudinary_IDs',     // AC
    'Agen_ID',            // AD
    'Agen_Nama',          // AE
    'Team_ID',            // AF ★ NEW
    'Koordinat_Lat',      // AG
    'Koordinat_Lng',      // AH
    'Maps_URL',           // AI
    'Tampilkan_di_Web',   // AJ
    'Featured',           // AK
    'Views_Count',        // AL
    'Created_At',         // AM
    'Updated_At',         // AN
    'Notes',              // AO
    'Project_ID',         // AP  ★ FK ke PROJECTS (jika listing dibuat dari proyek primary)
    'Link_GMaps_Personal', // AQ ★ Link Google Maps pribadi agen — hanya CRM pemilik, tidak ke publik/web
    'Nama_Pemilik',        // AR ★ Nama pemilik/vendor properti
    'Karakter_Properti',   // AS ★ Karakter/kelebihan utama properti (untuk SEO judul)
  ],

  LEADS: [
    'ID',                 // A
    'Tanggal',            // B
    'Nama',               // C
    'No_WA',              // D
    'Email',              // E
    'Sumber',             // F
    'Keterangan',         // G
    'Minat_Tipe',         // H
    'Properti_Diminati',  // I
    'Budget_Min',         // J
    'Budget_Max',         // K
    'Lokasi_Preferred',   // L
    'Status_Lead',        // M
    'Agen_ID',            // N
    'Agen_Nama',          // O
    'Last_Contact',       // P
    'Next_Follow_Up',     // Q
    'Notes',              // R
    'Score',              // S
    'Created_At',         // T
    'Updated_At',         // U
    'Tipe_Properti',      // V
    'Jenis',              // W
    'Catatan',            // X
    'Last_Activity_Date', // Y
    'Catatan_Out',        // Z
    'Is_Buyer_Request',   // AA (TRUE/FALSE)
    'Team_ID',            // AB
    'Closing_Tipe',       // AC  Secondary | Primary
    'Closing_Listing_ID', // AD  ID listing sendiri (Secondary-own)
    'Closing_Listing_Nama', // AE  Nama listing untuk display
    'Closing_Cobroke',    // AF  Detail listing cobroke / brand lain
    'Closing_Proyek',     // AG  Nama proyek (Primary)
    'Tanggal_Dihubungi',  // AH  Timestamp pertama kali agen hubungi lead
    'FU_Tanggal',         // AI ★ Tanggal follow-up terakhir (manual input)
    'FU_Keterangan',      // AJ ★ Keterangan hasil follow-up
    'FU_History',         // AK ★ JSON array riwayat semua follow-up [{tanggal,keterangan,saved_at}]
  ],

  AGENTS: [
    'ID',                 // A
    'Nama',               // B
    'Email',              // C
    'Password_Hash',      // D
    'No_WA',              // E
    'Role',               // F  superadmin|principal|business_manager|agen|admin|kantor
    'Status',             // G
    'Foto_URL',           // H
    'Join_Date',          // I
    'Listing_Count',      // J
    'Deal_Count',         // K
    'Last_Login',         // L
    'Created_At',         // M
    'Telegram_ID',        // N
    'Team_ID',            // O  ★ NEW
    'Updated_At',         // P  ★ NEW
    'No_WA_Business',     // Q  ★ WA Business number
    'Nama_Kantor',        // R  ★ Nama kantor (format: MANSION : {nama})
    'Parent_Kantor',      // S  ★ Kantor induk (e.g. MANSION : Citraland untuk Malang)
    'Nomer_LSP',          // T  ★ Nomor Lembaga Sertifikasi Profesi
    'Aktivitas_Count',    // U  ★ Jumlah aktivitas harian (untuk scoring)
    'Tampilkan_di_Web',  // V  ★ FALSE = sembunyikan dari daftar agen website publik
    'Konversi_Rate',    // W  ★ Konversi Deal/Listing atau Deal/Leads (%), ditulis CRM saat closing
    'Leads_Count',      // X  ★ Total leads diterima agen (denominator konversi Selling)
    'Split_Komisi',        // Y  ★ Split komisi e.g. "60:40", "70:30"
    'Status_Elite',        // Z  ★ "ELITE" atau ""
    'Email_App_Pass_Enc',  // AA ★ Gmail App Password (AES-256-GCM encrypted)
  ],

  // ★ NEW SHEET
  TEAMS: [
    'Team_ID',            // A
    'Nama_Team',          // B
    'Principal_ID',       // C
    'Principal_Nama',     // D
    'BM_ID',              // E  Business Manager ID
    'BM_Nama',            // F
    'Member_IDs',         // G  JSON array of agen IDs
    'Member_Names',       // H  JSON array of agen names
    'Status',             // I  Aktif/Nonaktif
    'Created_At',         // J
    'Updated_At',         // K
  ],

  // ★ NEW SHEET
  NOTIFICATIONS: [
    'Notif_ID',           // A
    'Tipe',               // B  komisi_request|buyer_request|system|task_reminder
    'Judul',              // C
    'Pesan',              // D
    'From_User_ID',       // E
    'From_User_Nama',     // F
    'To_User_ID',         // G  kosong = broadcast ke role
    'To_Role',            // H  principal|business_manager|all
    'Is_Read',            // I  TRUE/FALSE
    'Created_At',         // J
    'Link_Type',          // K  lead|listing|task|komisi
    'Link_ID',            // L
  ],

  ACTIVITY_LOG: [
    'ID',
    'Timestamp',
    'Agen_ID',
    'Agen_Nama',
    'Action_Type',
    'Entity_Type',
    'Entity_ID',
    'Description',
    'IP_Address',
    'User_Agent',
  ],

  WA_QUEUE: [
    'ID',
    'Timestamp',
    'Lead_ID',
    'Lead_Nama',
    'No_WA',
    'Pesan',
    'Tipe',
    'Status',
    'Scheduled_At',
    'Sent_At',
    'Agen_ID',
    'Error_Log',
  ],

  TASKS: [
    'ID',
    'Kode_Task',
    'Tipe',
    'Judul',
    'Status',
    'Prioritas',
    'Lead_ID',
    'Lead_Nama',
    'Lead_No_WA',
    'Listing_ID',
    'Listing_Kode',
    'Listing_Judul',
    'Agen_ID',
    'Agen_Nama',
    'Scheduled_At',
    'Duration_Menit',
    'Lokasi',
    'Koordinat_Lat',
    'Koordinat_Lng',
    'Catatan_Pre',
    'Catatan_Post',
    'Reminder_At',
    'Reminder_Sent',
    'Completed_At',
    'Outcome',
    'Pipeline_Stage_Before',
    'Pipeline_Stage_After',
    'Created_By',
    'Created_At',
    'Updated_At',
    'Attachment_URLs',
  ],

  KOMISI_REQUEST: [
    'ID',             // A
    'Tanggal',        // B
    'Agen_ID',        // C
    'Agen_Nama',      // D
    'Agen_WA',        // E
    'Listing_ID',     // F
    'Listing_Judul',  // G
    'Harga_Deal',     // H
    'Komisi_Persen',  // I
    'Komisi_Nominal', // J
    'Catatan',        // K
    'Status',         // L  Pending|Diproses|Disetujui|Ditolak
    'Reviewed_By',    // M
    'Reviewed_At',    // N
    'Created_At',     // O
  ],

  LAPORAN_HARIAN: [
    'ID',             // A
    'Tanggal',        // B
    'Admin_ID',       // C
    'Admin_Nama',     // D
    'Isi_Laporan',    // E
    'Created_At',     // F
    'Updated_At',     // G
  ],

  FAVOURITES: [
    'ID',             // A
    'Agen_ID',        // B
    'Listing_ID',     // C
    'Created_At',     // D
  ],


  // ★ PRIMARY — Proyek Developer
  PROJECTS: [
    'ID',             // A
    'Tanggal_Input',  // B
    'Kode_Proyek',    // C
    'Nama_Proyek',    // D
    'Nama_Developer', // E
    'Tipe_Properti',  // F
    'Harga_Mulai',    // G
    'Harga_Format',   // H
    'Cara_Bayar',     // I
    'Deskripsi',      // J
    'Foto_1_URL',     // K
    'Foto_2_URL',     // L
    'Cloudinary_IDs', // M
    'Caption_Sosmed', // N
    'Status',         // O  Draft|Publish
    'Created_By_ID',  // P
    'Created_By_Nama',// Q
    'Created_At',     // R
    'Updated_At',     // S
    'Notes',          // T
    'Koordinator_ID',    // U  ★ ID koordinator 1
    'Koordinator_Nama',  // V  ★ Nama koordinator 1
    'Status_Project',    // W  ★ Pending|Aktif|Nonaktif
    'Koordinator2_ID',   // X  ★ ID koordinator 2 (tandem)
    'Koordinator2_Nama', // Y  ★ Nama koordinator 2 (tandem)
    'Foto_3_URL',        // Z  ★ Foto ketiga
    'Foto_4_URL',        // AA ★ Foto keempat
    'Kota',              // AB ★ Nama Kota (untuk SEO URL web)
    'Kecamatan',         // AC ★ Area/Kecamatan (untuk SEO URL web)
  ],

  // ★ PRIMARY — Shortlink tracking per agen
  PROJECT_REFS: [
    'ID',           // A
    'Project_ID',   // B
    'Kode_Proyek',  // C
    'Agen_ID',      // D
    'Agen_Nama',    // E
    'Ref_Code',     // F
    'Short_URL',    // G
    'Click_Count',  // H
    'Last_Click_At',// I
    'Created_At',   // J
  ],

  // ★ SHARE LOG — Log share/hit oleh agen
  SHARE_LOG: [
    'ID',             // A
    'Timestamp',      // B
    'Agen_ID',        // C
    'Agen_Nama',      // D
    'Tipe_Konten',    // E  listing | project
    'Konten_ID',      // F  ID listing atau project
    'Konten_Nama',    // G  Judul listing / Nama proyek
    'Platform',       // H  wa | wa_business | instagram | tiktok | facebook
    'Koordinator_ID', // I  ID koordinator proyek (kalau tipe=project)
  ],

  // ★ LISTING_AGENTS — Junction table: Co-Ownership listing
  LISTING_AGENTS: [
    'ID',           // A  UUID row
    'Listing_ID',   // B  FK ke LISTING
    'Agen_ID',      // C  FK ke AGENTS
    'Agen_Nama',    // D  denormalized
    'Role',         // E  'owner' | 'co_own'
    'Joined_At',    // F  ISO timestamp
    'Added_By',     // G  'system' (duplicate detection) | agent_id (principal reassign)
    'Notes',        // H  opsional: "Promoted from co_own by Principal [X]"
  ],

  // ★ AKTIVITAS HARIAN — Input harian agen
  AKTIVITAS_HARIAN: [
    'ID',           // A  UUID
    'Tanggal',      // B  YYYY-MM-DD
    'Agen_ID',      // C  FK ke AGENTS
    'Agen_Nama',    // D  denormalized
    'Deskripsi',    // E  teks aktivitas harian
    'Created_At',   // F  ISO timestamp
  ],

  // ★ PA_CREDENTIALS — Kredensial PA per agen (enkripsi AES-256)
  PA_CREDENTIALS: [
    'ID',               // A  UUID
    'Agen_ID',          // B  FK ke AGENTS
    'IG_Username',      // C  Username Instagram
    'IG_Password_Enc',  // D  Password IG (AES-256 encrypted)
    'WA_Number',        // E  Nomor WA untuk blast
    'PA_Enabled',       // F  TRUE/FALSE
    'IG_Session_GCS',   // G  Path GCS auth state IG
    'WA_Session_GCS',   // H  Path GCS auth state WA
    'Created_At',       // I
    'Updated_At',       // J
    'Last_IG_Login',    // K  Timestamp login IG terakhir berhasil
    'Last_WA_Login',    // L  Timestamp login WA terakhir berhasil
    'IG_Status',        // M  active|challenge_required|not_configured
    'WA_Status',        // N  active|qr_required|not_configured
    'Zapier_Secret',    // O  UUID per-agen untuk Zapier webhook auth
    'Fonnte_Token',          // P  Token Fonnte (plain, publik)
    'IG_Session_JSON',       // Q  (legacy, tidak dipakai Graph API)
    'IG_Graph_User_ID',      // R  Instagram User ID untuk Graph API
    'IG_Graph_Access_Token', // S  Long-lived Page Access Token (60 hari)
    'FB_Page_ID',            // T  Facebook Page ID (token sama dengan IG Graph)
    'Threads_User_ID',       // U  Threads User ID (opsional, auto-resolve via /me)
    'Threads_Access_Token',  // V  Long-lived Threads token (60 hari)
    'Threads_Token_Issued_At', // W  ISO timestamp kapan token terakhir disimpan/di-refresh
  ],

  // ★ PA_JOBS — Tracking semua job OpenClaw
  PA_JOBS: [
    'ID',               // A  Job ID (UUID)
    'Agen_ID',          // B
    'Agen_Nama',        // C
    'Type',             // D  ig_reels|ig_story|wa_blast
    'Status',           // E  queued|running|completed|failed
    'Listing_ID',       // F
    'Listing_Title',    // G
    'Video_URL',        // H
    'Recipients_JSON',  // I  JSON array (untuk wa_blast)
    'Session_Number',   // J  Sesi ke-berapa hari ini
    'Logs',             // K  Log summary (string)
    'Error_Msg',        // L
    'Created_At',       // M
    'Started_At',       // N
    'Finished_At',      // O
    'Triggered_By',     // P  agent_id yang trigger
  ],

  // ★ WEBHOOK_CONFIG — KV store konfigurasi webhook global (Meta vs Zapier)
  WEBHOOK_CONFIG: [
    'Key',          // A  e.g. webhook_type | meta_verify_token | zapier_secret | meta_page_access_token
    'Value',        // B
    'Updated_At',   // C
    'Updated_By',   // D  agent_id yang terakhir update
  ],

  // ★ META_ADS_LOG — Tracking iklan Meta per listing
  META_ADS_LOG: [
    'ID',               // A
    'Listing_ID',       // B
    'Listing_Title',    // C
    'Video_URL',        // D  URL Cloudinary
    'Meta_Video_ID',    // E
    'Creative_ID',      // F
    'Ad_ID',            // G
    'Form_ID',          // H
    'Status',           // I  pending|active|paused|deleted
    'Budget',           // J
    'Created_At',       // K
    'Created_By',       // L
  ],

  // ★ VIGEN_JOBS — Tracking render video dari my-video-app
  VIGEN_JOBS: [
    'ID',               // A  Job ID
    'Listing_ID',       // B
    'Listing_Title',    // C
    'Status',           // D  pending|rendering|done|failed
    'Video_URL',        // E  URL Cloudinary setelah selesai
    'Mood',             // F  minimalis|mewah
    'Duration_Target',  // G  15|30|60 (detik)
    'Requested_By',     // H  agent_id
    'Created_At',       // I
    'Finished_At',      // J
    'Error_Msg',        // K
    'Callback_Received',// L  TRUE/FALSE
    'SID',              // M  ViGen session ID (diisi saat render mulai)
    'Voiceover_URL',    // N  Cloudinary URL audio VO (jika ada)
  ],

  // ★ PUSH_SUBSCRIPTIONS — Persistent web push subscriptions per user
  PUSH_SUBSCRIPTIONS: [
    'ID',           // A  "{userId}:{endpoint_hash}"
    'User_ID',      // B  FK ke AGENTS
    'Endpoint',     // C  Push subscription endpoint URL
    'Auth',         // D  subscription.keys.auth
    'P256dh',       // E  subscription.keys.p256dh
    'Created_At',   // F  ISO timestamp
    'Updated_At',   // G  ISO timestamp
  ],

  PIPELINE_STAGES: [
    'Stage_ID',
    'Kode',
    'Nama',
    'Urutan',
    'Deskripsi',
    'Warna_Hex',
    'Icon_FA',
    'SLA_Hari',
    'Auto_Task_Tipe',
    'Is_Terminal',
    'Aktif',
    'Created_At',
  ],

  // ★ LEGAL_DOCS — Dokumen legal properti (disimpan di Google Drive)
  LEGAL_DOCS: [
    'ID',             // A  UUID
    'Agen_ID',        // B  FK ke AGENTS (agen pemilik dokumen)
    'Nama_File',      // C  Nama file auto-generated
    'Kategori',       // D  PJB | Sewa | SPR | Lainnya
    'Drive_File_ID',  // E  Google Drive file ID
    'Drive_URL',      // F  Link view publik
    'Ukuran_KB',      // G  Ukuran file dalam KB
    'Uploaded_By',    // H  agent_id yang upload
    'Created_At',     // I  ISO timestamp
    'Catatan',        // J  opsional
    'Nama_Klien',     // K  Nama klien (wajib)
    'Nama_Pemilik',   // L  Nama pemilik / developer
    'Alamat_Unit',    // M  Alamat unit / nama proyek (wajib)
  ],

  // ★ RENTAL_STATUS — Data status sewa & reminder otomatis
  RENTAL_STATUS: [
    'ID',                 // A  UUID
    'Agen_ID',            // B  FK ke AGENTS
    'Nama_Penyewa',       // C
    'Alamat_Sewa',        // D
    'Tanggal_Mulai',      // E  ISO date YYYY-MM-DD
    'Durasi_Bulan',       // F  integer
    'Tanggal_Selesai',    // G  ISO date (dihitung saat input)
    'Status',             // H  aktif | selesai | diperpanjang | dibatalkan
    'Reminder_90_Sent',   // I  TRUE/FALSE
    'Reminder_30_Sent',   // J  TRUE/FALSE
    'Catatan',            // K  opsional
    'Created_At',         // L  ISO timestamp
    'Updated_At',         // M  ISO timestamp
    'Agen_Listing_ID',    // N ★ ID agen pemilik listing
    'Agen_Listing_Nama',  // O ★ Nama agen listing
    'Agen_Selling_ID',    // P ★ ID agen selling/penjual
    'Agen_Selling_Nama',  // Q ★ Nama agen selling
    'CoBroke',            // R ★ TRUE jika cobroke dengan agen lain
    'Hasil_FU_Reminder',  // S ★ Catatan hasil follow-up reminder perpanjang
    'Ref_ID',             // T ★ ID record sebelumnya jika ini hasil perpanjang
    'Periode_Sewa',       // U  Bulanan | Tahunan
    'Durasi_Total_Bulan', // V  3 | 6 | 12 (hanya Bulanan)
    'Periode_Ke',         // W  1, 2, 3 ... (urutan periode Bulanan)
    'Reminder_10_Sent',   // X  TRUE/FALSE (reminder 10 hari Bulanan)
    'No_WA_Penyewa',      // Y  Nomor WA customer/renter
    'Agen_CoBroke_Nama',  // Z  Nama agen cobroke (jika CoBroke=TRUE)
    'Agen_CoBroke_WA',    // AA Nomor WA agen cobroke
  ],

  // ★ CANVASING — Data canvasing lapangan agen
  CANVASING: [
    'ID',                // A  UUID
    'Tanggal_Canvasing', // B  ISO date
    'Agen_ID',           // C  FK ke AGENTS
    'Agen_Nama',         // D  denormalized
    'Alamat',            // E  Alamat properti yang ditemukan
    'Maps_URL',          // F  Link Google Maps
    'Nama_Pemilik',      // G  Nama pemilik properti
    'No_WA_Pemilik',     // H  No WA pemilik
    'Tipe_Properti',     // I  Rumah|Ruko|Tanah|Apartemen|Gudang|dll
    'Estimasi_Harga',    // J  Estimasi harga (angka)
    'Hasil',             // K  Tertarik|Follow Up|Tidak Tertarik
    'Catatan',           // L
    'Tanggal_FU',        // M  Tanggal follow up rencana
    'Status',            // N  Aktif|Converted|Tidak Jadi
    'Listing_ID',        // O  FK ke LISTING jika sudah dikonversi
    'Created_At',        // P
    'Updated_At',        // Q
  ],

  // ★ ASSETS — Properti Lelang / Eksekusi (import dari external GSheet)
  ASSETS: [
    'ID',                 // A  UUID
    'Kode_Asset',         // B  AST-RMH-2026-001
    'Tanggal_Input',      // C  YYYY-MM-DD
    'Tipe_Properti',      // D  Rumah|Ruko|Tanah|Apartemen|Gudang|Kios
    'Nama_Asset',         // E  Nama/judul properti
    'Nama_Debitur',       // F  Nama debitur (dari source)
    'No_Perkara',         // G  Nomor perkara lelang
    'Bank_Kreditur',      // H  Nama bank/kreditur
    'Alamat',             // I  Alamat lengkap
    'Kecamatan',          // J
    'Kota',               // K
    'Provinsi',           // L
    'Luas_Tanah',         // M  dalam m2
    'Luas_Bangunan',      // N  dalam m2
    'Sertifikat',         // O  SHM|HGB|AJB|SHSRS
    'Harga_Limit_Lelang', // P  Nominal (angka)
    'Harga_Limit_Format', // Q  Format: Rp X M
    'Est_Harga_Pasar',    // R  Estimasi harga pasar real (manual CRM)
    'Est_Harga_Pasar_Format', // S
    'Est_Harga_Eksekusi', // T  Estimasi harga eksekusi (manual CRM)
    'Est_Harga_Eksekusi_Format', // U
    'Keterangan_Debitur', // V  Keterangan tentang debitur (manual CRM)
    'Foto_1_URL',         // W
    'Foto_2_URL',         // X
    'Foto_3_URL',         // Y
    'Cloudinary_IDs',     // Z
    'Caption_Sosmed',     // AA
    'Status',             // AB  Draft|Publish
    'Tampilkan_di_Web',   // AC  TRUE|FALSE
    'Source_Row_ID',      // AD  ID unik dari external sheet (dedup)
    'Source_Data',        // AE  JSON raw row dari external sheet
    'Created_By_ID',      // AF
    'Created_By_Nama',    // AG
    'Created_At',         // AH
    'Updated_At',         // AI
    'Notes',              // AJ
    'Label_Asset',        // AK  Label jenis: Cassie|Lelang|dll (dari external GSheet)
    'Gmaps_Link',         // AL  URL Google Maps (paste dari GMaps oleh editor)
    'Manual_Override_Fields', // AM JSON array: field yg dikunci manual (tidak ditimpa sync)
  ],

  // ★ ASSET_EDITORS — User non-default yang diberi akses edit asset
  ASSET_EDITORS: [
    'ID',           // A  UUID
    'Agen_ID',      // B  FK ke AGENTS
    'Agen_Nama',    // C  denormalized
    'Added_By_ID',  // D  siapa yang menambahkan
    'Added_By_Nama',// E
    'Created_At',   // F
  ],

  // ★ ASSET_EDIT_LOG — Log setiap edit aset (audit trail per editor)
  ASSET_EDIT_LOG: [
    'ID',         // A  UUID
    'Timestamp',  // B  ISO datetime (tanggal + jam akses)
    'Agen_ID',    // C  FK ke AGENTS
    'Agen_Nama',  // D  denormalized
    'Kode_Asset', // E  Kode aset (AST-RMH-2026-001)
    'Asset_ID',   // F  FK ke ASSETS (UUID)
    'Aksi',       // G  "+ Foto" | "+ Info" | "+ Maps" | "+ Estimasi" | "Buat Asset" | "Publish" | "Draft" | kombinasi
    'Edit_Ke',    // H  Nomor urut edit untuk aset ini (auto-count)
  ],

  // ★ PAYMENT_STAGES — Tahap pembayaran per transaksi (1 row per lead)
  PAYMENT_STAGES: [
    'ID',             // A  UUID
    'Lead_ID',        // B  FK ke LEADS
    'Listing_ID',     // C  FK ke LISTING (opsional)
    'Tanda_Jadi',     // D  Nominal tanda jadi
    'Tgl_Tanda_Jadi', // E  Tanggal tanda jadi
    'DP1',            // F  Nominal DP pertama
    'Tgl_DP1',        // G  Tanggal DP pertama
    'DP2',            // H  Nominal DP kedua
    'Tgl_DP2',        // I  Tanggal DP kedua
    'Pelunasan',      // J  Nominal pelunasan
    'Tgl_Pelunasan',  // K  Tanggal pelunasan
    'Catatan',        // L  Catatan umum
    'Status',         // M  Berjalan | Selesai | Batal
    'Updated_By',     // N  agent_id yang update
    'Created_At',     // O
    'Updated_At',     // P
  ],

  // ★ WAG_CONFIG — Konfigurasi WhatsApp Group untuk auto-post
  WAG_CONFIG: [
    'ID',         // A  UUID
    'Group_JID',  // B  WA Group JID (xxxxx@g.us)
    'Nama_Grup',  // C  Nama display grup
    'Aktif',      // D  TRUE|FALSE
    'Tipe',       // E  listing|aset|all — target konten untuk grup ini
    'Kategori',   // F  internal|external — hanya berlaku untuk tipe listing/all
    'Created_At', // G  ISO datetime
  ],

  // ★ WAG_POST_LOG — Log setiap kiriman auto-post
  WAG_POST_LOG: [
    'ID',         // A  UUID
    'Timestamp',  // B  ISO datetime
    'Tipe',       // C  listing|aset
    'Kode_Konten',// D  Kode listing / kode aset
    'Sent',       // E  Jumlah grup berhasil
    'Failed',     // F  Jumlah grup gagal
    'Detail',     // G  JSON hasil per grup
  ],

  // ★ PRODUCT_KNOWLEDGE — Metadata file PK yang diupload via CRM (Cloudinary storage)
  PRODUCT_KNOWLEDGE: [
    'ID',           // A  UUID
    'Folder',       // B  Nama subfolder (kategori PK)
    'Filename',     // C  Nama file asli
    'URL',          // D  Cloudinary secure_url
    'MimeType',     // E  application/pdf | image/jpeg | image/png
    'Size',         // F  Bytes
    'Uploaded_By',  // G  Nama agen
    'Uploaded_At',  // H  ISO datetime
  ],

  // ★ ELITE_PROGRAM — Data program ELITE Partner per agen
  ELITE_PROGRAM: [
    'ID',                     // A  UUID
    'Agent_ID',               // B  FK ke AGENTS
    'Agen_Nama',              // C  denormalized
    'Nama_Kantor',            // D  denormalized
    'Tanggal_Mulai',          // E  YYYY-MM-DD
    'Tanggal_Berakhir',       // F  YYYY-MM-DD (Mulai + 365 hari)
    'Status',                 // G  Draft|Aktif|Non_Aktif|Evaluasi|Gugur_Expired|Gugur_Kinerja|Gugur_Manual
    'Form_E1_Verified',       // H  TRUE|FALSE
    'Form_E1_Catatan',        // I  Catatan Form E-1
    'Form_E1_Tgl',            // J  Tanggal verifikasi
    'EQT_Nilai',              // K  Nilai EQT (angka)
    'EQT_Verified',           // L  TRUE|FALSE
    'EQT_Tgl',                // M  Tanggal verifikasi EQT
    'Kontrak_Verified',       // N  TRUE|FALSE
    'Kontrak_Tgl',            // O  Tanggal verifikasi kontrak
    'Target_Kuartal_Nilai',   // P  Target per kuartal (angka)
    'Target_Kuartal_Verified',// Q  TRUE|FALSE
    'Target_Kuartal_Tgl',     // R  Tanggal verifikasi target
    'Split_Sebelumnya',       // S  Split sebelum ELITE (untuk rollback)
    'Alasan_NonAktif',        // T  Alasan jika gugur/nonaktif
    'Notif_60_Terkirim',      // U  TRUE|FALSE — 60-day warning sent
    'Dibuat_Oleh',            // V  agent_id yang membuat
    'Dibuat_Pada',            // W  ISO datetime
    'Diperbarui_Pada',        // X  ISO datetime
    'Evaluasi_Sejak',         // Y  ISO date — tanggal status berubah ke Evaluasi
    'Notif_Eval_Terkirim',    // Z  TRUE|FALSE — pre-eval H-7 warning sent (di-reset tiap kuartal)
  ],

  // ★ ELITE_TRANSACTIONS — Transaksi per agen ELITE
  ELITE_TRANSACTIONS: [
    'ID',                // A  ELTRX-0001
    'Elite_Program_ID',  // B  FK ke ELITE_PROGRAM
    'Agent_ID',          // C  FK ke AGENTS
    'Agen_Nama',         // D  denormalized
    'Tanggal',           // E  YYYY-MM-DD
    'Bulan',             // F  YYYY-MM
    'Alamat_Transaksi',  // G  Alamat properti transaksi
    'Tipe',              // H  Jual|Sewa
    'Co_Broke',          // I  TRUE|FALSE
    'Nilai_Transaksi',   // J  Nominal transaksi (angka)
    'Komisi_Persen',     // K  Persentase komisi
    'Nilai_Komisi',      // L  Nominal komisi
    'Nilai_Efektif',     // M  Co_Broke=TRUE → ×50%, else full
    'Dibuat_Pada',       // N  ISO datetime
    'Diperbarui_Pada',   // O  ISO datetime
    'Ref_No_Transaksi',  // P  Nomer Transaksi dari ZKomisi (dedup key auto-sync)
    'Sumber',            // Q  manual|zkomisi_auto
  ],

  // ★ ELITE_CONTENT — Konten program ELITE (single row data)
  ELITE_CONTENT: [
    'Penjelasan_Program', // A  Teks penjelasan program
    'Ketentuan_Program',  // B  Teks ketentuan program
    'Cara_Daftar',        // C  Teks cara mendaftar
    'Updated_By',         // D  Nama admin terakhir update
    'Updated_At',         // E  ISO datetime
  ],

  // ★ FORM_E1 — Permohonan Migrasi Tim ELITE (public form submission)
  FORM_E1: [
    'ID',                  // A  UUID
    'Tanggal_Submit',      // B  ISO datetime
    // A. Data Diri
    'Nama_Lengkap',        // C
    'Kode_Agent',          // D
    'No_WA',               // E
    'Email',               // F
    'Team_Leader_BM',      // G  Nama Team Leader / BM
    'Project_Manager_PM',  // H  Nama Project Manager
    'Tanggal_Bergabung',   // I  YYYY-MM-DD
    // B. Prasyarat (Ya/Tidak)
    'Kriteria_1_MBT',      // J  Selesai MBT D1 & D2
    'Kriteria_2_Closing',  // K  Min 1x closing
    'Kriteria_3_SP',       // L  Bebas sanksi/SP
    'Kriteria_4_Biaya',    // M  Biaya promosi mandiri
    // C. Pernyataan (TRUE/FALSE)
    'Pernyataan_Target',   // N  Target Rp 3M/kuartal
    'Pernyataan_EQT',      // O  Bersedia EQT min 80
    'Pernyataan_Admin',    // P  UTJ ke escrow 1x24 jam
    'Pernyataan_Sanksi',   // Q  Terima degradasi jika gagal
    'Pernyataan_NDA',      // R  Jaga kerahasiaan komisi 70%
    // D. Persetujuan
    'Tanggal_Pengajuan',   // S  YYYY-MM-DD (diisi agen)
    // Admin
    'Status',              // T  Pending/Diproses/Disetujui/Ditolak
    'Catatan_Admin',       // U  Catatan internal admin
  ],

  // ★ ELITE_QUIZ_RESULTS — Hasil EQT per attempt
  ELITE_QUIZ_RESULTS: [
    'ID',               // A  UUID
    'Agent_ID',         // B  FK ke AGENTS
    'Agen_Nama',        // C  denormalized
    'Nama_Kantor',      // D  denormalized
    'Tanggal',          // E  ISO datetime
    'Nilai',            // F  angka 0-20
    'Persen',           // G  angka 0-100
    'Status',           // H  Lulus | Tidak_Lulus
    'Waktu_Detik',      // I  detik pengerjaan
    'Attempt_Ke',       // J  urutan attempt ke-N agen ini
    'Jawaban_JSON',     // K  JSON string jawaban per soal
    'Notif_Retake_Terkirim', // L  TRUE jika WA "Q Test aktif kembali" sudah dikirim (khusus Tidak_Lulus)
    'Attempt_ID',       // M  UUID dibuat client saat quiz dimulai (idempotency key)
  ],

  // ★ ELITE_KONTRAK — Surat Perjanjian ELITE Program (public form submission)
  ELITE_KONTRAK: [
    'ID',                // A  UUID
    'Tanggal_Submit',    // B  ISO datetime
    'Nama_Lengkap',      // C  Nama agen sesuai KTP
    'Nomor_KTP',         // D
    'Alamat_Domisili',   // E
    'Asal_Kantor',       // F  Kantor Mansion asal
    'No_WA',             // G  untuk matching ke AGENTS/ELITE_PROGRAM
    'Setuju',            // H  TRUE|FALSE — centang [v] Setuju dengan Perjanjian
    'Program_Synced',    // I  TRUE|FALSE — berhasil auto-update ELITE_PROGRAM
    'IP_Address',        // J  jejak submission
  ],

  // ★ CAMERA_ROLL — Foto yang diambil via CameraX, bisa di-assign ke listing kapan saja
  CAMERA_ROLL: [
    'ID',            // A  UUID
    'Agent_ID',      // B  FK ke AGENTS
    'Agent_Nama',    // C
    'Sesi_Label',    // D  Label lokasi (nama jalan/area, diisi agen, opsional)
    'Foto_URL',      // E  Cloudinary secure_url
    'Cloudinary_ID', // F  public_id untuk delete
    'Listing_ID',    // G  FK ke LISTING — kosong = belum di-assign
    'Listing_Judul', // H  cache judul listing (diisi saat assign)
    'Tanggal',       // I  YYYY-MM-DD
    'Created_At',    // J  ISO datetime
  ],

  // ★ EMAIL_TARGETS — Database email target untuk Surat Penawaran
  EMAIL_TARGETS: [
    'ID',           // A  UUID
    'Email',        // B  alamat email target
    'Nama_Kontak',  // C  nama PIC / perusahaan (opsional)
    'Kategori',     // D  Hotel | Kos | Investor | Developer | Lainnya
    'Kota',         // E  kota/area target
    'Catatan',      // F  catatan bebas
    'Ditambah_Oleh',// G  Agent_ID yang input
    'Created_At',   // H  ISO datetime
  ],

  // ★ EMAIL_LOG — History pengiriman Surat Penawaran
  EMAIL_LOG: [
    'ID',           // A  UUID
    'Timestamp',    // B  ISO datetime kirim
    'Agent_ID',     // C  siapa yang kirim
    'Agent_Nama',   // D
    'Ref_Type',     // E  listing | aset | primary
    'Ref_ID',       // F  ID listing/aset/primary
    'Ref_Judul',    // G  judul properti (cache)
    'Email_To',     // H  email tujuan (bisa multi, pisah koma)
    'Subject',      // I
    'Status',       // J  Terkirim | Gagal
    'Error_Msg',    // K  pesan error jika gagal
  ],

  // ★ NEWS — Konten berita/artikel untuk WA Blast & website (tab sudah ada di GSheet)
  NEWS: [
    'Timestamp',    // A  waktu input (ISO atau dari GForm)
    'Judul',        // B  headline berita
    'Kategori',     // C  Tips Properti | Regulasi | Market Update | Info Kantor
    'Ringkasan',    // D  teks pendek untuk WA caption (~200 karakter)
    'Konten',       // E  isi artikel lengkap
    'Foto_URL',     // F  URL cover image (Cloudinary / link langsung)
    'Updated_At',   // G  ISO datetime terakhir update
    'Tags',         // H  tag pisah koma, mis. "properti,surabaya"
  ],

  // ★ BUYER_REQUESTS — Database buyer/renter request + hasil matching listing
  BUYER_REQUESTS: [
    'ID',              // A  UUID
    'Tanggal',         // B  ISO datetime
    'Lead_ID',         // C  FK ke LEADS (kosong jika dari web webhook)
    'Nama_User',       // D  Nama customer (tanpa No_WA, tanpa alamat)
    'Area_Minat',      // E  Lokasi/area yang diminati
    'Kategori',        // F  Secondary|Primary|Aset
    'Tipe_Properti',   // G  Tipe properti diminati (Rumah, Ruko, dll)
    'Budget_Min',      // H  Budget minimum (angka)
    'Budget_Max',      // I  Budget maksimum (angka)
    'Jenis',           // J  Beli|Sewa
    'Sumber_Leads',    // K  Web_Mansion | Agen [nama]
    'Agen_Input_ID',   // L  ID agen yang input (kosong jika dari web)
    'Agen_Input_Nama', // M  Nama agen yang input
    'Status_Match',    // N  Tersedia|Tidak_Tersedia
    'Match_Count',     // O  Jumlah listing yang cocok
    'Match_IDs',       // P  JSON array listing IDs yang cocok
    'Notif_WA_Sent',   // Q  TRUE|FALSE — notif sudah dikirim ke agen listing
    'Created_At',      // R  ISO datetime
  ],

  // ★ LISTING_AGREEMENT — Perjanjian Jasa Pemasaran + Lembar Inspeksi
  LISTING_AGREEMENT: [
    'ID',                // A  UUID
    'Listing_ID',        // B  FK ke LISTING
    'Agen_ID',           // C  FK ke AGENTS
    'Agen_Nama',         // D  denormalized
    'Jenis',             // E  Eksklusif | Open
    'Tanggal_Mulai',     // F  YYYY-MM-DD
    'Tanggal_Berakhir',  // G  YYYY-MM-DD
    'Komisi_Persen',     // H  angka (%)
    'Nama_Pemilik',      // I  nama pemilik properti
    'No_WA_Pemilik',     // J  nomor WA pemilik
    'Alamat_Properti',   // K  dari listing
    'Harga_Listing',     // L  harga properti (angka)
    'Kondisi_Atap',      // M  Baik|Cukup|Kurang|Tidak_Dicek
    'Kondisi_Dinding',   // N
    'Kondisi_Lantai',    // O
    'Kondisi_Listrik',   // P
    'Kondisi_Air',       // Q
    'Sertifikat_Ada',    // R  TRUE|FALSE
    'IMB_PBG_Ada',       // S  TRUE|FALSE
    'Catatan_Inspeksi',  // T  textarea
    'Foto_Inspeksi_URLs',// U  JSON array URL Cloudinary (maks 6)
    'Status',            // V  Aktif|Berakhir|Dibatalkan
    'Perjanjian_Doc_ID', // W  LEGAL_DOCS ID → Google Drive PDF perjanjian
    'Perjanjian_URL',    // X  Google Drive view URL
    'Inspeksi_Doc_ID',   // Y  LEGAL_DOCS ID → Google Drive PDF inspeksi
    'Inspeksi_URL',      // Z  Google Drive view URL
    'Catatan',           // AA catatan umum
    'Created_At',        // AB ISO datetime
    'Updated_At',        // AC ISO datetime
  ],

  // ★ OPEN_HOUSE — Event Open House / Showing per listing
  OPEN_HOUSE: [
    'ID',           // A  UUID
    'Listing_ID',   // B  FK ke LISTING
    'Agen_ID',      // C  FK ke AGENTS
    'Agen_Nama',    // D  denormalized
    'Tipe',         // E  Open_House | Showing
    'Tanggal',      // F  YYYY-MM-DD
    'Jam_Mulai',    // G  HH:MM
    'Jam_Selesai',  // H  HH:MM
    'Lokasi',       // I  alamat spesifik event
    'Token',        // J  16-char hex (URL buku tamu publik)
    'Jumlah_Tamu',  // K  counter (auto-update saat tamu submit)
    'Status',       // L  Aktif | Selesai | Dibatalkan
    'Catatan',      // M  opsional
    'Created_At',   // N  ISO datetime
  ],

  // ★ GUEST_BOOK — Buku Tamu Open House / Showing
  GUEST_BOOK: [
    'ID',          // A  UUID
    'Event_ID',    // B  FK ke OPEN_HOUSE
    'Listing_ID',  // C  FK ke LISTING (denormalized)
    'Nama_Tamu',   // D
    'No_WA',       // E
    'Email',       // F  opsional
    'Asal_Kota',   // G  opsional
    'Minat',       // H  Beli | Sewa | Lihat | Lainnya
    'Catatan',     // I  opsional
    'Lead_ID',     // J  FK ke LEADS (auto-created atau existing)
    'Created_At',  // K  ISO datetime
  ],

  // ★ CMA_LOG — Log Comparative Market Analysis per agen
  CMA_LOG: [
    'ID',                   // A  UUID
    'Listing_ID',           // B  FK ke LISTING (kosong jika input manual)
    'Agen_ID',              // C  FK ke AGENTS
    'Agen_Nama',            // D  denormalized
    'Tanggal',              // E  ISO datetime
    'Tipe_Properti',        // F
    'Status_Transaksi',     // G  Jual|Sewa
    'Kecamatan',            // H
    'Kota',                 // I
    'Luas_Tanah_Subyek',    // J  m²
    'Luas_Bangunan_Subyek', // K  m²
    'Harga_Subyek',         // L  angka
    'Jumlah_Pembanding',    // M  jumlah listing komparabel
    'Rata2_HPM_Tanah',      // N  rata-rata harga/m² tanah
    'Rata2_HPM_Bgn',        // O  rata-rata harga/m² bangunan
    'Median_Harga',         // P  median harga pembanding
    'Harga_Min',            // Q  harga minimum pembanding
    'Harga_Max',            // R  harga maksimum pembanding
    'Harga_Reko_Min',       // S  rekomendasi harga bawah (median−10%)
    'Harga_Reko_Max',       // T  rekomendasi harga atas (median+10%)
    'PDF_URL',              // U  URL PDF jika sudah diupload (opsional)
  ],

  // ★ MARKET_COMPS — Data harga pembanding dari portal properti (manual input)
  MARKET_COMPS: [
    'ID',              // A  UUID
    'Tanggal_Input',   // B  YYYY-MM-DD
    'Sumber',          // C  Rumah123|OLX|Lamudi|PinHome|Lainnya
    'Judul',           // D  nama/judul listing di portal
    'Alamat',          // E  alamat lengkap
    'Kecamatan',       // F
    'Kota',            // G
    'Tipe_Properti',   // H  Rumah|Ruko|Tanah|Apartemen|Gudang|Kios
    'Status_Transaksi',// I  Jual|Sewa
    'Harga',           // J  angka
    'Luas_Tanah',      // K  m²
    'Luas_Bangunan',   // L  m²
    'Kamar_Tidur',     // M
    'Kamar_Mandi',     // N
    'Koordinat_Lat',   // O  decimal latitude
    'Koordinat_Lng',   // P  decimal longitude
    'URL_Sumber',      // Q  link ke listing di portal
    'Catatan',         // R
    'Agen_ID',         // S
    'Agen_Nama',       // T
    'Created_At',      // U  ISO datetime
  ],

  // ★ KNOWLEDGE_LOG — Log konten insight yang dikirim ke WAG
  KNOWLEDGE_LOG: [
    'ID',           // A  UUID
    'Timestamp',    // B  ISO datetime
    'Nama_Agen',    // C  Nama pengirim
    'Agen_ID',      // D  ID pengirim
    'Kategori',     // E  umum|aset
    'Topik_Hint',   // F  hint topik opsional
    'Judul',        // G  Judul konten yang dipilih
    'Konten',       // H  Isi konten lengkap
    'Grup_JID',     // I  WA Group JID
    'Grup_Nama',    // J  Nama grup WAG
    'Status',       // K  sent|preview_only
  ],

};

// ── Role Hierarchy ─────────────────────────────────────────
const ROLES = {
  SUPERADMIN:       'superadmin',
  PRINCIPAL:        'principal',
  KANTOR:           'kantor',           // ★ Role kantor: privilege = principal, hidden dari member
  BUSINESS_MANAGER: 'business_manager',
  PROJECT_MANAGER:  'project_manager',  // ★ Manajer proyek primary/developer
  AGEN:             'agen',
  ADMIN:            'admin',
  KOORDINATOR:      'koordinator',
};

// Role levels untuk perbandingan hierarki
const ROLE_LEVEL = {
  superadmin:       5,
  principal:        4,
  kantor:           4,  // ★ Sama level dengan principal; penerima webhook Meta Ads
  business_manager: 3,
  project_manager:  2,  // ★ Setara admin; fokus proyek developer
  admin:            2,
  agen:             1,
  koordinator:      1,  // sama dengan agen; hak tambahan ditambah eksplisit per route
};

// ── Google Sheets Auth ─────────────────────────────────────
let _auth   = null;
let _sheets = null;

function getGoogleAuth() {
  if (_auth) return _auth;
  const privateKey  = process.env.GOOGLE_PRIVATE_KEY;
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  if (privateKey && clientEmail) {
    _auth = new google.auth.JWT({
      email: clientEmail,
      key: privateKey.replace(/\\n/g, '\n'),
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
  } else {
    _auth = new google.auth.GoogleAuth({
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
  }
  return _auth;
}

function getSheetsClient() {
  if (_sheets) return _sheets;
  _sheets = google.sheets({ version: 'v4', auth: getGoogleAuth() });
  return _sheets;
}

let _driveAuth = null;
let _drive = null;

function getDriveClient() {
  if (_drive) return _drive;
  const privateKey  = process.env.GOOGLE_PRIVATE_KEY;
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  if (privateKey && clientEmail) {
    _driveAuth = new google.auth.JWT({
      email: clientEmail,
      key: privateKey.replace(/\\n/g, '\n'),
      scopes: ['https://www.googleapis.com/auth/drive'],
    });
  } else {
    _driveAuth = new google.auth.GoogleAuth({
      scopes: ['https://www.googleapis.com/auth/drive'],
    });
  }
  _drive = google.drive({ version: 'v3', auth: _driveAuth });
  return _drive;
}

const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_ID;

module.exports = {
  SHEETS,
  COLUMNS,
  ROLES,
  ROLE_LEVEL,
  SPREADSHEET_ID,
  getGoogleAuth,
  getSheetsClient,
  getDriveClient,
};
