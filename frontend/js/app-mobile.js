
// ── Force Logout All Devices (superadmin) ─────────────
async function forceLogoutAllDevices() {
  if (!confirm('⚠️ Semua agen akan di-logout dari semua device.\nLanjutkan?')) return;
  try {
    const r = await API.post('/agents/force-logout-all', {});
    showToast('✅ ' + r.message, 'success');
  } catch (e) { showToast('Gagal: ' + e.message, 'error'); }
}

// ── PR 2: LOGOUT FIX
// ─────────────────────────────────────────────────────────
function logout() { doLogout(); }

// ─────────────────────────────────────────────────────────
// SETTINGS / PROFILE STATE (PR 5,6)
// ─────────────────────────────────────────────────────────
let _profileData = {
  nama: '',
  wa: '',
  status: 'Aktif',
  photoUrl: '',
  logoUrl: '',
  _pendingPhotoFile: null,
  _pendingLogoFile: null,
};

// ── CRA Badge — set of agent names that have Nomer_LSP ──────
let _craNames = new Set(); // populated after login via /agents
function craHTML(name) {
  if (!name) return escapeHtml(name || '');
  const isCRA = _craNames.has(name.trim());
  return escapeHtml(name) + (isCRA ? ', CRA' : '') +
    (isCRA ? ' <span title="CRA Verified" style="display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;border-radius:50%;background:#2563EB;flex-shrink:0;vertical-align:middle;margin-left:2px"><i class="fa-solid fa-check" style="color:#fff;font-size:7px"></i></span>' : '');
}
async function _loadCraNames() {
  try {
    const res = await API.get('/agents');
    _craNames = new Set((res.data || []).filter(a => a.Nomer_LSP).map(a => (a.Nama || '').trim()));
  } catch (_) {}
}

function loadProfileFromStorage() {
  try {
    const saved = localStorage.getItem('crm_profile');
    if (saved) Object.assign(_profileData, JSON.parse(saved));
  } catch (_) {}
}

function saveProfileToStorage() {
  const { nama, wa, status, photoUrl, logoUrl } = _profileData;
  localStorage.setItem('crm_profile', JSON.stringify({ nama, wa, status, photoUrl, logoUrl }));
}

function applyProfileToUI() {
  const initial = (_profileData.nama || STATE?.user?.nama || 'A').charAt(0).toUpperCase();
  const photo = _profileData.photoUrl;
  const logo  = _profileData.logoUrl;
  const status = _profileData.status || 'Aktif';
  const statusColor = status === 'Aktif' ? '#4ade80' : '#9ca3af';
  const statusText = status === 'Aktif' ? '● Aktif' : '✈ Cuti';

  // Avatar everywhere
  ['dash-avatar-img','sidebar-avatar-img','topnav-avatar-img'].forEach(id => {
    const img = document.getElementById(id);
    if (!img) return;
    if (photo) { img.src = photo; img.style.display = 'block'; }
    else { img.style.display = 'none'; }
  });
  ['dash-avatar-letter','sidebar-avatar','topnav-avatar'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = initial;
    el.style.display = photo ? 'none' : '';
  });

  // Logo everywhere
  // logo static di HTML — tidak perlu JS

  // Status badges
  const heroStatus = document.getElementById('hero-status');
  if (heroStatus) { heroStatus.textContent = statusText; heroStatus.style.color = statusColor; }
  const sidebarStatus = document.getElementById('sidebar-status');
  if (sidebarStatus) { sidebarStatus.textContent = statusText; sidebarStatus.style.color = statusColor; }
}

function openSettings() {
  const u = STATE?.user || {};
  const d = _profileData;
  setVal('set-nama', d.nama || u.nama || '');
  setVal('set-wa',     d.wa     || u.no_wa    || '');
  setVal('set-wa-biz', d.waBiz  || u.no_wa_biz || '');

  // Photo preview in settings
  const sImg = document.getElementById('set-avatar-img');
  const sLet = document.getElementById('set-avatar-letter');
  if (d.photoUrl) { sImg.src = d.photoUrl; sImg.style.display='block'; sLet.style.display='none'; }
  else { sImg.style.display='none'; sLet.style.display=''; sLet.textContent=(d.nama||u.nama||'A').charAt(0).toUpperCase(); }

  // Tampilkan Ganti Password hanya untuk agen & business_manager
  const passSection = document.getElementById('set-password-section');
  if (passSection) {
    const showPass = ['agen','business_manager'].includes(u.role);
    passSection.style.display = showPass ? 'block' : 'none';
  }
  // Reset password fields
  ['set-pass-old','set-pass-new','set-pass-confirm'].forEach(id => setVal(id, ''));

  setStatus(d.status || 'Aktif');
  // Tampilkan danger zone untuk superadmin
  const dz = document.getElementById('superadmin-danger-zone');
  const _adminRoles = ['superadmin','admin','principal','kantor'];
  if (dz) dz.style.display = _adminRoles.includes(STATE.user?.role) ? 'block' : 'none';
  openModal('modal-settings');
}

function previewSettingsPhoto(input) {
  const file = input.files[0]; if (!file) return;
  _profileData._pendingPhotoFile = file;
  const url = URL.createObjectURL(file);
  const img = document.getElementById('set-avatar-img');
  const let_ = document.getElementById('set-avatar-letter');
  img.src = url; img.style.display = 'block'; let_.style.display = 'none';
}



function setStatus(status) {
  _profileData.status = status;
  const ab = document.getElementById('btn-status-aktif');
  const cb = document.getElementById('btn-status-cuti');
  if (ab) {
    ab.style.borderWidth = status==='Aktif'?'2px':'1px';
    ab.style.borderColor = status==='Aktif'?'rgba(34,197,94,0.6)':'rgba(255,255,255,0.1)';
    ab.style.background  = status==='Aktif'?'rgba(34,197,94,0.15)':'transparent';
    ab.style.color       = status==='Aktif'?'#4ade80':'rgba(255,255,255,0.45)';
    ab.style.fontWeight  = status==='Aktif'?'700':'400';
  }
  if (cb) {
    cb.style.borderWidth = status==='Cuti'?'2px':'1px';
    cb.style.borderColor = status==='Cuti'?'rgba(156,163,175,0.6)':'rgba(255,255,255,0.1)';
    cb.style.background  = status==='Cuti'?'rgba(156,163,175,0.15)':'transparent';
    cb.style.color       = status==='Cuti'?'#d1d5db':'rgba(255,255,255,0.45)';
    cb.style.fontWeight  = status==='Cuti'?'700':'400';
  }
}

// ─────────────────────────────────────────────────────────
// CANVA PROFILE PHOTO PIPELINE
// ─────────────────────────────────────────────────────────
let _canvaProgressTimers = [];

function _setCanvaProgress(pct, label) {
  const bar  = document.getElementById('canva-progress-bar');
  const step = document.getElementById('canva-progress-step');
  const pctEl = document.getElementById('canva-progress-pct');
  if (bar)  bar.style.width  = pct + '%';
  if (step) step.textContent = label;
  if (pctEl) pctEl.textContent = pct + '%';
}

function _showCanvaOverlay(show) {
  const el = document.getElementById('canva-progress-overlay');
  if (!el) return;
  el.style.display = show ? 'flex' : 'none';
  if (!show) {
    _canvaProgressTimers.forEach(clearTimeout);
    _canvaProgressTimers = [];
  }
}

function _startCanvaFakeProgress() {
  // Simulasi progress — backend bisa butuh 15-60 detik
  const timeline = [
    { delay: 0,     pct: 8,  label: '📤 Mengupload foto...' },
    { delay: 1500,  pct: 22, label: '🎨 Menghubungi Canva...' },
    { delay: 4000,  pct: 40, label: '🖼 Menerapkan template...' },
    { delay: 12000, pct: 58, label: '⏳ Menunggu proses Canva...' },
    { delay: 25000, pct: 72, label: '📥 Mengekspor hasil...' },
    { delay: 40000, pct: 83, label: '☁️ Menyimpan ke CDN...' },
    { delay: 50000, pct: 90, label: '📋 Menyimpan URL...' },
  ];
  _canvaProgressTimers = timeline.map(({ delay, pct, label }) =>
    setTimeout(() => {
      if (document.getElementById('canva-progress-overlay')?.style.display === 'flex') {
        _setCanvaProgress(pct, label);
      }
    }, delay)
  );
}

async function uploadProfilePhotoCanva(file) {
  _showCanvaOverlay(true);
  _setCanvaProgress(0, 'Menyiapkan...');
  _startCanvaFakeProgress();

  try {
    const formData = new FormData();
    formData.append('photo', file);
    const res = await API.post('/agents/profile-photo/canva', formData, true);
    _setCanvaProgress(100, '✅ Foto profil berhasil!');
    await new Promise(r => setTimeout(r, 800)); // sebentar tampilkan 100%
    _showCanvaOverlay(false);
    return res.data.photo_url;
  } catch (e) {
    _showCanvaOverlay(false);
    throw e;
  }
}

function previewUserPhoto(prefix, input) {
  const file = input.files[0];
  if (!file) return;
  const wrap = document.getElementById(`${prefix}-photo-wrap`);
  const nameLbl = document.getElementById(`${prefix}-photo-name`);
  if (nameLbl) nameLbl.textContent = file.name;
  if (wrap) {
    const url = URL.createObjectURL(file);
    wrap.innerHTML = `<img src="${url}" style="width:100%;height:100%;object-fit:cover"/>`;
  }
}

// ── Canva Batch Migration (superadmin) ────────────────────
let _migratePollTimer = null;

async function runCanvaMigrateAll() {
  if (!confirm('Proses semua foto profil agen yang belum di-Canva?\nProses ini bisa memakan waktu beberapa menit.')) return;

  const btn = document.getElementById('canva-migrate-btn');
  const box = document.getElementById('canva-migrate-status-box');
  if (btn) btn.disabled = true;
  if (box) box.style.display = 'block';

  try {
    const res = await API.post('/agents/profile-photo/canva/migrate-all', {});
    if (!res.success) {
      showToast(res.message || 'Gagal memulai migrasi', 'error');
      if (btn) btn.disabled = false;
      return;
    }
    showToast(`Migrasi dimulai: ${res.total} agen`, 'success');
    _pollMigrateStatus();
  } catch (e) {
    showToast('Error: ' + e.message, 'error');
    if (btn) btn.disabled = false;
  }
}

function _pollMigrateStatus() {
  if (_migratePollTimer) clearInterval(_migratePollTimer);
  _migratePollTimer = setInterval(async () => {
    try {
      const res = await API.get('/agents/profile-photo/canva/migrate-status');
      const { total, done, failed, running, percent, log } = res;

      const bar    = document.getElementById('canva-mig-bar');
      const pctEl  = document.getElementById('canva-mig-pct');
      const label  = document.getElementById('canva-mig-label');
      const detail = document.getElementById('canva-mig-detail');

      if (bar)    bar.style.width = percent + '%';
      if (pctEl)  pctEl.textContent = percent + '%';
      if (label)  label.textContent = running ? `Memproses... ${done + failed}/${total}` : `Selesai — ${done} berhasil, ${failed} gagal`;

      // Tampilkan log 3 item terakhir
      if (detail && log?.length) {
        const recent = log.slice(-3).reverse();
        detail.innerHTML = recent.map(l =>
          `<div style="color:${l.status==='done'?'#4ade80':l.status==='failed'?'#f87171':'rgba(255,255,255,0.4)'}">`
          + `${l.status==='done'?'✓':l.status==='failed'?'✗':'…'} ${l.nama}`
          + `</div>`
        ).join('');
      }

      if (!running) {
        clearInterval(_migratePollTimer);
        const btn = document.getElementById('canva-migrate-btn');
        if (btn) { btn.disabled = false; btn.textContent = `✓ Selesai (${done}/${total})`; }
        showToast(`Migrasi selesai: ${done} berhasil, ${failed} gagal`, done === total ? 'success' : 'error');
      }
    } catch (_) {}
  }, 3000); // poll tiap 3 detik
}

async function saveSettings() {
  const nama  = getVal('set-nama').trim();
  const wa    = getVal('set-wa').trim();
  const waBiz = getVal('set-wa-biz').trim();
  if (!nama) { showToast('Nama wajib diisi', 'error'); return; }

  // Upload photo via Canva pipeline jika ada foto pending
  if (_profileData._pendingPhotoFile) {
    try {
      const url = await uploadProfilePhotoCanva(_profileData._pendingPhotoFile);
      _profileData.photoUrl = url;
      _profileData._pendingPhotoFile = null;
    } catch (e) {
      showToast('Gagal proses foto Canva: ' + e.message, 'error'); return;
    }
  }
  _profileData.nama  = nama;
  _profileData.wa    = wa;
  _profileData.waBiz = waBiz;
  saveProfileToStorage();
  applyProfileToUI();

  // Ganti password jika diisi (agen & business_manager)
  const passOld     = getVal('set-pass-old').trim();
  const passNew     = getVal('set-pass-new').trim();
  const passConfirm = getVal('set-pass-confirm').trim();
  if (passNew) {
    if (!passOld) { showToast('Masukkan password lama', 'error'); return; }
    if (passNew.length < 6) { showToast('Password baru min. 6 karakter', 'error'); return; }
    if (passNew !== passConfirm) { showToast('Konfirmasi password tidak cocok', 'error'); return; }
    try {
      await API.put('/agents/change-password', { oldPassword: passOld, newPassword: passNew });
      showToast('✅ Password berhasil diubah', 'success');
    } catch (e) {
      showToast('Gagal ganti password: ' + e.message, 'error'); return;
    }
  }

  closeModal('modal-settings');

  // Sync profile to server
  try { await API.put('/agents/profile', { nama, wa, wa_business: waBiz, status: _profileData.status, photoUrl: _profileData.photoUrl }); } catch (_) {}
  showToast('✅ Profil berhasil disimpan!', 'success');
}

// ─────────────────────────────────────────────────────────
// CLOUDINARY UPLOAD (PR 5, foto listing)
// ─────────────────────────────────────────────────────────
async function uploadToCloudinary(file, folder = 'listings') {
  const CLOUD_NAME = window._CLOUD_NAME || 'dqiqatpac';
  const UPLOAD_PRESET = window._UPLOAD_PRESET || 'crm_unsigned';

  // Auto compress: resize + quality (setara WA ~80%)
  const compressed = await compressImage(file, 1280, 0.80);

  const formData = new FormData();
  formData.append('file', compressed);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', folder);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: 'POST', body: formData
  });
  if (!res.ok) throw new Error('Cloudinary error');
  const data = await res.json();
  return data.secure_url;
}

// PR Auto Compress: compress image like WhatsApp
async function compressImage(file, maxWidth = 1280, quality = 0.80) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxWidth) { height = Math.round(height * maxWidth / width); width = maxWidth; }
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(blob => resolve(blob || file), 'image/webp', quality);
    };
    img.onerror = () => resolve(file);
    img.src = url;
  });
}

// Get Cloudinary config from server
async function loadCloudinaryConfig() {
  try {
    const res = await API.get('/config/cloudinary');
    if (res.cloudName) {
      window._CLOUD_NAME = res.cloudName;
      window._UPLOAD_PRESET = res.uploadPreset || 'crm_unsigned';
    }
  } catch (_) {}
}

// ─────────────────────────────────────────────────────────
// NOTIFICATION SYSTEM (PR 8, 12, 15)
// ─────────────────────────────────────────────────────────
let _notifications = [];

function toggleNotifPanel() {
  const panel = document.getElementById('notif-panel');
  if (!panel) return;
  const isOpen = panel.style.display !== 'none';
  panel.style.display = isOpen ? 'none' : 'block';
  if (!isOpen) renderNotifList();
}

// Close notif panel when clicking outside
document.addEventListener('click', (e) => {
  const panel = document.getElementById('notif-panel');
  const bell = e.target.closest('[onclick*="toggleNotifPanel"]');
  if (panel && !bell && !panel.contains(e.target)) panel.style.display = 'none';
});

function addNotif(type, msg, leadId = null) {
  _notifications.unshift({ id: Date.now(), type, msg, leadId, read: false, time: new Date() });
  updateNotifDot();
  // Browser notification (PR 12, 15)
  if (Notification.permission === 'granted') {
    new Notification('CRM Properti', { body: msg, icon: '/icons/icon-192.png' });
  }
}

function updateNotifDot() {
  const dot = document.getElementById('notif-dot');
  if (!dot) return;
  const hasUnread = _notifications.some(n => !n.read);
  dot.classList.toggle('show', hasUnread);
}

function markAllRead() {
  _notifications.forEach(n => n.read = true);
  updateNotifDot();
  renderNotifList();
}

function renderNotifList() {
  const el = document.getElementById('notif-list');
  if (!el) return;
  if (!_notifications.length) {
    el.innerHTML = '<p style="text-align:center;color:rgba(255,255,255,0.3);font-size:12px;padding:20px">Tidak ada notifikasi</p>';
    return;
  }
  const typeIcon = { stale: '⚠️', schedule: '📅', info: 'ℹ️', success: '✅' };
  el.innerHTML = _notifications.slice(0, 20).map(n => `
    <div onclick="handleNotifClick('${n.id}')" style="padding:12px 16px;border-bottom:1px solid rgba(255,255,255,0.05);cursor:pointer;background:${n.read?'transparent':'rgba(212,168,83,0.05)'}" onmouseenter="this.style.background='rgba(255,255,255,0.04)'" onmouseleave="this.style.background='${n.read?'transparent':'rgba(212,168,83,0.05)'}'">
      <div style="display:flex;align-items:flex-start;gap:10px">
        <span style="font-size:16px;flex-shrink:0;margin-top:2px">${typeIcon[n.type]||'🔔'}</span>
        <div style="flex:1;min-width:0">
          <p style="font-size:12px;color:${n.read?'rgba(255,255,255,0.6)':'#fff'};margin-bottom:3px;line-height:1.4">${escapeHtml(n.msg)}</p>
          <span style="font-size:10px;color:rgba(255,255,255,0.3)">${formatRelativeDate(n.time)}</span>
        </div>
        ${!n.read ? '<span style="width:6px;height:6px;background:#D4A853;border-radius:50%;flex-shrink:0;margin-top:4px"></span>' : ''}
      </div>
    </div>
  `).join('');
}

function handleNotifClick(id) {
  const notif = _notifications.find(n => n.id == id);
  if (notif) { notif.read = true; updateNotifDot(); }
  document.getElementById('notif-panel').style.display = 'none';
  if (notif?.leadId) { openLeadDetail(notif.leadId); }
  renderNotifList();
}


// ─────────────────────────────────────────────────────────
// HANDLE LOGIN
// ─────────────────────────────────────────────────────────
async function handleLogin() {
  const email = document.getElementById('login-email')?.value?.trim();
  const password = document.getElementById('login-password')?.value;
  const errEl = document.getElementById('login-error');
  const btn = document.getElementById('login-btn');

  if (!email || !password) {
    if (errEl) { errEl.textContent = 'Email dan password wajib diisi'; errEl.classList.remove('hidden'); }
    return;
  }

  if (btn) btn.disabled = true;
  if (errEl) errEl.classList.add('hidden');

  try {
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Login gagal');

    STATE.token = data.data.token;
    STATE.user  = data.data.user;
    localStorage.setItem('crm_token', STATE.token);
    localStorage.setItem('crm_user', JSON.stringify(STATE.user));
    showApp();
    // Setup push notification setelah login (non-blocking)
    if (typeof window.setupPushNotifications === 'function') {
      setTimeout(() => window.setupPushNotifications(), 2000);
    }
  } catch (e) {
    if (errEl) { errEl.textContent = e.message; errEl.classList.remove('hidden'); }
  } finally {
    if (btn) btn.disabled = false;
  }
}

// PR 8: Check stale leads (runs on dashboard load)
async function checkStaleLeads() {
  try {
    const res = await API.get('/leads?limit=200');
    const leads = res.data || [];
    const now = new Date();
    leads.forEach(l => {
      if (!l.Last_Activity_Date) return;
      const lastAct = new Date(l.Last_Activity_Date);
      const daysSince = Math.floor((now - lastAct) / (1000*60*60*24));
      if (l.Score === 'Hot' && daysSince >= 7) {
        addNotif('stale', `🔥 ${l.Nama} (Hot) belum ditindaklanjuti ${daysSince} hari`, l.ID);
      } else if ((l.Score === 'Warm' || l.Score === 'Cold') && daysSince >= 14) {
        addNotif('stale', `${l.Score==='Warm'?'☀️':'❄️'} ${l.Nama} (${l.Score}) belum ditindaklanjuti ${daysSince} hari`, l.ID);
      }
    });
  } catch (_) {}
}

// PR 12: Check upcoming schedules H-2
async function checkUpcomingSchedules() {
  try {
    const res = await API.get('/tasks/upcoming?limit=50');
    const tasks = res.data || [];
    const now = new Date();
    tasks.forEach(t => {
      if (!t.Scheduled_At) return;
      const sched = new Date(t.Scheduled_At);
      const hoursUntil = (sched - now) / (1000*60*60);
      if (hoursUntil > 0 && hoursUntil <= 48) {
        const key = `notif_${t.ID}`;
        if (!sessionStorage.getItem(key)) {
          const timeStr = sched.toLocaleString('id-ID', {weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
          addNotif('schedule', `📅 Jadwal H-2: ${t.Tipe} — ${t.Lead_Nama||'Tanpa lead'} (${timeStr})`, null);
          sessionStorage.setItem(key, '1');
        }
      }
    });
  } catch (_) {}
}

// Request browser notification permission
function requestNotifPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

// ─────────────────────────────────────────────────────────
// FAVOURITES (PR 10)
// ─────────────────────────────────────────────────────────
let _favourites = new Set();

// ── Favourites — server-side sync (lintas device) ──────────
async function loadFavourites() {
  try {
    const res = await API.get('/favourites');
    _favourites = new Set(res.data || []);
  } catch (_) {
    // fallback localStorage kalau offline
    try { _favourites = new Set(JSON.parse(localStorage.getItem('crm_favs') || '[]')); } catch (__) {}
  }
}

async function toggleFav(listingId, btn) {
  const wasFav = _favourites.has(listingId);
  // Optimistic update
  if (wasFav) {
    _favourites.delete(listingId);
    if (btn) btn.innerHTML = '<i class="fa-regular fa-star" style="color:rgba(255,255,255,0.4);font-size:14px"></i>';
    showToast('Dihapus dari favorit', 'info');
  } else {
    _favourites.add(listingId);
    if (btn) btn.innerHTML = '<i class="fa-solid fa-star" style="color:#D4A853;font-size:14px"></i>';
    showToast('⭐ Ditambahkan ke favorit!', 'success');
  }
  updateFavBar();
  try {
    await API.post(`/favourites/${listingId}`);
  } catch (_) {
    // Rollback kalau API gagal
    if (wasFav) _favourites.add(listingId); else _favourites.delete(listingId);
    if (btn) btn.innerHTML = wasFav
      ? '<i class="fa-solid fa-star" style="color:#D4A853;font-size:14px"></i>'
      : '<i class="fa-regular fa-star" style="color:rgba(255,255,255,0.4);font-size:14px"></i>';
    updateFavBar();
    showToast('Gagal menyimpan favorit', 'error');
  }
}

function updateFavBar() {
  const bar  = document.getElementById('fav-bar');
  const cnt  = document.getElementById('fav-count');
  if (!bar) return;
  const n = _favourites.size;
  bar.style.display = n > 0 ? 'block' : 'none';
  if (cnt) cnt.textContent = n;
}

async function downloadFavPDF() {
  if (!_favourites.size) { showToast('Belum ada favorit', 'error'); return; }
  showToast('📄 Membuat PDF…', 'info');
  try {
    const ids   = [..._favourites].join(',');
    const res   = await fetch(`/api/v1/listings/pdf?ids=${ids}`, {
      headers: { 'Authorization': `Bearer ${STATE.token}` }
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.message || `HTTP ${res.status}`);
    }
    const blob = await res.blob();
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `mansion-listing-${Date.now()}.pdf`;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a); URL.revokeObjectURL(url);
    showToast('✅ PDF berhasil diunduh!', 'success');
  } catch (err) {
    showToast('PDF error: ' + (err.message || 'unknown'), 'error');
    console.error('[PDF]', err);
  }
}

// ══════════════════════════════════════════════════════
// LISTING FAVOURITE PANEL + PRINT PDF
// ══════════════════════════════════════════════════════

function openListingFavPanel() {
  if (!_favourites.size) { showToast('Belum ada listing favorit', 'warning'); return; }
  let modal = document.getElementById('modal-listing-fav');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-listing-fav';
    modal.dataset.modalDisplay = 'flex';
    modal.style.cssText = 'display:none;position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,0.7);overflow-y:auto';
    modal.innerHTML = `
      <div style="min-height:100%;display:flex;align-items:flex-start;justify-content:center;padding:20px">
        <div style="background:#0D1526;border-radius:16px;width:100%;max-width:600px;overflow:hidden;border:1px solid rgba(212,168,83,0.2)">
          <div style="padding:20px 20px 0;display:flex;align-items:center;justify-content:space-between">
            <div>
              <h2 style="color:#fff;font-size:18px;margin:0 0 4px">⭐ Favorit Listing</h2>
              <p id="listing-fav-panel-count" style="color:rgba(255,255,255,0.45);font-size:13px;margin:0">0 listing</p>
            </div>
            <button onclick="closeModal('modal-listing-fav')"
              style="background:none;border:none;color:rgba(255,255,255,0.5);font-size:22px;cursor:pointer;padding:4px">✕</button>
          </div>
          <!-- Action Bar -->
          <div style="padding:14px 20px;border-bottom:1px solid rgba(255,255,255,0.06)">
            <div style="font-size:10px;font-weight:700;color:rgba(255,255,255,0.35);letter-spacing:0.8px;margin-bottom:8px">A4 · 3 CARD PER HALAMAN</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
              <button onclick="printListingPDF('all','a4')"
                style="background:#D4A853;color:#0D1526;border:none;padding:9px 16px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px">
                <i class="fa-solid fa-print"></i> Print Semua
              </button>
              <button onclick="printListingPDF('selected','a4')"
                style="background:rgba(212,168,83,0.15);border:1px solid rgba(212,168,83,0.4);color:#D4A853;padding:9px 16px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px">
                <i class="fa-solid fa-check-square"></i> Print Pilihan
              </button>
            </div>
            <div style="font-size:10px;font-weight:700;color:rgba(255,255,255,0.35);letter-spacing:0.8px;margin-bottom:8px">MOBILE · 1 CARD PER HALAMAN</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
              <button onclick="printListingPDF('all','mobile')"
                style="background:rgba(96,165,250,0.15);border:1px solid rgba(96,165,250,0.4);color:#60a5fa;padding:9px 16px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px">
                <i class="fa-solid fa-mobile-screen"></i> Print Semua
              </button>
              <button onclick="printListingPDF('selected','mobile')"
                style="background:rgba(96,165,250,0.08);border:1px solid rgba(96,165,250,0.3);color:#60a5fa;padding:9px 16px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px">
                <i class="fa-solid fa-check-square"></i> Print Pilihan
              </button>
            </div>
            <div style="display:flex;gap:8px">
              <button onclick="_listingFavSelectAll(true)"
                style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);color:rgba(255,255,255,0.7);padding:7px 12px;border-radius:8px;font-size:11px;cursor:pointer">
                Pilih Semua
              </button>
              <button onclick="_listingFavSelectAll(false)"
                style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);color:rgba(255,255,255,0.7);padding:7px 12px;border-radius:8px;font-size:11px;cursor:pointer">
                Batal Semua
              </button>
            </div>
          </div>
          <!-- List -->
          <div id="listing-fav-panel-list" style="padding:16px 20px;display:flex;flex-direction:column;gap:10px"></div>
        </div>
      </div>`;
    modal.addEventListener('click', e => { if (e.target === modal) closeModal('modal-listing-fav'); });
    document.body.appendChild(modal);
  }
  openModal('modal-listing-fav', 'flex');
  _renderListingFavPanel();
}

function _renderListingFavPanel() {
  const list    = document.getElementById('listing-fav-panel-list');
  const countEl = document.getElementById('listing-fav-panel-count');
  if (!list) return;
  const favListings = _allListings.filter(l => _favourites.has(l.ID));
  if (countEl) countEl.textContent = `${favListings.length} listing difavoritkan`;
  if (!favListings.length) {
    list.innerHTML = `<div style="text-align:center;padding:40px;color:rgba(255,255,255,0.3);font-size:14px">Belum ada listing favorit.</div>`;
    return;
  }
  list.innerHTML = favListings.map(l => {
    const harga = l.Harga_Format || formatRupiah(l.Harga);
    return `
    <div style="display:flex;align-items:center;gap:10px;background:#131F38;border-radius:10px;padding:10px;border:1px solid rgba(255,255,255,0.06)">
      <input type="checkbox" class="listing-fav-check" data-id="${escapeHtml(l.ID)}" checked
        style="width:16px;height:16px;accent-color:#D4A853;flex-shrink:0;cursor:pointer">
      <div style="width:52px;height:52px;border-radius:8px;overflow:hidden;flex-shrink:0;background:#1C2D52">
        ${l.Foto_Utama_URL ? `<img src="${escapeHtml(l.Foto_Utama_URL)}" style="width:100%;height:100%;object-fit:cover">` : ''}
      </div>
      <div style="flex:1;min-width:0">
        <div style="font-size:12px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(l.Judul || '—')}</div>
        <div style="font-size:11px;color:rgba(255,255,255,0.4);margin:2px 0">${escapeHtml(l.Kode_Listing || '')} · ${escapeHtml(l.Kota || '')}</div>
        <div style="font-size:13px;font-weight:700;color:#D4A853">${escapeHtml(harga)}</div>
      </div>
    </div>`;
  }).join('');
}

function _listingFavSelectAll(checked) {
  document.querySelectorAll('.listing-fav-check').forEach(cb => cb.checked = checked);
}

function printListingPDF(mode, format) {
  const favListings = _allListings.filter(l => _favourites.has(l.ID));
  if (!favListings.length) { showToast('Belum ada listing favorit', 'warning'); return; }

  let targets = favListings;
  if (mode === 'selected') {
    const checked = [...document.querySelectorAll('.listing-fav-check:checked')].map(cb => cb.dataset.id);
    targets = favListings.filter(l => checked.includes(l.ID));
    if (!targets.length) { showToast('Pilih minimal 1 listing terlebih dahulu', 'warning'); return; }
  }

  const isMobile = format === 'mobile';
  const user    = STATE.user || {};
  const waNum   = (user.no_wa || '').replace(/\D/g, '');
  const waFmt   = waNum ? '+' + (waNum.startsWith('62') ? waNum : '62' + waNum.replace(/^0/, '')) : '';
  const kantor  = (user.nama_kantor || '').replace(/^MANSION\s*:\s*/i, 'MANSION : ').trim();
  const tgl     = new Date().toLocaleDateString('id-ID', { day:'2-digit', month:'long', year:'numeric' });
  const logoUrl = window.location.origin + '/assets/mansion-logo.png';
  const agentSlug = (user.nama || '').toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, '-').trim();
  const agentUrl  = user.id ? `https://www.mansionpro.id/agents/${agentSlug}` : '';

  const _fmLuas = v => { const n = parseFloat(v); return (!v || !n) ? null : `${Number.isInteger(n) ? n : n.toFixed(1)} m²`; };

  const _descContent = (l) => {
    const lokasi = [l.Kecamatan, l.Kota].filter(Boolean).join(', ');
    const lt   = _fmLuas(l.Luas_Tanah);
    const lb   = _fmLuas(l.Luas_Bangunan);
    const kt   = l.Kamar_Tidur   ? `${l.Kamar_Tidur} KT`   : null;
    const km   = l.Kamar_Mandi   ? `${l.Kamar_Mandi} KM`   : null;
    const sert = (l.Sertifikat && l.Sertifikat !== '0') ? l.Sertifikat : null;
    const specs = [lt ? `LT ${lt}` : null, lb ? `LB ${lb}` : null, kt, km, sert].filter(Boolean);
    const harga = l.Harga_Format || formatRupiah(l.Harga) || '—';
    const hargaM2 = l.Harga_Permeter_Format || (l.Harga_Permeter ? formatRupiah(l.Harga_Permeter) : '');
    const tipeStatus = [l.Tipe_Properti, l.Status_Transaksi].filter(Boolean).join(' · ');
    return `
      <div class="pdf-id">${escapeHtml(l.Kode_Listing || l.ID)}</div>
      ${l.Judul ? `<div class="pdf-nama">${escapeHtml(l.Judul)}</div>` : ''}
      ${tipeStatus ? `<div class="pdf-bank">${escapeHtml(tipeStatus)}</div>` : ''}
      ${l.Alamat ? `<div class="pdf-row"><span class="pdf-label-cap">Alamat</span><span>${escapeHtml(l.Alamat)}</span></div>` : ''}
      ${lokasi ? `<div class="pdf-row"><span class="pdf-label-cap">Lokasi</span><span>${escapeHtml(lokasi)}</span></div>` : ''}
      ${specs.length ? `<div class="pdf-row"><span class="pdf-label-cap">Spesifikasi</span><span>${specs.map(s => escapeHtml(s)).join(' · ')}</span></div>` : ''}
      <div class="pdf-harga">
        <div class="harga-item"><span>Harga</span><strong>${escapeHtml(harga)}</strong></div>
        ${hargaM2 ? `<div class="harga-item"><span>per m²</span><strong>${escapeHtml(hargaM2)}</strong></div>` : ''}
      </div>
      <div class="pdf-agen">
        <div class="agen-nama">${escapeHtml(user.nama || '—')}</div>
        ${kantor ? `<div class="agen-info">${escapeHtml(kantor)}</div>` : ''}
        ${waFmt ? `<div class="agen-info">📱 ${escapeHtml(waFmt)}</div>` : ''}
        ${agentUrl ? `<div class="agen-info">🌐 ${escapeHtml(agentUrl)}</div>` : ''}
      </div>`;
  };

  const _miniHeader = (idx) => `
    <div class="pdf-mini-header">
      <div>
        <div class="mh-title">Listing Properti — Mansion</div>
        <div class="mh-sub">Dicetak: ${tgl} · ${idx + 1} / ${targets.length}</div>
      </div>
      <img src="${logoUrl}" class="mh-logo" alt="Mansion" onerror="this.style.display='none'">
    </div>`;

  let bodyHtml = '';

  if (isMobile) {
    bodyHtml = targets.map((l, idx) => {
      const foto = l.Foto_Utama_URL || '';
      return `
      <div class="pdf-page-mobile${idx === targets.length - 1 ? ' last' : ''}">
        ${_miniHeader(idx)}
        <div class="pdf-card-mobile">
          <div class="pdf-foto-mobile">
            ${foto ? `<img src="${escapeHtml(foto)}" alt="Foto Listing">` : `<div class="no-foto">Foto belum tersedia</div>`}
          </div>
          <div class="pdf-desc-mobile">${_descContent(l)}</div>
        </div>
      </div>`;
    }).join('');
  } else {
    const a4Header = `
      <div class="pdf-header">
        <div>
          <div class="pdf-header-title">Listing Properti — Mansion</div>
          <div class="pdf-header-sub">Dicetak: ${tgl} · ${targets.length} listing</div>
        </div>
        <img src="${logoUrl}" class="pdf-logo" alt="Mansion Logo" onerror="this.style.display='none'">
      </div>`;
    bodyHtml = a4Header + targets.map(l => {
      const foto = l.Foto_Utama_URL || '';
      return `
      <div class="pdf-card">
        <div class="pdf-foto">
          ${foto ? `<img src="${escapeHtml(foto)}" alt="Foto Listing">` : `<div class="no-foto">Foto belum tersedia</div>`}
        </div>
        <div class="pdf-desc">${_descContent(l)}</div>
      </div>`;
    }).join('');
  }

  // CSS identik dengan printAssetPDF
  const commonCss = `
    * { box-sizing:border-box;margin:0;padding:0; }
    body { font-family:'Segoe UI',Arial,sans-serif;font-size:11px;color:#1e293b;background:#fff; }
    .pdf-id   { font-size:11px;font-weight:700;color:#0A2342;letter-spacing:0.3px;margin-bottom:2px; }
    .pdf-nama { font-size:12px;font-weight:600;color:#1e293b;line-height:1.3;margin-bottom:2px; }
    .pdf-bank { font-size:10px;color:#92400e;font-weight:600;margin-bottom:3px; }
    .pdf-row  { margin-bottom:3px; }
    .pdf-label-cap { display:block;font-size:8px;color:#94a3b8;font-weight:700;text-transform:uppercase;letter-spacing:0.5px; }
    .pdf-row > span:last-child { font-size:10px;color:#374151; }
    .no-foto { display:flex;align-items:center;justify-content:center;height:100%;color:#94a3b8;font-size:12px; }
    .pdf-harga { display:flex;gap:8px;background:#f8fafc;border-radius:5px;padding:6px 8px;margin-top:4px; }
    .harga-item { flex:1; }
    .harga-item span { font-size:8px;color:#64748b;display:block; }
    .harga-item strong { font-size:14px;color:#0A2342;font-weight:700;display:block;margin-top:1px; }
    .pdf-agen { margin-top:auto;padding-top:6px;border-top:1px solid #f1f5f9; }
    .agen-nama { font-size:11px;font-weight:700;color:#0A2342; }
    .agen-info { font-size:9px;color:#374151; }
    @media print { body { -webkit-print-color-adjust:exact;print-color-adjust:exact; } }`;

  const a4Css = `
    @page { size:A4 portrait;margin:10mm 12mm; }
    .pdf-header { display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #0A2342;padding-bottom:8px;margin-bottom:8px; }
    .pdf-header-title { font-size:14px;font-weight:700;color:#0A2342; }
    .pdf-header-sub { font-size:9px;color:#64748b;margin-top:2px; }
    .pdf-logo { height:36px;object-fit:contain; }
    .pdf-card { display:flex;height:83mm;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;margin-bottom:5mm;page-break-inside:avoid;break-inside:avoid; }
    .pdf-foto { width:60%;flex-shrink:0;background:#f1f5f9;overflow:hidden; }
    .pdf-foto img { width:100%;height:100%;object-fit:cover;display:block; }
    .pdf-desc { width:40%;padding:9px 11px;display:flex;flex-direction:column;border-left:1px solid #e2e8f0;overflow:hidden; }`;

  const mobileCss = `
    @page { size:A4 portrait;margin:8mm 10mm; }
    .pdf-page-mobile { height:281mm;display:flex;flex-direction:column;page-break-after:always;break-after:page; }
    .pdf-page-mobile.last { page-break-after:auto;break-after:auto; }
    .pdf-mini-header { display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #0A2342;padding-bottom:7px;margin-bottom:8px;flex-shrink:0; }
    .mh-title { font-size:13px;font-weight:700;color:#0A2342; }
    .mh-sub   { font-size:9px;color:#64748b;margin-top:1px; }
    .mh-logo  { height:32px;object-fit:contain; }
    .pdf-card-mobile { flex:1;display:flex;flex-direction:column;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;min-height:0; }
    .pdf-foto-mobile { flex:0 0 58%;overflow:hidden;background:#f1f5f9; }
    .pdf-foto-mobile img { width:100%;height:100%;object-fit:cover;display:block; }
    .pdf-desc-mobile { flex:1;padding:12px 16px;display:flex;flex-direction:column;border-top:1px solid #e2e8f0;overflow:hidden; }
    .pdf-desc-mobile .pdf-nama { font-size:14px; }
    .pdf-desc-mobile .pdf-row > span:last-child { font-size:12px; }
    .pdf-desc-mobile .harga-item strong { font-size:17px; }
    .pdf-desc-mobile .agen-nama { font-size:13px; }
    .pdf-desc-mobile .agen-info { font-size:11px; }`;

  const html = `<!DOCTYPE html>
<html lang="id"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${isMobile ? 'Mobile' : 'A4'} — Listing Properti</title>
<style>${commonCss}${isMobile ? mobileCss : a4Css}</style>
</head><body>${bodyHtml}</body></html>`;

  const win = window.open('', '_blank');
  if (!win) { showToast('Pop-up diblokir browser. Izinkan pop-up lalu coba lagi.', 'error'); return; }
  win.document.write(html);
  win.document.close();
  win.addEventListener('load', () => setTimeout(() => win.print(), 400));
}

// ─────────────────────────────────────────────────────────
// LISTING TAB (PR 3, 7, 10)
// ─────────────────────────────────────────────────────────
let _listingTab = 'mine';
let _allListings = [];
let _listingPage = 1;
let _currentListings = [];

async function setListingTab(tab, btn) {
  _listingTab = tab;
  document.querySelectorAll('[id^="ltab-"]').forEach(b => {
    b.className = b.id === 'ltab-' + tab ? 'chip on' : 'chip';
  });
  await loadListings();
}

async function loadListings() {
  const grid = document.getElementById('listings-grid');
  if (!grid) return;
  grid.innerHTML = '<div class="skeleton" style="height:100px;border-radius:14px"></div>'.repeat(3);

  const seoBulkBtn = document.getElementById('btn-seo-bulk');
  const regenJudulBtn = document.getElementById('btn-regen-judul');
  const regenCaptionBtn = document.getElementById('btn-regen-caption');
  const _adminRolesList = ['superadmin','admin','principal','kantor'];
  const r = STATE.user?.role;
  if (seoBulkBtn)      seoBulkBtn.style.display      = ['superadmin','principal'].includes(r) ? 'inline-flex' : 'none';
  if (regenJudulBtn)   regenJudulBtn.style.display   = _adminRolesList.includes(r) ? 'inline-flex' : 'none';
  if (regenCaptionBtn) regenCaptionBtn.style.display = _adminRolesList.includes(r) ? 'inline-flex' : 'none';
  const exportListingsBtn = document.getElementById('btn-export-listings');
  if (exportListingsBtn) {
    exportListingsBtn.style.display = 'inline-flex';
  }

  try {
    // Tab fav: ambil semua listing supaya bisa filter lintas agen
    const endpoint = (_listingTab === 'all' || _listingTab === 'fav')
      ? '/listings?all=1'
      : '/listings';
    const res = await API.get(endpoint);
    _allListings = res.data || [];
    _allListings.reverse();
    window._allListings = _allListings;
    _listingPage = 1;

    let toShow = _allListings;
    if (_listingTab === 'fav') toShow = _allListings.filter(l => _favourites.has(l.ID));

    renderListingsGrid(toShow);
    updateFavBar();
  } catch (e) {
    grid.innerHTML = emptyState('Gagal memuat listing');
  }
}

function renderListingsGrid(listings) {
  const grid = document.getElementById('listings-grid');
  if (!grid) return;
  _currentListings = listings;
  const total = listings.length;
  const totalPages = Math.max(1, Math.ceil(total / 15));
  if (_listingPage > totalPages) _listingPage = totalPages;
  if (!total) {
    grid.innerHTML = emptyState('Belum ada listing');
    _renderListingPagination(0, 1);
    return;
  }
  const sliced = listings.slice((_listingPage - 1) * 15, _listingPage * 15);

  const statusColor = { Aktif:'#22C55E', Terjual:'#6B7280', Tersewa:'#3B82F6', Ditarik:'#ef4444' };

  grid.innerHTML = sliced.map(l => {
    const sc = statusColor[l.Status_Listing] || '#6B7280';
    const harga = l.Harga_Format || formatRupiah(l.Harga);
    const isFav = _favourites.has(l.ID);
    const isInactive = ['Terjual','Tersewa'].includes(l.Status_Listing);

    return `
      <div data-id="${escapeHtml(l.ID)}" data-inactive="${isInactive}" onclick="openListingDetail(this.dataset.id)"
        style="display:flex;gap:12px;background:${isInactive?'rgba(19,31,56,0.55)':'#131F38'};border:1px solid rgba(255,255,255,0.06);border-radius:14px;padding:12px;cursor:pointer;${isInactive?'opacity:0.55;filter:grayscale(0.5)':''};transition:border-color 0.2s"
        onmouseenter="this.style.borderColor='rgba(212,168,83,0.25)'" onmouseleave="this.style.borderColor='rgba(255,255,255,0.06)'">
        <div style="width:80px;height:80px;border-radius:10px;background:#1C2D52;overflow:hidden;flex-shrink:0">
          ${l.Foto_Utama_URL
            ? `<img src="${escapeHtml(l.Foto_Utama_URL)}" style="width:100%;height:100%;object-fit:cover" loading="lazy"/>`
            : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center"><i class="fa-solid fa-building" style="color:rgba(255,255,255,0.15);font-size:20px"></i></div>`}
        </div>
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:4px;margin-bottom:4px">
            <span style="font-size:12px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">${escapeHtml(l.Judul||'—')}</span>
            <div style="display:flex;align-items:center;gap:4px;flex-shrink:0">
              ${isInactive
                ? `<span style="font-size:9px;padding:2px 6px;border-radius:5px;background:${sc}18;color:${sc};font-weight:600">${l.Status_Listing}</span>`
                : `<button onclick="event.stopPropagation();openStatusPicker('${escapeHtml(l.ID)}','${l.Status_Listing}')"
                    style="font-size:9px;padding:2px 6px;border-radius:5px;background:${sc}18;color:${sc};font-weight:600;border:none;cursor:pointer;display:flex;align-items:center;gap:3px">
                    ${l.Status_Listing} <i class="fa-solid fa-chevron-down" style="font-size:7px"></i>
                  </button>`
              }
              <button onclick="event.stopPropagation();toggleFav('${escapeHtml(l.ID)}',this)"
                style="width:28px;height:28px;border-radius:8px;background:transparent;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0">
                ${isFav
                  ? '<i class="fa-solid fa-star" style="color:#D4A853;font-size:14px"></i>'
                  : '<i class="fa-regular fa-star" style="color:rgba(255,255,255,0.3);font-size:14px"></i>'}
              </button>
            </div>
          </div>
          <div style="font-size:10px;color:rgba(255,255,255,0.35);margin-bottom:5px">${escapeHtml(l.Kode_Listing||'')} · ${escapeHtml(l.Kota||'')}${(_listingTab==='all' && l.Agen_Nama) ? ' · <span style="color:#D4A853">'+craHTML(l.Agen_Nama)+'</span>' : ''}</div>
          <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap">
            <div style="font-size:14px;font-weight:700;color:#D4A853">${harga}</div>
            ${l.Harga_Permeter ? `<div style="font-size:10px;color:rgba(212,168,83,0.7);font-weight:600">${l.Harga_Permeter_Format || formatRupiah(l.Harga_Permeter)}/m²</div>` : ''}
          </div>
          <div style="display:flex;gap:8px;margin-top:3px">
            ${l.Luas_Tanah ? `<span style="font-size:9px;color:rgba(255,255,255,0.3)">LT ${l.Luas_Tanah}m²</span>` : ''}
            ${l.Kamar_Tidur ? `<span style="font-size:9px;color:rgba(255,255,255,0.3)">🛏 ${l.Kamar_Tidur}KT</span>` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
  _renderListingPagination(total, totalPages);
}

function _renderListingPagination(total, totalPages) {
  const grid = document.getElementById('listings-grid');
  if (!grid) return;
  let bar = document.getElementById('listing-pagination');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'listing-pagination';
    grid.parentNode.insertBefore(bar, grid.nextSibling);
  }
  if (total <= 15) { bar.innerHTML = ''; return; }
  const canPrev = _listingPage > 1;
  const canNext = _listingPage < totalPages;
  const btnStyle = (active) =>
    `padding:6px 16px;border-radius:8px;border:1px solid rgba(255,255,255,${active?'0.12':'0.05'});` +
    `background:rgba(255,255,255,${active?'0.07':'0.02'});color:${active?'#fff':'rgba(255,255,255,0.2)'};` +
    `font-size:12px;font-weight:600;cursor:${active?'pointer':'default'}`;
  bar.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:12px;padding:14px 0 6px';
  bar.innerHTML =
    `<button onclick="prevListingPage()" ${canPrev?'':'disabled'} style="${btnStyle(canPrev)}">← Prev</button>` +
    `<span style="font-size:12px;color:rgba(255,255,255,0.4)">Hal ${_listingPage} dari ${totalPages}</span>` +
    `<button onclick="nextListingPage()" ${canNext?'':'disabled'} style="${btnStyle(canNext)}">Next →</button>`;
}

function prevListingPage() {
  if (_listingPage <= 1) return;
  _listingPage--;
  renderListingsGrid(_currentListings);
  document.getElementById('listings-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function nextListingPage() {
  if (_listingPage >= Math.ceil(_currentListings.length / 15)) return;
  _listingPage++;
  renderListingsGrid(_currentListings);
  document.getElementById('listings-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function filterListings() {
  _listingPage = 1;
  const q = document.getElementById('listing-search')?.value?.toLowerCase() || '';
  let filtered = _listingTab === 'fav'
    ? _allListings.filter(l => _favourites.has(l.ID))
    : _allListings;
  if (q) filtered = filtered.filter(l => [l.Judul,l.Kode_Listing,l.Kota,l.Tipe_Properti].some(v => v?.toLowerCase().includes(q)));
  renderListingsGrid(filtered);
}

// ─────────────────────────────────────────────────────────
// LISTING DETAIL MODAL (PR 3, 7)
// ─────────────────────────────────────────────────────────
async function openListingDetail(id) {
  window._currentListingId = id;
  const listing = _allListings.find(l => l.ID === id);
  if (!listing) { showToast('Data tidak ditemukan', 'error'); return; }

  document.getElementById('ld-title').textContent = listing.Judul || 'Detail Listing';
  const body = document.getElementById('ld-body');
  const harga = listing.Harga_Format || formatRupiah(listing.Harga);

  const caption = listing.Caption_Sosmed || listing.Caption || '';
  const deskripsi = listing.Deskripsi || '';

  const isInactiveListing = ['Terjual','Tersewa'].includes(listing.Status_Listing);
  const inactiveColor = listing.Status_Listing === 'Terjual' ? '#9CA3AF' : '#60a5fa';
  const inactiveBg    = listing.Status_Listing === 'Terjual' ? 'rgba(107,114,128,0.12)' : 'rgba(59,130,246,0.12)';
  const inactiveBorder= listing.Status_Listing === 'Terjual' ? 'rgba(107,114,128,0.3)' : 'rgba(59,130,246,0.3)';
  const inactiveIcon  = listing.Status_Listing === 'Terjual' ? 'fa-tag' : 'fa-key';
  const canManageStatus = listing.Agen_ID === STATE.user?.id || ['superadmin','principal','kantor','admin'].includes(STATE.user?.role);

  body.innerHTML = `
    <!-- Inactive Banner -->
    ${isInactiveListing ? `
    <div style="background:${inactiveBg};border:1px solid ${inactiveBorder};border-radius:12px;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px">
      <div style="display:flex;align-items:center;gap:10px">
        <i class="fa-solid ${inactiveIcon}" style="color:${inactiveColor};font-size:16px;flex-shrink:0"></i>
        <div>
          <div style="font-size:13px;font-weight:700;color:${inactiveColor}">Listing ${escapeHtml(listing.Status_Listing)}</div>
          <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:1px">Tidak aktif ditawarkan · tidak tampil di web</div>
        </div>
      </div>
      ${canManageStatus ? `
      <button onclick="openStatusPicker('${escapeHtml(id)}','${escapeHtml(listing.Status_Listing)}')"
        style="flex-shrink:0;padding:8px 14px;border-radius:10px;background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.3);color:#4ade80;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap">
        <i class="fa-solid fa-rotate-right" style="margin-right:5px"></i>Aktifkan
      </button>` : ''}
    </div>` : ''}

    <!-- Photos -->
    ${listing.Foto_Utama_URL ? `
      <div style="border-radius:14px;overflow:hidden;position:relative">
        <img src="${escapeHtml(listing.Foto_Utama_URL)}" onclick="openPhotoViewer('${escapeHtml(listing.Foto_Utama_URL)}','${escapeHtml(listing.Foto_2_URL||'')}','${escapeHtml(listing.Foto_3_URL||'')}')"
          style="width:100%;object-fit:cover;max-height:220px;cursor:zoom-in;display:block" loading="lazy"/>
        <div style="position:absolute;bottom:8px;right:8px;display:flex;gap:6px">
          ${listing.Foto_2_URL ? `<div style="width:44px;height:44px;border-radius:8px;overflow:hidden;border:2px solid rgba(255,255,255,0.3);cursor:pointer" onclick="openPhotoViewer('${escapeHtml(listing.Foto_Utama_URL)}','${escapeHtml(listing.Foto_2_URL||'')}','${escapeHtml(listing.Foto_3_URL||'')}',1)"><img src="${escapeHtml(listing.Foto_2_URL)}" style="width:100%;height:100%;object-fit:cover"/></div>` : ''}
          ${listing.Foto_3_URL ? `<div style="width:44px;height:44px;border-radius:8px;overflow:hidden;border:2px solid rgba(255,255,255,0.3);cursor:pointer" onclick="openPhotoViewer('${escapeHtml(listing.Foto_Utama_URL)}','${escapeHtml(listing.Foto_2_URL||'')}','${escapeHtml(listing.Foto_3_URL||'')}',2)"><img src="${escapeHtml(listing.Foto_3_URL)}" style="width:100%;height:100%;object-fit:cover"/></div>` : ''}
        </div>
      </div>` : ''}

    <!-- Info Row -->
    <div style="display:flex;flex-wrap:wrap;gap:8px">
      <span style="padding:5px 10px;border-radius:8px;background:rgba(43,123,255,0.12);color:#60a5fa;font-size:11px;font-weight:600">${escapeHtml(listing.Tipe_Properti||'—')}</span>
      <span style="padding:5px 10px;border-radius:8px;background:rgba(34,197,94,0.12);color:#4ade80;font-size:11px;font-weight:600">${escapeHtml(listing.Status_Transaksi||'—')}</span>
      <span style="padding:5px 10px;border-radius:8px;background:rgba(212,168,83,0.12);color:#D4A853;font-size:11px;font-weight:700">${harga}</span>
      ${listing.Harga_Permeter ? `<span style="padding:5px 10px;border-radius:8px;background:rgba(212,168,83,0.07);color:#D4A853;font-size:11px;font-weight:600;border:1px solid rgba(212,168,83,0.25)">${listing.Harga_Permeter_Format || formatRupiah(listing.Harga_Permeter)}/m²</span>` : ''}
    </div>

    <!-- Location -->
    <div style="display:flex;align-items:center;gap:8px;color:rgba(255,255,255,0.6);font-size:13px">
      <i class="fa-solid fa-location-dot" style="color:#D4A853"></i>
      <span>${escapeHtml([listing.Kecamatan, listing.Kota].filter(Boolean).join(', ') || '—')}</span>
    </div>

    <!-- Google Maps personal link — hanya pemilik listing -->
    ${listing.Agen_ID === STATE.user?.id && listing.Link_GMaps_Personal ? `
    <a href="${escapeHtml(listing.Link_GMaps_Personal)}" target="_blank" rel="noopener noreferrer"
      style="display:flex;align-items:center;gap:8px;padding:10px 14px;border-radius:12px;background:rgba(66,133,244,0.1);border:1px solid rgba(66,133,244,0.25);color:#60a5fa;font-size:12px;font-weight:600;text-decoration:none">
      <i class="fa-solid fa-map-location-dot" style="font-size:14px"></i>
      Buka Google Maps
      <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:10px;margin-left:auto;opacity:0.6"></i>
    </a>` : ''}

    <!-- Stats -->
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
      ${listing.Luas_Tanah ? `<div style="background:#1C2D52;border-radius:10px;padding:10px;text-align:center"><div style="font-size:13px;font-weight:700;color:#fff">${escapeHtml(String(listing.Luas_Tanah))}</div><div style="font-size:10px;color:rgba(255,255,255,0.4);margin-top:2px">LT m²</div></div>` : ''}
      ${listing.Luas_Bangunan ? `<div style="background:#1C2D52;border-radius:10px;padding:10px;text-align:center"><div style="font-size:13px;font-weight:700;color:#fff">${escapeHtml(String(listing.Luas_Bangunan))}</div><div style="font-size:10px;color:rgba(255,255,255,0.4);margin-top:2px">LB m²</div></div>` : ''}
      ${listing.Kamar_Tidur ? `<div style="background:#1C2D52;border-radius:10px;padding:10px;text-align:center"><div style="font-size:13px;font-weight:700;color:#fff">${escapeHtml(String(listing.Kamar_Tidur))}</div><div style="font-size:10px;color:rgba(255,255,255,0.4);margin-top:2px">Kamar Tidur</div></div>` : ''}
    </div>

    <!-- Share Stats -->
    <div id="ld-share-stats" style="background:#131F38;border-radius:12px;padding:12px 14px;display:flex;align-items:center;gap:8px">
      <i class="fa-solid fa-circle-notch fa-spin" style="color:rgba(255,255,255,0.2);font-size:12px"></i>
      <span style="font-size:11px;color:rgba(255,255,255,0.25)">Memuat data share…</span>
    </div>

    <!-- Judul SEO Editor — principal / superadmin / admin -->
    ${['superadmin','principal','admin'].includes(STATE.user?.role) ? `
    <div style="background:#131F38;border-radius:12px;padding:14px;border:1px solid rgba(212,168,83,0.18)">
      <div style="font-size:10px;color:#D4A853;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:10px">
        <i class="fa-solid fa-pen-nib" style="margin-right:4px"></i>Judul Listing (SEO)
      </div>
      <input id="ld-judul-input" class="form-input" value="${escapeHtml(listing.Judul||'')}"
        style="font-size:12px;margin-bottom:8px" placeholder="Rumah Dijual 3KT di Wonokromo Surabaya — 750 Juta"/>
      <div style="display:flex;gap:8px">
        <button onclick="autoJudulListing('${escapeHtml(id)}')"
          style="flex:1;padding:9px;border-radius:10px;background:rgba(212,168,83,0.1);border:1px solid rgba(212,168,83,0.25);color:#D4A853;font-size:11px;font-weight:600;cursor:pointer">
          ✨ Auto-generate
        </button>
        <button onclick="saveJudulListing('${escapeHtml(id)}')"
          style="flex:1;padding:9px;border-radius:10px;background:rgba(43,123,255,0.12);border:1px solid rgba(43,123,255,0.25);color:#60a5fa;font-size:11px;font-weight:600;cursor:pointer">
          <i class="fa-solid fa-floppy-disk" style="margin-right:4px"></i>Simpan Judul
        </button>
      </div>
    </div>` : ''}

    <!-- Deskripsi -->
    ${deskripsi ? `
    <div>
      <label class="form-label">Deskripsi</label>
      <div style="background:#131F38;border-radius:12px;padding:12px 14px;font-size:12px;color:rgba(255,255,255,0.7);line-height:1.6;white-space:pre-wrap">${escapeHtml(deskripsi)}</div>
    </div>` : ''}

    <!-- Caption Sosmed (PR 7) -->
    <div>
      <label class="form-label">Caption Media Sosial</label>
      <div style="position:relative">
        <textarea id="ld-caption" rows="4" class="form-input" style="resize:none;font-size:12px;padding-right:40px">${escapeHtml(caption)}</textarea>
        <button onclick="copyCaption()" style="position:absolute;right:10px;top:10px;background:rgba(212,168,83,0.15);border:1px solid rgba(212,168,83,0.3);border-radius:8px;padding:6px 8px;cursor:pointer;color:#D4A853;font-size:11px"><i class="fa-regular fa-copy"></i></button>
      </div>
      <button onclick="saveCaption('${escapeHtml(id)}')" style="width:100%;margin-top:6px;padding:8px;border-radius:10px;background:rgba(212,168,83,0.1);border:1px solid rgba(212,168,83,0.2);color:#D4A853;font-size:11px;cursor:pointer;font-weight:600"><i class="fa-solid fa-floppy-disk" style="margin-right:5px"></i>Simpan Caption ke Sheet</button>
    </div>

    <!-- Agen info (thumbnail agen lain) -->
    <div>
      <label class="form-label">Listing Agen Lain (Properti Serupa)</label>
      <div id="similar-listings" style="display:flex;flex-direction:column;gap:8px">
        <div style="font-size:12px;color:rgba(255,255,255,0.3);text-align:center;padding:12px">Memuat…</div>
      </div>
    </div>

    <!-- Action Buttons -->
    <div style="display:flex;gap:10px;padding-top:4px;flex-wrap:wrap">
      <button onclick="shareListingWA('${escapeHtml(id)}')" style="flex:1;min-width:100px;padding:13px;border-radius:12px;background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.25);color:#4ade80;font-size:13px;font-weight:600;cursor:pointer">
        <i class="fa-brands fa-whatsapp" style="margin-right:6px"></i>WA
      </button>
      <button onclick="shareEmailFromProperty('listing','${escapeHtml(id)}','${escapeHtml(listing.Judul||id)}','${escapeHtml(harga)}')" style="flex:1;min-width:100px;padding:13px;border-radius:12px;background:rgba(96,165,250,0.12);border:1px solid rgba(96,165,250,0.25);color:#60a5fa;font-size:13px;font-weight:600;cursor:pointer">
        <i class="fa-solid fa-envelope" style="margin-right:6px"></i>Email
      </button>
      <button onclick="shareListingWACatalog('${escapeHtml(id)}')" style="flex:1;min-width:100px;padding:13px;border-radius:12px;background:rgba(212,168,83,0.1);border:1px solid rgba(212,168,83,0.25);color:#D4A853;font-size:13px;font-weight:600;cursor:pointer">
        <i class="fa-regular fa-copy" style="margin-right:6px"></i>Catalog
      </button>
      <button onclick="openFlyerModal('listing','${escapeHtml(id)}')" style="flex:1;min-width:120px;padding:13px;border-radius:12px;background:rgba(212,168,83,0.1);border:1px solid rgba(212,168,83,0.25);color:#D4A853;font-size:13px;font-weight:600;cursor:pointer">
        <i class="fa-solid fa-image" style="margin-right:6px"></i>Buat Flyer
      </button>
      <button onclick="openViGen('${escapeHtml(id)}')" style="display:none;width:100%;padding:13px;border-radius:12px;background:linear-gradient(135deg,rgba(212,168,83,0.15),rgba(168,123,48,0.1));border:1px solid rgba(212,168,83,0.35);color:#D4A853;font-size:13px;font-weight:600;cursor:pointer">
        <i class="fa-solid fa-clapperboard" style="margin-right:6px"></i>Buat Konten Iklan (ViGen)
      </button>
      <button onclick="openAIScript('${escapeHtml(id)}','secondary')" style="width:100%;padding:13px;border-radius:12px;background:linear-gradient(135deg,rgba(212,168,83,0.15),rgba(168,123,48,0.1));border:1px solid rgba(212,168,83,0.35);color:#D4A853;font-size:13px;font-weight:600;cursor:pointer">
        <i class="fa-solid fa-microphone-lines" style="margin-right:6px"></i>AI Script (Voice Over / HeyGen)
      </button>
      <button onclick="openCmaModal('${escapeHtml(id)}')" style="width:100%;padding:13px;border-radius:12px;background:rgba(167,139,250,0.1);border:1px solid rgba(167,139,250,0.3);color:#a78bfa;font-size:13px;font-weight:600;cursor:pointer">
        <i class="fa-solid fa-chart-bar" style="margin-right:6px"></i>Buat CMA (Analisis Pasar)
      </button>
      <button onclick="openPerjanjianModal('${escapeHtml(id)}')" style="width:100%;padding:13px;border-radius:12px;background:rgba(74,222,128,0.1);border:1px solid rgba(74,222,128,0.25);color:#4ade80;font-size:13px;font-weight:600;cursor:pointer">
        <i class="fa-solid fa-file-signature" style="margin-right:6px"></i>Buat Perjanjian + Inspeksi (LSP)
      </button>
      <button onclick="openOhModal('${escapeHtml(id)}')" style="width:100%;padding:13px;border-radius:12px;background:rgba(251,191,36,0.1);border:1px solid rgba(251,191,36,0.25);color:#fbbf24;font-size:13px;font-weight:600;cursor:pointer">
        <i class="fa-solid fa-house-flag" style="margin-right:6px"></i>Open House / Showing (LSP)
      </button>
      <button onclick="openMarketingReport('${escapeHtml(id)}')" style="width:100%;padding:13px;border-radius:12px;background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.25);color:#818cf8;font-size:13px;font-weight:600;cursor:pointer">
        <i class="fa-solid fa-chart-line" style="margin-right:6px"></i>Laporan Aktivitas Pemasaran (LSP)
      </button>
      <button onclick="openLspPortfolio('${escapeHtml(id)}')" style="width:100%;padding:13px;border-radius:12px;background:linear-gradient(135deg,rgba(16,185,129,0.12),rgba(99,102,241,0.12));border:1px solid rgba(16,185,129,0.3);color:#34d399;font-size:13px;font-weight:600;cursor:pointer">
        <i class="fa-solid fa-medal" style="margin-right:6px"></i>Cek Portofolio LSP (6 Dokumen)
      </button>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;margin-top:4px">
        <button onclick="_openListingIGModal('ig_reels')" style="padding:11px 6px;border-radius:12px;background:rgba(225,48,108,0.1);border:1px solid rgba(225,48,108,0.25);color:#f472b6;font-size:12px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px">
          🎬 IG Post/Reels
        </button>
        <button onclick="_openListingIGModal('ig_story')" style="padding:11px 6px;border-radius:12px;background:rgba(225,48,108,0.1);border:1px solid rgba(225,48,108,0.25);color:#f472b6;font-size:12px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px">
          📸 IG Story
        </button>
        <button onclick="_openListingFBModal()" style="padding:11px 6px;border-radius:12px;background:rgba(66,103,178,0.1);border:1px solid rgba(66,103,178,0.25);color:#7b9fd4;font-size:12px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px">
          📘 FB Post
        </button>
        <button onclick="_openListingThreadsModal()" style="padding:11px 6px;border-radius:12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.2);color:#e5e7eb;font-size:12px;font-weight:600;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px">
          🧵 Threads
        </button>
      </div>

      ${listing.Agen_ID === STATE.user?.id ? `
      <button onclick="openEditListing('${escapeHtml(id)}')" style="width:100%;padding:13px;border-radius:12px;background:rgba(43,123,255,0.12);border:1px solid rgba(43,123,255,0.25);color:#60a5fa;font-size:13px;font-weight:600;cursor:pointer;margin-top:0">
        <i class="fa-solid fa-pen-to-square" style="margin-right:6px"></i>Edit Listing
      </button>` : ''}
    </div>
  `;

  openModal('modal-listing-detail');
  loadSimilarListings(listing);
  _loadListingShareStats(id);
}

async function _loadListingShareStats(listingId) {
  const el = document.getElementById('ld-share-stats');
  if (!el) return;
  try {
    const res = await API.get(`/share-log/konten/${listingId}`);
    const d   = res.data || {};
    if (!d.total) {
      el.style.display = 'none';
      return;
    }
    const platformIcon = { wa:'fa-whatsapp', wa_business:'fa-whatsapp', instagram:'fa-instagram', tiktok:'fa-tiktok', facebook:'fa-facebook' };
    const platformLabel = { wa:'WA', wa_business:'WA Biz', instagram:'IG', tiktok:'TikTok', facebook:'FB' };
    const chips = Object.entries(d.by_platform)
      .map(([p, n]) => `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:6px;background:rgba(212,168,83,0.1);color:#D4A853;font-size:10px;font-weight:600"><i class="fa-brands ${platformIcon[p]||'fa-share-nodes'}"></i>${platformLabel[p]||p} ${n}x</span>`)
      .join('');
    el.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;width:100%">
        <div style="display:flex;align-items:center;gap:8px">
          <i class="fa-solid fa-share-nodes" style="color:#D4A853;font-size:13px"></i>
          <span style="font-size:12px;font-weight:700;color:#D4A853">Dishare ${d.total}x</span>
        </div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">${chips}</div>
      </div>`;
  } catch (_) {
    el.style.display = 'none';
  }
}

// ─────────────────────────────────────────────────────────
// PA INTEGRATION — AYDA Caption Builders + Wrappers
// ─────────────────────────────────────────────────────────

// Helper: ambil nilai spec dari kolom sheet, fallback regex dari teks Deskripsi/Notes
function _specFromText(o, { lt: fLt, lb: fLb, kt: fKt, km: fKm, ln: fLn, gr: fGr } = {}) {
  const raw = o.Deskripsi || o.Keterangan_Debitur || o.Notes || '';
  const px  = (re) => { const m = raw.match(re); return m ? m[1] : ''; };
  return {
    lt: fLt || px(/LT[:\s]*(\d+)/i),
    lb: fLb || px(/LB[:\s]*(\d+)/i),
    kt: fKt || px(/(\d+(?:[+\-]\d+)?)\s*KT/i),
    km: fKm || px(/(\d+(?:[+\-]\d+)?)\s*KM/i),
    ln: fLn || px(/(\d+)\s*lantai/i),
    gr: fGr || px(/(\d+)\s*garasi/i),
  };
}

function _buildListingCaption(listing) {
  const tipe  = listing.Tipe_Properti || 'Properti';
  const trans = listing.Status_Transaksi === 'Sewa' ? 'Disewa' : 'Dijual';
  const _sp   = _specFromText(listing, { lt: listing.Luas_Tanah, lb: listing.Luas_Bangunan, kt: listing.Kamar_Tidur, km: listing.Kamar_Mandi, ln: listing.Lantai, gr: listing.Garasi });
  const lt    = _sp.lt ? `LT ${_sp.lt} m²`    : '';
  const lb    = _sp.lb ? `LB ${_sp.lb} m²`    : '';
  const kt    = _sp.kt ? `🛏️ ${_sp.kt} KT`   : '';
  const km    = _sp.km ? `🚿 ${_sp.km} KM`   : '';
  const kec    = listing.Kecamatan || '';
  const kotaNm = listing.Kota || '';
  const lokasi = [kec, kotaNm].filter(Boolean).join(', ');
  const harga  = listing.Harga_Format || (listing.Harga ? formatRupiah(listing.Harga) : '');
  const sertif = listing.Sertifikat || listing.Sertifikat_Tanah || '';
  const namaAgen = STATE.user?.nama || '';
  const noWa     = (STATE.user?.no_wa_biz || STATE.user?.no_wa || '').replace(/\D/g, '').replace(/^0/, '62');
  const kota     = kotaNm.toLowerCase().replace(/\s+/g, '');

  let c = `🔥 HOT LISTING${kotaNm ? ' ' + kotaNm : ''}! ${tipe} ${trans}${kec ? ' di ' + kec : ''}\n`;
  c += `📌 ${listing.Judul || tipe + ' ' + trans}\n\n`;
  c += `Siap Transaksi\n\n`;

  const luas  = [lt, lb].filter(Boolean).join(' / ');
  const kamar = [kt, km].filter(Boolean).join('  |  ');
  if (luas)   c += `📐 ${luas}\n`;
  if (kamar)  c += `${kamar}\n`;
  if (sertif) c += `📜 ${sertif}\n`;
  if (lokasi) c += `📍 ${lokasi}\n`;
  c += '\n';

  c += `💰 Harga: ${harga ? harga + ' (Nego)' : 'Hubungi Agen'}\n\n`;

  c += `Tertarik lihat langsung kondisi unitnya? Konsultasi gratis dan atur jadwal survei bersama ${namaAgen}:`;
  c += noWa ? ` 👉 wa.me/${noWa}\n\n` : '\n\n';

  c += `#properti #${tipe.toLowerCase().replace(/\s+/g,'')} #${trans.toLowerCase()} #${kota} #mansionproperti`;
  return c.trim();
}

function _buildAssetCaption(asset) {
  const tipe  = asset.Tipe_Properti || 'Properti';
  const _sp   = _specFromText(asset, { lt: asset.Luas_Tanah, lb: asset.Luas_Bangunan });
  const lt    = _sp.lt ? `LT ${_sp.lt} m²`    : '';
  const lb    = _sp.lb ? `LB ${_sp.lb} m²`    : '';
  const kec    = asset.Kecamatan || '';
  const kotaNm = asset.Kota || '';
  const lokasi = [kec, kotaNm].filter(Boolean).join(', ');
  const harga  = asset.Harga_Limit_Format || '';
  const namaAgen = STATE.user?.nama || '';
  const noWa     = (STATE.user?.no_wa_biz || STATE.user?.no_wa || '').replace(/\D/g, '').replace(/^0/, '62');
  const kota     = kotaNm.toLowerCase().replace(/\s+/g, '');
  let label      = (asset.Label_Asset || '').trim();
  if (label === 'Cassie') label = 'Cessie';
  if (!label) label = 'Lelang';

  let c = `🚨 PELUANG CUAN! Aset ${label}${lokasi ? ' di ' + lokasi : ''} — Harga di Bawah Pasar!\n`;
  c += `📌 ${asset.Nama_Asset || tipe + ' ' + label}\n\n`;
  c += `Cari aset properti dengan potensi keuntungan pasti? Unit Aset resmi dari Bank ini layak masuk radar investasi Anda.\n\n`;

  c += `📋 DATA & SPESIFIKASI ASET:\n`;
  const luas = [lt, lb].filter(Boolean).join('  |  ');
  if (luas) c += `📐 ${luas}\n`;
  if (asset.Sertifikat) c += `📜 Dokumen: ${asset.Sertifikat}\n`;
  c += '\n';
  if (lokasi) c += `📍 Lokasi: ${lokasi}\n\n`;

  c += `💰 Harga Limit ${harga || 'Hubungi Agen'}\n`;
  c += `*(Selisih harga sangat menarik untuk capital gain maupun renovasi jual kembali!)*\n\n`;

  c += `Konsultasikan mekanisme pembeliannya dengan menghubungi :\n`;
  c += `${namaAgen}:\n`;
  if (noWa) c += `📲 Klik WA: wa.me/${noWa}\n`;
  c += '\n';

  c += `#asetlelang #propertilelang #${tipe.toLowerCase().replace(/\s+/g,'')} #${kota} #mansionproperti #lelangbank`;
  return c.trim();
}

function _buildProjectCaption(project) {
  const tipe   = project.Tipe_Properti || 'Hunian';
  const kec    = project.Kecamatan || '';
  const kotaNm = project.Kota || '';
  const lokasi = [kec, kotaNm].filter(Boolean).join(', ');
  const nama   = project.Nama_Proyek || 'Proyek Baru';
  const dev    = project.Nama_Developer || '';
  const harga  = project.Harga_Format || (project.Harga_Mulai && typeof formatRupiah === 'function' ? formatRupiah(project.Harga_Mulai) : '');
  const bayar  = project.Cara_Bayar || '';
  const namaAgen = STATE.user?.nama || '';
  const noWa     = (STATE.user?.no_wa_biz || STATE.user?.no_wa || '').replace(/\D/g, '').replace(/^0/, '62');
  const kota     = kotaNm.toLowerCase().replace(/\s+/g, '');

  // Deskripsi maks ±300 char, potong di akhir kalimat
  let desk = (project.Deskripsi || '').replace(/\s+\n/g, '\n').trim();
  if (desk.length > 300) {
    const cut  = desk.slice(0, 300);
    const end  = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('.\n'), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
    desk = end > 100 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '') + '…';
  }

  let c = `🏡 Hunian Baru${lokasi ? ' di ' + lokasi : ''}: ${nama}${dev ? ' by ' + dev : ''}!\n\n`;
  c += `Cari ${tipe} baru dengan desain dan lingkungan ideal?\n`;
  c += `${nama} hadir menjawab kebutuhan hunian semua orang.\n\n`;
  if (desk) c += `${desk}\n\n`;

  c += `✨ PENAWARAN KHUSUS DEVELOPER:\n`;
  c += `▪️ Harga Start: ${harga || 'Hubungi Agen'}\n`;
  if (bayar)  c += `▪️ Kemudahan Bayar: ${bayar}\n`;
  if (lokasi) c += `▪️ Kawasan: ${lokasi}\n`;
  c += '\n';

  c += `Jangan tunggu harga naik! Dapatkan pricelist, simulasi angsuran, & atur jadwal survei show unit bersama kami\n`;
  c += `${namaAgen}:\n`;
  if (noWa) c += `👉 wa.me/${noWa}\n`;
  c += '\n';

  c += `#properti #proyekbaru #${tipe.toLowerCase().replace(/\s+/g,'')}${kota ? ' #' + kota : ''} #rumahbaru #mansionproperti${kota ? ' #hunian' + kota : ''}`;
  return c.trim();
}

// Caption ringkas Threads (maks 500 karakter, 1 topic tag)
// kind: 'listing' | 'asset' | 'project'
// Ekstrak nama kompleks/kawasan dari Deskripsi listing.
// Cari kata-kata Title Case setelah "di" — berhenti di kata huruf kecil/tanda baca.
function _extractKompleks(deskripsi, kota) {
  if (!deskripsi) return '';
  const m = deskripsi.match(/\bdi\s+([A-Z][a-zA-Z0-9]+(?: [A-Z][a-zA-Z0-9]+){1,4})/);
  if (!m) return '';
  let name = m[1].trim();
  // Strip nama kota jika muncul di akhir (menghindari duplikasi)
  if (kota && name.toLowerCase().endsWith(kota.toLowerCase())) {
    name = name.slice(0, -kota.length).trim().replace(/,\s*$/, '').trim();
  }
  // Abaikan jika hanya 1 kata (kemungkinan hanya nama kota)
  if (!name.includes(' ')) return '';
  return name;
}

function _buildThreadsCaption(kind, o) {
  const noWa  = (STATE.user?.no_wa_biz || STATE.user?.no_wa || '').replace(/\D/g, '').replace(/^0/, '62');
  const nama  = STATE.user?.nama || '';
  const kec   = o.Kecamatan || '';
  const kotaN = o.Kota || '';
  const lok   = [kec, kotaN].filter(Boolean).join(', ');
  const tag   = kotaN ? '#properti' + kotaN.toLowerCase().replace(/\s+/g, '') : '#properti';
  const kontakLines = ['Survei & Info :', nama, noWa ? `wa.me/${noWa}` : ''].filter(Boolean);
  const L = [];

  if (kind === 'listing') {
    const tipe   = o.Tipe_Properti || 'Properti';
    const trans  = o.Status_Transaksi === 'Sewa' ? 'Disewa' : 'Dijual';
    const harga  = o.Harga_Format || (o.Harga ? formatRupiah(o.Harga) : '');

    // Lokasi: coba nama kompleks dari Deskripsi, fallback ke Kecamatan+Kota
    const kompleks = _extractKompleks(o.Deskripsi || '', kotaN);
    const lokLine  = kompleks ? [kompleks, kotaN].filter(Boolean).join(', ') : lok;

    // Spesifikasi: pakai kolom sheet, fallback extract dari Deskripsi
    const _desk = o.Deskripsi || '';
    const _px   = (re) => { const m = _desk.match(re); return m ? m[1] : ''; };
    const lt = o.Luas_Tanah    || _px(/LT[:\s]*(\d+)/i);
    const lb = o.Luas_Bangunan || _px(/LB[:\s]*(\d+)/i);
    const ln = o.Lantai        || _px(/(\d+)\s*lantai/i);
    const kt = o.Kamar_Tidur   || _px(/(\d+(?:[+\-]\d+)?)\s*KT/i);
    const km = o.Kamar_Mandi   || _px(/(\d+(?:[+\-]\d+)?)\s*KM/i);
    const gr = o.Garasi        || _px(/(\d+)\s*garasi/i);

    const spekParts = [
      lt ? `LT ${lt} m²`   : '',
      lb ? `LB ${lb} m²`   : '',
      ln ? `${ln} Lantai`  : '',
      kt ? `${kt} KT`      : '',
      km ? `${km} KM`      : '',
      gr ? `${gr} Garasi`  : '',
    ].filter(Boolean);

    L.push(`🔥 ${tipe} ${trans}${lokLine ? ' di ' + lokLine : ''}`);
    L.push('');
    if (spekParts.length) L.push(`📐 ${spekParts.join(' · ')}`);
    L.push(`💰 ${harga ? harga + ' (Nego)' : 'Hubungi Agen'}`);
    L.push('', ...kontakLines);
  } else if (kind === 'asset') {
    let label = (o.Label_Asset || '').trim();
    if (label === 'Cassie') label = 'Cessie';
    if (!label) label = 'Lelang';
    const tipe = o.Tipe_Properti || '';
    const luas = [o.Luas_Tanah ? `LT ${o.Luas_Tanah} m²` : '', o.Luas_Bangunan ? `LB ${o.Luas_Bangunan} m²` : ''].filter(Boolean).join(' / ');
    const hargaLimit  = o.Harga_Limit_Format || '';
    const hargaPasar  = o.Est_Harga_Pasar_Format || '';
    L.push(`🚨 Aset ${label}${tipe ? ' ' + tipe : ''}${lok ? ' di ' + lok : ''} — Harga di Bawah Pasar!`);
    if (o.Nama_Asset) L.push(`📌 ${o.Nama_Asset}`);
    L.push('');
    if (luas) L.push(`📐 ${luas}`);
    if (o.Sertifikat) L.push(`📜 ${o.Sertifikat}`);
    L.push(`💰 Harga Limit: ${hargaLimit || 'Hubungi Agen'}`);
    if (hargaPasar) L.push(`📊 Est. Harga Pasar: ${hargaPasar}`);
    L.push('', ...kontakLines);
  } else {
    const harga = o.Harga_Format || (o.Harga_Mulai ? formatRupiah(o.Harga_Mulai) : '');
    const tipe  = o.Tipe_Properti || 'Hunian';
    L.push(`🏡 ${o.Nama_Proyek || 'Proyek Baru'}${o.Nama_Developer ? ' by ' + o.Nama_Developer : ''}${lok ? ' — ' + lok : ''}`);
    L.push('');
    L.push(`${tipe} baru, harga start ${harga || 'hubungi agen'}`);
    if (o.Cara_Bayar) L.push(`💳 ${o.Cara_Bayar}`);
    if (lok) L.push(`📍 ${lok}`);
    L.push('', ...kontakLines);
  }

  let c = L.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if ((c + '\n\n' + tag).length <= 500) c += '\n\n' + tag;
  return c.slice(0, 500);
}

// ─── IG Story Helper Functions ─────────────────────────────────────────────

// Bangun 4 baris overlay untuk IG Story (tipe, lokasi, spek ringkas, harga)
function _buildStoryLines(kind, data) {
  const kec  = data.Kecamatan || '';
  const kota = data.Kota || '';
  const lok  = [kec, kota].filter(Boolean).join(', ');

  if (kind === 'listing') {
    const tipe  = data.Tipe_Properti || 'Properti';
    const trans = data.Status_Transaksi === 'Sewa' ? 'Disewa' : 'Dijual';
    const _sp   = _specFromText(data, { lt: data.Luas_Tanah, lb: data.Luas_Bangunan, kt: data.Kamar_Tidur });
    const spek  = [
      _sp.lt ? `LT ${_sp.lt}m2` : '',
      _sp.lb ? `LB ${_sp.lb}m2` : '',
      _sp.kt ? `${_sp.kt} KT`   : '',
    ].filter(Boolean).join(' / ');
    const harga = data.Harga_Format || (data.Harga && typeof formatRupiah === 'function' ? formatRupiah(data.Harga) : 'Hub. Agen');
    return { line1: `${tipe} ${trans}`, line2: lok, line3: spek, line4: harga };
  } else if (kind === 'asset') {
    let label = (data.Label_Asset || '').trim();
    if (label === 'Cassie') label = 'Cessie';
    if (!label) label = 'Lelang';
    const tipe  = data.Tipe_Properti || '';
    const _sp2  = _specFromText(data, { lt: data.Luas_Tanah, lb: data.Luas_Bangunan });
    const spek  = [
      _sp2.lt ? `LT ${_sp2.lt}m2` : '',
      _sp2.lb ? `LB ${_sp2.lb}m2` : '',
    ].filter(Boolean).join(' / ');
    return { line1: `Aset ${label}${tipe ? ' ' + tipe : ''}`, line2: lok, line3: spek, line4: data.Harga_Limit_Format || 'Hub. Agen' };
  } else {
    const tipe  = data.Tipe_Properti || 'Hunian';
    const harga = data.Harga_Format || (data.Harga_Mulai && typeof formatRupiah === 'function' ? formatRupiah(data.Harga_Mulai) : 'Hub. Agen');
    return { line1: data.Nama_Proyek || tipe, line2: lok, line3: tipe, line4: `Start ${harga}` };
  }
}

// Build Cloudinary URL dengan 4-baris overlay di bagian bawah foto (crop 9:16)
// f_jpg,q_90 wajib: Cloudinary default serve WebP ke Chrome — Instagram Stories tidak terima WebP
function _buildStoryOverlayUrl(photoUrl, lines) {
  if (!photoUrl || !photoUrl.includes('res.cloudinary.com') || !photoUrl.includes('/upload/')) return photoUrl;
  const enc = t => (t || '').trim().slice(0, 55)
    .replace(/[²³]/g, s => s === '²' ? '2' : '3')
    .replace(/&/g, 'dan').replace(/'/g, '').replace(/"/g, '').replace(/#/g, '')
    .replace(/%/g, '').replace(/\+/g, '').replace(/=/g, '').replace(/\?/g, '')
    .replace(/,\s*/g, '_')   // koma → underscore (bukan %2C — Cloudinary decode jadi separator)
    .replace(/\//g, '-')     // slash → dash (bukan %2F)
    .replace(/:/g, '%3A').replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/ /g, '%20');
  const e1 = enc(lines.line1), e2 = enc(lines.line2);
  const e3 = lines.line3 ? enc(lines.line3) : '';
  const e4 = enc(lines.line4);
  const steps = [
    'c_fill,ar_9:16,w_1080,f_jpg,q_90',
    ...(e1 ? [`l_text:Arial_52_bold:${e1},co_white,e_shadow:30,w_960`,      'fl_layer_apply,g_south,y_680'] : []),
    ...(e2 ? [`l_text:Arial_34:${e2},co_rgb:E8E8E8,e_shadow:25,w_960`,      'fl_layer_apply,g_south,y_490'] : []),
    ...(e3 ? [`l_text:Arial_15:${e3},co_rgb:AAFFAA,e_shadow:20,w_960`,      'fl_layer_apply,g_south,y_320'] : []),
    ...(e4 ? [`l_text:Arial_48_bold:${e4},co_rgb:FFD700,e_shadow:30,w_960`, 'fl_layer_apply,g_south,y_70']  : []),
  ];
  return photoUrl.replace('/upload/', `/upload/${steps.join('/')}/`);
}

// Buka Instagram Stories app dengan foto overlay
// Android: Web Share API → native sheet → pilih IG Stories
// iOS    : instagram-stories:// deep link
// Fallback: download foto + buka Instagram manual
async function _openStoryInInstagram(listingId) {
  const photos  = typeof _igCollectPhotos === 'function' ? _igCollectPhotos(listingId) : [];
  const listing = (window._allListings || []).find(l => l.ID === listingId);
  const project = (window._projectsData || []).find(p => p.ID === listingId);
  const asset   = window._currentPAAsset?.ID === listingId ? window._currentPAAsset : null;

  let photoUrl = '';
  const selectedGrid = document.querySelector('.pa-photo-item.selected');
  const urlInput     = document.getElementById('ig-media-url');
  if (selectedGrid)                 photoUrl = selectedGrid.dataset.url || '';
  else if (urlInput?.value?.trim()) photoUrl = urlInput.value.trim();
  else if (photos.length > 0)       photoUrl = photos[0];

  if (!photoUrl) {
    if (typeof _showPAToast === 'function') _showPAToast('Pilih foto terlebih dahulu', 'error');
    return;
  }

  const kind = listing ? 'listing' : (project ? 'project' : 'asset');
  const data = listing || project || asset;
  const lines = data ? _buildStoryLines(kind, data) : null;

  document.getElementById('pa-ig-modal')?.remove();

  if (typeof _showPAToast === 'function') _showPAToast('⏳ Menyiapkan foto story...', 'info');

  let blob;
  try {
    const canvas = await _captureStoryCanvas(photoUrl, lines, {
      status:   (listing?.Status_Transaksi || (asset ? 'LELANG' : 'JUAL')).toUpperCase(),
      kode:     listing?.Kode_Listing || project?.Kode_Proyek || asset?.Kode_Asset || '',
      postMode: true,
    });
    blob = await new Promise(res => canvas.toBlob(res, 'image/png', 1.0));
  } catch (e) {
    if (typeof _showPAToast === 'function')
      _showPAToast('Gagal membuat foto story: ' + e.message, 'error');
    return;
  }
  if (!blob) {
    if (typeof _showPAToast === 'function')
      _showPAToast('Gagal memuat foto. Periksa koneksi dan coba lagi.', 'error');
    return;
  }

  const file = new File([blob], `ig-story-${listingId}.png`, { type: 'image/png' });

  // ── Android / Desktop: Web Share API ──
  if (navigator.share) {
    const canFiles = typeof navigator.canShare === 'function'
      ? navigator.canShare({ files: [file] })
      : true;
    if (canFiles) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if (e.name === 'AbortError') return; // user cancel intentional
        console.warn('[Story] share() gagal:', e.message);
      }
    }
  }

  // ── iOS: buka Instagram ──
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
    window.location.href = 'instagram://';
    return;
  }

  // ── Fallback: download foto + buka Instagram ──
  const blobUrl = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = `ig-story-${listingId}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);

  if (typeof _showPAToast === 'function')
    _showPAToast('📲 Foto tersimpan. Di Instagram: + → Story → pilih dari galeri/Downloads', 'info', 7000);
  setTimeout(() => { window.location.href = 'instagram://'; }, 1500);
}

function _openListingThreadsModal() {
  const id = window._currentListingId;
  if (!id) { showToast('Data listing tidak aktif', 'error'); return; }
  const listing = _allListings.find(l => l.ID === id);
  const caption = listing ? _buildThreadsCaption('listing', listing) : '';
  if (typeof openIGPostModal === 'function') openIGPostModal(id, 'threads_post', caption);
}

function _openAssetThreadsModal() {
  if (!_currentAsset) { showToast('Data aset tidak aktif', 'error'); return; }
  window._currentPAAsset = _currentAsset;
  const caption = _buildThreadsCaption('asset', _currentAsset);
  if (typeof openIGPostModal === 'function') openIGPostModal(_currentAsset.ID, 'threads_post', caption);
}

function _openListingIGModal(type) {
  const id = window._currentListingId;
  if (!id) { showToast('Data listing tidak aktif', 'error'); return; }
  const listing = _allListings.find(l => l.ID === id);
  const caption = listing ? _buildListingCaption(listing) : '';
  if (typeof openIGPostModal === 'function') openIGPostModal(id, type, caption);
}

function _openListingFBModal() {
  const id = window._currentListingId;
  if (!id) { showToast('Data listing tidak aktif', 'error'); return; }
  const listing = _allListings.find(l => l.ID === id);
  const caption = listing ? _buildListingCaption(listing) : '';
  if (typeof openFBPostModal === 'function') openFBPostModal(id, caption);
}

function _openAssetIGModal(type) {
  if (!_currentAsset) { showToast('Data aset tidak aktif', 'error'); return; }
  window._currentPAAsset = _currentAsset;
  const caption = _buildAssetCaption(_currentAsset);
  if (typeof openIGPostModal === 'function') openIGPostModal(_currentAsset.ID, type, caption);
}

function _openAssetFBModal() {
  if (!_currentAsset) { showToast('Data aset tidak aktif', 'error'); return; }
  window._currentPAAsset = _currentAsset;
  const caption = _buildAssetCaption(_currentAsset);
  if (typeof openFBPostModal === 'function') openFBPostModal(_currentAsset.ID, caption);
}

function loadSimilarListings(current) {
  const el = document.getElementById('similar-listings');
  if (!el) return;
  const others = _allListings.filter(l =>
    l.ID !== current.ID &&
    l.Tipe_Properti === current.Tipe_Properti &&
    l.Status_Transaksi === current.Status_Transaksi
  ).slice(0, 3);

  if (!others.length) { el.innerHTML = '<p style="font-size:12px;color:rgba(255,255,255,0.3);text-align:center;padding:10px">Tidak ada listing serupa</p>'; return; }

  el.innerHTML = others.map(l => `
    <div onclick="closeModal('modal-listing-detail');setTimeout(()=>openListingDetail('${escapeHtml(l.ID)}'),200)"
      style="display:flex;align-items:center;gap:10px;background:#1C2D52;border-radius:12px;padding:10px;cursor:pointer">
      <div style="width:44px;height:44px;border-radius:8px;background:#131F38;display:flex;align-items:center;justify-content:center;flex-shrink:0;overflow:hidden">
        ${l.Foto_Utama_URL
          ? `<img src="${escapeHtml(l.Foto_Utama_URL)}" style="width:100%;height:100%;object-fit:cover" loading="lazy"/>`
          : '<i class="fa-solid fa-building" style="color:rgba(255,255,255,0.2);font-size:14px"></i>'}
      </div>
      <div style="flex:1;min-width:0">
        <div style="font-size:11px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(l.Judul||'—')}</div>
        <div style="font-size:10px;color:rgba(255,255,255,0.4);margin-top:1px">${escapeHtml(l.Kode_Listing||'')} · ${l.Harga_Format||formatRupiah(l.Harga)}</div>
      </div>
    </div>
  `).join('');
}

// ══════════════════════════════════════════════════════════
// VIGEN — Create Ads Content
// ══════════════════════════════════════════════════════════

const _viGen = {
  listingId:        null,
  listingTitle:     null,
  listingType:      'secondary',  // 'secondary' | 'primary'
  mood:             'mewah',
  duration:         30,
  voiceoverScript:  null,
  voiceoverAudioUrl: null,
};
window._viGen = _viGen; // expose agar pa-dashboard.js bisa baca state

async function openViGen(listingId) {
  const listing = _allListings.find(l => l.ID === listingId);
  if (!listing) return;

  _viGen.listingId       = listingId;
  _viGen.listingTitle    = listing.Judul || listingId;
  _viGen.listingType     = 'secondary';
  _viGen.listingData     = listing;
  _viGen.voiceoverAudioUrl = null;   // reset VO saat buka ViGen manual
  _viGen.voiceoverScript   = null;

  viGenSetMood('mewah');
  viGenSetDuration(30);

  const lbl = document.getElementById('vigen-listing-label');
  if (lbl) lbl.textContent = listing.Kode_Listing ? `${listing.Kode_Listing} · ${listing.Judul || ''}` : listing.Judul || '';

  const btn = document.getElementById('vigen-submit-btn');
  if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-clapperboard" style="margin-right:8px"></i>Mulai Render Video'; }

  // Sembunyikan VO indicator (render manual = tanpa VO)
  const voInd = document.getElementById('vigen-vo-indicator');
  if (voInd) voInd.style.display = 'none';

  // Tutup parent modal dulu agar tidak tumpuk (bug: vigen muncul di belakang listing-detail)
  closeModal('modal-listing-detail');
  setTimeout(() => {
    openModal('modal-vigen');
    _viGenLoadMedia(listingId, listing);
    _viGenLoadJobs(listingId);
  }, 320);
}

// ViGen untuk Primary Project (dipanggil dari modal-project-detail)
async function openViGenProject() {
  const project = _projectsData.find(p => p.ID === _currentProjectId);
  if (!project) return showToast('Data proyek tidak ditemukan', 'error');

  const projId = _currentProjectId; // capture sebelum close modal

  _viGen.listingId       = projId;
  _viGen.listingTitle    = project.Nama_Proyek || projId;
  _viGen.listingType     = 'primary';
  _viGen.listingData     = project;
  _viGen.voiceoverAudioUrl = null;   // reset VO saat buka ViGen manual
  _viGen.voiceoverScript   = null;

  viGenSetMood('mewah');
  viGenSetDuration(30);

  const lbl = document.getElementById('vigen-listing-label');
  if (lbl) lbl.textContent = `[Primary] ${project.Kode_Proyek ? project.Kode_Proyek + ' · ' : ''}${project.Nama_Proyek || ''}`;

  const btn = document.getElementById('vigen-submit-btn');
  if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-clapperboard" style="margin-right:8px"></i>Mulai Render Video'; }

  // Sembunyikan VO indicator
  const voInd = document.getElementById('vigen-vo-indicator');
  if (voInd) voInd.style.display = 'none';

  // Tutup modal-project-detail dulu agar vigen muncul di depan
  closeModal('modal-project-detail');
  setTimeout(() => {
    openModal('modal-vigen');
    _viGenLoadMedia(projId, project);
    _viGenLoadJobs(projId);
  }, 320);
}

function viGenSetMood(mood) {
  _viGen.mood = mood;
  const btnMewah = document.getElementById('vigen-mood-mewah');
  const btnMin   = document.getElementById('vigen-mood-minimalis');
  if (!btnMewah || !btnMin) return;

  const activeStyle  = 'border:2px solid #D4A853;background:rgba(212,168,83,0.12);color:#D4A853';
  const inactiveStyle = 'border:2px solid rgba(255,255,255,0.1);background:#131F38;color:rgba(255,255,255,0.6)';

  btnMewah.style.cssText += mood === 'mewah' ? activeStyle : inactiveStyle;
  btnMin.style.cssText   += mood === 'minimalis' ? activeStyle : inactiveStyle;

  // Re-apply base styles explicitly
  [btnMewah, btnMin].forEach(b => {
    b.style.flex = '1'; b.style.padding = '12px'; b.style.borderRadius = '12px';
    b.style.fontSize = '13px'; b.style.fontWeight = '600'; b.style.cursor = 'pointer';
  });
  if (mood === 'mewah') {
    btnMewah.style.border = '2px solid #D4A853'; btnMewah.style.background = 'rgba(212,168,83,0.12)'; btnMewah.style.color = '#D4A853';
    btnMin.style.border   = '2px solid rgba(255,255,255,0.1)'; btnMin.style.background = '#131F38'; btnMin.style.color = 'rgba(255,255,255,0.6)';
  } else {
    btnMin.style.border   = '2px solid #D4A853'; btnMin.style.background = 'rgba(212,168,83,0.12)'; btnMin.style.color = '#D4A853';
    btnMewah.style.border = '2px solid rgba(255,255,255,0.1)'; btnMewah.style.background = '#131F38'; btnMewah.style.color = 'rgba(255,255,255,0.6)';
  }
}

function viGenSetDuration(dur) {
  _viGen.duration = dur;
  [15, 30, 60].forEach(d => {
    const btn = document.getElementById(`vigen-dur-${d}`);
    if (!btn) return;
    btn.style.border     = d === dur ? '2px solid #D4A853' : '2px solid rgba(255,255,255,0.1)';
    btn.style.background = d === dur ? 'rgba(212,168,83,0.12)' : '#131F38';
    btn.style.color      = d === dur ? '#D4A853' : 'rgba(255,255,255,0.6)';
  });
}

async function _viGenLoadMedia(listingId, localData = null) {
  const el = document.getElementById('vigen-media-preview');
  if (!el) return;

  el.innerHTML = '<div class="skeleton" style="border-radius:8px;height:60px;grid-column:span 4"></div>';

  // Bersihkan info lama
  document.getElementById('vigen-media-info')?.remove();

  try {
    const res = await API.get(`/pa/vigen/media/${listingId}`);
    if (!res.success) throw new Error(res.message);

    const { photos = [], videos = [] } = res.data || {};
    const total = photos.length + videos.length;

    // Gabungkan foto dari Cloudinary folder + foto dari data listing (SSoT)
    const listingData = localData || _viGen.listingData;
    const sheetPhotos = [];
    if (listingData) {
      const isPrimary = _viGen.listingType === 'primary';
      const keys = isPrimary
        ? ['Foto_1_URL','Foto_2_URL','Foto_3_URL','Foto_4_URL']
        : ['Foto_Utama_URL','Foto_2_URL','Foto_3_URL'];
      keys.forEach(k => {
        const u = listingData[k];
        if (u && !photos.find(p => p.secure_url === u)) {
          sheetPhotos.push({ secure_url: u, source: 'listing' });
        }
      });
    }
    const allPhotos = [...sheetPhotos, ...photos];
    const totalAll  = allPhotos.length + videos.length;

    if (totalAll === 0) {
      el.innerHTML = `<div style="grid-column:span 4;text-align:center;padding:16px;font-size:12px;color:rgba(255,255,255,0.35)"><i class="fa-solid fa-images" style="display:block;font-size:24px;margin-bottom:6px;opacity:.4"></i>Belum ada foto/video di listing ini.</div>`;
      return;
    }

    const photoHtml = allPhotos.slice(0, 6).map(p => `
      <div style="border-radius:8px;overflow:hidden;height:60px;position:relative;background:#1C2D52">
        <img src="${escapeHtml(p.secure_url)}" loading="lazy"
          style="width:100%;height:100%;object-fit:cover"/>
        <div style="position:absolute;bottom:2px;left:2px;background:${p.source==='listing'?'rgba(34,197,94,0.85)':'rgba(43,123,255,0.85)'};border-radius:4px;padding:1px 4px;font-size:9px;color:#fff;font-weight:600">${p.source==='listing'?'LISTING':'CLOUD'}</div>
      </div>`).join('');

    const videoHtml = videos.slice(0, 6).map(v => `
      <div style="border-radius:8px;overflow:hidden;height:60px;position:relative;background:#1C2D52;display:flex;align-items:center;justify-content:center">
        ${v.thumbnail_url
          ? `<img src="${escapeHtml(v.thumbnail_url)}" style="width:100%;height:100%;object-fit:cover" loading="lazy"/>`
          : `<i class="fa-solid fa-film" style="font-size:20px;color:rgba(255,255,255,0.3)"></i>`}
        <div style="position:absolute;bottom:2px;left:2px;background:rgba(168,85,247,0.85);border-radius:4px;padding:1px 4px;font-size:9px;color:#fff;font-weight:600">VIDEO</div>
        ${v.duration ? `<div style="position:absolute;bottom:2px;right:2px;background:rgba(0,0,0,0.6);border-radius:4px;padding:1px 4px;font-size:9px;color:#fff">${Math.round(v.duration)}s</div>` : ''}
      </div>`).join('');

    el.innerHTML = photoHtml + videoHtml;
    el.style.gridTemplateColumns = `repeat(${Math.min(totalAll, 4)}, 1fr)`;

    // Info row
    el.insertAdjacentHTML('afterend', `
      <div id="vigen-media-info" style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:-4px">
        ${allPhotos.length} foto · ${videos.length} video clip akan diikutkan ke render
      </div>`);

  } catch (e) {
    el.innerHTML = `<div style="grid-column:span 4;font-size:12px;color:rgba(239,68,68,0.8);text-align:center;padding:12px"><i class="fa-solid fa-triangle-exclamation" style="margin-right:6px"></i>Gagal memuat media: ${escapeHtml(e.message)}</div>`;
  }
}

async function _viGenLoadJobs(listingId) {
  const el = document.getElementById('vigen-jobs-list');
  if (!el) return;

  el.innerHTML = '<div style="font-size:12px;color:rgba(255,255,255,0.3);text-align:center;padding:12px">Memuat riwayat…</div>';

  try {
    const res = await API.get(`/pa/vigen/jobs/${listingId}`);
    if (!res.success) throw new Error(res.message);

    const jobs = res.data || [];
    if (jobs.length === 0) {
      el.innerHTML = '<div style="font-size:12px;color:rgba(255,255,255,0.3);text-align:center;padding:16px">Belum ada riwayat render</div>';
      return;
    }

    el.innerHTML = jobs.map(j => {
      const statusColor = { done: '#4ade80', pending: '#facc15', rendering: '#60a5fa', failed: '#f87171' };
      const statusLabel = { done: 'Selesai', pending: 'Menunggu', rendering: 'Proses...', failed: 'Gagal' };
      const color = statusColor[j.status] || '#fff';
      const label = statusLabel[j.status] || j.status;
      const moodLabel = j.mood === 'mewah' ? '✨ Mewah' : '🎵 Minimalis';
      const durLabel  = j.duration ? `${j.duration}s` : '';
      const date = j.created_at ? new Date(j.created_at).toLocaleDateString('id-ID',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}) : '';

      return `
        <div id="vigen-job-card-${escapeHtml(j.id)}" style="background:#131F38;border-radius:12px;padding:12px;border:1px solid rgba(255,255,255,0.06)">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
            <div style="display:flex;align-items:center;gap:8px">
              <span style="width:8px;height:8px;border-radius:50%;background:${color};display:inline-block;flex-shrink:0"></span>
              <span style="font-size:12px;font-weight:600;color:${color}">${label}</span>
              <span style="font-size:10px;color:rgba(255,255,255,0.35)">${moodLabel} · ${durLabel}</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              <span style="font-size:10px;color:rgba(255,255,255,0.3)">${date}</span>
              <button onclick="deleteViGenJob('${escapeHtml(j.id)}')"
                style="padding:4px 8px;border-radius:6px;background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.25);color:#f87171;font-size:10px;cursor:pointer">
                🗑️
              </button>
            </div>
          </div>
          ${j.video_url ? `
            <a href="${escapeHtml(j.video_url.replace('/upload/', '/upload/fl_attachment/'))}"
              download="video_iklan_${escapeHtml(j.id)}.mp4"
              style="display:flex;align-items:center;gap:6px;padding:8px 10px;border-radius:8px;background:rgba(212,168,83,0.1);border:1px solid rgba(212,168,83,0.2);color:#D4A853;font-size:11px;font-weight:600;text-decoration:none;margin-top:4px">
              <i class="fa-solid fa-download"></i> Download Video
            </a>` : ''}
          ${j.error ? `<div style="font-size:10px;color:rgba(239,68,68,0.7);margin-top:4px;background:rgba(239,68,68,0.07);padding:6px 8px;border-radius:6px">${escapeHtml(j.error)}</div>` : ''}
        </div>`;
    }).join('');

  } catch (e) {
    el.innerHTML = `<div style="font-size:12px;color:rgba(239,68,68,0.7);text-align:center;padding:12px">Gagal memuat riwayat: ${escapeHtml(e.message)}</div>`;
  }
}

function refreshViGenJobs() {
  if (_viGen.listingId) _viGenLoadJobs(_viGen.listingId);
}

async function deleteViGenJob(jobId) {
  if (!confirm('Hapus hasil render ini? Video akan dihapus permanen dari Cloudinary.')) return;
  try {
    await API.delete(`/pa/vigen/jobs/${jobId}`);
    document.getElementById(`vigen-job-card-${jobId}`)?.remove();
    showToast('Job berhasil dihapus', 'success');
  } catch (e) {
    showToast('Gagal hapus: ' + e.message, 'error');
  }
}

// submitViGenRender() didefinisikan di pa-dashboard.js (load terakhir, jadi aktif)

// ── End ViGen ──────────────────────────────────────────────

// ══════════════════════════════════════════════════════════
// AI SCRIPT — Voice Over Generator
// ══════════════════════════════════════════════════════════
const _aiScript = {
  listingId:   null,
  listingType: 'secondary',
  duration:    30,
  style:       'profesional',
  lastScript:  '',
  listingTitle: '',
};

function openAIScript(listingId, listingType = 'secondary') {
  const listing = _allListings.find(l => l.ID === listingId);
  if (!listing) { showToast('Data tidak ditemukan', 'error'); return; }

  _aiScript.listingId   = listingId;
  _aiScript.listingType = listingType;
  _aiScript.listingTitle = listing.Judul || listingId;
  _aiScript.lastScript  = '';

  const lbl = document.getElementById('ai-script-listing-label');
  if (lbl) lbl.textContent = listing.Kode_Listing ? `${listing.Kode_Listing} · ${listing.Judul || ''}` : listing.Judul || '';

  _aiScriptResetUI();
  closeModal('modal-listing-detail');
  setTimeout(() => openModal('modal-ai-script'), 320);
}

function openAIScriptProject() {
  const project = _projectsData.find(p => p.ID === _currentProjectId);
  if (!project) { showToast('Data proyek tidak ditemukan', 'error'); return; }

  _aiScript.listingId   = _currentProjectId;
  _aiScript.listingType = 'primary';
  _aiScript.listingTitle = project.Nama_Proyek || _currentProjectId;
  _aiScript.lastScript  = '';

  const lbl = document.getElementById('ai-script-listing-label');
  if (lbl) lbl.textContent = `[Primary] ${project.Kode_Proyek ? project.Kode_Proyek + ' · ' : ''}${project.Nama_Proyek || ''}`;

  _aiScriptResetUI();
  closeModal('modal-project-detail');
  setTimeout(() => openModal('modal-ai-script'), 320);
}

function _aiScriptResetUI() {
  aiScriptSetDuration(30);
  aiScriptSetStyle('profesional');
  const resultEl = document.getElementById('aiscript-result');
  if (resultEl) resultEl.style.display = 'none';
  const genBtn = document.getElementById('aiscript-generate-btn');
  if (genBtn) { genBtn.disabled = false; genBtn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles" style="margin-right:8px"></i>Generate Script'; }
}

function aiScriptSetDuration(dur) {
  _aiScript.duration = dur;
  [15, 30, 60].forEach(d => {
    const btn = document.getElementById(`aiscript-dur-${d}`);
    if (!btn) return;
    btn.style.border     = d === dur ? '2px solid #D4A853' : '2px solid rgba(255,255,255,0.1)';
    btn.style.background = d === dur ? 'rgba(212,168,83,0.12)' : '#131F38';
    btn.style.color      = d === dur ? '#D4A853' : 'rgba(255,255,255,0.6)';
  });
}

function aiScriptSetStyle(style) {
  _aiScript.style = style;
  ['profesional', 'casual', 'mewah'].forEach(s => {
    const btn = document.getElementById(`aiscript-style-${s}`);
    if (!btn) return;
    btn.style.border     = s === style ? '2px solid #D4A853' : '2px solid rgba(255,255,255,0.1)';
    btn.style.background = s === style ? 'rgba(212,168,83,0.12)' : '#131F38';
    btn.style.color      = s === style ? '#D4A853' : 'rgba(255,255,255,0.6)';
  });
}

async function generateAIScript() {
  if (!_aiScript.listingId) return;

  const genBtn   = document.getElementById('aiscript-generate-btn');
  const resultEl = document.getElementById('aiscript-result');

  if (genBtn) { genBtn.disabled = true; genBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="margin-right:8px"></i>Generating…'; }
  if (resultEl) resultEl.style.display = 'none';

  try {
    const res = await API.post('/ai-script/generate', {
      listing_id:   _aiScript.listingId,
      listing_type: _aiScript.listingType,
      duration:     _aiScript.duration,
      style:        _aiScript.style,
    });

    if (!res.success) throw new Error(res.message);

    const { script, word_count, estimated_seconds } = res.data;
    _aiScript.lastScript = script;

    const textEl = document.getElementById('aiscript-text');
    const metaEl = document.getElementById('aiscript-meta');
    if (textEl) textEl.value = script;
    if (metaEl) metaEl.textContent = `~${word_count} kata · ±${estimated_seconds} detik`;
    if (resultEl) resultEl.style.display = '';

    if (genBtn) { genBtn.disabled = false; genBtn.innerHTML = '<i class="fa-solid fa-rotate-right" style="margin-right:8px"></i>Generate Ulang'; }
    showToast('Script berhasil di-generate!', 'success');

  } catch (e) {
    showToast(`❌ ${e.message}`, 'error');
    if (genBtn) { genBtn.disabled = false; genBtn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles" style="margin-right:8px"></i>Generate Script'; }
  }
}

async function copyAIScript() {
  const textEl = document.getElementById('aiscript-text');
  if (!textEl || !textEl.value.trim()) return;
  try {
    await navigator.clipboard.writeText(textEl.value);
    showToast('✅ Script disalin!', 'success');
  } catch (_) {
    textEl.select();
    document.execCommand('copy');
    showToast('✅ Script disalin!', 'success');
  }
}

function downloadAIScript() {
  const textEl = document.getElementById('aiscript-text');
  if (!textEl || !textEl.value.trim()) return;
  const filename = `script_vo_${(_aiScript.listingTitle || 'listing').replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${_aiScript.duration}s.txt`;
  const blob     = new Blob([textEl.value], { type: 'text/plain;charset=utf-8' });
  const url      = URL.createObjectURL(blob);
  const a        = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function sendScriptToViGen() {
  const textEl = document.getElementById('aiscript-text');
  const script = textEl?.value?.trim() || '';
  if (!script) { showToast('Generate script dulu sebelum dikirim ke ViGen', 'error'); return; }

  // Simpan script ke state ViGen agar bisa dipakai saat render
  _viGen.voiceoverScript = script;
  _viGen.listingId       = _aiScript.listingId;
  _viGen.listingType     = _aiScript.listingType;
  _viGen.listingTitle    = _aiScript.listingTitle;

  // Persiapkan ViGen modal
  const lbl = document.getElementById('vigen-listing-label');
  if (lbl) lbl.textContent = _aiScript.listingType === 'primary'
    ? `[Primary] ${_aiScript.listingTitle}`
    : _aiScript.listingTitle;

  viGenSetMood('mewah');
  viGenSetDuration(_aiScript.duration === 60 ? 60 : _aiScript.duration === 15 ? 15 : 30);

  const btn = document.getElementById('vigen-submit-btn');
  if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-clapperboard" style="margin-right:8px"></i>Mulai Render Video'; }

  closeModal('modal-ai-script');
  setTimeout(() => {
    openModal('modal-vigen');
    _viGenLoadMedia(_aiScript.listingId, null);
    _viGenLoadJobs(_aiScript.listingId);
  }, 320);
}

// ══════════════════════════════════════════════════════════
// VOICE OVER — Logic 1 (AI TTS) + Logic 2 (Self Record/Upload + Enhance)
// ══════════════════════════════════════════════════════════
const _voState = {
  tab:         'ai',        // 'ai' | 'self'
  voice:       'female_normal', // voice key untuk TTS
  audioUrl:    null,        // URL Cloudinary hasil TTS atau enhance
  // self-record
  mediaRecorder: null,
  recordChunks:  [],
  recordBlob:    null,
  selfBlob:      null,      // blob dari record atau upload
  timerInterval: null,
  timerSec:      0,
  analyser:      null,
  animFrame:     null,
};

function voTabSwitch(tab) {
  _voState.tab = tab;
  const tabs   = { ai: 'vo-tab-ai', self: 'vo-tab-self' };
  const panels = { ai: 'vo-panel-ai', self: 'vo-panel-self' };

  Object.keys(tabs).forEach(t => {
    const btn = document.getElementById(tabs[t]);
    const pan = document.getElementById(panels[t]);
    if (btn) {
      btn.style.border     = t === tab ? '2px solid #D4A853' : '2px solid rgba(255,255,255,0.1)';
      btn.style.background = t === tab ? 'rgba(212,168,83,0.12)' : '#131F38';
      btn.style.color      = t === tab ? '#D4A853' : 'rgba(255,255,255,0.5)';
    }
    if (pan) pan.style.display = t === tab ? '' : 'none';
  });
}

function voSetVoice(key) {
  _voState.voice = key;
  ['female_normal','male_normal','female_energik','male_karismatik','female_elegan','male_ceria'].forEach(k => {
    const btn = document.getElementById(`vo-voice-${k}`);
    if (!btn) return;
    btn.style.border     = k === key ? '2px solid #D4A853' : '2px solid rgba(255,255,255,0.1)';
    btn.style.background = k === key ? 'rgba(212,168,83,0.12)' : '#131F38';
    btn.style.color      = k === key ? '#D4A853' : 'rgba(255,255,255,0.5)';
  });
}

async function generateTTSVoice() {
  const script = document.getElementById('aiscript-text')?.value?.trim();
  if (!script) { showToast('Generate script dulu sebelum membuat Voice Over', 'error'); return; }

  const btn = document.getElementById('vo-tts-btn');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="margin-right:6px"></i>Generating voice…'; }

  const resultEl = document.getElementById('vo-result');
  if (resultEl) resultEl.style.display = 'none';

  try {
    const res = await API.post('/voice/generate-tts', {
      script,
      voice:      _voState.voice,
      listing_id: _aiScript.listingId,
    });

    if (!res.success) throw new Error(res.message);

    _voState.audioUrl = res.audio_url;
    _voAudioResult(res.audio_url, `${res.voice} · ${res.size_kb} KB`);
    showToast('✅ AI Voice berhasil di-generate!', 'success');

  } catch (e) {
    showToast(`❌ ${e.message}`, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-play" style="margin-right:6px"></i>Generate AI Voice'; }
  }
}

// ── Logic 2: Self Record ─────────────────────────────────

async function voToggleRecord() {
  if (_voState.mediaRecorder && _voState.mediaRecorder.state === 'recording') {
    _voStopRecord();
  } else {
    _voStartRecord();
  }
}

async function _voStartRecord() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    _voState.recordChunks = [];
    _voState.mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });

    _voState.mediaRecorder.ondataavailable = e => { if (e.data.size > 0) _voState.recordChunks.push(e.data); };
    _voState.mediaRecorder.onstop = () => {
      _voState.selfBlob = new Blob(_voState.recordChunks, { type: 'audio/webm' });
      stream.getTracks().forEach(t => t.stop());
      _voShowSelfPreview(_voState.selfBlob);
    };

    _voState.mediaRecorder.start(100);
    _voState.timerSec = 0;
    _voState.timerInterval = setInterval(() => {
      _voState.timerSec++;
      const m = String(Math.floor(_voState.timerSec/60)).padStart(2,'0');
      const s = String(_voState.timerSec%60).padStart(2,'0');
      const el = document.getElementById('vo-rec-timer');
      if (el) el.textContent = `${m}:${s}`;
    }, 1000);

    // Waveform visualizer
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    const src = audioCtx.createMediaStreamSource(stream);
    src.connect(analyser);
    _voState.analyser = analyser;
    _voDrawWaveform();

    const btn = document.getElementById('vo-rec-btn');
    if (btn) { btn.style.background = 'rgba(239,68,68,0.3)'; btn.style.borderColor = '#f87171'; btn.innerHTML = '<i class="fa-solid fa-stop" style="margin-right:5px"></i>Stop Rekam'; }
    document.getElementById('vo-rec-timer').style.display = '';
    document.getElementById('vo-waveform').style.display = '';

  } catch (e) {
    showToast('Akses mikrofon ditolak. Periksa izin browser.', 'error');
  }
}

function _voStopRecord() {
  if (_voState.mediaRecorder) _voState.mediaRecorder.stop();
  clearInterval(_voState.timerInterval);
  cancelAnimationFrame(_voState.animFrame);

  const btn = document.getElementById('vo-rec-btn');
  if (btn) { btn.style.background = 'rgba(239,68,68,0.15)'; btn.style.borderColor = 'rgba(239,68,68,0.35)'; btn.innerHTML = '<i class="fa-solid fa-circle" style="margin-right:5px;font-size:10px"></i>Rekam Ulang'; }
}

function _voDrawWaveform() {
  const canvas = document.getElementById('vo-waveform-canvas');
  if (!canvas || !_voState.analyser) return;
  const ctx    = canvas.getContext('2d');
  const data   = new Uint8Array(_voState.analyser.frequencyBinCount);

  function draw() {
    _voState.animFrame = requestAnimationFrame(draw);
    _voState.analyser.getByteTimeDomainData(data);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#D4A853';
    ctx.lineWidth   = 2;
    ctx.beginPath();
    const sliceW = canvas.width / data.length;
    let x = 0;
    for (let i = 0; i < data.length; i++) {
      const v = data[i] / 128;
      const y = v * canvas.height / 2;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      x += sliceW;
    }
    ctx.stroke();
  }
  draw();
}

function voFileSelected(input) {
  const file = input.files?.[0];
  if (!file) return;
  _voState.selfBlob = file;
  _voShowSelfPreview(file);
  const lbl = document.getElementById('vo-upload-label');
  if (lbl) lbl.textContent = file.name;
}

function _voShowSelfPreview(blob) {
  const url     = URL.createObjectURL(blob);
  const audio   = document.getElementById('vo-self-audio');
  const preview = document.getElementById('vo-self-preview');
  const enhBtn  = document.getElementById('vo-enhance-btn');
  if (audio)   { audio.src = url; }
  if (preview) preview.style.display = '';
  if (enhBtn)  enhBtn.style.display  = '';
}

async function enhanceSelfVoice() {
  if (!_voState.selfBlob) { showToast('Rekam atau upload audio dulu', 'error'); return; }

  const btn = document.getElementById('vo-enhance-btn');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="margin-right:6px"></i>Processing…'; }
  document.getElementById('vo-result').style.display = 'none';

  try {
    const formData = new FormData();
    formData.append('audio', _voState.selfBlob, 'voiceover.webm');
    formData.append('listing_id', _aiScript.listingId);

    const token = localStorage.getItem('crm_token') || sessionStorage.getItem('crm_token') || '';
    const resp  = await fetch('/api/v1/voice/enhance', {
      method:  'POST',
      headers: { Authorization: `Bearer ${token}` },
      body:    formData,
    });
    const res = await resp.json();
    if (!res.success) throw new Error(res.message);

    _voState.audioUrl = res.audio_url;
    _voAudioResult(res.audio_url, `Enhanced · ${res.original_kb}KB → ${res.enhanced_kb}KB`);
    showToast('✅ Suara berhasil di-enhance!', 'success');

  } catch (e) {
    showToast(`❌ ${e.message}`, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles" style="margin-right:6px"></i>Enhance Suara (AI Processing)'; }
  }
}

function _voAudioResult(url, meta) {
  const resultEl  = document.getElementById('vo-result');
  const audioEl   = document.getElementById('vo-result-audio');
  const metaEl    = document.getElementById('vo-result-meta');
  if (audioEl)  audioEl.src = url;
  if (metaEl)   metaEl.textContent = meta || '';
  if (resultEl) resultEl.style.display = '';
}

function sendVoiceToViGen() {
  console.log('[VO→ViGen] _voState.audioUrl =', _voState.audioUrl);
  if (!_voState.audioUrl) { showToast('Generate atau enhance suara dulu', 'error'); return; }

  const script = document.getElementById('aiscript-text')?.value?.trim() || '';
  _viGen.voiceoverScript   = script;
  _viGen.voiceoverAudioUrl = _voState.audioUrl;
  _viGen.listingId         = _aiScript.listingId;
  _viGen.listingType       = _aiScript.listingType;
  _viGen.listingTitle      = _aiScript.listingTitle;
  // Backup ke sessionStorage — tahan terhadap state reset
  sessionStorage.setItem('crm_pending_vo_url',     _voState.audioUrl    || '');
  sessionStorage.setItem('crm_pending_vo_listing',  _aiScript.listingId || '');
  console.log('[VO→ViGen] _viGen.voiceoverAudioUrl set to', _viGen.voiceoverAudioUrl);

  const lbl = document.getElementById('vigen-listing-label');
  if (lbl) lbl.textContent = _aiScript.listingType === 'primary'
    ? `[Primary] ${_aiScript.listingTitle}`
    : _aiScript.listingTitle;

  viGenSetMood('mewah');
  viGenSetDuration(_aiScript.duration === 60 ? 60 : _aiScript.duration === 15 ? 15 : 30);

  const btn = document.getElementById('vigen-submit-btn');
  if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-microphone" style="margin-right:6px"></i><i class="fa-solid fa-clapperboard" style="margin-right:8px"></i>Render Video + Voice Over'; }

  // Tampilkan VO indicator di modal ViGen
  const voInd = document.getElementById('vigen-vo-indicator');
  if (voInd) voInd.style.display = 'inline-flex';

  closeModal('modal-ai-script');
  setTimeout(() => {
    openModal('modal-vigen');
    _viGenLoadMedia(_aiScript.listingId, null);
    _viGenLoadJobs(_aiScript.listingId);
  }, 320);
}

// ── End Voice Over ─────────────────────────────────────────

// ── End AI Script ──────────────────────────────────────────

async function copyCaption() {
  const el = document.getElementById('ld-caption');
  if (!el) return;
  try { await navigator.clipboard.writeText(el.value); showToast('✅ Caption disalin!', 'success'); }
  catch (_) { el.select(); document.execCommand('copy'); showToast('✅ Caption disalin!', 'success'); }
}

// ══════════════════════════════════════════════════════════
// SEO BULK TITLE GENERATOR
// ══════════════════════════════════════════════════════════
const SEO_VARS = ['{Tipe}','{Status}','{KT}','{Kecamatan}','{Kota}','{Harga}','{Trend}'];
let _seoTrend = '';
let _seoPreviewData = [];

function openSeoBulk() {
  _seoTrend = '';
  _seoPreviewData = [];
  document.getElementById('seo-preview-wrap').style.display = 'none';
  document.getElementById('seo-trend-selected').style.display = 'none';
  document.getElementById('seo-trends-list').innerHTML =
    '<p style="font-size:11px;color:rgba(255,255,255,0.3);margin:0">Klik "Cek Trend" untuk lihat data Google Trends properti Indonesia.</p>';

  // Render variable chips
  const chipsEl = document.getElementById('seo-var-chips');
  if (chipsEl) {
    const existing = chipsEl.querySelectorAll('button');
    existing.forEach(b => b.remove());
    SEO_VARS.forEach(v => {
      const btn = document.createElement('button');
      btn.textContent = v;
      btn.onclick = () => {
        const inp = document.getElementById('seo-template');
        if (inp) { const s = inp.selectionStart; inp.value = inp.value.slice(0,s) + v + inp.value.slice(inp.selectionEnd); inp.focus(); inp.setSelectionRange(s+v.length, s+v.length); }
      };
      btn.style.cssText = 'padding:4px 9px;border-radius:6px;background:rgba(168,85,247,0.12);border:1px solid rgba(168,85,247,0.25);color:#c084fc;font-size:10px;font-family:monospace;cursor:pointer';
      chipsEl.appendChild(btn);
    });
  }
  openModal('modal-seo-bulk');
}

async function loadSeoTrends() {
  const btn = document.getElementById('seo-trends-btn');
  const listEl = document.getElementById('seo-trends-list');
  if (btn) { btn.disabled = true; btn.textContent = '⏳ Memuat...'; }
  try {
    const res = await API.get('/seo/trends');
    const trends = res.data || [];
    const src = res.source === 'google' ? '🌐 Live Google Trends' : '📋 Kurasi Editor';
    listEl.innerHTML = `<p style="font-size:10px;color:rgba(255,255,255,0.3);margin:0 0 8px">Sumber: ${src}</p>
      <div style="display:flex;flex-wrap:wrap;gap:6px">
        ${trends.map(t => `
          <button onclick="selectSeoTrend('${escapeHtml(t.keyword)}')"
            style="padding:5px 10px;border-radius:7px;background:rgba(168,85,247,0.08);border:1px solid rgba(168,85,247,0.2);color:#c084fc;font-size:11px;cursor:pointer;display:flex;align-items:center;gap:5px">
            ${escapeHtml(t.keyword)}
            <span style="font-size:9px;opacity:0.5">${t.score}</span>
          </button>`).join('')}
      </div>`;
  } catch (e) {
    listEl.innerHTML = `<p style="font-size:11px;color:#f87171;margin:0">${e.message}</p>`;
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🔍 Cek Trend'; }
  }
}

function selectSeoTrend(kw) {
  _seoTrend = kw;
  const selEl = document.getElementById('seo-trend-selected');
  const kwEl  = document.getElementById('seo-trend-kw');
  if (selEl) selEl.style.display = '';
  if (kwEl)  kwEl.textContent = kw;
}

function clearSeoTrend() {
  _seoTrend = '';
  const selEl = document.getElementById('seo-trend-selected');
  if (selEl) selEl.style.display = 'none';
}

async function previewSeoBulk() {
  const template  = (document.getElementById('seo-template')?.value || '').trim();
  const onlyBlank = document.getElementById('seo-only-blank')?.checked ? '1' : '0';
  if (!template) { showToast('Template tidak boleh kosong', 'error'); return; }

  const tableEl = document.getElementById('seo-preview-table');
  const wrapEl  = document.getElementById('seo-preview-wrap');
  tableEl.innerHTML = '<p style="color:rgba(255,255,255,0.3);text-align:center;padding:20px;font-size:12px">Memuat preview...</p>';
  wrapEl.style.display = '';

  try {
    const params = `template=${encodeURIComponent(template)}&trend=${encodeURIComponent(_seoTrend)}&only_blank=${onlyBlank}`;
    const res = await API.get(`/seo/bulk-preview?${params}`);
    _seoPreviewData = res.data || [];
    document.getElementById('seo-preview-count').textContent = _seoPreviewData.length;
    renderSeoPreviewTable();
  } catch (e) {
    tableEl.innerHTML = `<p style="color:#f87171;text-align:center;padding:20px;font-size:12px">${e.message}</p>`;
  }
}

function renderSeoPreviewTable() {
  const tableEl = document.getElementById('seo-preview-table');
  if (!_seoPreviewData.length) { tableEl.innerHTML = '<p style="color:rgba(255,255,255,0.3);text-align:center;padding:20px;font-size:12px">Tidak ada listing aktif</p>'; return; }
  tableEl.innerHTML = _seoPreviewData.map((r, i) => {
    const changed = r.judul_lama !== r.judul_baru;
    return `
    <div style="background:#131F38;border-radius:10px;padding:10px 12px;border:1px solid rgba(255,255,255,${changed?'0.08':'0.03'})">
      <div style="display:flex;align-items:flex-start;gap:8px">
        <input type="checkbox" class="seo-row-check" data-idx="${i}" checked style="accent-color:#c084fc;margin-top:3px;flex-shrink:0" onchange="updateSeoApplyCount()"/>
        <div style="flex:1;min-width:0">
          <div style="font-size:10px;color:rgba(255,255,255,0.35);margin-bottom:4px">${escapeHtml(r.kode||'')} · ${escapeHtml(r.tipe||'')} · ${escapeHtml(r.kota||'')}</div>
          ${r.judul_lama ? `<div style="font-size:11px;color:rgba(255,255,255,0.4);text-decoration:line-through;margin-bottom:3px">${escapeHtml(r.judul_lama)}</div>` : ''}
          <div style="font-size:12px;color:${changed?'#c084fc':'rgba(255,255,255,0.5)'};font-weight:${changed?'600':'400'}">${escapeHtml(r.judul_baru)}</div>
        </div>
      </div>
    </div>`;
  }).join('');
  updateSeoApplyCount();
}

function toggleAllSeoRows(checked) {
  document.querySelectorAll('.seo-row-check').forEach(cb => cb.checked = checked);
  updateSeoApplyCount();
}

function updateSeoApplyCount() {
  const n = document.querySelectorAll('.seo-row-check:checked').length;
  const el = document.getElementById('seo-apply-count');
  if (el) el.textContent = n;
}

async function applySeoBulk() {
  const checked = [...document.querySelectorAll('.seo-row-check:checked')];
  if (!checked.length) { showToast('Pilih minimal 1 listing', 'error'); return; }

  const updates = checked.map(cb => {
    const d = _seoPreviewData[parseInt(cb.dataset.idx)];
    return d ? { id: d.id, judul: d.judul_baru } : null;
  }).filter(Boolean);

  const btn = document.getElementById('seo-apply-btn');
  if (btn) { btn.disabled = true; btn.innerHTML = '⏳ Menyimpan...'; }

  try {
    const res = await API.post('/seo/bulk-apply', { updates });
    showToast(`✅ ${res.message}`, 'success');
    // Update local cache
    updates.forEach(u => { const l = _allListings.find(x => x.ID === u.id); if (l) l.Judul = u.judul; });
    closeModal('modal-seo-bulk');
    if (STATE.currentPage === 'listings') renderListingsGrid(_allListings);
  } catch (e) {
    showToast('Gagal: ' + e.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-rocket" style="margin-right:6px"></i>Apply ke <span id="seo-apply-count">0</span> Listing'; }
  }
}
// ══ end SEO Bulk ══════════════════════════════════════════

async function saveCaption(listingId) {
  const caption = document.getElementById('ld-caption')?.value || '';
  try {
    await API.put(`/listings/${listingId}`, { Caption_Sosmed: caption });
    showToast('✅ Caption disimpan ke Sheet!', 'success');
  } catch (e) { showToast('Gagal simpan: ' + e.message, 'error'); }
}

function autoJudulListing(id) {
  const l = _allListings.find(x => x.ID === id);
  if (!l) return;
  const statusMap = { 'Jual': 'Dijual', 'Sewa': 'Disewa', 'Dijual': 'Dijual', 'Disewa': 'Disewa', 'Disewakan': 'Disewa' };
  const status   = statusMap[l.Status_Transaksi] || l.Status_Transaksi || '';
  const karakter = l.Karakter_Properti ? l.Karakter_Properti + ' ' : '';
  const kt       = l.Kamar_Tidur ? `${l.Kamar_Tidur}KT ` : '';
  const lokasi   = [l.Kecamatan, l.Kota].filter(Boolean).join(' ');
  const harga    = l.Harga_Format || formatRupiah(l.Harga);
  const judul    = `${l.Tipe_Properti||''} ${karakter}${status} ${kt}di ${lokasi} — ${harga}`.replace(/\s+/g,' ').trim();
  const input    = document.getElementById('ld-judul-input');
  if (input) input.value = judul;
}

async function bulkRegenerateJudul() {
  const btn    = document.getElementById('regen-judul-btn');
  const status = document.getElementById('regen-judul-status');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="margin-right:6px"></i>Memproses...'; }
  if (status) { status.style.display = 'block'; status.textContent = 'Menghubungi server...'; }
  try {
    const res = await API.post('/listings/bulk-regenerate-judul', {});
    if (status) status.textContent = `✅ Selesai: ${res.updated} judul diperbarui dari ${res.total} listing.`;
    showToast(`Regenerasi selesai — ${res.updated} judul diperbarui`, 'success');
    await loadListings();
  } catch (e) {
    if (status) status.textContent = '❌ Gagal: ' + e.message;
    showToast('Gagal regenerasi: ' + e.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-arrows-rotate" style="margin-right:6px"></i>Regenerasi Judul Semua Listing'; }
  }
}

async function batchGenerateCaptions(btn) {
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="margin-right:5px"></i>Memproses...'; }
  try {
    const res = await API.post('/listings/bulk-generate-captions', {});
    showToast(`✅ Selesai — ${res.updated} caption digenerate dari ${res.total} listing`, 'success');
  } catch (e) {
    showToast('Gagal generate caption: ' + e.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles" style="margin-right:5px"></i>Generate Caption'; }
  }
}

async function saveJudulListing(id) {
  const input = document.getElementById('ld-judul-input');
  if (!input) return;
  const judul = input.value.trim();
  if (!judul) { showToast('Judul tidak boleh kosong', 'error'); return; }
  try {
    await API.patch(`/listings/${id}/judul`, { Judul: judul });
    const l = _allListings.find(x => x.ID === id);
    if (l) l.Judul = judul;
    const titleEl = document.getElementById('ld-title');
    if (titleEl) titleEl.textContent = judul;
    showToast('✅ Judul berhasil disimpan!', 'success');
  } catch (e) { showToast('Gagal simpan: ' + e.message, 'error'); }
}

// PR 7: Share to WhatsApp — plain text, no emoji, + Hubungi agen
// ── Share WA helpers ──────────────────────────────────────
let _shareWAListingId    = null;
let _shareSelectedFotoUrl = null;

// Tampilkan photo picker bottom-sheet; panggil onSelect(url) saat user memilih.
// Jika hanya 1 foto tersedia, langsung panggil onSelect tanpa UI.
function _openFotoPicker(fotoUrls, onSelect) {
  const existing = document.getElementById('foto-picker-popup');
  if (existing) { existing.remove(); return; }

  const validFotos = fotoUrls.filter(Boolean);
  if (validFotos.length <= 1) { onSelect(validFotos[0] || null); return; }

  window._fotoPickerUrls     = validFotos;
  window._fotoPickerOnSelect = onSelect;

  const popup = document.createElement('div');
  popup.id = 'foto-picker-popup';
  popup.style.cssText = [
    'position:fixed;bottom:0;left:0;right:0',
    'background:#141E35;border-top:1px solid rgba(212,168,83,0.4)',
    'border-radius:20px 20px 0 0;padding:16px 16px 28px',
    'z-index:9999;box-shadow:0 -8px 32px rgba(0,0,0,0.5)',
  ].join(';');

  const thumbsHtml = validFotos.map((url, i) => `
    <div onclick="_pickFotoByIdx(${i})" style="flex:0 0 auto;width:100px;height:75px;border-radius:10px;overflow:hidden;border:2px solid rgba(212,168,83,0.25);cursor:pointer;position:relative;">
      <img src="${url}" style="width:100%;height:100%;object-fit:cover;" loading="lazy"/>
      <div style="position:absolute;bottom:3px;right:4px;font-size:10px;color:#fff;background:rgba(0,0,0,0.55);padding:1px 5px;border-radius:4px">Foto ${i+1}</div>
    </div>`).join('');

  popup.innerHTML = `
    <div style="width:36px;height:4px;background:rgba(255,255,255,0.2);border-radius:2px;margin:0 auto 14px;"></div>
    <div style="font-size:13px;color:rgba(255,255,255,0.55);margin-bottom:12px;text-align:center">Pilih foto untuk di-share</div>
    <div style="display:flex;gap:10px;overflow-x:auto;padding-bottom:4px;-webkit-overflow-scrolling:touch;">${thumbsHtml}</div>
    <button onclick="document.getElementById('foto-picker-popup')?.remove()" style="width:100%;padding:10px;margin-top:14px;border-radius:12px;background:transparent;border:1px solid rgba(255,255,255,0.1);color:rgba(255,255,255,0.4);font-size:12px;cursor:pointer">Batal</button>
  `;

  document.body.appendChild(popup);
  setTimeout(() => {
    document.addEventListener('click', function handler(e) {
      if (!popup.contains(e.target)) { popup.remove(); document.removeEventListener('click', handler); }
    });
  }, 100);
}

function _pickFotoByIdx(idx) {
  document.getElementById('foto-picker-popup')?.remove();
  const url = (window._fotoPickerUrls || [])[idx] || null;
  if (window._fotoPickerOnSelect) window._fotoPickerOnSelect(url);
}

// Coba Web Share API dengan foto; kalau tidak support panggil fallbackFn()
async function _webShareWithPhotoOrFallback(fotoUrl, text, fallbackFn) {
  if (fotoUrl && typeof navigator.canShare === 'function') {
    try {
      const resp = await fetch(fotoUrl);
      const blob = await resp.blob();
      const ext  = (blob.type || '').includes('png') ? 'png' : 'jpg';
      const file = new File([blob], `properti.${ext}`, { type: blob.type || 'image/jpeg' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text });
        return true;
      }
    } catch (_) {}
  }
  fallbackFn();
  return false;
}

function _makeSlug(text, id) {
  return text.toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim() + '-' + id.slice(-6);
}

const SITE_URL = 'https://www.mansionpro.id';

function _buildShareText(listing, isOwnerOrCoOwner = false) {
  const harga     = listing.Harga_Format || formatRupiah(listing.Harga);
  const agentNama  = STATE.user?.nama || listing.Agen_Nama || '';
  const agentKantor = (STATE.user?.nama_kantor || '').replace(/^MANSION\s*:\s*/i, 'Mansion ').trim();
  const agentWA    = STATE.user?.no_wa    || STATE.user?.No_WA    || '';
  const agentWABiz = STATE.user?.no_wa_biz || '';
  const agentId    = STATE.user?.id || listing.Agen_ID || '';
  let waClean    = agentWA.replace(/\D/g, '');
  if (waClean.startsWith('0')) waClean = '62' + waClean.slice(1);
  else if (waClean && !waClean.startsWith('62')) waClean = '62' + waClean;
  let waBizClean = agentWABiz.replace(/\D/g, '');
  if (waBizClean.startsWith('0')) waBizClean = '62' + waBizClean.slice(1);
  else if (waBizClean && !waBizClean.startsWith('62')) waBizClean = '62' + waBizClean;
  const lokasi    = [listing.Kecamatan, listing.Kota].filter(Boolean).join(', ');

  // Parse spek dari deskripsi (fallback untuk listing lama)
  const _desc   = listing.Deskripsi || '';
  const _px     = (re) => { const m = _desc.match(re); return m ? m[1] : ''; };
  const _lt     = listing.Luas_Tanah    || _px(/LT[:\s]*(\d+)/i);
  const _lb     = listing.Luas_Bangunan || _px(/LB[:\s]*(\d+)/i);
  const _kt     = listing.Kamar_Tidur   || _px(/KT[:\s]+(\d+)/i) || _px(/(\d+(?:[+\-]\d+)?)\s*KT/i);
  const _km     = listing.Kamar_Mandi   || _px(/KM[:\s]+(\d+)/i) || _px(/(\d+(?:[+\-]\d+)?)\s*KM/i);
  const _srt    = listing.Sertifikat    || _px(/(SHM|HGB|SHGB|AJB|Girik|Strata Title)/i);

  const spek    = [
    _lt  ? `LT ${_lt} m2`  : '',
    _lb  ? `LB ${_lb} m2`  : '',
    _kt  ? `${_kt} KT`     : '',
    _km  ? `${_km} KM`     : '',
    _srt ? _srt            : '',
  ].filter(Boolean).join(' / ');

  // Strip hashtag dari deskripsi
  const rawDesk = (listing.Deskripsi || '').replace(/#\w+/g, '').replace(/\s{2,}/g, ' ').trim();
  const deskripsi = rawDesk
    ? '\n' + rawDesk.substring(0, 300) + (rawDesk.length > 300 ? '...' : '')
    : '';

  // URL listing & page agen
  const listingSlug = _makeSlug(listing.Judul || '', listing.ID || '');
  const listingUrl  = `${SITE_URL}/listings/${listingSlug}`;
  const agentSlug   = agentNama.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, '-').trim();
  const agentUrl    = agentId ? `${SITE_URL}/agents/${agentSlug}` : '';

  return (
    `*${(listing.Judul || 'Properti Dijual').toUpperCase().trim()}*\n` +
    `_${listing.Tipe_Properti || ''} - ${listing.Status_Transaksi || ''}_\n\n` +
    `📍 *Lokasi* : ${lokasi || '-'}\n` +
    `💰 *Harga* : *${harga}*\n` +
    (listing.Harga_Permeter ? `📐 *Harga/m²* : ${listing.Harga_Permeter_Format || formatRupiah(listing.Harga_Permeter)}\n` : '') +
    (spek ? `🏠 *Spek* : ${spek}\n` : '') +
    (listing.Kode_Listing ? `🆔 *Kode* : ${listing.Kode_Listing}\n` : '') +
    `\n${deskripsi}\n\n` +
    (isOwnerOrCoOwner ? `🔗 *Detail Lengkap:*\n${listingUrl}\n\n` : '') +
    `*Hubungi Agen:*\n` +
    `👤 ${agentNama}\n` +
    (agentKantor ? `🏢 ${agentKantor}\n` : '') +
    (waClean    ? `📱 : +${waClean}\n` : '') +
    (waBizClean ? `💼 : +${waBizClean}\n` : '') +
    (agentUrl   ? `🌐 Profil Agen: ${agentUrl}\n` : '')
  );
}

function openShareWAPicker(listingId) {
  _shareWAListingId = listingId;
  // Tampilkan mini-picker di atas tombol
  const existing = document.getElementById('wa-picker-popup');
  if (existing) { existing.remove(); return; }

  const popup = document.createElement('div');
  popup.id = 'wa-picker-popup';
  popup.style.cssText = `
    position:fixed;bottom:160px;left:50%;transform:translateX(-50%);
    background:#141E35;border:1px solid rgba(212,168,83,0.4);border-radius:16px;
    padding:16px;z-index:9999;width:280px;box-shadow:0 8px 32px rgba(0,0,0,0.5);
  `;
  const _noWA  = (STATE.user?.no_wa     || '').replace(/\D/g,'');
  const _noBiz = (STATE.user?.no_wa_biz || '').replace(/\D/g,'');
  const _bothWA = _noWA && _noBiz;
  const _statusBtns = _bothWA
    ? `<button onclick="doShareWAStatus('wa')"  style="width:100%;padding:11px;border-radius:12px;background:rgba(212,168,83,0.1);border:1px solid rgba(212,168,83,0.3);color:#D4A853;font-size:13px;font-weight:700;cursor:pointer;margin-bottom:8px;display:flex;align-items:center;justify-content:center;gap:8px"><i class="fa-solid fa-circle-dot" style="font-size:16px"></i> My Status WA</button>
       <button onclick="doShareWAStatus('wab')" style="width:100%;padding:11px;border-radius:12px;background:rgba(212,168,83,0.07);border:1px solid rgba(212,168,83,0.25);color:#c9a14e;font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px"><i class="fa-solid fa-circle-dot" style="font-size:16px"></i> My Status Bisnis</button>`
    : `<button onclick="doShareWAStatus('${_noBiz && !_noWA ? 'wab' : 'wa'}')" style="width:100%;padding:11px;border-radius:12px;background:rgba(212,168,83,0.1);border:1px solid rgba(212,168,83,0.3);color:#D4A853;font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px"><i class="fa-solid fa-circle-dot" style="font-size:16px"></i> My Status</button>`;

  popup.innerHTML = `
    <div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:12px;text-align:center">Pilih cara share WhatsApp</div>
    <button onclick="doShareWA('wa')" style="width:100%;padding:13px;border-radius:12px;background:rgba(34,197,94,0.15);border:1px solid rgba(34,197,94,0.3);color:#4ade80;font-size:14px;font-weight:700;cursor:pointer;margin-bottom:8px;display:flex;align-items:center;justify-content:center;gap:8px">
      <i class="fa-brands fa-whatsapp" style="font-size:18px"></i> WhatsApp
    </button>
    <button onclick="doShareWA('wab')" style="width:100%;padding:13px;border-radius:12px;background:rgba(37,211,102,0.1);border:1px solid rgba(37,211,102,0.3);color:#25d366;font-size:14px;font-weight:700;cursor:pointer;margin-bottom:8px;display:flex;align-items:center;justify-content:center;gap:8px">
      <i class="fa-brands fa-whatsapp" style="font-size:18px"></i> WA Business
    </button>
    <div style="font-size:10px;color:rgba(255,255,255,0.25);text-align:center;margin:4px 0 8px;letter-spacing:1px">── MY STATUS ──</div>
    ${_statusBtns}
    <button onclick="document.getElementById('wa-picker-popup')?.remove()" style="width:100%;padding:8px;margin-top:8px;border-radius:10px;background:transparent;border:1px solid rgba(255,255,255,0.1);color:rgba(255,255,255,0.4);font-size:12px;cursor:pointer">Batal</button>
  `;

  document.body.appendChild(popup);

  // Tutup kalau tap di luar
  setTimeout(() => {
    document.addEventListener('click', function handler(e) {
      if (!popup.contains(e.target)) {
        popup.remove();
        document.removeEventListener('click', handler);
      }
    });
  }, 100);
}

async function doShareWA(type) {
  document.getElementById('wa-picker-popup')?.remove();
  const listing = _allListings.find(l => l.ID === _shareWAListingId);
  if (!listing) return;

  // Cek apakah user adalah owner atau co-owner listing ini
  let isOwnerOrCoOwner = listing.Agen_ID === STATE.user?.id;
  if (!isOwnerOrCoOwner && STATE.user?.id) {
    try {
      const r = await fetch(`/api/v1/listing_agents/${listing.ID}/agents`, {
        headers: { 'Authorization': `Bearer ${STATE.token}` }
      });
      if (r.ok) {
        const d = await r.json();
        isOwnerOrCoOwner = (d.data || []).some(a => a.Agen_ID === STATE.user.id);
      }
    } catch (_) {}
  }

  const text    = _buildShareText(listing, isOwnerOrCoOwner);
  const encoded = encodeURIComponent(text);

  const platform = type === 'wab' ? 'wa_business' : 'wa';

  if (type === 'wab') {
    const isAndroid = /android/i.test(navigator.userAgent);
    if (isAndroid) {
      window.open(`intent://send?text=${encoded}#Intent;package=com.whatsapp.w4b;scheme=whatsapp;end`, '_blank');
    }
  } else {
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  }

  // Log share (fire & forget)
  _logShare('listing', listing.ID, listing.Judul || listing.Kode_Listing || '', platform);
}

// Share ke WA My Status — teks ≤ 700 char / 10 baris + foto utama via Web Share API
async function doShareWAStatus(type = 'wa') {
  document.getElementById('wa-picker-popup')?.remove();
  const listing = _allListings.find(l => l.ID === _shareWAListingId);
  if (!listing) return;

  let isOwner = listing.Agen_ID === STATE.user?.id;
  if (!isOwner && STATE.user?.id) {
    try {
      const r = await fetch(`/api/v1/listing_agents/${listing.ID}/agents`, { headers: { 'Authorization': `Bearer ${STATE.token}` } });
      if (r.ok) { const d = await r.json(); isOwner = (d.data||[]).some(a => a.Agen_ID === STATE.user.id); }
    } catch (_) {}
  }

  const waNum    = type === 'wab'
    ? (STATE.user?.no_wa_biz || STATE.user?.no_wa || '')
    : (STATE.user?.no_wa || STATE.user?.no_wa_biz || '');
  const text     = _buildStatusText(listing, isOwner, waNum);
  const fotoUrl  = _shareSelectedFotoUrl || listing.Foto_Utama_URL;
  const platform = type === 'wab' ? 'wa_business_status' : 'wa_status';

  // Coba Web Share API dengan foto (Android/iOS modern)
  if (fotoUrl && typeof navigator.canShare === 'function') {
    try {
      const resp = await fetch(fotoUrl);
      const blob = await resp.blob();
      const ext  = (blob.type || '').includes('png') ? 'png' : 'jpg';
      const file = new File([blob], `listing.${ext}`, { type: blob.type || 'image/jpeg' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text });
        _logShare('listing', listing.ID, listing.Judul || '', platform);
        return;
      }
    } catch (_) { /* fallthrough ke teks saja */ }
  }

  // Fallback: teks saja
  if (type === 'wab' && /android/i.test(navigator.userAgent)) {
    window.open(`intent://send?text=${encodeURIComponent(text)}#Intent;package=com.whatsapp.w4b;scheme=whatsapp;end`, '_blank');
  } else {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  }
  _logShare('listing', listing.ID, listing.Judul || '', platform);
}

// Caption ringkas untuk WA My Status (max 10 baris & 700 char)
function _buildStatusText(listing, isOwner = false, waNum = '') {
  const harga  = listing.Harga_Format || formatRupiah(listing.Harga);
  const lokasi = [listing.Kecamatan, listing.Kota].filter(Boolean).join(', ');
  let wa     = (waNum || STATE.user?.no_wa || '').replace(/\D/g, '');
  if (wa.startsWith('0')) wa = '62' + wa.slice(1);
  else if (wa && !wa.startsWith('62')) wa = '62' + wa;
  const slug   = _makeSlug(listing.Judul || '', listing.ID || '');

  const _desc  = listing.Deskripsi || '';
  const _px    = (re) => { const m = _desc.match(re); return m ? m[1] : ''; };
  const lt = listing.Luas_Tanah    || _px(/LT[:\s]*(\d+)/i);
  const lb = listing.Luas_Bangunan || _px(/LB[:\s]*(\d+)/i);
  const kt = listing.Kamar_Tidur   || _px(/KT[:\s]+(\d+)/i) || _px(/(\d+(?:[+\-]\d+)?)\s*KT/i);
  const km = listing.Kamar_Mandi   || _px(/KM[:\s]+(\d+)/i) || _px(/(\d+(?:[+\-]\d+)?)\s*KM/i);
  const spek = [lt?`LT${lt}`:'' , lb?`LB${lb}`:'' , kt?`${kt}KT`:'' , km?`${km}KM`:''].filter(Boolean).join(' ');

  const lines = [
    `*${(listing.Judul||'Properti').toUpperCase()}*`,
    [listing.Tipe_Properti, listing.Status_Transaksi].filter(Boolean).join(' '),
    `📍 ${lokasi||'-'}`,
    `💰 *${harga}*`,
    spek ? `🏠 ${spek}` : null,
    isOwner ? `🔗 ${SITE_URL}/listings/${slug}` : null,
    `📱 ${wa ? '+'+wa : (STATE.user?.nama || '')}`,
  ].filter(Boolean);

  // Max 10 baris dan 700 char
  let text = lines.slice(0, 10).join('\n');
  if (text.length > 700) text = text.substring(0, 697) + '...';
  return text;
}

// Legacy: dipanggil dari tempat lain kalau ada
async function shareListingWA(listingId) {
  const listing = _allListings.find(l => l.ID === listingId);
  if (!listing) return openShareWAPicker(listingId);

  let isOwnerOrCoOwner = listing.Agen_ID === STATE.user?.id;
  if (!isOwnerOrCoOwner && STATE.user?.id) {
    try {
      const r = await fetch(`/api/v1/listing_agents/${listing.ID}/agents`, { headers: { 'Authorization': `Bearer ${STATE.token}` } });
      if (r.ok) { const d = await r.json(); isOwnerOrCoOwner = (d.data||[]).some(a => a.Agen_ID === STATE.user.id); }
    } catch (_) {}
  }

  const text  = _buildShareText(listing, isOwnerOrCoOwner);
  const fotos = [listing.Foto_Utama_URL, listing.Foto_2_URL, listing.Foto_3_URL];

  _openFotoPicker(fotos, async (selectedFoto) => {
    _shareSelectedFotoUrl = selectedFoto;
    const shared = await _webShareWithPhotoOrFallback(selectedFoto, text, () => openShareWAPicker(listingId));
    if (shared) _logShare('listing', listing.ID, listing.Judul || listing.Kode_Listing || '', 'wa');
  });
}

// PR 17: WA Business Catalog format
function shareListingWACatalog(listingId) {
  const listing = _allListings.find(l => l.ID === listingId);
  if (!listing) return;
  const harga = listing.Harga_Format || formatRupiah(listing.Harga);
  const _d2  = listing.Deskripsi || '';
  const _p2  = (re) => { const m = _d2.match(re); return m ? m[1] : ''; };
  const _spekCat = [
    (listing.Luas_Tanah    || _p2(/LT[:\s]*(\d+)/i))  ? `LT ${listing.Luas_Tanah || _p2(/LT[:\s]*(\d+)/i)} m2` : '',
    (listing.Luas_Bangunan || _p2(/LB[:\s]*(\d+)/i))  ? `LB ${listing.Luas_Bangunan || _p2(/LB[:\s]*(\d+)/i)} m2` : '',
    (listing.Kamar_Tidur   || _p2(/(\d+(?:[+\-]\d+)?)\s*KT/i))     ? `${listing.Kamar_Tidur || _p2(/(\d+(?:[+\-]\d+)?)\s*KT/i)} KT` : '',
    (listing.Kamar_Mandi   || _p2(/(\d+(?:[+\-]\d+)?)\s*KM/i))     ? `${listing.Kamar_Mandi || _p2(/(\d+(?:[+\-]\d+)?)\s*KM/i)} KM` : '',
    listing.Sertifikat || _p2(/(SHM|HGB|SHGB|AJB|Girik|Strata Title)/i) || '',
  ].filter(Boolean).join(' / ');
  
  const catalogText =
    `${listing.Judul || 'Properti'}\n` +
    `Harga: ${harga}\n` +
    `Tipe: ${listing.Tipe_Properti || ''} | ${listing.Status_Transaksi || ''}\n` +
    `Lokasi: ${[listing.Kecamatan, listing.Kota].filter(Boolean).join(', ')}\n` +
    (_spekCat ? `Spek: ${_spekCat}\n` : '') +
    (listing.Sertifikat ? `Sertifikat: ${listing.Sertifikat}\n` : '') +
    `${listing.Deskripsi ? '\n' + listing.Deskripsi.replace(/#\w+/g,'').replace(/\s{2,}/g,' ').trim() : ''}\n` +
    `\nKode: ${listing.Kode_Listing || ''}\n` +
    `📸 Foto: ${listing.Foto_Utama_URL || ''}`;

  navigator.clipboard.writeText(catalogText)
    .then(() => showToast('✅ Format WA Catalog disalin! Paste di WA Business Catalog', 'success'))
    .catch(() => {
      // Fallback
      const el = document.createElement('textarea');
      el.value = catalogText;
      document.body.appendChild(el); el.select(); document.execCommand('copy');
      document.body.removeChild(el);
      showToast('✅ Format WA Catalog disalin!', 'success');
    });
}

// ─────────────────────────────────────────────────────────
// LEAD DETAIL (PR 4)
// ─────────────────────────────────────────────────────────
let _currentLeadId = null;

async function openLeadDetail(id) {
  _currentLeadId = id;
  const lead = (STATE.leads || []).find(l => l.ID === id);

  const body = document.getElementById('lead-detail-body');
  if (!lead) {
    body.innerHTML = '<p style="color:rgba(255,255,255,0.5);text-align:center;padding:20px">Memuat data…</p>';
    openModal('modal-lead-detail');
    try {
      const res = await API.get(`/leads/${id}`);
      renderLeadDetail(res.data || res);
    } catch (e) { body.innerHTML = `<p style="color:#f87171;text-align:center">${e.message}</p>`; }
    return;
  }
  renderLeadDetail(lead);
  openModal('modal-lead-detail');
}

function renderLeadDetail(lead) {
  const body = document.getElementById('lead-detail-body');
  if (!body) return;

  const scoreColor = { Hot:'#ef4444', Warm:'#F59E0B', Cold:'#3B82F6', Closing:'#22C55E', Out:'#6B7280' };
  const scoreEmoji = { Hot:'🔥', Warm:'☀️', Cold:'❄️', Closing:'🤝', Out:'🚫' };
  const sc = scoreColor[lead.Score] || '#6B7280';
  const harga = lead.Harga_Format || formatRupiah(lead.Harga);

  body.innerHTML = `
    <!-- Avatar + Name -->
    <div style="display:flex;align-items:center;gap:14px">
      <div style="width:56px;height:56px;border-radius:50%;background:${sc}20;border:2px solid ${sc}40;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700;color:${sc};flex-shrink:0">
        ${escapeHtml((lead.Nama||'L').charAt(0).toUpperCase())}
      </div>
      <div>
        <h3 style="font-family:'DM Serif Display',serif;font-size:18px;color:#fff;margin-bottom:3px">${escapeHtml(lead.Nama||'—')}</h3>
        <span style="font-size:11px;padding:3px 8px;border-radius:6px;background:${sc}18;color:${sc};font-weight:600">${scoreEmoji[lead.Score]||''} ${lead.Score||'—'}</span>
      </div>
    </div>

    <!-- Contact -->
    <div style="display:flex;gap:10px">
      <button onclick="openWA('${escapeHtml(lead.No_WA||'')}');closeModal('modal-lead-detail')"
        style="flex:1;display:flex;align-items:center;justify-content:center;gap:8px;padding:12px;border-radius:12px;background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.25);color:#4ade80;font-size:13px;font-weight:600;cursor:pointer">
        <i class="fa-brands fa-whatsapp" style="font-size:15px"></i>WhatsApp
      </button>
      <button onclick="openChangeStatus('${escapeHtml(lead.ID||'')}','${escapeHtml(lead.Nama||'')}')"
        style="flex:1;display:flex;align-items:center;justify-content:center;gap:8px;padding:12px;border-radius:12px;background:rgba(212,168,83,0.1);border:1px solid rgba(212,168,83,0.25);color:#D4A853;font-size:13px;font-weight:600;cursor:pointer">
        <i class="fa-solid fa-sliders" style="font-size:13px"></i>Ubah Status
      </button>
    </div>

    <!-- Detail Grid -->
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      ${makeDetailField('Sumber', lead.Sumber)}
      ${makeDetailField('Status Lead', lead.Status_Lead)}
      ${lead.Tanggal_Dihubungi ? makeDetailField('Pertama Dihubungi', new Date(lead.Tanggal_Dihubungi).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'})) : ''}
      ${lead.Score === 'Closing' ? `
        <div style="background:rgba(34,197,94,0.08);border:1px solid rgba(34,197,94,0.2);border-radius:10px;padding:10px 12px;margin-bottom:8px">
          <div style="font-size:10px;color:#4ade80;font-weight:700;margin-bottom:6px">🤝 INFO CLOSING</div>
          ${lead.Closing_Tipe ? `<div style="font-size:12px;color:rgba(255,255,255,0.7);margin-bottom:4px"><span style="color:rgba(255,255,255,0.4)">Tipe:</span> <b>${escapeHtml(lead.Closing_Tipe)}</b></div>` : ''}
          ${lead.Closing_Listing_Nama ? `<div style="font-size:12px;color:rgba(255,255,255,0.7);margin-bottom:4px"><span style="color:rgba(255,255,255,0.4)">Listing:</span> ${escapeHtml(lead.Closing_Listing_Nama)}</div>` : ''}
          ${lead.Closing_Cobroke ? `<div style="font-size:12px;color:rgba(255,255,255,0.7);margin-bottom:4px"><span style="color:rgba(255,255,255,0.4)">Cobroke:</span> ${escapeHtml(lead.Closing_Cobroke)}</div>` : ''}
          ${lead.Closing_Proyek ? `<div style="font-size:12px;color:rgba(255,255,255,0.7);margin-bottom:4px"><span style="color:rgba(255,255,255,0.4)">Proyek:</span> ${escapeHtml(lead.Closing_Proyek)}</div>` : ''}
        </div>` : ''}
      ${makeDetailField('Tipe Properti', lead.Tipe_Properti)}
      ${makeDetailField('Jenis', lead.Jenis)}
      ${makeDetailField('Budget Min', lead.Budget_Min ? formatRupiah(lead.Budget_Min) : '')}
      ${makeDetailField('Budget Max', lead.Budget_Max ? formatRupiah(lead.Budget_Max) : '')}
    </div>

    ${lead.Properti_Diminati ? `
    <div>
      <label class="form-label">Properti Diminati</label>
      <div style="background:#131F38;border-radius:10px;padding:10px 14px;font-size:13px;color:rgba(255,255,255,0.8)">${escapeHtml(lead.Properti_Diminati)}</div>
    </div>` : ''}

    ${lead.Catatan ? `
    <div>
      <label class="form-label">Catatan</label>
      <div style="background:#131F38;border-radius:10px;padding:10px 14px;font-size:12px;color:rgba(255,255,255,0.7);white-space:pre-wrap">${escapeHtml(lead.Catatan)}</div>
    </div>` : ''}

    <!-- Timeline -->
    <div>
      <label class="form-label">Timeline</label>
      <div style="display:flex;flex-direction:column;gap:6px">
        ${lead.Created_At ? makeTimelineItem('Ditambahkan', lead.Created_At, '#4ade80') : ''}
        ${lead.Last_Activity_Date ? makeTimelineItem('Aktivitas terakhir', lead.Last_Activity_Date, '#D4A853') : ''}
        ${lead.Next_Follow_Up ? makeTimelineItem('Follow up berikutnya', lead.Next_Follow_Up, '#60a5fa') : ''}
      </div>
    </div>

    <!-- Follow Up Manual -->
    <div style="border-top:1px solid rgba(255,255,255,0.07);padding-top:14px">
      <label class="form-label">Riwayat Follow Up</label>
      ${(() => {
        let history = [];
        try { history = JSON.parse(lead.FU_History || '[]'); } catch { history = []; }
        if (!Array.isArray(history)) history = [];
        // fallback: jika history kosong tapi ada FU_Tanggal lama (data sebelum fitur ini)
        if (history.length === 0 && lead.FU_Tanggal) {
          history = [{ tanggal: lead.FU_Tanggal, keterangan: lead.FU_Keterangan || '', saved_at: '' }];
        }
        if (history.length === 0) return '<div style="font-size:12px;color:rgba(255,255,255,0.25);margin-bottom:10px">Belum ada riwayat follow up</div>';
        return `<div style="max-height:180px;overflow-y:auto;margin-bottom:12px;display:flex;flex-direction:column;gap:6px">${
          history.map((h, i) => `
            <div style="background:#131F38;border-radius:10px;padding:10px 12px;border-left:3px solid ${i===0?'#D4A853':'rgba(255,255,255,0.1)'}">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">
                <span style="color:#D4A853;font-weight:700;font-size:12px">${escapeHtml(h.tanggal||'')}</span>
                ${h.saved_at ? `<span style="font-size:10px;color:rgba(255,255,255,0.25)">${new Date(h.saved_at).toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'numeric'})}</span>` : ''}
              </div>
              <div style="font-size:12px;color:rgba(255,255,255,0.65)">${escapeHtml(h.keterangan||'—')}</div>
            </div>
          `).join('')
        }</div>`;
      })()}
      <div style="display:grid;gap:8px">
        <div>
          <label style="font-size:10px;color:rgba(255,255,255,0.4);margin-bottom:3px;display:block">Tanggal FU Baru</label>
          <input type="date" id="fu-tanggal-input" style="width:100%;background:#131F38;border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:9px 12px;color:#fff;font-size:13px;box-sizing:border-box"/>
        </div>
        <div>
          <label style="font-size:10px;color:rgba(255,255,255,0.4);margin-bottom:3px;display:block">Keterangan</label>
          <textarea id="fu-keterangan-input" rows="2" placeholder="Hasil follow up..." style="width:100%;background:#131F38;border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:9px 12px;color:#fff;font-size:13px;box-sizing:border-box;resize:none"></textarea>
        </div>
        <button onclick="saveFU('${escapeHtml(lead.ID)}')" style="background:rgba(212,168,83,0.12);color:#D4A853;border:1px solid rgba(212,168,83,0.25);border-radius:10px;padding:10px;font-size:13px;font-weight:600;cursor:pointer">+ Tambah Follow Up</button>
      </div>
    </div>

    ${(lead.Score === 'Closing' || lead.Status_Lead === 'Deal') ? `
    <!-- Tahap Pembayaran -->
    <div id="payment-section" style="border-top:1px solid rgba(255,255,255,0.07);padding-top:14px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <label class="form-label" style="margin:0">Tahap Pembayaran</label>
        <span id="payment-status-badge" style="font-size:10px;padding:3px 9px;border-radius:6px;background:rgba(255,255,255,0.05);color:rgba(255,255,255,0.4)">—</span>
      </div>
      <div id="payment-form-wrap" style="display:flex;flex-direction:column;gap:10px">
        <div style="text-align:center;padding:20px;color:rgba(255,255,255,0.3);font-size:12px"><i class="fa-solid fa-spinner fa-spin"></i> Memuat...</div>
      </div>
    </div>` : ''}
  `;

  // Load payment data async jika lead closing/deal
  if (lead.Score === 'Closing' || lead.Status_Lead === 'Deal') {
    _loadPaymentSection(lead.ID);
  }
}

function makeDetailField(label, value) {
  if (!value) return '';
  return `<div style="background:#131F38;border-radius:10px;padding:10px 12px"><div style="font-size:9px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:0.07em;margin-bottom:3px">${label}</div><div style="font-size:12px;color:#fff;font-weight:500">${escapeHtml(String(value))}</div></div>`;
}

function makeTimelineItem(label, date, color) {
  return `<div style="display:flex;align-items:center;gap:8px"><div style="width:8px;height:8px;border-radius:50%;background:${color};flex-shrink:0"></div><div style="flex:1"><span style="font-size:11px;color:rgba(255,255,255,0.6)">${label}: </span><span style="font-size:11px;color:#fff">${formatRelativeDate(date)}</span></div></div>`;
}

async function saveFU(leadId) {
  const tanggal    = document.getElementById('fu-tanggal-input')?.value;
  const keterangan = document.getElementById('fu-keterangan-input')?.value?.trim();
  if (!tanggal) return showToast('Isi tanggal FU terlebih dahulu', 'warning');
  try {
    await API.patch(`/leads/${leadId}`, { FU_Tanggal: tanggal, FU_Keterangan: keterangan || '' });
    showToast('Follow up tersimpan', 'success');
    // Refresh detail
    const res = await API.get(`/leads/${leadId}`);
    if (res.data) renderLeadDetail(res.data);
  } catch (e) {
    showToast(e.message || 'Gagal menyimpan FU', 'error');
  }
}

// ── Payment Stages ────────────────────────────────────
async function _loadPaymentSection(leadId) {
  const wrap  = document.getElementById('payment-form-wrap');
  const badge = document.getElementById('payment-status-badge');
  if (!wrap) return;
  try {
    const res = await API.get(`/payment/lead/${leadId}`);
    const p   = res.data || {};
    _renderPaymentForm(wrap, badge, leadId, p);
  } catch (e) {
    wrap.innerHTML = `<div style="color:#f87171;font-size:12px;text-align:center">${e.message}</div>`;
  }
}

function _renderPaymentForm(wrap, badge, leadId, p) {
  const statusColor = { Berjalan:'#D4A853', Selesai:'#4ade80', Batal:'#f87171' };
  const sc = statusColor[p.Status] || '#6B7280';
  if (badge) {
    badge.textContent = p.Status || 'Belum diisi';
    badge.style.background = `${sc}20`;
    badge.style.color = sc;
  }

  const field = (label, idVal, idDate, val, tgl) => `
    <div style="background:#131F38;border-radius:12px;padding:12px">
      <div style="font-size:10px;color:rgba(255,255,255,0.4);font-weight:600;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:8px">${label}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <div>
          <label style="font-size:10px;color:rgba(255,255,255,0.35);display:block;margin-bottom:3px">Nominal (Rp)</label>
          <input id="${idVal}" type="number" value="${val||''}" placeholder="0"
            style="width:100%;background:#0D1526;border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:8px 10px;color:#fff;font-size:13px;box-sizing:border-box"/>
        </div>
        <div>
          <label style="font-size:10px;color:rgba(255,255,255,0.35);display:block;margin-bottom:3px">Tanggal</label>
          <input id="${idDate}" type="date" value="${tgl||''}"
            style="width:100%;background:#0D1526;border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:8px 10px;color:#fff;font-size:13px;box-sizing:border-box"/>
        </div>
      </div>
    </div>`;

  wrap.innerHTML = `
    ${field('Tanda Jadi',  'pay-tanda-jadi',  'pay-tgl-tanda-jadi',  p.Tanda_Jadi,     p.Tgl_Tanda_Jadi)}
    ${field('DP 1',        'pay-dp1',          'pay-tgl-dp1',          p.DP1,            p.Tgl_DP1)}
    ${field('DP 2',        'pay-dp2',          'pay-tgl-dp2',          p.DP2,            p.Tgl_DP2)}
    ${field('Pelunasan',   'pay-pelunasan',    'pay-tgl-pelunasan',    p.Pelunasan,      p.Tgl_Pelunasan)}
    <div>
      <label style="font-size:10px;color:rgba(255,255,255,0.4);display:block;margin-bottom:3px">Catatan</label>
      <textarea id="pay-catatan" rows="2" placeholder="Catatan transaksi..."
        style="width:100%;background:#131F38;border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:9px 12px;color:#fff;font-size:13px;box-sizing:border-box;resize:none">${escapeHtml(p.Catatan||'')}</textarea>
    </div>
    <div>
      <label style="font-size:10px;color:rgba(255,255,255,0.4);display:block;margin-bottom:3px">Status Transaksi</label>
      <select id="pay-status" style="width:100%;background:#131F38;border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:9px 12px;color:#fff;font-size:13px">
        <option value="Berjalan"  ${p.Status==='Berjalan'||!p.Status?'selected':''}>Berjalan</option>
        <option value="Selesai"   ${p.Status==='Selesai'  ?'selected':''}>Selesai</option>
        <option value="Batal"     ${p.Status==='Batal'    ?'selected':''}>Batal</option>
      </select>
    </div>
    <button onclick="savePayment('${leadId}')"
      style="background:rgba(99,102,241,0.15);color:#818cf8;border:1px solid rgba(99,102,241,0.3);border-radius:10px;padding:11px;font-size:13px;font-weight:700;cursor:pointer;width:100%">
      <i class="fa-solid fa-floppy-disk" style="margin-right:7px"></i>Simpan Tahap Pembayaran
    </button>
  `;
}

async function savePayment(leadId) {
  const val = id => document.getElementById(id)?.value?.trim() || '';
  const body = {
    Tanda_Jadi:     val('pay-tanda-jadi'),
    Tgl_Tanda_Jadi: val('pay-tgl-tanda-jadi'),
    DP1:            val('pay-dp1'),
    Tgl_DP1:        val('pay-tgl-dp1'),
    DP2:            val('pay-dp2'),
    Tgl_DP2:        val('pay-tgl-dp2'),
    Pelunasan:      val('pay-pelunasan'),
    Tgl_Pelunasan:  val('pay-tgl-pelunasan'),
    Catatan:        val('pay-catatan'),
    Status:         val('pay-status'),
  };
  try {
    await API.put(`/payment/lead/${leadId}`, body);
    showToast('✅ Tahap pembayaran tersimpan', 'success');
    _loadPaymentSection(leadId);
  } catch (e) {
    showToast(e.message || 'Gagal menyimpan payment', 'error');
  }
}

// PR 8: Open change status modal
function openChangeStatus(leadId, leadName) {
  _currentLeadId = leadId;
  const el = document.getElementById('cls-lead-name');
  if (el) el.textContent = leadName || '';
  // Reset semua sub-panels
  document.getElementById('ool-wrap').style.display = 'none';
  document.getElementById('ool-reason').value = '';
  document.getElementById('closing-wrap').style.display = 'none';
  document.getElementById('cls-secondary-wrap').style.display = 'none';
  document.getElementById('cls-primary-wrap').style.display = 'none';
  document.getElementById('cls-own-wrap').style.display = 'none';
  document.getElementById('cls-cobroke-wrap').style.display = 'none';
  closeModal('modal-lead-detail');
  openModal('modal-change-status');
}

function showOutOfList() {
  document.getElementById('ool-wrap').style.display = 'block';
  document.getElementById('closing-wrap').style.display = 'none';
}

// ── Closing panel functions ───────────────────────────────
function showClosingPanel() {
  document.getElementById('ool-wrap').style.display = 'none';
  document.getElementById('closing-wrap').style.display = 'block';
  // Reset tipe selection
  document.getElementById('cls-secondary-wrap').style.display = 'none';
  document.getElementById('cls-primary-wrap').style.display = 'none';
  ['cls-btn-secondary','cls-btn-primary'].forEach(id => {
    const b = document.getElementById(id);
    if (b) { b.style.outline = 'none'; b.style.boxShadow = 'none'; }
  });
}

function selectClosingTipe(tipe) {
  // Highlight tombol
  document.getElementById('cls-btn-secondary').style.outline = tipe === 'Secondary' ? '2px solid #a855f7' : 'none';
  document.getElementById('cls-btn-primary').style.outline   = tipe === 'Primary'   ? '2px solid #22d3ee' : 'none';
  document.getElementById('cls-secondary-wrap').style.display = tipe === 'Secondary' ? 'block' : 'none';
  document.getElementById('cls-primary-wrap').style.display   = tipe === 'Primary'   ? 'block' : 'none';

  if (tipe === 'Secondary') {
    // Reset source selection
    document.getElementById('cls-own-wrap').style.display = 'none';
    document.getElementById('cls-cobroke-wrap').style.display = 'none';
    ['cls-btn-own','cls-btn-cobroke'].forEach(id => {
      const b = document.getElementById(id);
      if (b) b.style.outline = 'none';
    });
  }
}

function selectSecondarySource(source) {
  document.getElementById('cls-btn-own').style.outline     = source === 'own'     ? '2px solid #D4A853' : 'none';
  document.getElementById('cls-btn-cobroke').style.outline = source === 'cobroke' ? '2px solid #fb923c' : 'none';
  document.getElementById('cls-own-wrap').style.display     = source === 'own'     ? 'block' : 'none';
  document.getElementById('cls-cobroke-wrap').style.display = source === 'cobroke' ? 'block' : 'none';

  if (source === 'own') {
    _loadOwnListingsForClosing();
  } else {
    // Reset peran saat buka cobroke
    selectCobrokePeran(null);
    _loadAllListingsForCobroke();
  }
}

function selectCobrokePeran(peran) {
  const btnListing = document.getElementById('cls-btn-peran-listing');
  const btnSelling = document.getElementById('cls-btn-peran-selling');
  const listingWrap = document.getElementById('cls-cobroke-listing-wrap');

  if (btnListing) btnListing.style.outline = peran === 'listing' ? '2px solid #4ade80' : 'none';
  if (btnSelling) btnSelling.style.outline = peran === 'selling' ? '2px solid #60a5fa' : 'none';
  // Tampilkan listing picker hanya jika Agen Listing
  if (listingWrap) listingWrap.style.display = peran === 'listing' ? 'block' : 'none';
}

async function _loadOwnListingsForClosing() {
  const sel = document.getElementById('cls-own-listing');
  if (!sel) return;
  sel.innerHTML = '<option value="">— Memuat... —</option>';
  try {
    const res = await API.get(`/listings?agen_id=${STATE.user?.id}`);
    const listings = res.data || [];
    if (!listings.length) {
      sel.innerHTML = '<option value="">— Belum ada listing —</option>';
      return;
    }
    sel.innerHTML = '<option value="">— Pilih listing kamu —</option>' +
      listings.map(l => `<option value="${escapeHtml(l.ID)}" data-nama="${escapeHtml(l.Judul||'')} (${l.Kode_Listing||''})">${escapeHtml(l.Kode_Listing||'')} — ${escapeHtml(l.Judul||'')} | ${l.Kota||''}</option>`).join('');
  } catch { sel.innerHTML = '<option value="">— Gagal load —</option>'; }
}

async function _loadAllListingsForCobroke() {
  const sel = document.getElementById('cls-cobroke-listing');
  if (!sel) return;
  sel.innerHTML = '<option value="">— Memuat... —</option>';
  try {
    const res = await API.get('/listings?all=1');
    const listings = res.data || [];
    sel.innerHTML = '<option value="">— Pilih dari listing CRM (opsional) —</option>' +
      listings.map(l => `<option value="${escapeHtml(l.ID)}" data-nama="${escapeHtml(l.Judul||'')} (${l.Kode_Listing||''})">${escapeHtml(l.Kode_Listing||'')} — ${escapeHtml(l.Judul||'')} | ${l.Agen_Nama||''}</option>`).join('');
  } catch { sel.innerHTML = '<option value="">— Gagal load —</option>'; }
}

async function doClosingSubmit() {
  if (!_currentLeadId) return;

  // Validasi tipe
  const secBtn = document.getElementById('cls-btn-secondary');
  const priBtn = document.getElementById('cls-btn-primary');
  const isSecondary = secBtn?.style.outline?.includes('solid');
  const isPrimary   = priBtn?.style.outline?.includes('solid');
  if (!isSecondary && !isPrimary) {
    showToast('Pilih tipe transaksi dulu (Secondary / Primary)', 'error'); return;
  }

  const payload = { Score: 'Closing', Status_Lead: 'Deal', Closing_Tipe: isSecondary ? 'Secondary' : 'Primary' };

  if (isSecondary) {
    const ownBtn    = document.getElementById('cls-btn-own');
    const isOwn     = ownBtn?.style.outline?.includes('solid');

    if (isOwn) {
      // Listing Sendiri = selalu Agen Listing
      const sel = document.getElementById('cls-own-listing');
      const opt = sel?.options[sel.selectedIndex];
      if (!sel?.value) { showToast('Pilih listing kamu', 'error'); return; }
      payload.Closing_Listing_ID   = sel.value;
      payload.Closing_Listing_Nama = opt?.dataset?.nama || opt?.text || '';
      payload.Closing_Peran        = 'Listing';
    } else {
      // Cobroke — wajib pilih peran
      const peranListing = document.getElementById('cls-btn-peran-listing')?.style.outline?.includes('solid');
      const peranSelling = document.getElementById('cls-btn-peran-selling')?.style.outline?.includes('solid');
      if (!peranListing && !peranSelling) { showToast('Pilih peran: Agen Listing atau Agen Selling', 'error'); return; }

      const detail = document.getElementById('cls-cobroke-detail')?.value?.trim();
      const coSel  = document.getElementById('cls-cobroke-listing');
      const coOpt  = coSel?.options[coSel?.selectedIndex];

      if (peranListing && !coSel?.value) { showToast('Pilih listing yang terjual', 'error'); return; }
      if (!detail && !coSel?.value) { showToast('Isi detail cobroke atau pilih listing', 'error'); return; }

      payload.Closing_Peran        = peranListing ? 'Listing' : 'Selling';
      payload.Closing_Cobroke      = detail || (coOpt?.text || '');
      payload.Closing_Listing_ID   = coSel?.value || '';
      payload.Closing_Listing_Nama = coOpt?.dataset?.nama || '';
    }
  } else {
    const proyek = document.getElementById('cls-primary-proyek')?.value?.trim();
    if (!proyek) { showToast('Isi nama proyek / developer', 'error'); return; }
    payload.Closing_Proyek = proyek;
  }

  try {
    await API.put(`/leads/${_currentLeadId}`, payload);
    showToast('🤝 Closing! Lead berhasil di-mark sebagai deal', 'success');
    closeModal('modal-change-status');
    await loadLeads();
    if (STATE.currentPage === 'dashboard') await loadDashboard();
  } catch (e) { showToast('Gagal: ' + e.message, 'error'); }
}

async function doChangeStatus(newScore) {
  if (!_currentLeadId) return;
  const ool = newScore === 'Out' ? document.getElementById('ool-reason')?.value?.trim() : null;
  if (newScore === 'Out' && !ool) { showToast('Isi keterangan out of list', 'error'); return; }
  try {
    await API.put(`/leads/${_currentLeadId}`, { Score: newScore, Catatan_Out: ool || undefined });
    showToast(`✅ Status lead diubah ke ${newScore}`, 'success');
    closeModal('modal-change-status');
    await loadLeads();
    if (STATE.currentPage === 'dashboard') await loadDashboard();
  } catch (e) { showToast('Gagal: ' + e.message, 'error'); }
}

// ─────────────────────────────────────────────────────────
// KOMISI — Google Form + GForm Reader
// ─────────────────────────────────────────────────────────
const KOMISI_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSde2vDLLWK2sw8j872-iponBxnfzNwU5Z_0IvlDuk2AyqQPiQ/viewform?embedded=true';

function openKomisiForm() {
  const iframe = document.getElementById('komisi-iframe');
  if (iframe) {
    iframe.src = 'about:blank';
    setTimeout(() => { iframe.src = KOMISI_FORM_URL; }, 50);
  }
  openModal('modal-komisi');
}

async function loadKomisiPage() {
  const list = document.getElementById('komisi-page-list');
  if (!list) return;
  list.innerHTML = '<div style="text-align:center;color:rgba(255,255,255,0.3);padding:30px 0;font-size:13px">Memuat...</div>';

  const role = STATE.user?.role || '';
  const isManager = ['superadmin','principal','kantor','business_manager','admin'].includes(role);

  try {
    if (isManager) {
      // Principal/Admin: baca dari gform untuk monitor semua submission
      const res   = await API.get('/komisi/gform');
      const data  = res.data || [];
      if (!data.length) {
        list.innerHTML = '<div style="text-align:center;color:rgba(255,255,255,0.3);padding:40px 0;font-size:13px">Belum ada data transaksi</div>';
        return;
      }
      const statusColor = { Pending:'#fbbf24', YA:'#34d399', 'Co Broke':'#60a5fa' };
      const eliteColor  = { ELITE:'#D4A853', REGULER:'#4ade80', AGEN_LUAR:'#60a5fa', TIDAK_DITEMUKAN:'#f87171' };
      const eliteBadge  = (status) => {
        if (!status) return '';
        const c = eliteColor[status] || '#94a3b8';
        return `<span style="font-size:9px;font-weight:700;color:${c};background:${c}22;border:1px solid ${c}44;padding:1px 5px;border-radius:4px">${escapeHtml(status)}</span>`;
      };
      list.innerHTML = data.map(k => {
        const nominal = k.komisi_nominal ? 'Rp ' + Number(k.komisi_nominal).toLocaleString('id-ID') : '—';
        const harga   = k.harga ? 'Rp ' + Number(k.harga).toLocaleString('id-ID') : '—';
        const sc      = statusColor[k.status_data] || '#94a3b8';
        const label   = k.status_data === 'YA' ? 'Disetujui' : (k.status_data || 'Pending');
        const agenL   = k.agen_listing || '';
        const agenS   = k.agen_selling || '';
        const agenRow = (agenL || agenS) ? `
          <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-bottom:3px;display:flex;flex-wrap:wrap;gap:4px;align-items:center">
            ${agenL ? `<span>L: ${escapeHtml(agenL)}</span>${eliteBadge(k.status_elite_listing)}` : ''}
            ${agenL && agenS ? '<span style="color:rgba(255,255,255,0.2)">·</span>' : ''}
            ${agenS ? `<span>S: ${escapeHtml(agenS)}</span>${eliteBadge(k.status_elite_selling)}` : ''}
          </div>` : '';
        return `<div style="background:#131F38;border-radius:14px;padding:14px;border:1px solid rgba(255,255,255,0.07);margin-bottom:8px">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
            <div style="min-width:0;flex:1">
              <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(k.alamat || '—')}</div>
              <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-bottom:3px">${escapeHtml(k.nama_penjual||'')}${k.nama_pembeli?' → '+escapeHtml(k.nama_pembeli):''}</div>
              ${agenRow}
              <div style="font-size:12px;font-weight:700;color:#D4A853">${nominal} <span style="font-weight:400;color:rgba(255,255,255,0.3);font-size:10px">(dari ${harga})</span></div>
            </div>
            <div style="flex-shrink:0;text-align:right">
              <div style="font-size:10px;color:rgba(255,255,255,0.3)">${escapeHtml(k.tanggal_transaksi||'')}</div>
              <span style="display:inline-block;font-size:10px;font-weight:700;color:${sc};background:${sc}22;border-radius:6px;padding:2px 7px;margin-top:4px">${escapeHtml(label)}</span>
            </div>
          </div>
        </div>`;
      }).join('');
    } else {
      // Agen: baca dari KOMISI_REQUEST agar status yang diproses admin terlihat real-time
      const res  = await API.get('/komisi');
      const data = res.data || [];
      if (!data.length) {
        list.innerHTML = '<div style="text-align:center;color:rgba(255,255,255,0.3);padding:40px 0;font-size:13px">Belum ada data request komisi</div>';
        return;
      }
      const statusColor = { Pending:'#fbbf24', Diproses:'#60a5fa', Disetujui:'#34d399', Ditolak:'#f87171' };
      list.innerHTML = data.map(k => {
        const nominal = k.Komisi_Nominal ? 'Rp ' + Number(k.Komisi_Nominal).toLocaleString('id-ID') : '—';
        const harga   = k.Harga_Deal     ? 'Rp ' + Number(k.Harga_Deal).toLocaleString('id-ID')     : '—';
        const tgl     = k.Tanggal ? new Date(k.Tanggal).toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'numeric'}) : '';
        const status  = k.Status || 'Pending';
        const sc      = statusColor[status] || '#94a3b8';
        const reviewInfo = (k.Status === 'Disetujui' || k.Status === 'Ditolak') && k.Reviewed_By
          ? `<div style="font-size:10px;color:rgba(255,255,255,0.3);margin-top:3px">oleh ${escapeHtml(k.Reviewed_By)}</div>` : '';
        return `<div style="background:#131F38;border-radius:14px;padding:14px;border:1px solid rgba(255,255,255,0.07);margin-bottom:8px">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
            <div style="min-width:0;flex:1">
              <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(k.Listing_Judul || '—')}</div>
              ${k.Catatan ? `<div style="font-size:11px;color:rgba(255,255,255,0.4);margin-bottom:3px">${escapeHtml(k.Catatan)}</div>` : ''}
              <div style="font-size:12px;font-weight:700;color:#D4A853">${nominal} <span style="font-weight:400;color:rgba(255,255,255,0.3);font-size:10px">(dari ${harga})</span></div>
            </div>
            <div style="flex-shrink:0;text-align:right">
              <div style="font-size:10px;color:rgba(255,255,255,0.3)">${tgl}</div>
              <span style="display:inline-block;font-size:10px;font-weight:700;color:${sc};background:${sc}22;border-radius:6px;padding:2px 7px;margin-top:4px">${escapeHtml(status)}</span>
              ${reviewInfo}
            </div>
          </div>
        </div>`;
      }).join('');
    }
  } catch (e) {
    list.innerHTML = `<div style="text-align:center;color:#f87171;padding:30px 0;font-size:13px">Gagal memuat: ${escapeHtml(e.message)}</div>`;
  }
}

// ─────────────────────────────────────────────────────────
// DONE TASK (PR 13)
// ─────────────────────────────────────────────────────────
let _doneTaskId = null;

async function markTaskDone(taskId, taskJudul) {
  _doneTaskId = taskId;
  try {
    await API.put(`/tasks/${taskId}`, { Status: 'Done' });
    const msg = document.getElementById('done-task-msg');
    if (msg) msg.textContent = `"${taskJudul || 'Jadwal'}" selesai! Lanjutkan mengisi hasil ke Tambah Lead?`;
    openModal('modal-done-task');
    await loadTasks();
  } catch (e) { showToast('Gagal: ' + e.message, 'error'); }
}

function doneTaskYes() {
  closeModal('modal-done-task');
  closeModal('modal-task-detail');
  navigateTo('leads');
  setTimeout(() => openModal('modal-add-lead'), 300);
}

function doneTaskNo() {
  closeModal('modal-done-task');
  navigateTo('dashboard');
}

// ─────────────────────────────────────────────────────────
// LOAD DASHBOARD (override)
// ─────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────
// ADMIN DASHBOARD
// ─────────────────────────────────────────────────────────
async function loadAdminDashboard() {
  const page = document.getElementById('page-dashboard');
  if (!page) return;

  try {
    const thisMonth = new Date().toISOString().substring(0, 7);
    const [statsRes, komisiRes, laporanRes, laporanTodayRes] = await Promise.allSettled([
      API.get('/dashboard/stats'),
      API.get('/komisi/stats'),
      API.get('/laporan/summary'),
      API.get('/laporan/today'),
    ]);

    const stats   = statsRes.status   === 'fulfilled' ? statsRes.value?.data   || {} : {};
    const komisi  = komisiRes.status  === 'fulfilled' ? komisiRes.value?.data  || {} : {};
    const laporan = laporanRes.status === 'fulfilled' ? laporanRes.value?.data || [] : [];
    const todayReport = laporanTodayRes.status === 'fulfilled' ? laporanTodayRes.value?.data : null;

    if (stats.unreadNotif > 0) updateNotifBadge(stats.unreadNotif);

    // Hitung listing baru bulan ini — pakai allSettled supaya tidak crash halaman
    let allListings = [];
    try {
      const listingsRes = await API.get('/listings?all=1');
      allListings = listingsRes.data || [];
    } catch (_) { /* lanjut dengan data kosong */ }
    const listingBulanIni = allListings.filter(l => l.Created_At?.startsWith(thisMonth));

    // Top 3 agen listing terbanyak bulan ini
    const agenMap = {};
    listingBulanIni.forEach(l => {
      if (!l.Agen_ID) return;
      if (!agenMap[l.Agen_ID]) agenMap[l.Agen_ID] = { nama: l.Agen_Nama || l.Agen_ID, count: 0 };
      agenMap[l.Agen_ID].count++;
    });
    const top3 = Object.values(agenMap).sort((a, b) => b.count - a.count).slice(0, 3);

    const medals = ['🥇','🥈','🥉'];

    page.innerHTML = `
      <div style="padding:16px;padding-bottom:80px">

        <!-- Header -->
        <div style="margin-bottom:20px">
          <div style="font-size:11px;color:rgba(255,255,255,0.35);text-transform:uppercase;letter-spacing:1px">Panel Admin</div>
          <div style="font-size:22px;font-weight:700;color:#fff;font-family:'DM Serif Display',serif;margin-top:2px">Selamat Datang, ${escapeHtml(STATE.user?.nama?.split(' ')[0] || 'Admin')} 👋</div>
          <div style="font-size:12px;color:rgba(255,255,255,0.35);margin-top:2px">${new Date().toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div>
        </div>

        <!-- Stats Cards Row -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px">
          <div style="background:linear-gradient(135deg,#1C2D52,#141E35);border:1px solid rgba(43,123,255,0.2);border-radius:14px;padding:14px">
            <div style="font-size:10px;color:rgba(255,255,255,0.4);margin-bottom:6px">LISTING AKTIF</div>
            <div style="font-size:28px;font-weight:800;color:#2B7BFF">${stats.activeListings ?? 0}</div>
            <div style="font-size:10px;color:rgba(255,255,255,0.3);margin-top:3px">+${listingBulanIni.length} bulan ini</div>
          </div>
          <div style="background:linear-gradient(135deg,#1C2D52,#141E35);border:1px solid rgba(212,168,83,0.2);border-radius:14px;padding:14px">
            <div style="font-size:10px;color:rgba(255,255,255,0.4);margin-bottom:6px">REQ. KOMISI</div>
            <div style="font-size:28px;font-weight:800;color:#D4A853">${komisi.pending ?? 0}</div>
            <div style="font-size:10px;color:rgba(255,255,255,0.3);margin-top:3px">pending review</div>
          </div>
        </div>

        <!-- Top 3 Agen Listing Terbanyak -->
        <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:16px;padding:16px;margin-bottom:16px">
          <div style="font-size:12px;font-weight:700;color:#fff;margin-bottom:12px">🏆 Top Agen Listing — Bulan Ini</div>
          ${top3.length === 0
            ? '<div style="font-size:12px;color:rgba(255,255,255,0.3);text-align:center;padding:12px">Belum ada listing bulan ini</div>'
            : top3.map((a, i) => `
              <div style="display:flex;align-items:center;gap:10px;padding:8px 0;${i < top3.length-1?'border-bottom:1px solid rgba(255,255,255,0.05)':''}">
                <span style="font-size:20px;width:28px;text-align:center">${medals[i]}</span>
                <span style="flex:1;font-size:13px;font-weight:600;color:#fff">${craHTML(a.nama)}</span>
                <span style="font-size:13px;font-weight:700;color:#D4A853">${a.count} listing</span>
              </div>
            `).join('')
          }
        </div>

        <!-- Request Komisi Pending -->
        <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:16px;padding:16px;margin-bottom:16px">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
            <div style="font-size:12px;font-weight:700;color:#fff">💰 Request Komisi Pending</div>
            ${komisi.pending > 0 ? `<span style="background:#D4A853;color:#0D1526;border-radius:20px;padding:2px 8px;font-size:10px;font-weight:700">${komisi.pending}</span>` : ''}
          </div>
          ${(komisi.list || []).length === 0
            ? '<div style="font-size:12px;color:rgba(255,255,255,0.3);text-align:center;padding:8px">Tidak ada request pending</div>'
            : (komisi.list || []).map(k => `
              <div style="display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.05)">
                <div style="width:36px;height:36px;border-radius:10px;background:rgba(212,168,83,0.12);display:flex;align-items:center;justify-content:center;font-weight:700;color:#D4A853;font-size:14px;flex-shrink:0">
                  ${escapeHtml((k.agen||'?').charAt(0).toUpperCase())}
                </div>
                <div style="flex:1;min-width:0">
                  <div style="font-size:12px;font-weight:600;color:#fff">${escapeHtml(k.agen)}</div>
                  <div style="font-size:10px;color:rgba(255,255,255,0.35);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(k.listing||'-')}</div>
                </div>
                <div style="text-align:right;flex-shrink:0">
                  <div style="font-size:11px;font-weight:700;color:#D4A853">${k.nominal ? 'Rp '+parseInt(k.nominal).toLocaleString('id-ID') : '-'}</div>
                  <div style="display:flex;gap:4px;margin-top:4px">
                    <button onclick="updateKomisiStatus('${k.id}','Disetujui')" style="background:rgba(34,197,94,0.15);color:#22C55E;border:1px solid rgba(34,197,94,0.3);border-radius:6px;padding:2px 7px;font-size:10px;cursor:pointer">✓</button>
                    <button onclick="updateKomisiStatus('${k.id}','Selesai')" style="background:rgba(96,165,250,0.15);color:#60a5fa;border:1px solid rgba(96,165,250,0.3);border-radius:6px;padding:2px 7px;font-size:10px;cursor:pointer">✔✔</button>
                    <button onclick="updateKomisiStatus('${k.id}','Ditolak')" style="background:rgba(239,68,68,0.15);color:#ef4444;border:1px solid rgba(239,68,68,0.3);border-radius:6px;padding:2px 7px;font-size:10px;cursor:pointer">✗</button>
                  </div>
                </div>
              </div>
            `).join('')
          }
        </div>

        <!-- Laporan Harian Textbox -->
        <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:16px;padding:16px;margin-bottom:16px">
          <div style="font-size:12px;font-weight:700;color:#fff;margin-bottom:4px">📋 Laporan Harian</div>
          <div style="font-size:10px;color:rgba(255,255,255,0.35);margin-bottom:12px">${todayReport ? '✅ Sudah diisi hari ini · ' + new Date(todayReport.Updated_At||todayReport.Created_At).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}) : 'Belum ada laporan hari ini'}</div>
          <textarea id="admin-laporan-text" rows="5" placeholder="Ketik laporan harian kamu di sini...&#10;- Jumlah prospek baru yang dikonfirmasi&#10;- Progress listing&#10;- Kendala & rencana besok"
            style="width:100%;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);color:#fff;border-radius:10px;padding:12px;font-size:13px;resize:vertical;box-sizing:border-box;line-height:1.6"
          >${escapeHtml(todayReport?.Isi_Laporan || '')}</textarea>
          <button onclick="saveLaporanHarian()" id="laporan-save-btn"
            style="width:100%;margin-top:10px;background:#D4A853;color:#0D1526;border:none;border-radius:10px;padding:12px;font-size:13px;font-weight:700;cursor:pointer">
            💾 Simpan Laporan
          </button>
        </div>

        <!-- Upload Legal Dokumen (admin only) -->
        <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:16px;padding:16px;margin-bottom:16px">
          <div style="font-size:12px;font-weight:700;color:#fff;margin-bottom:12px">📎 Upload Legal Dokumen</div>
          <div style="display:grid;gap:8px">
            <input type="text" id="dlegal-nama-klien" placeholder="Nama Klien *"
              style="width:100%;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);color:#fff;border-radius:10px;padding:10px 12px;font-size:13px;box-sizing:border-box">
            <input type="text" id="dlegal-nama-pemilik" placeholder="Nama Pemilik / Developer"
              style="width:100%;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);color:#fff;border-radius:10px;padding:10px 12px;font-size:13px;box-sizing:border-box">
            <select id="dlegal-kategori"
              style="width:100%;background:#0D1526;border:1px solid rgba(255,255,255,0.1);color:#fff;border-radius:10px;padding:10px 12px;font-size:13px">
              <option value="PJB">PJB</option>
              <option value="Sewa">Sewa</option>
              <option value="SPR">SPR</option>
              <option value="Lainnya">Lainnya</option>
            </select>
            <input type="text" id="dlegal-alamat-unit" placeholder="Alamat Unit / Nama Proyek *"
              style="width:100%;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);color:#fff;border-radius:10px;padding:10px 12px;font-size:13px;box-sizing:border-box">
            <input type="text" id="dlegal-catatan" placeholder="Catatan (opsional)"
              style="width:100%;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);color:#fff;border-radius:10px;padding:10px 12px;font-size:13px;box-sizing:border-box">
            <input type="file" id="dlegal-file" accept=".pdf"
              style="width:100%;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:8px 10px;color:#fff;font-size:12px;box-sizing:border-box">
          </div>
          <button id="dlegal-upload-btn" onclick="uploadLegalDocDash()"
            style="width:100%;margin-top:10px;background:#34d399;color:#0D1526;border:none;border-radius:10px;padding:12px;font-size:13px;font-weight:700;cursor:pointer">
            ☁️ Upload ke Google Drive
          </button>
          <div id="dlegal-progress" style="display:none;font-size:12px;color:rgba(255,255,255,0.45);text-align:center;margin-top:8px">Mengupload...</div>
        </div>

        <!-- Shortcut Buttons -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <button onclick="openUserMgmt()" style="background:rgba(96,165,250,0.1);border:1px solid rgba(96,165,250,0.2);border-radius:12px;padding:14px;cursor:pointer;text-align:center">
            <i class="fa-solid fa-users-cog" style="color:#60a5fa;font-size:18px;display:block;margin-bottom:6px"></i>
            <span style="font-size:11px;color:#60a5fa;font-weight:600">Manajemen User</span>
          </button>
          <button onclick="openSettingsProfile()" style="background:rgba(168,85,247,0.1);border:1px solid rgba(168,85,247,0.2);border-radius:12px;padding:14px;cursor:pointer;text-align:center">
            <i class="fa-solid fa-user-gear" style="color:#a855f7;font-size:18px;display:block;margin-bottom:6px"></i>
            <span style="font-size:11px;color:#a855f7;font-weight:600">Pengaturan Profil</span>
          </button>
        </div>

      </div>
    `;
  } catch(e) {
    console.warn('Admin dashboard error:', e.message);
  }
}

async function saveLaporanHarian() {
  const isi = document.getElementById('admin-laporan-text')?.value?.trim();
  if (!isi) { showToast('Laporan tidak boleh kosong', 'error'); return; }
  const btn = document.getElementById('laporan-save-btn');
  if (!btn) return;
  btn.disabled = true; btn.textContent = 'Menyimpan...';
  try {
    await API.post('/laporan', { Isi_Laporan: isi });
    showToast('✅ Laporan tersimpan!', 'success');
    await loadAdminDashboard(); // refresh
  } catch(e) {
    showToast('Gagal: ' + e.message, 'error');
  } finally {
    btn.disabled = false; btn.textContent = '💾 Simpan Laporan';
  }
}

async function uploadLegalDocDash() {
  const namaKlien   = document.getElementById('dlegal-nama-klien')?.value?.trim();
  const namaPemilik = document.getElementById('dlegal-nama-pemilik')?.value?.trim() || '';
  const kategori    = document.getElementById('dlegal-kategori')?.value;
  const alamatUnit  = document.getElementById('dlegal-alamat-unit')?.value?.trim();
  const catatan     = document.getElementById('dlegal-catatan')?.value?.trim() || '';
  const fileInput   = document.getElementById('dlegal-file');
  const btn         = document.getElementById('dlegal-upload-btn');
  const progress    = document.getElementById('dlegal-progress');

  if (!namaKlien)           return showToast('Nama klien wajib diisi', 'warning');
  if (!alamatUnit)          return showToast('Alamat unit / nama proyek wajib diisi', 'warning');
  if (!fileInput?.files[0]) return showToast('Pilih file PDF terlebih dahulu', 'warning');

  const file = fileInput.files[0];
  if (file.size > 10 * 1024 * 1024) return showToast('Ukuran file maksimal 10 MB', 'warning');

  btn.disabled = true;
  btn.textContent = 'Mengupload...';
  if (progress) progress.style.display = 'block';

  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('agent_id', STATE.user.id);
    formData.append('kategori', kategori);
    formData.append('nama_klien', namaKlien);
    formData.append('nama_pemilik', namaPemilik);
    formData.append('alamat_unit', alamatUnit);
    formData.append('catatan', catatan);

    const token = localStorage.getItem('crm_token');
    const res = await fetch('/api/v1/legal/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message || 'Upload gagal');

    showToast(`✅ ${json.data?.Nama_File || 'Dokumen'} berhasil diupload`, 'success');
    ['dlegal-nama-klien','dlegal-nama-pemilik','dlegal-alamat-unit','dlegal-catatan'].forEach(id => {
      const el = document.getElementById(id); if (el) el.value = '';
    });
    fileInput.value = '';
  } catch (e) {
    showToast(e.message || 'Gagal upload dokumen', 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = '☁️ Upload ke Google Drive';
    if (progress) progress.style.display = 'none';
  }
}

async function updateKomisiStatus(id, status) {
  try {
    await API.patch('/komisi/' + id + '/status', { status });
    const toastMsg = status === 'Disetujui' ? '✅ Komisi disetujui' : status === 'Selesai' ? '✔️ Komisi selesai' : '❌ Komisi ditolak';
    showToast(toastMsg, 'success');
    await loadAdminDashboard();
  } catch(e) { showToast('Gagal: ' + e.message, 'error'); }
}

function openSettingsProfile() {
  const el = document.getElementById('profile-settings');
  if (el) el.scrollIntoView({ behavior: 'smooth' });
  else navigateTo('profile');
}

async function loadDashboard() {
  // Admin punya tampilan dashboard khusus
  if (STATE.user?.role === 'admin') {
    return loadAdminDashboard();
  }
  try {
    const [dashRes, funnelRes, upcomingRes] = await Promise.allSettled([
      API.get('/dashboard/stats'),
      API.get('/tasks/conversion-stats'),
      API.get('/tasks/upcoming?limit=5'),
    ]);

    if (dashRes.status === 'fulfilled') {
      const s = dashRes.value?.data || {};
      setEl('nav-listing-count', s.totalListings ?? 0);

      if (s.dual && ['business_manager','principal'].includes(STATE.user?.role)) {
        _renderDualDashboard(s);
      } else {
        setEl('stat-listings',   s.activeListings  ?? s.totalListings ?? 0);
        setEl('stat-leads',      s.totalLeads       ?? 0);
        setEl('stat-hot',        s.hotLeads         ?? 0);
        // ── NEW: stat cards (3-col dashboard) ──
        setEl('stat-jual',  s.jualListings ?? 0);
        setEl('stat-sewa',  s.sewaListings ?? 0);
        setEl('stat-warm',  s.warmLeads    ?? 0);
        setEl('stat-cold',  s.coldLeads    ?? 0);
        const tk = s.tasks || {};
        setEl('stat-sched-today', tk.today_pending ?? 0);
        setEl('stat-sched-next',  Math.max(0, (tk.this_week ?? 0) - (tk.today_total ?? 0)));
        setEl('stat-sched-done',  tk.today_done    ?? 0);
        const qcr = s.qualified_conversion ?? 0;
        const ocr = s.overall_conversion   ?? 0;
        setEl('stat-conversion', qcr + '%');
        const convSub = document.getElementById('stat-conversion-sub');
        if (convSub) {
          convSub.textContent = s.selesai_leads > 0
            ? `${s.selesai_leads} leads selesai · raw ${ocr}%`
            : 'Belum ada leads selesai';
        }
        if (s.funnel?.length && s.totalLeads > 0) renderFunnel(s.funnel);
        else if (s.totalLeads === 0) {
          const fc = document.getElementById('funnel-container');
          if (fc) fc.innerHTML = '<p style="color:rgba(255,255,255,0.3);font-size:12px;text-align:center;padding:20px">Belum ada leads — pipeline akan muncul setelah leads masuk</p>';
        }
      }

      // Hot leads
      if (s.hotLeadsList?.length) renderHotLeads(s.hotLeadsList);
      else { const el = document.getElementById('hot-leads-list'); if (el) el.innerHTML = emptyState('Tidak ada hot leads saat ini'); }
      // Buyer requests badge
      if (s.buyerRequests > 0) {
        const badge = document.getElementById('buyer-req-badge');
        if (badge) { badge.textContent = s.buyerRequests; badge.style.display = 'inline-block'; }
      }
      // Notif badge
      if (s.unreadNotif > 0) updateNotifBadge(s.unreadNotif);
    }

    if (funnelRes.status === 'fulfilled') {
      const fd = funnelRes.value?.data || {};
      // Fallback jika dashboard stats tidak punya funnel
      if (!dashRes.value?.data?.funnel?.length) {
        setEl('stat-conversion', (fd.overallConversionRate ?? 0) + '%');
        renderFunnel(fd.funnel || []);
      }
    } else {
      const fc = document.getElementById('funnel-container');
      if (fc && !dashRes.value?.data?.funnel?.length) fc.innerHTML = '<p style="color:rgba(255,255,255,0.3);font-size:12px;text-align:center;padding:12px">Data funnel belum tersedia</p>';
    }

    if (upcomingRes.status === 'fulfilled') renderUpcomingTasks(upcomingRes.value?.data || []);
    else { const el = document.getElementById('upcoming-tasks-list'); if (el) el.innerHTML = emptyState('Belum ada jadwal 48 jam ke depan'); }

    // Run checks (PR 8, 12)
    checkStaleLeads();
    checkUpcomingSchedules();

    // Laporan harian admin — tampil untuk Principal & Superadmin
    if (['principal','superadmin'].includes(STATE.user?.role)) {
      loadLaporanSummary();
    }

    // Primary stats — koordinator, principal, superadmin
    if (['koordinator','principal','superadmin'].includes(STATE.user?.role)) {
      loadPrimaryStats();
    }

    // Legal widget — semua role (filter milik sendiri di backend)
    if (typeof loadDashboardLegalWidget === 'function') loadDashboardLegalWidget();

    // Komisi widget — baca dari Google Form responses sheet
    if (typeof loadDashboardKomisiWidget === 'function') loadDashboardKomisiWidget();

    // ELITE Partner widget
    loadDashboardEliteWidget();

  } catch (e) {
    console.error('[CRM] Dashboard load error:', e.message, e.stack);
    // Jangan biarkan halaman kosong — tampilkan pesan error minimal
    const page = document.getElementById('page-dashboard');
    if (page && !page.innerHTML.trim()) {
      page.innerHTML = `<div style="padding:32px 16px;text-align:center">
        <div style="font-size:32px;margin-bottom:12px">⚠️</div>
        <div style="color:#fff;font-size:15px;font-weight:600;margin-bottom:8px">Dashboard gagal dimuat</div>
        <div style="color:rgba(255,255,255,0.45);font-size:12px;margin-bottom:20px">${e.message}</div>
        <button onclick="loadAdminDashboard()" style="background:#D4A853;color:#0D1526;border:none;border-radius:12px;padding:10px 24px;font-weight:700;font-size:13px;cursor:pointer">🔄 Coba Lagi</button>
      </div>`;
    }
  }
}

async function loadLaporanSummary() {
  const container = document.getElementById('laporan-summary-container');
  if (!container) return;
  try {
    const res = await API.get('/laporan/summary');
    const laporan = res.data || [];
    if (!laporan.length) {
      container.innerHTML = '<div style="font-size:12px;color:rgba(255,255,255,0.3);text-align:center;padding:8px">Belum ada laporan dari admin</div>';
      return;
    }
    container.innerHTML = laporan.slice(0, 5).map(l => `
      <div style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.05)">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
          <span style="font-size:11px;font-weight:600;color:#D4A853">${escapeHtml(l.Admin_Nama||'Admin')}</span>
          <span style="font-size:10px;color:rgba(255,255,255,0.3)">${new Date(l.Tanggal).toLocaleDateString('id-ID',{day:'numeric',month:'short'})}</span>
        </div>
        <div style="font-size:12px;color:rgba(255,255,255,0.65);line-height:1.5;white-space:pre-line;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden">${escapeHtml(l.Isi_Laporan||'')}</div>
      </div>
    `).join('');
  } catch(_) {}
}

// ─────────────────────────────────────────────────────────
// RENDER FUNNEL
// ─────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────
// LISTING STATUS PICKER
// ─────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────
// TAMBAH FOTO KE LISTING TANPA FOTO
// ─────────────────────────────────────────────────────────
let _aplSelectedId   = null;
let _aplSelectedJudul = '';

async function openAddPhotoModal() {
  _aplSelectedId = null;
  _aplRollUrls   = { 1: null, 2: null, 3: null }; // reset roll selection
  document.getElementById('apl-step1').style.display = 'block';
  document.getElementById('apl-step2').style.display = 'none';
  // Reset foto inputs
  ['apl-foto1','apl-foto2','apl-foto3'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  ['apl-prev1','apl-prev2','apl-prev3'].forEach((id,i) => {
    const el = document.getElementById(id);
    if (!el) return;
    const labels = ['Foto Utama','Foto 2','Foto 3'];
    const icons  = ['fa-image','fa-plus','fa-plus'];
    el.innerHTML = `<i class="fa-solid ${icons[i]}" style="color:rgba(${i===0?'212,168,83,0.4':'255,255,255,0.2'});font-size:${i===0?20:16}px;margin-bottom:4px"></i><span style="font-size:10px;color:rgba(255,255,255,0.3)">${labels[i]}</span>`;
  });

  openModal('modal-add-photo-listing');
  await aplLoadListings();
  _refreshRollCount(); // perbarui badge camera roll count
}

async function aplLoadListings() {
  const listEl = document.getElementById('apl-listing-list');
  if (!listEl) return;
  listEl.innerHTML = '<div style="text-align:center;padding:20px;color:rgba(255,255,255,0.3);font-size:12px">Memuat...</div>';
  try {
    // Ambil semua listing milik agen, filter yang tidak ada foto
    const res = await API.get('/listings');
    const noPhoto = (res.data || []).filter(l => !l.Foto_Utama_URL && l.Status_Listing === 'Aktif');

    if (!noPhoto.length) {
      listEl.innerHTML = '<div style="text-align:center;padding:20px"><div style="font-size:24px;margin-bottom:8px">✅</div><div style="font-size:13px;color:rgba(255,255,255,0.5)">Semua listing sudah punya foto!</div></div>';
      return;
    }

    listEl.innerHTML = noPhoto.map(l => `
      <div onclick="aplSelectListing('${escapeHtml(l.ID)}','${escapeHtml(l.Judul||'')}')"
        style="display:flex;align-items:center;gap:12px;padding:12px 14px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;margin-bottom:8px;cursor:pointer"
        onmouseenter="this.style.borderColor='rgba(212,168,83,0.3)';this.style.background='rgba(212,168,83,0.05)'"
        onmouseleave="this.style.borderColor='rgba(255,255,255,0.07)';this.style.background='rgba(255,255,255,0.03)'">
        <div style="width:42px;height:42px;border-radius:10px;background:#1C2D52;display:flex;align-items:center;justify-content:center;flex-shrink:0">
          <i class="fa-solid fa-image-slash" style="color:rgba(255,255,255,0.2);font-size:16px"></i>
        </div>
        <div style="flex:1;min-width:0">
          <div style="font-size:13px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(l.Judul||'—')}</div>
          <div style="font-size:11px;color:rgba(255,255,255,0.35);margin-top:2px">${escapeHtml(l.Kode_Listing||'')} · ${escapeHtml(l.Kota||'')}</div>
          <div style="font-size:11px;color:#D4A853;margin-top:1px">${l.Harga_Format || formatRupiah(l.Harga)}</div>
        </div>
        <i class="fa-solid fa-chevron-right" style="color:rgba(255,255,255,0.2);font-size:12px;flex-shrink:0"></i>
      </div>
    `).join('');
  } catch(e) {
    listEl.innerHTML = `<div style="text-align:center;padding:20px;color:#ef4444;font-size:12px">Gagal memuat: ${e.message}</div>`;
  }
}

function aplSelectListing(id, judul) {
  _aplSelectedId    = id;
  _aplSelectedJudul = judul;
  document.getElementById('apl-step1').style.display = 'none';
  document.getElementById('apl-step2').style.display = 'block';
  document.getElementById('apl-selected-info').innerHTML =
    `<i class="fa-solid fa-house" style="margin-right:6px"></i>${escapeHtml(judul)}`;
}

function aplBack() {
  _aplSelectedId = null;
  document.getElementById('apl-step1').style.display = 'block';
  document.getElementById('apl-step2').style.display = 'none';
}

function aplPreview(input, previewId) {
  const prev = document.getElementById(previewId);
  if (!prev || !input.files?.[0]) return;
  const reader = new FileReader();
  reader.onload = e => {
    prev.innerHTML = `<img src="${e.target.result}" style="width:100%;height:100%;object-fit:cover;border-radius:8px">`;
  };
  reader.readAsDataURL(input.files[0]);
}

async function aplSave() {
  if (!_aplSelectedId) { showToast('Pilih listing dulu', 'error'); return; }

  // Slot 1 bisa dari file upload ATAU dari Camera Roll
  const foto1File = document.getElementById('apl-foto1')?.files[0];
  const foto1Roll = _aplRollUrls[1];
  if (!foto1File && !foto1Roll) { showToast('Foto utama wajib diisi (upload atau dari Roll)', 'error'); return; }

  const btn = document.getElementById('apl-save-btn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="margin-right:6px"></i>Mengupload...';

  try {
    const urls = {};
    const slots = [
      { file: foto1File, rollUrl: _aplRollUrls[1], key: 'Foto_Utama_URL' },
      { file: document.getElementById('apl-foto2')?.files[0], rollUrl: _aplRollUrls[2], key: 'Foto_2_URL' },
      { file: document.getElementById('apl-foto3')?.files[0], rollUrl: _aplRollUrls[3], key: 'Foto_3_URL' },
    ];

    for (const { file, rollUrl, key } of slots) {
      if (rollUrl) {
        // Sudah di-upload ke Cloudinary via Camera Roll — pakai URL langsung
        urls[key] = rollUrl;
      } else if (file) {
        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin" style="margin-right:6px"></i>Upload ${key.replace('_URL','').replace('Foto_','Foto ')}...`;
        const compressed = await compressImage(file, 1280, 0.80);
        urls[key] = await uploadToCloudinary(compressed);
      }
    }

    await API.patch('/listings/' + _aplSelectedId, urls);
    showToast('✅ Foto berhasil ditambahkan!', 'success');
    closeModal('modal-add-photo-listing');
    _aplRollUrls = { 1: null, 2: null, 3: null }; // reset
    if (STATE.currentPage === 'listings') await loadListings();
  } catch(e) {
    showToast('Gagal upload: ' + e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-cloud-upload-alt" style="margin-right:6px"></i>Simpan Foto';
  }
}

function openStatusPicker(listingId, currentStatus) {
  // Remove existing picker
  document.getElementById('status-picker-overlay')?.remove();

  const overlay = document.createElement('div');
  overlay.id = 'status-picker-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:60;background:rgba(0,0,0,0.6)';
  overlay.onclick = () => overlay.remove();

  const statuses = [
    { value: 'Aktif',   label: '● Aktif',   color: '#22C55E', desc: 'Listing aktif ditawarkan' },
    { value: 'Terjual', label: '✓ Terjual', color: '#6B7280', desc: 'Properti sudah terjual' },
    { value: 'Tersewa', label: '✓ Tersewa', color: '#3B82F6', desc: 'Properti sudah tersewa' },
  ];

  overlay.innerHTML = `
    <div onclick="event.stopPropagation()" style="position:fixed;bottom:0;left:0;right:0;background:#141E35;border-radius:20px 20px 0 0;padding:20px;z-index:61">
      <div style="width:40px;height:4px;background:rgba(255,255,255,0.15);border-radius:2px;margin:0 auto 20px"></div>
      <div style="font-size:14px;font-weight:700;color:#fff;margin-bottom:4px">Ubah Status Listing</div>
      <div style="font-size:11px;color:rgba(255,255,255,0.35);margin-bottom:16px">Status saat ini: <span style="color:#D4A853">${currentStatus}</span></div>
      ${statuses.map(s => `
        <button onclick="confirmStatusChange('${listingId}','${s.value}')" 
          style="width:100%;display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:12px;border:1.5px solid ${s.value===currentStatus?s.color:'rgba(255,255,255,0.08)'};background:${s.value===currentStatus?s.color+'18':'transparent'};cursor:pointer;margin-bottom:8px;text-align:left">
          <span style="font-size:16px;width:20px">${s.value==='Aktif'?'🟢':s.value==='Terjual'?'🏷️':'🔑'}</span>
          <div style="flex:1">
            <div style="font-size:13px;font-weight:600;color:${s.color}">${s.label}</div>
            <div style="font-size:11px;color:rgba(255,255,255,0.35);margin-top:1px">${s.desc}</div>
          </div>
          ${s.value===currentStatus?'<i class="fa-solid fa-check" style="color:'+s.color+'"></i>':''}
        </button>
      `).join('')}
      <button onclick="document.getElementById('status-picker-overlay').remove()" 
        style="width:100%;padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,0.1);background:transparent;color:rgba(255,255,255,0.5);font-size:13px;cursor:pointer;margin-top:4px">
        Batal
      </button>
    </div>
  `;

  document.body.appendChild(overlay);
}

async function confirmStatusChange(listingId, newStatus) {
  document.getElementById('status-picker-overlay')?.remove();
  const isInactive = ['Terjual','Tersewa'].includes(newStatus);

  try {
    await API.patch('/listings/' + listingId, {
      Status_Listing: newStatus,
      Tampilkan_di_Web: isInactive ? 'FALSE' : 'TRUE',
    });
    showToast(
      newStatus === 'Aktif' ? '✅ Listing diaktifkan kembali & dipublish ke web' :
      newStatus === 'Terjual' ? '🏷️ Listing ditandai Terjual' :
      '🔑 Listing ditandai Tersewa',
      'success'
    );
    await loadListings();
    const detailModal = document.getElementById('modal-listing-detail');
    if (detailModal && detailModal.classList.contains('open')) openListingDetail(listingId);
  } catch(e) {
    showToast('Gagal update status: ' + e.message, 'error');
  }
}

function renderFunnel(funnel) {
  const container = document.getElementById('funnel-container');
  if (!container) return;
  if (!funnel.length) { container.innerHTML = emptyState('Belum ada data pipeline'); return; }

  const stageColors = {
    'Leads In':'#2B7BFF', 'Dihubungi':'#A855F7', 'Visit':'#F97316',
    'Negosiasi':'#EAB308', 'Deal ✅':'#22C55E'
  };

  container.innerHTML = funnel.map((s, i) => {
    const color = s.color || stageColors[s.label] || '#6B7280';
    const barW = Math.max(s.cr || s.rate || 0, 4);
    return `
      <div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px">
          <div style="display:flex;align-items:center;gap:6px">
            <span style="width:6px;height:6px;border-radius:50%;background:${color};display:inline-block;flex-shrink:0"></span>
            <span style="font-size:11px;color:rgba(255,255,255,${i===0?0.8:0.55})">${escapeHtml(s.label||s.stage||'—')}</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:11px;font-weight:600;color:${color}">${s.count}</span>
            <span style="font-size:10px;color:rgba(255,255,255,0.25)">${s.cr||s.rate||0}%</span>
          </div>
        </div>
        <div style="height:6px;border-radius:3px;background:rgba(255,255,255,0.06);overflow:hidden">
          <div class="funnel-bar" style="height:100%;width:${barW}%;border-radius:3px;background:${color};opacity:0.8"></div>
        </div>
        ${i < funnel.length-1 && funnel[i+1] ? `<div style="font-size:10px;color:rgba(255,255,255,0.2);text-align:right;margin-top:2px">→ ${s.count>0?Math.round((funnel[i+1].count/s.count)*100):0}% lanjut</div>` : ''}
      </div>
    `;
  }).join('');

  setTimeout(() => {
    container.querySelectorAll('.funnel-bar').forEach(bar => {
      const target = bar.style.width; bar.style.width='0';
      requestAnimationFrame(() => { bar.style.width = target; });
    });
  }, 50);
}

// ─────────────────────────────────────────────────────────
// DUAL DASHBOARD — BM & Principal
// ─────────────────────────────────────────────────────────
let _dualFunnels = null; // { team, own }

function _renderDualDashboard(s) {
  const d = s.dual;

  // ── Listing card: switch ke dual view ─────────────────
  const normalView = document.getElementById('listing-normal-view');
  const dualView   = document.getElementById('listing-dual-view');
  if (normalView) normalView.style.display = 'none';
  if (dualView)   dualView.style.display   = 'flex';

  setEl('stat-jual-tim', d.team.jualListings ?? 0);
  setEl('stat-sewa-tim', d.team.sewaListings ?? 0);
  setEl('stat-jual-own', d.own.jualListings  ?? 0);
  setEl('stat-sewa-own', d.own.sewaListings  ?? 0);

  // ── Leads card: hot/warm/cold (team scope) ────────────
  setEl('stat-hot',  d.team.hotLeads  ?? 0);
  setEl('stat-warm', d.team.warmLeads ?? 0);
  setEl('stat-cold', d.team.coldLeads ?? 0);

  // ── Schedule stats ────────────────────────────────────
  const tk = s.tasks || {};
  setEl('stat-sched-today', tk.today_pending ?? 0);
  setEl('stat-sched-next',  Math.max(0, (tk.this_week ?? 0) - (tk.today_total ?? 0)));
  setEl('stat-sched-done',  tk.today_done    ?? 0);

  // ── Hidden compat elements (pipeline chart) ───────────
  setEl('stat-listings',  d.team.activeListings ?? 0);
  setEl('stat-leads',     d.team.totalLeads     ?? 0);
  setEl('stat-conversion', d.team.qualified_conversion ?? 0);

  // ── Pipeline dual ─────────────────────────────────────
  _dualFunnels = { team: d.team.funnel, own: d.own.funnel };
  _renderFunnelDual('team');
}

function _renderFunnelDual(mode) {
  if (!_dualFunnels) return;
  const container = document.getElementById('funnel-container');
  if (!container) return;

  const tabs = `
    <div style="display:flex;gap:6px;margin-bottom:10px">
      <button onclick="_renderFunnelDual('team')" id="ftab-team"
        style="flex:1;padding:6px;border-radius:8px;font-size:11px;font-weight:600;cursor:pointer;
               background:${mode==='team'?'rgba(43,123,255,0.2)':'transparent'};
               border:1px solid ${mode==='team'?'rgba(43,123,255,0.4)':'rgba(255,255,255,0.1)'};
               color:${mode==='team'?'#60a5fa':'rgba(255,255,255,0.4)'}">Tim</button>
      <button onclick="_renderFunnelDual('own')" id="ftab-own"
        style="flex:1;padding:6px;border-radius:8px;font-size:11px;font-weight:600;cursor:pointer;
               background:${mode==='own'?'rgba(212,168,83,0.2)':'transparent'};
               border:1px solid ${mode==='own'?'rgba(212,168,83,0.4)':'rgba(255,255,255,0.1)'};
               color:${mode==='own'?'#D4A853':'rgba(255,255,255,0.4)'}">Saya</button>
    </div>`;

  const funnel = mode === 'team' ? _dualFunnels.team : _dualFunnels.own;
  const stageColors = {
    'Leads In':'#2B7BFF','Dihubungi':'#A855F7','Visit':'#F97316','Negosiasi':'#EAB308','Deal ✅':'#22C55E'
  };

  const rows = (funnel || []).map((s, i) => {
    const color = s.color || stageColors[s.label] || '#6B7280';
    const barW = Math.max(s.cr || 0, 4);
    return `
      <div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px">
          <div style="display:flex;align-items:center;gap:6px">
            <span style="width:6px;height:6px;border-radius:50%;background:${color};display:inline-block"></span>
            <span style="font-size:11px;color:rgba(255,255,255,${i===0?0.8:0.55})">${escapeHtml(s.label||'—')}</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:11px;font-weight:600;color:${color}">${s.count}</span>
            <span style="font-size:10px;color:rgba(255,255,255,0.25)">${s.cr||0}%</span>
          </div>
        </div>
        <div style="height:6px;border-radius:3px;background:rgba(255,255,255,0.06)">
          <div class="funnel-bar" style="height:100%;width:${barW}%;border-radius:3px;background:${color};opacity:0.8;transition:width 0.5s ease"></div>
        </div>
        ${i < (funnel.length-1) && funnel[i+1] ? `<div style="font-size:10px;color:rgba(255,255,255,0.2);text-align:right;margin-top:2px">→ ${s.count>0?Math.round((funnel[i+1].count/s.count)*100):0}% lanjut</div>` : ''}
      </div>`;
  }).join('');

  container.innerHTML = tabs + (rows || '<p style="color:rgba(255,255,255,0.3);font-size:12px;text-align:center;padding:20px">Belum ada data</p>');

  setTimeout(() => {
    container.querySelectorAll('.funnel-bar').forEach(bar => {
      const target = bar.style.width; bar.style.width = '0';
      requestAnimationFrame(() => { bar.style.width = target; });
    });
  }, 50);
}

// ─────────────────────────────────────────────────────────
// RENDER HOT LEADS
// ─────────────────────────────────────────────────────────
function renderHotLeads(leads) {
  const el = document.getElementById('hot-leads-list');
  if (!el) return;
  if (!leads.length) { el.innerHTML = emptyState('Tidak ada hot leads saat ini 🎉'); return; }

  el.innerHTML = leads.map(l => {
    const nextFU = l.next_follow_up ? formatRelativeDate(l.next_follow_up) : null;
    const isOverdue = l.next_follow_up && new Date(l.next_follow_up) < new Date();
    return `
      <div onclick="openLeadDetail('${escapeHtml(l.id)}')"
        style="display:flex;align-items:center;gap:12px;background:#131F38;border:1px solid rgba(239,68,68,0.15);border-radius:14px;padding:14px 16px;cursor:pointer;transition:border-color 0.2s"
        onmouseenter="this.style.borderColor='rgba(239,68,68,0.35)'" onmouseleave="this.style.borderColor='rgba(239,68,68,0.15)'">
        <div style="width:40px;height:40px;border-radius:12px;background:rgba(239,68,68,0.12);display:flex;align-items:center;justify-content:center;font-weight:700;color:#ef4444;font-size:15px;flex-shrink:0">
          ${escapeHtml((l.nama||'?').charAt(0).toUpperCase())}
        </div>
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:2px">
            <span style="font-size:13px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(l.nama||'—')}</span>
            <span style="flex-shrink:0;font-size:9px;font-weight:600;padding:2px 6px;border-radius:4px;background:rgba(239,68,68,0.15);color:#ef4444">🔥 Hot</span>
          </div>
          <div style="font-size:11px;color:rgba(255,255,255,0.35);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(l.properti||l.sumber||'—')}</div>
          ${nextFU ? `<div style="font-size:10px;margin-top:3px;color:${isOverdue?'#ef4444':'rgba(255,255,255,0.3)'}">${isOverdue?'⚠️':'🕐'} ${nextFU}</div>` : ''}
        </div>
        <button onclick="event.stopPropagation();openWA('${escapeHtml(l.no_wa||'')}')"
          style="width:36px;height:36px;border-radius:10px;background:rgba(34,197,94,0.12);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0">
          <i class="fa-brands fa-whatsapp" style="color:#22C55E;font-size:16px"></i>
        </button>
      </div>
    `;
  }).join('');
}

// ─────────────────────────────────────────────────────────
// RENDER UPCOMING TASKS
// ─────────────────────────────────────────────────────────
function renderUpcomingTasks(tasks) {
  const el = document.getElementById('upcoming-tasks-list');
  if (!el) return;
  if (!tasks.length) { el.innerHTML = emptyState('Tidak ada jadwal dalam 48 jam ke depan'); return; }

  const tipeIcon = { Visit:'🏠', Meeting:'🤝', Follow_Up:'📞', Call:'📱', Admin:'📄' };

  el.innerHTML = tasks.map(t => {
    const d = t.Scheduled_At ? new Date(t.Scheduled_At) : null;
    const timeStr = d ? d.toLocaleString('id-ID', {weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}) : '—';
    const prioritasColor = { Tinggi:'#ef4444', Sedang:'#F59E0B', Rendah:'#22C55E' }[t.Prioritas] || '#6B7280';

    return `
      <div onclick="openTaskDetail('${escapeHtml(t.ID)}')"
        style="display:flex;align-items:center;gap:12px;background:#131F38;border:1px solid rgba(255,255,255,0.05);border-radius:14px;padding:12px 16px;cursor:pointer;transition:border-color 0.2s"
        onmouseenter="this.style.borderColor='rgba(212,168,83,0.25)'" onmouseleave="this.style.borderColor='rgba(255,255,255,0.05)'">
        <div style="width:36px;height:36px;border-radius:10px;background:rgba(212,168,83,0.1);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0">
          ${tipeIcon[t.Tipe]||'📋'}
        </div>
        <div style="flex:1;min-width:0">
          <div style="font-size:12px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml([t.Tipe,t.Lead_Nama,t.Lokasi].filter(Boolean).join(' · ')||t.Judul||t.Tipe)}</div>
          <div style="font-size:10px;color:rgba(255,255,255,0.35);margin-top:1px">${timeStr}</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
          <div style="width:6px;height:6px;border-radius:50%;background:${prioritasColor}"></div>
          <button onclick="event.stopPropagation();markTaskDone('${escapeHtml(t.ID)}','${escapeHtml(t.Judul||t.Tipe)}')"
            style="font-size:10px;padding:4px 8px;border-radius:6px;background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.25);color:#4ade80;cursor:pointer;font-weight:600">Done</button>
        </div>
      </div>
    `;
  }).join('');
}

// ─────────────────────────────────────────────────────────
// TASKS PAGE
// ─────────────────────────────────────────────────────────
// AKTIVITAS HARIAN
// ─────────────────────────────────────────────────────────
let _aktMainTab     = 'jadwal';   // 'jadwal' | 'aktivitas'
let _aktCurrentDate = '';         // YYYY-MM-DD, default: today
let _aktSubTab      = 'saya';     // 'saya' | 'tim'

function setMainAktivitasTab(tab) {
  _aktMainTab = tab;

  // Toggle all 3 tab buttons
  ['jadwal','aktivitas','canvasing'].forEach(t => {
    const btn = document.getElementById(`main-tab-${t}`);
    if (btn) {
      btn.style.background = t === tab ? 'rgba(212,168,83,0.2)' : 'transparent';
      btn.style.color      = t === tab ? '#D4A853' : 'rgba(255,255,255,0.4)';
    }
  });

  // Toggle sections
  document.getElementById('section-jadwal')    && (document.getElementById('section-jadwal').style.display    = tab === 'jadwal'    ? 'block' : 'none');
  document.getElementById('section-aktivitas') && (document.getElementById('section-aktivitas').style.display = tab === 'aktivitas' ? 'block' : 'none');
  document.getElementById('section-canvasing') && (document.getElementById('section-canvasing').style.display = tab === 'canvasing' ? 'block' : 'none');

  if (tab === 'aktivitas') {
    const canSeeTim = ['business_manager', 'principal', 'kantor', 'superadmin'].includes(STATE.user?.role);
    const subContainer = document.getElementById('akt-subtab-container');
    if (subContainer) subContainer.style.display = canSeeTim ? 'flex' : 'none';
    if (_aktSubTab === 'tim' && canSeeTim) loadAktivitasTim();
    else { _aktSubTab = 'saya'; loadAktivitasHarian(); }
  }

  if (tab === 'canvasing') loadCanvasing();
}

function setAktSubTab(tab) {
  _aktSubTab = tab;
  const isTim = tab === 'tim';

  // Toggle sub-tab buttons
  const btnS = document.getElementById('akt-sub-saya');
  const btnT = document.getElementById('akt-sub-tim');
  if (btnS) { btnS.style.background = isTim ? 'transparent' : 'rgba(212,168,83,0.2)'; btnS.style.color = isTim ? 'rgba(255,255,255,0.4)' : '#D4A853'; }
  if (btnT) { btnT.style.background = isTim ? 'rgba(212,168,83,0.2)' : 'transparent'; btnT.style.color = isTim ? '#D4A853' : 'rgba(255,255,255,0.4)'; }

  // Toggle sub-sections
  const sS = document.getElementById('sek-akt-saya');
  const sT = document.getElementById('sek-akt-tim');
  if (sS) sS.style.display = isTim ? 'none' : 'block';
  if (sT) sT.style.display = isTim ? 'block' : 'none';

  if (isTim) loadAktivitasTim();
  else loadAktivitasHarian();
}

function navigateAktivitasDate(delta) {
  const d = _aktCurrentDate ? new Date(_aktCurrentDate) : new Date();
  d.setDate(d.getDate() + delta);
  _aktCurrentDate = d.toISOString().slice(0, 10);
  if (_aktSubTab === 'tim') loadAktivitasTim();
  else loadAktivitasHarian();
}

async function loadAktivitasHarian() {
  if (!_aktCurrentDate) _aktCurrentDate = new Date().toISOString().slice(0, 10);

  // Update date label
  const dateObj  = new Date(_aktCurrentDate + 'T00:00:00');
  const today    = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const tomorrow  = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const labelMap = { [today]: 'Hari Ini', [yesterday]: 'Kemarin', [tomorrow]: 'Besok' };
  const dayLabel = labelMap[_aktCurrentDate] || dateObj.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
  const subLabel = dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  const labelEl = document.getElementById('aktivitas-date-label');
  const subEl   = document.getElementById('aktivitas-date-sub');
  if (labelEl) labelEl.textContent = dayLabel;
  if (subEl)   subEl.textContent   = _aktCurrentDate === today ? subLabel : '';

  const list = document.getElementById('aktivitas-list');
  if (!list) return;
  list.innerHTML = '<div class="skeleton" style="height:64px;border-radius:12px"></div>'.repeat(2);

  try {
    const res  = await API.get(`/aktivitas?tanggal=${_aktCurrentDate}`);
    const data = res.data || [];
    renderAktivitasHarian(data);
  } catch (e) {
    list.innerHTML = `<div style="text-align:center;padding:30px;color:rgba(239,68,68,0.7);font-size:13px">Gagal memuat aktivitas</div>`;
  }
}

function renderAktivitasHarian(data) {
  const list = document.getElementById('aktivitas-list');
  if (!list) return;

  if (!data.length) {
    list.innerHTML = `
      <div style="text-align:center;padding:40px;color:rgba(255,255,255,0.25)">
        <i class="fa-solid fa-clipboard" style="font-size:32px;margin-bottom:12px;opacity:0.4"></i>
        <p style="font-size:13px;margin:0">Belum ada aktivitas hari ini</p>
        <p style="font-size:11px;margin:6px 0 0;opacity:0.6">Tap tombol di atas untuk menambahkan</p>
      </div>`;
    return;
  }

  const isManager = ['superadmin','principal','kantor','admin','business_manager'].includes(STATE.user?.role);

  list.innerHTML = data.map(item => {
    const timeStr = item.Created_At ? new Date(item.Created_At).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '';
    const isOwn   = item.Agen_ID === STATE.user?.id;
    const canDel  = isOwn || isManager;

    return `
      <div style="background:#131F38;border:1px solid rgba(255,255,255,0.06);border-radius:14px;padding:14px 16px">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:8px">
          <div style="display:flex;align-items:center;gap:8px">
            <div style="width:28px;height:28px;border-radius:50%;background:rgba(212,168,83,0.15);display:flex;align-items:center;justify-content:center;flex-shrink:0">
              <span style="font-size:12px;font-weight:700;color:#D4A853">${escapeHtml((item.Agen_Nama||'?').charAt(0).toUpperCase())}</span>
            </div>
            <div>
              <div style="font-size:12px;font-weight:600;color:rgba(255,255,255,0.85)">${escapeHtml(item.Agen_Nama||'')}</div>
              <div style="font-size:10px;color:rgba(255,255,255,0.3)">${timeStr}</div>
            </div>
          </div>
          ${canDel ? `<button onclick="deleteAktivitas('${escapeHtml(item.ID)}')"
            style="width:26px;height:26px;border-radius:50%;background:rgba(239,68,68,0.08);border:none;color:rgba(239,68,68,0.5);cursor:pointer;font-size:11px;flex-shrink:0"
            onmouseenter="this.style.background='rgba(239,68,68,0.2)'" onmouseleave="this.style.background='rgba(239,68,68,0.08)'">
            <i class="fa-solid fa-trash-alt"></i></button>` : ''}
        </div>
        <p style="font-size:13px;color:rgba(255,255,255,0.75);line-height:1.6;margin:0;word-break:break-word">${escapeHtml(item.Deskripsi||'')}</p>
      </div>`;
  }).join('');
}

async function loadAktivitasTim() {
  if (!_aktCurrentDate) _aktCurrentDate = new Date().toISOString().slice(0, 10);

  // Update date label (sama seperti loadAktivitasHarian)
  const dateObj   = new Date(_aktCurrentDate + 'T00:00:00');
  const today     = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const tomorrow  = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const labelMap  = { [today]: 'Hari Ini', [yesterday]: 'Kemarin', [tomorrow]: 'Besok' };
  const dayLabel  = labelMap[_aktCurrentDate] || dateObj.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
  const subLabel  = dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const labelEl = document.getElementById('aktivitas-date-label');
  const subEl   = document.getElementById('aktivitas-date-sub');
  if (labelEl) labelEl.textContent = dayLabel;
  if (subEl)   subEl.textContent   = _aktCurrentDate === today ? subLabel : '';

  const list = document.getElementById('aktivitas-tim-list');
  if (!list) return;
  list.innerHTML = '<div class="skeleton" style="height:64px;border-radius:12px"></div>'.repeat(2);

  try {
    const res  = await API.get(`/aktivitas/tim?tanggal=${_aktCurrentDate}`);
    const data = res.data || [];
    renderAktivitasTim(data);
  } catch (e) {
    list.innerHTML = `<div style="text-align:center;padding:30px;color:rgba(239,68,68,0.7);font-size:13px">Gagal memuat aktivitas tim</div>`;
  }
}

function renderAktivitasTim(data) {
  const list = document.getElementById('aktivitas-tim-list');
  if (!list) return;

  if (!data.length) {
    list.innerHTML = `
      <div style="text-align:center;padding:40px;color:rgba(255,255,255,0.25)">
        <i class="fa-solid fa-users" style="font-size:32px;margin-bottom:12px;opacity:0.4"></i>
        <p style="font-size:13px;margin:0">Belum ada aktivitas tim hari ini</p>
      </div>`;
    return;
  }

  // Group by agen
  const byAgen = {};
  data.forEach(item => {
    const key = item.Agen_ID || 'unknown';
    if (!byAgen[key]) byAgen[key] = { nama: item.Agen_Nama || '?', items: [] };
    byAgen[key].items.push(item);
  });

  const isManager = ['superadmin','principal','kantor','admin','business_manager'].includes(STATE.user?.role);

  list.innerHTML = Object.values(byAgen).map(group => {
    const initial = group.nama.charAt(0).toUpperCase();
    const aktivitasHtml = group.items.map(item => {
      const timeStr = item.Created_At ? new Date(item.Created_At).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '';
      return `
        <div style="background:rgba(255,255,255,0.03);border-radius:10px;padding:10px 12px;display:flex;gap:10px;align-items:flex-start">
          <span style="font-size:11px;color:rgba(255,255,255,0.3);flex-shrink:0;padding-top:2px">${timeStr}</span>
          <p style="font-size:13px;color:rgba(255,255,255,0.75);line-height:1.5;margin:0;word-break:break-word;flex:1">${escapeHtml(item.Deskripsi||'')}</p>
        </div>`;
    }).join('');

    return `
      <div style="background:#131F38;border:1px solid rgba(255,255,255,0.06);border-radius:14px;overflow:hidden">
        <div style="display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,0.05)">
          <div style="width:32px;height:32px;border-radius:50%;background:rgba(212,168,83,0.15);display:flex;align-items:center;justify-content:center;flex-shrink:0">
            <span style="font-size:13px;font-weight:700;color:#D4A853">${escapeHtml(initial)}</span>
          </div>
          <div style="flex:1">
            <div style="font-size:13px;font-weight:700;color:#fff">${escapeHtml(group.nama)}</div>
            <div style="font-size:10px;color:rgba(255,255,255,0.3)">${group.items.length} aktivitas</div>
          </div>
        </div>
        <div style="padding:10px 12px;display:flex;flex-direction:column;gap:8px">${aktivitasHtml}</div>
      </div>`;
  }).join('');
}

async function submitAddAktivitas() {
  const deskripsi = document.getElementById('ak-deskripsi')?.value?.trim();
  const tanggal   = document.getElementById('ak-tanggal')?.value || new Date().toISOString().slice(0, 10);

  if (!deskripsi) { showToast('Deskripsi aktivitas wajib diisi', 'error'); return; }

  const btn = document.querySelector('#modal-add-aktivitas .btn-gold');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menyimpan...'; }

  try {
    await API.post('/aktivitas', { deskripsi, tanggal });
    showToast('✅ Aktivitas berhasil disimpan', 'success');
    closeModal('modal-add-aktivitas');
    document.getElementById('ak-deskripsi').value = '';
    // Reload saya tab jika tanggal cocok
    if (_aktMainTab === 'aktivitas' && _aktCurrentDate === tanggal) loadAktivitasHarian();
  } catch (e) {
    showToast('Gagal menyimpan: ' + e.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-check" style="margin-right:6px"></i>Simpan'; }
  }
}

async function deleteAktivitas(id) {
  if (!confirm('Hapus aktivitas ini?')) return;
  try {
    await API.delete(`/aktivitas/${id}`);
    showToast('Aktivitas dihapus', 'success');
    loadAktivitasHarian();
  } catch (e) {
    showToast('Gagal hapus: ' + e.message, 'error');
  }
}

// ─────────────────────────────────────────────────────────
let _currentTaskTab = 'today';

async function loadTasks() { setTaskTab(_currentTaskTab); }

async function setTaskTab(tab) {
  _currentTaskTab = tab;
  document.querySelectorAll('[data-tab]').forEach(b => {
    const isActive = b.dataset.tab === tab;
    b.style.background = isActive ? 'rgba(212,168,83,0.2)' : 'transparent';
    b.style.color = isActive ? '#D4A853' : 'rgba(255,255,255,0.4)';
  });

  const list = document.getElementById('tasks-list');
  if (!list) return;
  list.innerHTML = '<div class="skeleton" style="height:76px;border-radius:14px"></div>'.repeat(2);

  try {
    const ep = { today:'/tasks/today', upcoming:'/tasks/upcoming', all:'/tasks' }[tab] || '/tasks';
    const res = await API.get(ep);
    renderTasksList(res.data || []);
  } catch (e) {
    list.innerHTML = emptyState('Gagal memuat jadwal');
  }
}

function renderTasksList(tasks) {
  const el = document.getElementById('tasks-list');
  if (!el) return;
  if (!tasks.length) { el.innerHTML = emptyState('Tidak ada jadwal'); return; }

  const tipeIcon = { Visit:'🏠', Meeting:'🤝', Follow_Up:'📞', Call:'📱', Admin:'📄' };
  const statusColor = { Pending:'#F59E0B', Confirmed:'#2B7BFF', Done:'#22C55E', Cancelled:'#6B7280', Reschedule:'#F97316' };

  el.innerHTML = tasks.map(t => {
    const d = t.Scheduled_At ? new Date(t.Scheduled_At) : null;
    const timeStr = d ? d.toLocaleString('id-ID', {weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}) : '—';
    const sc = statusColor[t.Status] || '#6B7280';
    const titleParts = [t.Tipe, t.Lead_Nama, t.Lokasi].filter(Boolean);
    const titleDisplay = titleParts.length > 1 ? titleParts.join(' · ') : (t.Judul || t.Tipe);

    return `
      <div onclick="openTaskDetail('${escapeHtml(t.ID)}')"
        style="display:flex;align-items:center;gap:12px;background:#131F38;border:1px solid rgba(255,255,255,0.05);border-radius:14px;padding:12px 16px;cursor:pointer;transition:border-color 0.2s"
        onmouseenter="this.style.borderColor='rgba(212,168,83,0.2)'" onmouseleave="this.style.borderColor='rgba(255,255,255,0.05)'">
        <div style="width:40px;height:40px;border-radius:12px;background:rgba(212,168,83,0.08);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0">
          ${tipeIcon[t.Tipe]||'📋'}
        </div>
        <div style="flex:1;min-width:0">
          <div style="font-size:13px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-bottom:2px">${escapeHtml(titleDisplay)}</div>
          <div style="font-size:10px;color:rgba(255,255,255,0.35)">${timeStr}</div>
          ${t.Listing_Kode ? `<div style="font-size:10px;color:rgba(255,255,255,0.3);margin-top:1px">${escapeHtml(t.Listing_Kode)}</div>` : ''}
        </div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px;flex-shrink:0">
          <span style="font-size:9px;font-weight:600;padding:3px 8px;border-radius:6px;background:${sc}18;color:${sc}">${t.Status}</span>
          ${t.Status !== 'Done' ? `<button onclick="event.stopPropagation();markTaskDone('${escapeHtml(t.ID)}','${escapeHtml(t.Judul||t.Tipe)}')" style="font-size:10px;padding:4px 8px;border-radius:6px;background:rgba(34,197,94,0.1);border:1px solid rgba(34,197,94,0.2);color:#4ade80;cursor:pointer">Done</button>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

async function openTaskDetail(id) {
  openModal('modal-task-detail');
  const contentEl = document.getElementById('task-detail-content');
  contentEl.innerHTML = '<div style="text-align:center;padding:32px;color:rgba(255,255,255,0.3)"><i class="fa-solid fa-spinner fa-spin" style="font-size:22px"></i></div>';

  try {
    const res = await API.get(`/tasks/${id}`);
    const t = res.data;
    const tipeIcon  = { Visit:'🏠', Meeting:'🤝', Follow_Up:'📞', Call:'📱', Admin:'📄' };
    const tipeColor = { Visit:'#F97316', Meeting:'#A855F7', Follow_Up:'#3B82F6', Call:'#22C55E', Admin:'#64748B' };
    const color = tipeColor[t.Tipe] || '#64748B';
    const icon  = tipeIcon[t.Tipe] || '📋';
    const titleParts = [t.Tipe, t.Lead_Nama, t.Lokasi].filter(Boolean);
    const titleDisplay = titleParts.length > 1 ? titleParts.join(' · ') : (t.Judul || t.Tipe);
    const d = t.Scheduled_At ? new Date(t.Scheduled_At) : null;
    const timeStr = d ? d.toLocaleString('id-ID', {weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';
    const isDone = ['Done','Cancelled'].includes(t.Status);

    contentEl.innerHTML = `
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px">
        <div style="width:48px;height:48px;border-radius:14px;background:${color}22;display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0">${icon}</div>
        <div style="min-width:0">
          <div style="font-size:15px;font-weight:700;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(titleDisplay)}</div>
          <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:2px">${escapeHtml(t.Kode_Task||'')} · ${escapeHtml(t.Tipe||'')}</div>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px;font-size:13px;margin-bottom:20px">
        <div style="display:flex;gap:12px"><span style="color:rgba(255,255,255,0.35);width:72px;flex-shrink:0">Waktu</span><span style="color:rgba(255,255,255,0.85)">${timeStr}</span></div>
        ${t.Lead_Nama ? `<div style="display:flex;gap:12px"><span style="color:rgba(255,255,255,0.35);width:72px;flex-shrink:0">Lead</span><span style="color:rgba(255,255,255,0.85)">${escapeHtml(t.Lead_Nama)}</span></div>` : ''}
        ${t.Lokasi    ? `<div style="display:flex;gap:12px"><span style="color:rgba(255,255,255,0.35);width:72px;flex-shrink:0">Lokasi</span><span style="color:rgba(255,255,255,0.85)">${escapeHtml(t.Lokasi)}</span></div>` : ''}
        ${t.Catatan_Pre ? `<div style="display:flex;gap:12px"><span style="color:rgba(255,255,255,0.35);width:72px;flex-shrink:0">Catatan</span><span style="color:rgba(255,255,255,0.85)">${escapeHtml(t.Catatan_Pre)}</span></div>` : ''}
        <div style="display:flex;gap:12px"><span style="color:rgba(255,255,255,0.35);width:72px;flex-shrink:0">Status</span>
          <span style="font-weight:600;color:${t.Status==='Done'?'#22C55E':t.Status==='Cancelled'?'#64748B':'#F59E0B'}">${t.Status}</span>
        </div>
      </div>
      ${!isDone ? `
        <div style="border-top:1px solid rgba(255,255,255,0.07);padding-top:16px;display:flex;flex-direction:column;gap:10px">
          <select id="td-outcome" class="form-input">
            <option value="">Pilih outcome hasil kunjungan…</option>
            <option value="Lanjut_Negosiasi">Lanjut Negosiasi ↗</option>
            <option value="Butuh_Followup">Butuh Follow Up lagi</option>
            <option value="Deal">DEAL 🎉</option>
            <option value="Batal">Batal ✗</option>
            <option value="Reschedule">Reschedule</option>
          </select>
          <textarea id="td-catatan-post" rows="2" placeholder="Catatan hasil (opsional)" class="form-input" style="resize:none"></textarea>
          <button onclick="submitTaskDetailComplete('${escapeHtml(t.ID)}')" class="btn-gold" style="width:100%">
            <i class="fa-solid fa-circle-check" style="margin-right:8px"></i>Tandai Selesai
          </button>
        </div>
      ` : ''}
    `;
  } catch(e) {
    contentEl.innerHTML = '<div style="text-align:center;padding:32px;color:rgba(255,255,255,0.3);font-size:13px">Gagal memuat detail jadwal</div>';
  }
}

async function submitTaskDetailComplete(id) {
  const outcome    = document.getElementById('td-outcome')?.value;
  const catatanPost = document.getElementById('td-catatan-post')?.value || '';
  if (!outcome) { showToast('Pilih outcome terlebih dahulu', 'error'); return; }

  try {
    await API.patch(`/tasks/${id}/complete`, { outcome, catatan_post: catatanPost });
    showToast('✅ Jadwal selesai! Pipeline lead diupdate.', 'success');
    closeModal('modal-task-detail');
    await loadDashboard();
    if (STATE.currentPage === 'tasks') await setTaskTab(_currentTaskTab);
  } catch(e) {
    showToast('Gagal: ' + e.message, 'error');
  }
}

// ─────────────────────────────────────────────────────────
// LEADS PAGE
// ─────────────────────────────────────────────────────────
let _leadFilter = 'all';

async function setLeadFilter(filter) {
  _leadFilter = filter;
  document.querySelectorAll('[data-filter]').forEach(b => {
    const isActive = b.dataset.filter === filter;
    b.className = isActive ? 'chip on' : 'chip';
  });
  await loadLeads();
}

async function loadLeads() {
  const list = document.getElementById('leads-list');
  if (!list) return;
  list.innerHTML = '<div class="skeleton" style="height:76px;border-radius:14px"></div>'.repeat(3);

  try {
    let params = '';
    if (_leadFilter === 'mine') {
      // Leads Saya — filter by agen_id sendiri
      params = `?agen_id=${STATE.user?.id}`;
    } else if (_leadFilter !== 'all') {
      params = `?score=${_leadFilter}`;
    }
    const res = await API.get(`/leads${params}`);
    STATE.leads = res.data || [];
    renderLeadsList(STATE.leads);
  } catch (e) {
    list.innerHTML = emptyState('Gagal memuat leads');
  }
}

function renderLeadsList(leads) {
  const el = document.getElementById('leads-list');
  if (!el) return;
  if (!leads.length) { el.innerHTML = emptyState('Tidak ada leads'); return; }

  const scoreColor = { Hot:'#ef4444', Warm:'#F59E0B', Cold:'#3B82F6', Closing:'#22C55E', Out:'#6B7280' };
  const scoreEmoji = { Hot:'🔥', Warm:'☀️', Cold:'❄️', Closing:'🤝', Out:'🚫' };

  el.innerHTML = leads.map(l => {
    const sc = scoreColor[l.Score] || '#6B7280';
    return `
      <div onclick="openLeadDetail('${escapeHtml(l.ID)}')"
        style="display:flex;align-items:center;gap:12px;background:#131F38;border:1px solid rgba(255,255,255,0.05);border-radius:14px;padding:14px 16px;cursor:pointer;transition:border-color 0.2s"
        onmouseenter="this.style.borderColor='rgba(212,168,83,0.2)'" onmouseleave="this.style.borderColor='rgba(255,255,255,0.05)'">
        <div style="width:40px;height:40px;border-radius:12px;background:${sc}18;display:flex;align-items:center;justify-content:center;font-weight:700;color:${sc};font-size:15px;flex-shrink:0">
          ${escapeHtml((l.Nama||'L').charAt(0).toUpperCase())}
        </div>
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:2px">
            <span style="font-size:13px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(l.Nama||'—')}</span>
            <span style="flex-shrink:0;font-size:9px;padding:2px 6px;border-radius:4px;background:${sc}18;color:${sc}">${scoreEmoji[l.Score]||''} ${l.Score||'—'}</span>
          </div>
          <div style="font-size:11px;color:rgba(255,255,255,0.4)">${escapeHtml(l.Sumber||'')}${l.Tipe_Properti?' · '+escapeHtml(l.Tipe_Properti):''}</div>
          <div style="font-size:10px;color:rgba(255,255,255,0.25);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:2px">${escapeHtml(l.Properti_Diminati||l.Minat_Tipe||'')}</div>
          ${(['principal','superadmin'].includes(STATE.user?.role) && l.Agen_Nama) ? `<div style="font-size:10px;color:#D4A853;margin-top:3px;display:flex;align-items:center;gap:3px"><i class="fa-solid fa-user-tie" style="font-size:9px"></i> ${craHTML(l.Agen_Nama)}</div>` : ''}
        </div>
        ${['principal','business_manager'].includes(STATE.user?.role)
          ? `<div style="width:34px;height:34px;border-radius:10px;background:rgba(255,255,255,0.04);display:flex;align-items:center;justify-content:center;flex-shrink:0"><i class="fa-solid fa-lock" style="color:rgba(255,255,255,0.2);font-size:12px"></i></div>`
          : `<button onclick="event.stopPropagation();openWA('${escapeHtml(l.No_WA||'')}')"
              style="width:34px;height:34px;border-radius:10px;background:rgba(34,197,94,0.1);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0">
              <i class="fa-brands fa-whatsapp" style="color:#22C55E;font-size:15px"></i>
            </button>`
        }
      </div>
    `;
  }).join('');
}

// ─────────────────────────────────────────────────────────
// SEO JUDUL HELPER
// ─────────────────────────────────────────────────────────
function buildJudulSeoChips() {
  const karakter  = (document.getElementById('add-karakter')?.value || '').trim();
  const tipe      = (document.getElementById('add-tipe')?.value || '').trim();
  const transaksi = (document.getElementById('add-transaksi')?.value || '').trim();
  const kota      = (document.getElementById('add-kota')?.value || '').trim();
  const kecamatan = (document.getElementById('add-kecamatan')?.value || '').trim();
  const hargaRaw  = (document.getElementById('add-harga')?.value || '').replace(/\D/g, '');
  const deskripsi = (document.getElementById('add-deskripsi')?.value || '');
  const chips = [];

  if (karakter)  chips.push(karakter);
  if (tipe)      chips.push(tipe);
  if (transaksi) chips.push(transaksi === 'Jual' ? 'Dijual' : 'Disewa');

  deskripsi.split('\n').forEach(raw => {
    const line = raw.trim();
    const lt = line.match(/^LT\s*[:：]?\s*(\d+)/i);       if (lt) chips.push('LT' + lt[1]);
    const lb = line.match(/^LB\s*[:：]?\s*(\d+)/i);       if (lb) chips.push('LB' + lb[1]);
    const kt = line.match(/(\d+)\s*KT\b/i);               if (kt) chips.push(kt[1] + 'KT');
    const km = line.match(/(\d+)\s*KM\b/i);               if (km) chips.push(km[1] + 'KM');
    const garasi = line.match(/Garasi\s*[:：]?\s*(\d+)/i); if (garasi) chips.push('Garasi ' + garasi[1]);
    const lantai = line.match(/(\d+)\s*Lantai/i);         if (lantai && parseInt(lantai[1]) >= 2) chips.push(lantai[1] + ' Lantai');
    if (/\bSHM\b/i.test(line)) chips.push('SHM');
    if (/\bHGB\b/i.test(line)) chips.push('HGB');
    if (/\bAJB\b/i.test(line)) chips.push('AJB');
    const hadap = line.match(/Hadap\s*[:：]?\s*(\w+)/i);  if (hadap) chips.push('Hadap ' + hadap[1]);
    if (/Full\s*Furnished/i.test(line))        chips.push('Full Furnished');
    else if (/Semi\s*Furnished/i.test(line))   chips.push('Semi Furnished');
    else if (/\bUnfurnished\b/i.test(line))    chips.push('Unfurnished');
    if (/\bStrategis\b/i.test(line))           chips.push('Strategis');
  });

  if (kecamatan) kecamatan.split(/[\/,]/).forEach(k => { const t = k.trim(); if (t) chips.push(t); });
  if (kota) chips.push(kota);

  if (hargaRaw) {
    const n = parseInt(hargaRaw);
    if (n >= 1000000000) {
      const v = n / 1000000000;
      chips.push((Number.isInteger(v) ? v : v.toFixed(1)) + ' M');
    } else if (n >= 1000000) {
      chips.push(Math.round(n / 1000000) + ' Juta');
    }
  }

  const container = document.getElementById('judul-seo-chips');
  if (!container) return;
  const unique = [...new Set(chips.filter(Boolean))];
  if (!unique.length) {
    container.innerHTML = '<span style="font-size:10px;color:rgba(255,255,255,0.2)">Isi field di atas untuk melihat saran kata</span>';
    return;
  }
  container.innerHTML = unique.map(chip =>
    `<button type="button" onclick="insertJudulChip('${chip.replace(/'/g,"\\'")}')" style="display:inline-flex;align-items:center;padding:4px 10px;border-radius:20px;border:1px solid rgba(212,168,83,0.3);background:rgba(212,168,83,0.08);color:rgba(212,168,83,0.9);font-size:10px;font-weight:500;cursor:pointer;white-space:nowrap;line-height:1.4">${chip}</button>`
  ).join('');
}

function insertJudulChip(chip) {
  const input = document.getElementById('add-judul');
  if (!input) return;
  input.value = input.value.trimEnd() ? input.value.trimEnd() + ' ' + chip : chip;
  input.focus();
}

function autoGenerateJudul() {
  const karakter  = (document.getElementById('add-karakter')?.value || '').trim();
  const tipe      = (document.getElementById('add-tipe')?.value || '').trim();
  const transaksi = (document.getElementById('add-transaksi')?.value || '').trim();
  const kota      = (document.getElementById('add-kota')?.value || '').trim();
  const kecamatan = (document.getElementById('add-kecamatan')?.value || '').trim().split(/[\/,]/)[0].trim();
  const deskripsi = (document.getElementById('add-deskripsi')?.value || '');
  const hargaRaw  = (document.getElementById('add-harga')?.value || '').replace(/\D/g, '');

  if (!tipe && !transaksi) { showToast('Isi minimal Tipe & Transaksi terlebih dahulu', 'info'); return; }

  const parts = [];
  if (tipe)      parts.push(tipe);
  if (karakter)  parts.push(karakter);
  if (transaksi) parts.push(transaksi === 'Jual' ? 'Dijual' : 'Disewa');
  const ktM = deskripsi.match(/(\d+)\s*KT\b/i);
  if (ktM)       parts.push(ktM[1] + 'KT');
  if (kecamatan) parts.push('di ' + kecamatan);
  if (kota)      parts.push(kota);
  if (hargaRaw) {
    const n = parseInt(hargaRaw);
    if (n >= 1000000000) {
      const v = n / 1000000000;
      parts.push('—', (Number.isInteger(v) ? v : v.toFixed(1)) + ' M');
    } else if (n >= 1000000) {
      parts.push('—', Math.round(n / 1000000) + ' Juta');
    }
  }
  document.getElementById('add-judul').value = parts.join(' ');
  buildJudulSeoChips();
}

// ─────────────────────────────────────────────────────────
// SUBMIT FORMS
// ─────────────────────────────────────────────────────────
// Track edit mode
let _editListingId = null;

// ── Draft auto-save (persist form saat switch app di mobile) ──────────────
const _LISTING_DRAFT_KEY = 'crm_listing_draft_v1';
const _LISTING_DRAFT_FIELDS = [
  'add-tipe','add-transaksi','add-karakter','add-judul','add-kota','add-kecamatan',
  'add-harga','add-harga-permeter','add-deskripsi','add-caption',
  'add-nama-pemilik','add-gmaps-personal'
];

function _saveDraftListing() {
  if (_editListingId) return; // jangan simpan draft saat mode edit listing lama
  const draft = {};
  _LISTING_DRAFT_FIELDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) draft[id] = el.value;
  });
  try { localStorage.setItem(_LISTING_DRAFT_KEY, JSON.stringify(draft)); } catch(e) {}
}

function _restoreDraftListing() {
  try {
    const raw = localStorage.getItem(_LISTING_DRAFT_KEY);
    if (!raw) return false;
    const draft = JSON.parse(raw);
    let hasData = false;
    _LISTING_DRAFT_FIELDS.forEach(id => {
      const el = document.getElementById(id);
      if (el && draft[id]) { el.value = draft[id]; hasData = true; }
    });
    const hEl  = document.getElementById('add-harga');
    const pmEl = document.getElementById('add-harga-permeter');
    if (hEl  && hEl.value)  previewHargaFormat(hEl,  'add-harga-preview');
    if (pmEl && pmEl.value) previewHargaFormat(pmEl, 'add-harga-pm-preview');
    return hasData;
  } catch(e) { return false; }
}

function _clearDraftListing() {
  try { localStorage.removeItem(_LISTING_DRAFT_KEY); } catch(e) {}
}

function _clearListingForm() {
  _editListingId = null;
  ['add-tipe','add-transaksi','add-karakter','add-judul','add-kota','add-kecamatan',
   'add-harga','add-harga-permeter','add-deskripsi','add-caption',
   'add-nama-pemilik','add-gmaps-personal'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const chipsEl = document.getElementById('judul-seo-chips');
  if (chipsEl) chipsEl.innerHTML = '';
  ['add-harga-preview','add-harga-pm-preview'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = '';
  });
  ['lp-input-0','lp-input-1','lp-input-2'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  _listingPhotos = [null, null, null];
  renderListingPhotoSlots();
  const titleEl = document.getElementById('modal-listing-title');
  const btnEl   = document.getElementById('listing-submit-btn');
  if (titleEl) titleEl.textContent = 'Tambah Listing';
  if (btnEl)   btnEl.innerHTML = '<i class="fa-solid fa-check" style="margin-right:6px"></i>Simpan';
}

function resetListingModal() {
  _clearListingForm();
  _clearDraftListing();
  closeModal('modal-add-listing');
}

function openNewListing() {
  _clearListingForm();
  const restored = _restoreDraftListing();
  openModal('modal-add-listing');
  if (restored) showToast('Draft dipulihkan — lanjut input', 'info');
}

// Open Edit Listing — pre-fill form with existing data
function openEditListing(listingId) {
  const l = _allListings.find(x => x.ID === listingId);
  if (!l) { showToast('Data listing tidak ditemukan', 'error'); return; }

  _editListingId = listingId;

  // Update modal title & button
  const titleEl = document.getElementById('modal-listing-title');
  const btnEl   = document.getElementById('listing-submit-btn');
  if (titleEl) titleEl.textContent = 'Edit Listing';
  if (btnEl)   btnEl.innerHTML = '<i class="fa-solid fa-floppy-disk" style="margin-right:6px"></i>Update';

  // Pre-fill all fields
  setVal('add-tipe',       l.Tipe_Properti     || '');
  setVal('add-transaksi',  l.Status_Transaksi  || '');
  setVal('add-karakter',   l.Karakter_Properti || '');
  setVal('add-judul',      l.Judul             || '');
  setVal('add-kota',       l.Kota              || '');
  setVal('add-kecamatan',  l.Kecamatan         || '');
  setVal('add-harga',      l.Harga             || '');
  setVal('add-harga-permeter', l.Harga_Permeter || '');
  // Trigger preview
  const hEl = document.getElementById('add-harga');
  const pmEl = document.getElementById('add-harga-permeter');
  if (hEl)  previewHargaFormat(hEl, 'add-harga-preview');
  if (pmEl) previewHargaFormat(pmEl, 'add-harga-pm-preview');
  setVal('add-deskripsi',        l.Deskripsi            || '');
  setVal('add-caption',          l.Caption_Sosmed       || '');
  setVal('add-nama-pemilik',     l.Nama_Pemilik         || '');
  setVal('add-gmaps-personal',   l.Link_GMaps_Personal  || '');

  // Populate listing photo state from existing URLs
  _listingPhotos = [
    l.Foto_Utama_URL ? { _file: null, _preview: null, existingUrl: l.Foto_Utama_URL } : null,
    l.Foto_2_URL     ? { _file: null, _preview: null, existingUrl: l.Foto_2_URL }     : null,
    l.Foto_3_URL     ? { _file: null, _preview: null, existingUrl: l.Foto_3_URL }     : null,
  ];
  renderListingPhotoSlots();

  closeModal('modal-listing-detail');
  openModal('modal-add-listing');
}

function setVal(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val;
}

async function submitAddListing() {
  const tipe      = getVal('add-tipe');
  const transaksi = getVal('add-transaksi');
  const judul     = getVal('add-judul').trim();
  const kota      = getVal('add-kota').trim();
  // Strip non-digits — no rounding, exact value
  const harga     = getVal('add-harga').replace(/\D/g, '');
  const hargaPM   = getVal('add-harga-permeter').replace(/\D/g, '');

  if (!tipe || !transaksi || !judul || !kota || !harga) {
    showToast('Lengkapi field wajib (*)', 'error'); return;
  }

  const isEdit = !!_editListingId;

  const formData = new FormData();
  formData.append('Tipe_Properti',    tipe);
  formData.append('Status_Transaksi', transaksi);
  formData.append('Judul',            judul);
  formData.append('Kota',             kota);
  formData.append('Kecamatan',        getVal('add-kecamatan'));
  formData.append('Harga',            harga);
  formData.append('Deskripsi',           getVal('add-deskripsi'));
  formData.append('Caption_Sosmed',      getVal('add-caption'));
  formData.append('Karakter_Properti',   getVal('add-karakter').trim());
  formData.append('Nama_Pemilik',        getVal('add-nama-pemilik').trim());
  formData.append('Link_GMaps_Personal', getVal('add-gmaps-personal').trim());
  formData.append('Harga_Format',        formatRupiah(harga));
  if (hargaPM) {
    formData.append('Harga_Permeter', hargaPM);
    formData.append('Harga_Permeter_Format', formatRupiah(hargaPM));
  }
  if (!isEdit) formData.append('Status_Listing', 'Aktif');


  // Upload new photos to Cloudinary client-side, then append URLs as text fields
  const btnEl2 = document.getElementById('listing-submit-btn');
  if (btnEl2) btnEl2.textContent = 'Upload foto…';
  await _uploadListingPhotos();

  // Send final photo URLs as form fields (existing + newly uploaded)
  const fotoSlots = ['Foto_Utama_URL', 'Foto_2_URL', 'Foto_3_URL'];
  _listingPhotos.forEach((p, i) => {
    const url = p?._uploadedUrl || p?.existingUrl || '';
    if (url) formData.append(fotoSlots[i], url);
  });

  const btn = document.getElementById('listing-submit-btn');
  try {
    if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan…'; }

    let savedListingId = _editListingId;
    if (isEdit) {
      await API.put(`/listings/${_editListingId}`, formData, true);
      showToast('✅ Listing berhasil diupdate!', 'success');
    } else {
      const newListing = await API.post('/listings', formData, true);
      savedListingId = newListing?.data?.ID || newListing?.ID || '';
      showToast('✅ Listing berhasil ditambahkan!', 'success');
      // Jika dari konversi canvasing → mark converted
      if (_convertingCanvasingId) {
        const newId = newListing?.data?.ID || newListing?.ID || '';
        await API.patch(`/canvasing/${_convertingCanvasingId}`, { Status: 'Converted', Listing_ID: newId }).catch(() => {});
        _convertingCanvasingId = null;
        if (STATE.currentPage === 'canvasing') loadCanvasing();
      }
    }

    // Foto dari Camera Roll → tandai sudah di-assign ke listing ini
    if (savedListingId) {
      _listingPhotos.filter(p => p?._rollId).forEach(p => {
        API.patch(`/camera-roll/${p._rollId}`, { listing_id: savedListingId, listing_judul: judul }).catch(() => {});
      });
    }

    resetListingModal();
    closeModal('modal-add-listing');
    await loadDashboard();
    if (STATE.currentPage === 'listings') await loadListings();
  } catch (e) {
    showToast('Gagal: ' + e.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-check" style="margin-right:6px"></i>Simpan'; }
  }
}


// ── Properti Picker for Add Lead ─────────────────────────
let _propertiPickerTab    = 'listing';
let _listingPickerSubTab  = 'all'; // 'all' | 'mine'
let _pickerItems = [];
let _assetsPickerData = [];
let _pickerListings = []; // semua listing semua kantor (all=1), terpisah dari _allListings

async function openPropertiPicker() {
  // Auto-pilih tab sesuai Tipe Properti yang dipilih di form
  const tipeProp = document.getElementById('lead-tipe-prop')?.value || '';
  const initialTab = tipeProp === 'Aset' ? 'aset' : tipeProp === 'Primary' ? 'primary' : 'listing';
  _propertiPickerTab = initialTab;

  const overlay = document.getElementById('properti-picker-overlay');
  const modal   = document.getElementById('properti-picker-modal');
  overlay.classList.remove('hidden');
  modal.classList.remove('hidden');
  modal.style.display = 'flex';
  document.getElementById('properti-picker-search').value = '';
  _listingPickerSubTab = 'all';

  // Load data paralel kalau belum ada
  const loads = [];
  if (!_pickerListings.length) loads.push(
    API.get('/listings?all=1').then(r => { _pickerListings = r.data || []; }).catch(() => {})
  );
  if (!_projectsData.length) loads.push(
    API.get('/projects').then(r => { _projectsData = r.data || []; window._projectsData = _projectsData; }).catch(() => {})
  );
  if (!_assetsPickerData.length) loads.push(
    API.get('/assets').then(r => { _assetsPickerData = r.data || []; }).catch(() => {})
  );
  if (loads.length) await Promise.all(loads);

  setPropertiTab(initialTab);
}

function closePropertiPicker() {
  const overlay = document.getElementById('properti-picker-overlay');
  const modal   = document.getElementById('properti-picker-modal');
  overlay.classList.add('hidden');
  modal.classList.add('hidden');
  modal.style.display = 'none';
}

function setPropertiTab(tab) {
  _propertiPickerTab = tab;
  [
    { id: 'ptab-listing', key: 'listing' },
    { id: 'ptab-primary', key: 'primary' },
    { id: 'ptab-aset',    key: 'aset'    },
  ].forEach(({ id, key }) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    const active = tab === key;
    btn.style.background = active ? 'rgba(212,168,83,0.2)' : 'transparent';
    btn.style.color      = active ? '#D4A853'               : 'rgba(255,255,255,0.5)';
    btn.style.border     = active ? 'none'                  : '1px solid rgba(255,255,255,0.1)';
  });
  // Sub-tab row hanya muncul di tab Listing
  const subRow = document.getElementById('listing-subtab-row');
  if (subRow) subRow.style.display = tab === 'listing' ? 'flex' : 'none';
  filterPropertiPicker(document.getElementById('properti-picker-search')?.value || '');
}

function setListingSubTab(sub) {
  _listingPickerSubTab = sub;
  const allBtn  = document.getElementById('lsubtab-all');
  const mineBtn = document.getElementById('lsubtab-mine');
  if (allBtn) {
    allBtn.style.background = sub === 'all' ? 'rgba(212,168,83,0.18)' : 'transparent';
    allBtn.style.color      = sub === 'all' ? '#D4A853' : 'rgba(255,255,255,0.4)';
    allBtn.style.border     = sub === 'all' ? 'none' : '1px solid rgba(255,255,255,0.1)';
  }
  if (mineBtn) {
    mineBtn.style.background = sub === 'mine' ? 'rgba(212,168,83,0.18)' : 'transparent';
    mineBtn.style.color      = sub === 'mine' ? '#D4A853' : 'rgba(255,255,255,0.4)';
    mineBtn.style.border     = sub === 'mine' ? 'none' : '1px solid rgba(255,255,255,0.1)';
  }
  filterPropertiPicker(document.getElementById('properti-picker-search')?.value || '');
}

function filterPropertiPicker(q) {
  const list = document.getElementById('properti-picker-list');
  if (!list) return;
  const query = q.toLowerCase();

  let items = [];
  if (_propertiPickerTab === 'listing') {
    let src = (_pickerListings || []).filter(l => l.Status_Listing === 'Aktif');
    // Sub-tab: Listing Saya
    if (_listingPickerSubTab === 'mine') {
      src = src.filter(l => l.Agen_ID === STATE.user?.id);
    }
    items = src
      .filter(l => !query ||
        (l.Judul||'').toLowerCase().includes(query) ||
        (l.Kota||'').toLowerCase().includes(query) ||
        (l.Kecamatan||'').toLowerCase().includes(query) ||
        (l.Kode_Listing||'').toLowerCase().includes(query))
      .map(l => ({
        label: l.Judul || '—',
        sub:   `${l.Kode_Listing||''} · ${l.Kecamatan||''}, ${l.Kota||''} · ${l.Harga_Format||formatRupiah(l.Harga)}`,
        value: `${l.Judul} (${l.Kode_Listing||l.ID})`,
        foto:  l.Foto_Utama_URL || '',
        id:    l.ID,
        tipe:  'listing',
        nama:  l.Judul || '',
      }));

  } else if (_propertiPickerTab === 'primary') {
    items = (_projectsData || [])
      .filter(p => !query ||
        (p.Nama_Proyek||'').toLowerCase().includes(query) ||
        (p.Nama_Developer||'').toLowerCase().includes(query) ||
        (p.Kota||'').toLowerCase().includes(query) ||
        (p.Kecamatan||'').toLowerCase().includes(query) ||
        (p.Tipe_Properti||'').toLowerCase().includes(query) ||
        (p.Kode_Proyek||'').toLowerCase().includes(query))
      .map(p => ({
        label: p.Nama_Proyek || p.Nama_Developer || '—',
        sub:   `${p.Kode_Proyek||''} · ${p.Kecamatan||''}, ${p.Kota||''} · ${p.Harga_Format||'On Request'}`,
        value: `${p.Nama_Proyek} (${p.Kode_Proyek||'Primary'})`,
        foto:  p.Foto_1_URL || '',
        id:    p.ID,
        tipe:  'project',
        nama:  p.Nama_Proyek || '',
      }));

  } else {
    items = (_assetsPickerData || [])
      .filter(a => !query ||
        (a.Kode_Asset||'').toLowerCase().includes(query) ||
        (a.Nama_Debitur||'').toLowerCase().includes(query) ||
        (a.Bank_Kreditur||'').toLowerCase().includes(query) ||
        (a.Kota||'').toLowerCase().includes(query) ||
        (a.Label_Asset||'').toLowerCase().includes(query) ||
        (a.Nama_Asset||'').toLowerCase().includes(query))
      .map(a => ({
        label: `${a.Kode_Asset} — ${a.Nama_Debitur || a.Bank_Kreditur || '—'}`,
        sub:   `${a.Label_Asset||a.Tipe_Properti||''} · ${a.Kota||''} · ${a.Harga_Limit_Format||''}`,
        value: `${a.Nama_Debitur || a.Bank_Kreditur} – ${a.Kota} (${a.Kode_Asset})`,
        foto:  a.Foto_1_URL || '',
        id:    a.ID,
        tipe:  'aset',
        nama:  a.Nama_Debitur || a.Bank_Kreditur || a.Kode_Asset || '',
      }));
  }

  if (!items.length) {
    list.innerHTML = '<div style="text-align:center;padding:24px;color:rgba(255,255,255,0.3);font-size:12px">Tidak ada properti ditemukan</div>';
    return;
  }

  list.innerHTML = items.map((item, idx) => {
    const thumb = item.foto
      ? `<div style="width:52px;height:52px;border-radius:8px;overflow:hidden;flex-shrink:0;background:#0D1526">
           <img src="${escapeHtml(item.foto)}" style="width:100%;height:100%;object-fit:cover" loading="lazy" onerror="this.style.display='none'"/>
         </div>`
      : `<div style="width:52px;height:52px;border-radius:8px;background:#0D1526;display:flex;align-items:center;justify-content:center;flex-shrink:0">
           <i class="fa-solid fa-building" style="color:rgba(255,255,255,0.12);font-size:16px"></i>
         </div>`;
    return `
    <div data-picker-idx="${idx}"
      style="background:#1C2D52;border-radius:10px;padding:10px;cursor:pointer;border:1px solid transparent;display:flex;align-items:center;gap:10px"
      onmouseenter="this.style.borderColor='rgba(212,168,83,0.3)'" onmouseleave="this.style.borderColor='transparent'">
      ${thumb}
      <div style="flex:1;min-width:0">
        <div style="font-size:13px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(item.label)}</div>
        <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(item.sub)}</div>
      </div>
    </div>`;
  }).join('');

  _pickerItems = items;
  list.querySelectorAll('[data-picker-idx]').forEach(el => {
    el.addEventListener('click', () => {
      const item = _pickerItems[parseInt(el.dataset.pickerIdx)];
      selectProperti(item.value, item.id, item.tipe, item.nama);
    });
  });
}

function selectProperti(value, id, tipe, nama) {
  const input = document.getElementById('lead-minat');
  if (input) input.value = value;
  const idInput   = document.getElementById('lead-minat-id');
  const tipeInput = document.getElementById('lead-minat-tipe');
  const namaInput = document.getElementById('lead-minat-nama');
  if (idInput)   idInput.value   = id   || '';
  if (tipeInput) tipeInput.value = tipe || '';
  if (namaInput) namaInput.value = nama || '';
  closePropertiPicker();
}
// ─────────────────────────────────────────────────────────

function toggleLeadKeterangan(sumber) {
  const input = document.getElementById('lead-keterangan');
  if (!input) return;
  const aktif = ['Portal Prop', 'Offline'].includes(sumber);
  input.disabled = !aktif;
  input.style.opacity = aktif ? '1' : '0.4';
  input.style.cursor = aktif ? 'text' : 'not-allowed';
  if (!aktif) input.value = '';
}

async function submitAddLead() {
  const nama = getVal('lead-nama').trim();
  const wa   = getVal('lead-wa').trim();
  if (!nama || !wa) { showToast('Nama dan nomor WA wajib diisi', 'error'); return; }

  let noWa = wa.replace(/\D/g,'');
  if (noWa.startsWith('0')) noWa = '62' + noWa.slice(1);

  const isBuyerReq = document.getElementById('lead-buyer-request')?.checked || false;

  const payload = {
    Nama:                  nama,
    No_WA:                 noWa,
    Sumber:                getVal('lead-sumber') || 'Direct',
    Keterangan:            getVal('lead-keterangan') || 'False',
    Score:                 getVal('lead-score') || 'Warm',
    Tipe_Properti:         getVal('lead-tipe-prop') || 'Secondary',
    Jenis:                 getVal('lead-jenis') || 'Beli',
    Properti_Diminati:     getVal('lead-minat'),
    Budget_Min:            getVal('lead-budget-min') || '',
    Budget_Max:            getVal('lead-budget-max') || '',
    Catatan:               getVal('lead-notes') || '',
    Status_Lead:           'Baru',
    Is_Buyer_Request:      isBuyerReq ? 'TRUE' : 'FALSE',
    _Properti_ID:          document.getElementById('lead-minat-id')?.value  || '',
    _Properti_Tipe_Konten: document.getElementById('lead-minat-tipe')?.value || '',
    _Properti_Nama:        document.getElementById('lead-minat-nama')?.value || '',
  };

  try {
    await API.post('/leads', payload);
    showToast('✅ Lead berhasil ditambahkan!', 'success');
    // Reset hidden picker fields
    ['lead-minat-id','lead-minat-tipe','lead-minat-nama'].forEach(id => {
      const el = document.getElementById(id); if (el) el.value = '';
    });
    closeModal('modal-add-lead');
    await loadDashboard();
    if (STATE.currentPage === 'leads') await loadLeads();
  } catch (e) { showToast('Gagal: ' + e.message, 'error'); }
}

async function submitAddTask() {
  const scheduled = getVal('task-scheduled');
  if (!scheduled) { showToast('Tanggal & waktu wajib diisi', 'error'); return; }

  const payload = {
    Tipe:           getVal('task-tipe'),
    Prioritas:      getVal('task-prioritas') || 'Sedang',
    Lead_Nama:      getVal('task-lead-nama'),
    Scheduled_At:   new Date(scheduled).toISOString(),
    Duration_Menit: getVal('task-durasi') || 60,
    Lokasi:         getVal('task-lokasi'),
    Catatan_Pre:    getVal('task-catatan'),
  };

  try {
    await API.post('/tasks', payload);
    showToast('✅ Jadwal berhasil dibuat!', 'success');
    closeModal('modal-add-task');
    await loadDashboard();
    if (STATE.currentPage === 'tasks') await loadTasks();
  } catch (e) { showToast('Gagal: ' + e.message, 'error'); }
}

// ─────────────────────────────────────────────────────────
// NAVIGATION (override)
// ─────────────────────────────────────────────────────────
async function navigateTo(page) {
  // Push history so Android back button returns to dashboard instead of closing PWA
  if (!_poppingNavBack) {
    if (page === 'dashboard') {
      history.replaceState({ navPage: 'dashboard' }, '', '/');
    } else {
      history.pushState({ navPage: page }, '', '#' + page);
    }
  }

  document.querySelectorAll('.page').forEach(p => { p.style.display='none'; });
  const target = document.getElementById(`page-${page}`);
  if (target) { target.style.display = 'block'; target.scrollTop = 0; window.scrollTo(0,0); document.querySelector('main')?.scrollTo(0,0); }

  document.querySelectorAll('.nav-btn').forEach(b => {
    b.className = b.id === `nav-${page}` ? 'nav-btn active' : 'nav-btn';
  });

  const titles = { dashboard:'Dashboard', listings:'Listing Properti', leads:'Manajemen Leads', tasks:'Aktivitas', member:'Member Kantor', primary:'Primary', calculator:'Kalkulator Properti', komisi:'Request Komisi', 'asset-komersial':'Komersial Luar Jatim', training:'Materi Training', 'elite-partnership':'ELITE Partnership', 'elite-partner':'ELITE Partner Mgmt', 'elite-trx':'ELITE Transaksi', 'email-targets':'Email Target Manager', 'sosmed-caption':'Caption Sosmed' };
  setEl('page-title', titles[page] || page);
  STATE.currentPage = page;

  // Close notif panel
  const np = document.getElementById('notif-panel');
  if (np) np.style.display = 'none';

  if (page === 'calculator') { if (typeof initCalcPage === 'function') initCalcPage(); return; }
  if (page === 'dashboard') await loadDashboard();
  // Reset lead filter saat keluar dari leads
  if (page !== 'leads' && _leadFilter === 'mine') {
    _leadFilter = 'all';
  }
  if (page === 'listings')  await loadListings();
  if (page === 'leads') {
    // Tampilkan tab Leads Saya untuk principal & superadmin
    const mineTab = document.getElementById('leads-tab-mine');
    if (mineTab) {
      const showMine = ['principal','superadmin','business_manager'].includes(STATE.user?.role);
      if (showMine) {
        mineTab.style.removeProperty('display');
      } else {
        mineTab.style.display = 'none';
      }
    }
    await loadLeads();
  }
  if (page === 'tasks') {
    // Init date dan main tab
    if (!_aktCurrentDate) _aktCurrentDate = new Date().toISOString().slice(0, 10);
    const akTanggalEl = document.getElementById('ak-tanggal');
    if (akTanggalEl && !akTanggalEl.value) akTanggalEl.value = _aktCurrentDate;
    setMainAktivitasTab(_aktMainTab || 'jadwal');
    await loadTasks();
  }
  if (page === 'team')      await loadTeamPage();
  if (page === 'primary')   await loadPrimaryPage();
  if (page === 'asset')     await loadAssetPage();
  if (page === 'asset-komersial') await loadKomersialPage();
  if (page === 'member')    await loadMemberPage();
  if (page === 'legal')       await loadLegalDocs();
  if (page === 'rental')      await loadRentals();
  if (page === 'pipeline')    await loadPipeline();
  if (page === 'whatsapp')    await loadWaLeadsSelect();
  if (page === 'wa-contacts') await loadWAContacts();
  if (page === 'komisi')      await loadKomisiPage();
  if (page === 'training')    await loadTrainingPage();
  if (page === 'elite-partnership') await loadElitePartnershipPage();
  if (page === 'elite-partner')     await loadElitePartnerPage();
  if (page === 'elite-trx')         await loadEliteTrxPage();
  if (page === 'email-targets')     await loadEmailTargets();
  if (page === 'sosmed-caption')    await loadSosmedCaptionPage();
}

// ─────────────────────────────────────────────────────────
// PHOTO VIEWER — lightbox dengan swipe & download
// ─────────────────────────────────────────────────────────
let _photoViewerPhotos = [];
let _photoViewerIdx   = 0;

function openPhotoViewer(foto1, foto2, foto3, startIdx = 0) {
  _photoViewerPhotos = [foto1, foto2, foto3].filter(Boolean);
  _photoViewerIdx   = startIdx;

  // Buat overlay kalau belum ada
  let overlay = document.getElementById('photo-viewer-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'photo-viewer-overlay';
    overlay.style.cssText = `
      position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.95);
      display:flex;flex-direction:column;align-items:center;justify-content:center;
    `;
    overlay.innerHTML = `
      <div style="position:absolute;top:16px;right:16px;display:flex;gap:10px;z-index:2">
        <button id="pv-download" onclick="downloadCurrentPhoto()"
          style="width:40px;height:40px;border-radius:50%;background:rgba(212,168,83,0.2);border:1px solid rgba(212,168,83,0.4);color:#D4A853;cursor:pointer;display:flex;align-items:center;justify-content:center">
          <i class="fa-solid fa-download" style="font-size:14px"></i>
        </button>
        <button onclick="closePhotoViewer()"
          style="width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,0.1);border:none;color:white;cursor:pointer;display:flex;align-items:center;justify-content:center">
          <i class="fa-solid fa-xmark" style="font-size:16px"></i>
        </button>
      </div>
      <button id="pv-prev" onclick="photoViewerNav(-1)"
        style="position:absolute;left:16px;top:50%;transform:translateY(-50%);width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,0.1);border:none;color:white;cursor:pointer;display:flex;align-items:center;justify-content:center">
        <i class="fa-solid fa-chevron-left"></i>
      </button>
      <img id="pv-img" src="" style="max-width:92vw;max-height:80vh;object-fit:contain;border-radius:8px"/>
      <div id="pv-counter" style="margin-top:14px;font-size:12px;color:rgba(255,255,255,0.5)"></div>
      <button id="pv-next" onclick="photoViewerNav(1)"
        style="position:absolute;right:16px;top:50%;transform:translateY(-50%);width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,0.1);border:none;color:white;cursor:pointer;display:flex;align-items:center;justify-content:center">
        <i class="fa-solid fa-chevron-right"></i>
      </button>
    `;
    // Tap overlay tutup (bukan pada tombol)
    overlay.addEventListener('click', e => { if (e.target === overlay) closePhotoViewer(); });
    document.body.appendChild(overlay);
  }

  overlay.style.display = 'flex';
  _renderPhotoViewer();
}

function _renderPhotoViewer() {
  const img     = document.getElementById('pv-img');
  const counter = document.getElementById('pv-counter');
  const prev    = document.getElementById('pv-prev');
  const next    = document.getElementById('pv-next');
  if (!img) return;

  img.src = _photoViewerPhotos[_photoViewerIdx] || '';
  if (counter) counter.textContent = _photoViewerPhotos.length > 1
    ? `${_photoViewerIdx + 1} / ${_photoViewerPhotos.length}`
    : '';
  if (prev) prev.style.display = _photoViewerPhotos.length > 1 ? 'flex' : 'none';
  if (next) next.style.display = _photoViewerPhotos.length > 1 ? 'flex' : 'none';
}

function photoViewerNav(dir) {
  const n = _photoViewerPhotos.length;
  _photoViewerIdx = (_photoViewerIdx + dir + n) % n;
  _renderPhotoViewer();
}

function closePhotoViewer() {
  const overlay = document.getElementById('photo-viewer-overlay');
  if (overlay) overlay.style.display = 'none';
}

async function downloadCurrentPhoto() {
  const url = _photoViewerPhotos[_photoViewerIdx];
  if (!url) return;
  try {
    showToast('⬇️ Mengunduh foto…', 'info');
    const res  = await fetch(url);
    const blob = await res.blob();
    const ext  = blob.type.includes('png') ? 'png' : 'jpg';
    const a    = document.createElement('a');
    a.href     = URL.createObjectURL(blob);
    a.download = `mansion-listing-foto-${Date.now()}.${ext}`;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
    showToast('✅ Foto berhasil diunduh!', 'success');
  } catch (_) {
    // Fallback: buka di tab baru
    window.open(url, '_blank');
  }
}

// ─────────────────────────────────────────────────────────
// PAGE MEMBER — daftar kantor & agen
// ─────────────────────────────────────────────────────────
let _officesData = [];

async function loadMemberPage() {
  const container = document.getElementById('member-container');
  if (!container) return;
  container.innerHTML = `<div style="text-align:center;padding:40px;color:rgba(255,255,255,0.3);font-size:13px"><i class="fa-solid fa-spinner fa-spin"></i> Memuat...</div>`;

  const exportAgentsBtn = document.getElementById('btn-export-agents');
  if (exportAgentsBtn) {
    const r = STATE.user?.role;
    exportAgentsBtn.style.display = ['superadmin', 'principal', 'kantor', 'admin'].includes(r) ? 'inline-flex' : 'none';
  }
  const exportPaymentBtn = document.getElementById('btn-export-payment');
  if (exportPaymentBtn) {
    exportPaymentBtn.style.display = 'inline-flex';
  }

  try {
    const res  = await API.get('/agents/offices');
    _officesData = res.data || [];

    // Sembunyikan Kantor Pusat (nama_kantor = "0" atau kosong) untuk agen/koordinator/BM
    const role = STATE.user?.role;
    const hideKantorPusat = ['agen', 'koordinator', 'business_manager'].includes(role);
    const isAdminGroup = (nama) => {
      const s = (nama || '').trim();
      const raw = s.replace(/^MANSION\s*:\s*/i, '').trim().toLowerCase();
      return !raw || raw === '0' || raw === 'kantor pusat' || raw === 'administrator' || s === '0';
    };
    const filtered = hideKantorPusat
      ? _officesData.filter(o => !isAdminGroup(o.nama_kantor))
      : _officesData;

    renderOffices(filtered);
  } catch(e) {
    container.innerHTML = `<div style="text-align:center;padding:40px;color:rgba(239,68,68,0.7);font-size:13px">Gagal memuat data kantor</div>`;
  }
  setTimeout(() => {
    document.querySelector('main')?.scrollTo(0, 0);
  }, 50);
}

function renderOffices(offices) {
  const container = document.getElementById('member-container');
  if (!container) return;
  if (!offices.length) {
    container.innerHTML = `<div style="text-align:center;padding:40px;color:rgba(255,255,255,0.3);font-size:13px">Belum ada data kantor</div>`;
    return;
  }
  container.innerHTML = offices.map(office => officeCard(office)).join('');
}

function officeCard(office) {
  const namaBesar = office.nama_kantor.replace(/^MANSION\s*:\s*/i,'').trim() || 'Administrator';
  const totalMember = office.members.length;
  const aktif = office.members.filter(m => m.status === 'Aktif').length;

  const memberAvatars = office.members.slice(0,5).map(m => {
    const initial = (m.nama||'?').charAt(0).toUpperCase();
    const foto = m.foto_url ? `<img src="${escapeHtml(m.foto_url)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%"/>` : `<span style="font-weight:700;color:#D4A853;font-size:11px">${initial}</span>`;
    return `<div style="width:30px;height:30px;border-radius:50%;background:#1C2D52;border:2px solid #0D1526;display:flex;align-items:center;justify-content:center;overflow:hidden;margin-left:-8px">${foto}</div>`;
  }).join('');
  const extraCount = totalMember > 5 ? `<div style="width:30px;height:30px;border-radius:50%;background:#131F38;border:2px solid #0D1526;display:flex;align-items:center;justify-content:center;margin-left:-8px;font-size:9px;color:rgba(255,255,255,0.4);font-weight:600">+${totalMember-5}</div>` : '';

  return `
    <div style="background:#131F38;border:1px solid rgba(255,255,255,0.07);border-radius:16px;overflow:hidden">
      <!-- Vcard header -->
      <div style="background:linear-gradient(135deg,#0D1A35,#131F38);padding:18px 18px 14px;border-bottom:1px solid rgba(255,255,255,0.05)">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px">
          <div>
            <div style="font-size:9px;font-weight:700;letter-spacing:2.5px;color:#D4A853;margin-bottom:4px">MANSION</div>
            <div style="font-size:17px;font-weight:700;color:#fff;font-family:'DM Serif Display',serif">${escapeHtml(namaBesar)}</div>
          </div>
          <div style="text-align:right;flex-shrink:0">
            <div style="font-size:18px;font-weight:800;color:#D4A853">${totalMember}</div>
            <div style="font-size:9px;color:rgba(255,255,255,0.35);letter-spacing:1px">MEMBER</div>
          </div>
        </div>
        <!-- Avatar stack -->
        <div style="display:flex;align-items:center;margin-top:14px">
          <div style="display:flex;margin-left:8px">${memberAvatars}${extraCount}</div>
          <div style="margin-left:12px;font-size:11px;color:rgba(255,255,255,0.4)">${aktif} aktif</div>
        </div>
      </div>
      <!-- Expand toggle -->
      <button onclick="toggleOfficeMembers(this)" data-office="${escapeHtml(office.nama_kantor)}"
        style="width:100%;padding:11px 18px;background:transparent;border:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;color:rgba(255,255,255,0.45);font-size:12px">
        <span>Lihat anggota</span>
        <i class="fa-solid fa-chevron-down" style="font-size:11px;transition:transform 0.2s"></i>
      </button>
      <!-- Member list (hidden by default) -->
      <div class="office-member-list" style="display:none;padding:0 12px 12px;display:flex;flex-direction:column;gap:8px;display:none">
        ${office.members.map(m => memberRow(m)).join('')}
      </div>
    </div>`;
}

function memberRow(m) {
  const roleLabel = { agen:'Agen', admin:'Admin', kantor:'Kantor', business_manager:'BM', principal:'Principal', superadmin:'Super Admin' }[m.role] || m.role;
  const statusColor = m.status === 'Aktif' ? '#4ade80' : m.status === 'Cuti' ? '#facc15' : '#6b7280';
  const initial = (m.nama||'?').charAt(0).toUpperCase();
  const foto = m.foto_url
    ? `<img src="${escapeHtml(m.foto_url)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%"/>`
    : `<span style="font-weight:700;color:#D4A853;font-size:14px">${initial}</span>`;
  const waBtn = m.no_wa ? `<button onclick="openWA('${escapeHtml(m.no_wa)}')" style="padding:6px 12px;border-radius:8px;background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.2);color:#4ade80;font-size:11px;cursor:pointer"><i class="fa-brands fa-whatsapp" style="margin-right:4px"></i>WA</button>` : '';
  return `
    <div style="display:flex;align-items:center;gap:12px;padding:10px 6px;border-top:1px solid rgba(255,255,255,0.04)">
      <div style="width:40px;height:40px;border-radius:50%;background:#1C2D52;border:2px solid rgba(212,168,83,0.2);flex-shrink:0;display:flex;align-items:center;justify-content:center;overflow:hidden">${foto}</div>
      <div style="flex:1;min-width:0">
        <div style="display:flex;align-items:center;gap:5px">
          <span style="font-size:13px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(m.nama||'—')}${m.nomer_lsp ? ', CRA' : ''}</span>
          ${m.nomer_lsp ? `<span title="CRA Verified" style="display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:50%;background:#2563EB;flex-shrink:0"><i class="fa-solid fa-check" style="color:#fff;font-size:7px"></i></span>` : ''}
          ${m.status_elite === 'ELITE' ? `<span style="font-size:9px;font-weight:700;color:#D4A853;background:rgba(212,168,83,0.15);border:1px solid rgba(212,168,83,0.3);padding:1px 6px;border-radius:20px;flex-shrink:0">ELITE</span>` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:6px;margin-top:2px">
          <span style="font-size:10px;color:rgba(255,255,255,0.35)">${roleLabel}</span>
          <span style="font-size:8px;color:${statusColor}">● ${escapeHtml(m.status||'')}</span>
        </div>
        ${m.no_wa ? `<div style="font-size:10px;color:rgba(212,168,83,0.7);margin-top:3px">+${m.no_wa.replace(/[^0-9]/g,'')}</div>` : ''}
      </div>
      <div style="display:flex;gap:6px;align-items:center;flex-shrink:0">
        <div style="text-align:right;margin-right:4px">
          <div style="font-size:11px;font-weight:700;color:#D4A853">${m.listing_count||0}</div>
          <div style="font-size:9px;color:rgba(255,255,255,0.3)">listing</div>
        </div>
        ${waBtn}
      </div>
    </div>`;
}

async function loadDashboardEliteWidget() {
  const widget  = document.getElementById('dash-elite-widget');
  const content = document.getElementById('dash-elite-content');
  const linkBtn = document.getElementById('dash-elite-link-btn');
  if (!widget || !content || !linkBtn) return;

  const role = STATE.user?.role;
  const MANAGE_ROLES = ['superadmin', 'principal', 'kantor', 'admin'];

  try {
    if (MANAGE_ROLES.includes(role)) {
      const res = await API.get('/elite/agents');
      const programs = res.data || [];
      const aktif = programs.filter(p => p.Status === 'Aktif').length;
      const draft  = programs.filter(p => p.Status === 'Draft').length;
      if (!aktif && !draft) { widget.style.display = 'none'; return; }

      linkBtn.textContent = 'Kelola →';
      linkBtn.onclick = () => navigateTo('elite-partner');
      content.innerHTML = `
        <div style="display:flex;gap:14px;align-items:center">
          <div style="text-align:center;padding:8px 16px;background:rgba(212,168,83,0.1);border-radius:12px;border:1px solid rgba(212,168,83,0.2)">
            <div style="font-size:22px;font-weight:800;color:#D4A853">${aktif}</div>
            <div style="font-size:10px;color:rgba(255,255,255,0.4);margin-top:2px">ELITE Aktif</div>
          </div>
          ${draft ? `<div style="text-align:center;padding:8px 16px;background:rgba(251,191,36,0.08);border-radius:12px;border:1px solid rgba(251,191,36,0.2)">
            <div style="font-size:22px;font-weight:800;color:#fbbf24">${draft}</div>
            <div style="font-size:10px;color:rgba(255,255,255,0.4);margin-top:2px">Draft</div>
          </div>` : ''}
          <div style="flex:1;font-size:11px;color:rgba(255,255,255,0.4);line-height:1.5">Klik Kelola untuk melihat detail kinerja dan perpanjangan program</div>
        </div>`;
      widget.style.display = 'block';

    } else if (role === 'agen') {
      const res = await API.get(`/elite/agent/${STATE.user.id}`);
      const program = res.data;
      if (!program || !['Aktif', 'Draft'].includes(program.Status)) { widget.style.display = 'none'; return; }

      const isAktif = program.Status === 'Aktif';
      linkBtn.textContent = isAktif ? 'Transaksi →' : 'Detail →';
      linkBtn.onclick = () => navigateTo(isAktif ? 'elite-trx' : 'elite-partnership');

      const statusColor = isAktif ? '#D4A853' : '#fbbf24';
      const sisaHari = program.Tanggal_Berakhir
        ? Math.max(0, Math.floor((new Date(program.Tanggal_Berakhir) - new Date()) / 86400000))
        : null;

      content.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
          <div>
            <span style="display:inline-block;font-size:11px;font-weight:700;color:${statusColor};background:${statusColor}22;border:1px solid ${statusColor}44;padding:3px 10px;border-radius:20px">${isAktif ? '★ ELITE Aktif' : '⏳ Menunggu Aktivasi'}</span>
            ${isAktif && sisaHari !== null ? `<div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:6px">Berakhir ${program.Tanggal_Berakhir} · ${sisaHari} hari lagi</div>` : ''}
          </div>
          ${isAktif ? `<div style="text-align:right;flex-shrink:0"><div style="font-size:18px;font-weight:800;color:#D4A853">70%</div><div style="font-size:10px;color:rgba(255,255,255,0.3)">split komisi</div></div>` : ''}
        </div>`;
      widget.style.display = 'block';
    }
  } catch { widget.style.display = 'none'; }
}

function toggleOfficeMembers(btn) {
  const list = btn.nextElementSibling;
  const icon = btn.querySelector('i');
  const isOpen = list.style.display !== 'none';
  list.style.display = isOpen ? 'none' : 'flex';
  list.style.flexDirection = 'column';
  icon.style.transform = isOpen ? '' : 'rotate(180deg)';
  btn.querySelector('span').textContent = isOpen ? 'Lihat anggota' : 'Sembunyikan';
}

function filterMemberPage(q) {
  const role = STATE.user?.role;
  const hideKantorPusat = ['agen', 'koordinator', 'business_manager'].includes(role);

  // Base data — sudah difilter tanpa Kantor Pusat kalau perlu
  const isAdminGroup = (nama) => {
    const s = (nama || '').trim();
    const raw = s.replace(/^MANSION\s*:\s*/i, '').trim().toLowerCase();
    return !raw || raw === '0' || raw === 'kantor pusat' || raw === 'administrator' || s === '0';
  };
  const base = hideKantorPusat
    ? _officesData.filter(o => !isAdminGroup(o.nama_kantor))
    : _officesData;

  if (!q.trim()) { renderOffices(base); return; }
  const kw = q.toLowerCase();
  const filtered = base.map(o => ({
    ...o,
    members: o.members.filter(m =>
      m.nama.toLowerCase().includes(kw) ||
      o.nama_kantor.toLowerCase().includes(kw)
    )
  })).filter(o => o.members.length > 0 || o.nama_kantor.toLowerCase().includes(kw));
  renderOffices(filtered);
}

// ─────────────────────────────────────────────────────────
// SHOW APP (override)
// ─────────────────────────────────────────────────────────
async function showApp() {
  document.getElementById('login-screen').classList.add('hidden');
  const appEl = document.getElementById('app');
  appEl.classList.remove('hidden');
  appEl.style.display = 'flex';
  const bnav = document.getElementById('bottom-nav');
  if (bnav) bnav.style.display = 'block';

  const { nama, role } = STATE.user;
  _profileData.nama = _profileData.nama || nama;
  loadProfileFromStorage();

  const initial = (nama||'A').charAt(0).toUpperCase();
  setEl('sidebar-name', _profileData.nama || nama || 'Agent');
  setEl('sidebar-role', role || 'agen');
  setEl('topnav-avatar', initial);
  setEl('hero-name', (_profileData.nama || nama || 'Agen').split(' ')[0]);

  applyProfileToUI();

  // Pre-load CRA names set (tidak blok UI)
  _loadCraNames();

  // Fetch data terbaru dari /agents/me (tidak blok UI)
  API.get('/agents/me').then(function(res) {
    if (!res.data) return;
    // Sync foto_url
    var fotoUrl = res.data.Foto_URL || res.data.foto_url || '';
    if (fotoUrl && typeof _profileData !== 'undefined') {
      _profileData.photoUrl = fotoUrl;
      if (typeof saveProfileToStorage === 'function') saveProfileToStorage();
      applyProfileToUI();
    }
    // Sync nama_kantor ke STATE.user agar share WA pakai data terbaru
    if (STATE.user) {
      const kantor = res.data.Nama_Kantor || res.data.nama_kantor || '';
      if (kantor) {
        STATE.user.nama_kantor = kantor;
        localStorage.setItem('crm_user', JSON.stringify(STATE.user));
      }
    }
  }).catch(function() {});

  requestNotifPermission();
  await loadFavourites();
  loadCloudinaryConfig().then(() => {});
  checkAdminMenu();
  if (typeof initPADashboard === 'function') initPADashboard();
  setTimeout(() => navigateTo('dashboard'), 100);
  // Tampilkan laporan card untuk principal/superadmin
  const laporanCard = document.getElementById('laporan-summary-card');
  if (laporanCard && ['principal','superadmin'].includes(STATE.user?.role)) {
    laporanCard.style.display = 'block';
  }
  // Polling notifikasi setiap 60 detik
  STATE._notifInterval = setInterval(() => { if (STATE.token) API.get('/notifications/unread-count').then(r => updateNotifBadge(r.count||0)).catch(()=>{}); }, 60000);
}

// ─────────────────────────────────────────────────────────
// QUICK ADD / SIDEBAR / MODAL HELPERS
// ─────────────────────────────────────────────────────────
function openQuickAdd() {
  document.getElementById('quick-add-overlay').classList.remove('hidden');
  const sheet = document.getElementById('quick-add-sheet');
  if (sheet) setTimeout(() => { sheet.classList.remove('drawer-closed'); sheet.classList.add('drawer-open'); }, 10);
}

function closeQuickAdd() {
  document.getElementById('quick-add-overlay').classList.add('hidden');
  const sheet = document.getElementById('quick-add-sheet');
  if (sheet) { sheet.classList.remove('drawer-open'); sheet.classList.add('drawer-closed'); }
}

function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const ov = document.getElementById('sidebar-overlay');
  if (!sb) return;
  const isOpen = sb.classList.contains('drawer-open');
  sb.classList.toggle('drawer-open', !isOpen);
  sb.classList.toggle('drawer-closed', isOpen);
  ov.classList.toggle('hidden', isOpen);
}

function closeSidebar() {
  const sb = document.getElementById('sidebar');
  const ov = document.getElementById('sidebar-overlay');
  sb?.classList.remove('drawer-open'); sb?.classList.add('drawer-closed');
  ov?.classList.add('hidden');
}

let _lastModalOpenTime = 0;
let _modalStack        = [];   // stack id modal yang sedang terbuka
let _poppingFromBack   = false; // flag: sedang merespons popstate
let _poppingNavBack    = false; // flag: sedang navigasi balik ke dashboard

function openModal(id, displayType) {
  const el = document.getElementById(id); if (!el) return;
  _lastModalOpenTime = Date.now();
  el.style.display = displayType || el.dataset.modalDisplay || 'block';
  el.classList.add('open');
  el.scrollTop = 0;
  _modalStack.push(id);
  history.pushState({ modal: id }, '');
  // Set default date for aktivitas modal
  if (id === 'modal-add-aktivitas') {
    const tanggalEl = document.getElementById('ak-tanggal');
    if (tanggalEl) tanggalEl.value = _aktCurrentDate || new Date().toISOString().slice(0, 10);
  }
}

function closeModal(id) {
  const el = document.getElementById(id); if (!el) return;
  el.style.display = 'none'; el.classList.remove('open');
  const idx = _modalStack.lastIndexOf(id);
  if (idx !== -1) {
    _modalStack.splice(idx, 1);
    // Guard: hanya panggil history.back() jika current state adalah entry yang kita push.
    // Tanpa guard ini, di Chrome Windows PWA history.back() bisa keluar scope PWA → force close.
    if (!_poppingFromBack && history.state?.modal) {
      _poppingFromBack = true;
      history.back();
      setTimeout(() => { _poppingFromBack = false; }, 200);
    }
  }
}

// Android back button → tutup modal teratas ATAU kembali ke dashboard
window.addEventListener('popstate', () => {
  if (_poppingFromBack) {
    _poppingFromBack = false;
    return;
  }
  if (_modalStack.length > 0) {
    const topId = _modalStack[_modalStack.length - 1];
    _poppingFromBack = true;
    closeModal(topId);
    _poppingFromBack = false;
    return;
  }
  // Tidak ada modal terbuka: kembali ke dashboard alih-alih tutup app
  const curPage = STATE.currentPage;
  if (curPage && curPage !== 'dashboard') {
    _poppingNavBack = true;
    navigateTo('dashboard').finally(() => { _poppingNavBack = false; });
  }
});

// Close modal on overlay click — guard 350ms agar ghost-tap tidak langsung menutup modal
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-overlay') && Date.now() - _lastModalOpenTime > 350) {
    closeModal(e.target.id);
  }
});

// ─────────────────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────────────────
function showToast(message, type = 'info') {
  const toast  = document.getElementById('toast');
  const msgEl  = document.getElementById('toast-msg');
  const iconEl = document.getElementById('toast-icon');
  if (!toast || !msgEl) return;

  msgEl.textContent = message;
  const cfg = {
    success: { bg:'#0D2B1E', border:'rgba(34,197,94,0.3)',  icon:'fa-check-circle',  color:'#22C55E' },
    error:   { bg:'#2B0D0D', border:'rgba(239,68,68,0.3)',  icon:'fa-circle-xmark',  color:'#ef4444' },
    info:    { bg:'#0D1A2B', border:'rgba(43,123,255,0.3)', icon:'fa-circle-info',   color:'#2B7BFF' },
  };
  const c = cfg[type] || cfg.info;
  toast.style.background  = c.bg;
  toast.style.borderColor = c.border;
  if (iconEl) { iconEl.className = `fa-solid ${c.icon}`; iconEl.style.color = c.color; }

  toast.classList.remove('hidden');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.add('hidden'), 3500);
}

// ─────────────────────────────────────────────────────────
// UTILITY HELPERS
// ─────────────────────────────────────────────────────────
function setEl(id, val) { const el=document.getElementById(id); if(el) el.textContent=val; }
function getVal(id) { return document.getElementById(id)?.value||''; }
function setVal(id, val) { const el=document.getElementById(id); if(el) el.value=val; }

function openWA(noWa) {
  if (!noWa) return;
  let num = noWa.replace(/\D/g,'');
  if (num.startsWith('0')) num = '62' + num.slice(1);
  window.open(`https://wa.me/${num}`, '_blank');
}

function formatRupiah(num) {
  if (!num) return '';
  const n = parseInt(num);
  if (n >= 1_000_000_000) {
    const v = parseFloat((n/1_000_000_000).toFixed(3));
    return `Rp ${v.toLocaleString('id-ID', {maximumFractionDigits:3})} M`;
  }
  if (n >= 1_000_000) {
    const v = parseFloat((n/1_000_000).toFixed(3));
    return `Rp ${v.toLocaleString('id-ID', {maximumFractionDigits:3})} Jt`;
  }
  return `Rp ${n.toLocaleString('id-ID')}`;
}

function formatRelativeDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr); const now = new Date();
  const diff = Math.round((d - now) / (1000*60*60*24));
  if (diff === 0)  return 'Hari ini';
  if (diff === 1)  return 'Besok';
  if (diff === -1) return 'Kemarin';
  if (diff < 0)   return `${Math.abs(diff)} hari lalu`;
  if (diff < 7)   return `${diff} hari lagi`;
  return d.toLocaleDateString('id-ID', {day:'numeric',month:'short'});
}

function emptyState(msg) {
  return `<div style="text-align:center;padding:24px 0;color:rgba(255,255,255,0.3);font-size:12px">
    <i class="fa-regular fa-folder-open" style="font-size:24px;display:block;margin-bottom:8px;opacity:0.4"></i>
    ${escapeHtml(msg)}
  </div>`;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

// ─── Listing Photo: multi-select + reorder ───────────────
function triggerListingPhotoInput(slotIdx) {
  const input = document.getElementById('lp-input-' + slotIdx);
  if (input) { input.value = ''; input.click(); }
}

function handleListingPhotoSelect(input, slotIdx) {
  const files = Array.from(input.files || []);
  if (!files.length) return;
  input.value = ''; // reset so same file can be re-selected

  if (slotIdx === 0 && files.length > 1) {
    // Multi-select from utama slot: fill all slots in order
    let pending = files.slice(0, 3).length;
    files.slice(0, 3).forEach((file, i) => {
      const reader = new FileReader();
      reader.onload = e => {
        _listingPhotos[i] = { _file: file, _preview: e.target.result, existingUrl: null };
        pending--;
        if (pending === 0) renderListingPhotoSlots();
      };
      reader.readAsDataURL(file);
    });
  } else {
    const reader = new FileReader();
    reader.onload = e => {
      _listingPhotos[slotIdx] = { _file: files[0], _preview: e.target.result, existingUrl: null };
      renderListingPhotoSlots();
    };
    reader.readAsDataURL(files[0]);
  }
}

function renderListingPhotoSlots() {
  const slotLabels = ['Foto Utama', 'Foto 2', 'Foto 3'];
  const slotColors = ['rgba(212,168,83,0.4)', 'rgba(255,255,255,0.15)', 'rgba(255,255,255,0.15)'];
  const slotBg     = ['rgba(212,168,83,0.05)', 'rgba(255,255,255,0.02)', 'rgba(255,255,255,0.02)'];

  for (let i = 0; i < 3; i++) {
    const slot = document.getElementById('lp-slot-' + i);
    if (!slot) continue;
    const photo = _listingPhotos[i];
    const src   = photo?._preview || photo?.existingUrl || null;

    if (src) {
      slot.innerHTML = `
        <img src="${escapeHtml(src)}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0" loading="lazy"/>
        ${i === 0
          ? `<span style="position:absolute;top:4px;left:4px;background:rgba(212,168,83,0.9);border-radius:4px;color:#000;font-size:8px;font-weight:700;padding:2px 5px;pointer-events:none">★ UTAMA</span>`
          : `<button onclick="event.stopPropagation();setListingPhotoUtama(${i})" style="position:absolute;top:4px;left:4px;background:rgba(0,0,0,0.65);border:1px solid rgba(212,168,83,0.5);border-radius:4px;color:#D4A853;font-size:8px;font-weight:600;padding:2px 5px;cursor:pointer;pointer-events:all">★ Utama</button>`}
        <button onclick="event.stopPropagation();clearListingPhoto(${i})" style="position:absolute;top:4px;right:4px;background:rgba(239,68,68,0.75);border:none;border-radius:4px;color:#fff;font-size:9px;padding:2px 5px;cursor:pointer;pointer-events:all">✕</button>`;
      slot.style.border = `1.5px solid ${slotColors[i]}`;
    } else {
      const isUtama = i === 0;
      slot.innerHTML = `
        <i class="fa-solid ${isUtama ? 'fa-camera' : 'fa-plus'}" style="font-size:${isUtama ? 18 : 14}px;color:rgba(${isUtama ? '212,168,83' : '255,255,255'},${isUtama ? 0.5 : 0.2});margin-bottom:4px"></i>
        <span style="font-size:10px;color:rgba(${isUtama ? '212,168,83' : '255,255,255'},${isUtama ? 0.7 : 0.3});font-weight:${isUtama ? 600 : 400}">${slotLabels[i]}</span>`;
      slot.style.border = `1.5px dashed ${slotColors[i]}`;
    }
  }
}

function setListingPhotoUtama(idx) {
  if (idx === 0 || !_listingPhotos[idx]) return;
  const temp = _listingPhotos[0];
  _listingPhotos[0] = _listingPhotos[idx];
  _listingPhotos[idx] = temp;
  renderListingPhotoSlots();
}

function clearListingPhoto(idx) {
  _listingPhotos[idx] = null;
  const compact = _listingPhotos.filter(p => p !== null);
  while (compact.length < 3) compact.push(null);
  _listingPhotos = compact;
  renderListingPhotoSlots();
}

async function _uploadListingPhotos() {
  if (!window._CLOUD_NAME) {
    try {
      const cfg = await API.get('/config/cloudinary');
      if (cfg.cloudName) { window._CLOUD_NAME = cfg.cloudName; window._UPLOAD_PRESET = cfg.uploadPreset || 'crm_unsigned'; }
    } catch (_) {}
  }
  const cloudName    = window._CLOUD_NAME;
  const uploadPreset = window._UPLOAD_PRESET || 'crm_unsigned';

  for (let i = 0; i < 3; i++) {
    const photo = _listingPhotos[i];
    if (!photo?._file) continue;  // no new file — keep existingUrl as-is
    if (!cloudName) { showToast(`Upload gagal: Cloudinary belum dikonfigurasi`, 'error'); continue; }

    try {
      const compressed = await compressImage(photo._file, 1280, 0.80);
      const ext  = compressed.type?.includes('png') ? 'png' : 'jpg';
      const fd   = new FormData();
      fd.append('file', compressed, `listing_foto${i+1}.${ext}`);
      fd.append('upload_preset', uploadPreset);
      fd.append('folder', 'crm_listings');
      const res  = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: fd });
      const data = await res.json();
      if (!data.secure_url) throw new Error(data.error?.message || 'Upload gagal');
      _listingPhotos[i] = { _file: null, _preview: photo._preview, existingUrl: null, _uploadedUrl: data.secure_url };
    } catch (e) {
      showToast(`Gagal upload foto ${i+1}: ${e.message}`, 'error');
    }
  }
}


async function refreshData() {
  const icon = document.getElementById('refresh-icon');
  if (icon) icon.style.animation = 'spin 1s linear infinite';
  showToast('🔄 Menyegarkan data…', 'info');
  try { await API.post('/dashboard/cache/clear'); } catch (_) {}
  await navigateTo(STATE.currentPage);
  if (icon) icon.style.animation = '';
}

console.log('[CRM] app-mobile.js v2 loaded — PR 1-15 active 🚀');

// ─────────────────────────────────────────────────────────
// PR 18: MANAJEMEN USER (Admin only)
// ─────────────────────────────────────────────────────────

function openUserMgmt() {
  openModal('modal-user-mgmt');
  setUserTab('list');
  loadUserList();
  API.get('/assets/editors').then(r => {
    _assetEditorIds = (r.data || []).map(e => e.Agen_ID);
  }).catch(() => {});
}

function setUserTab(tab) {
  const isAdd = tab === 'add';
  const listEl = document.getElementById('user-tab-list');
  const addEl  = document.getElementById('user-tab-add');
  const tabList = document.getElementById('utab-list');
  const tabAdd  = document.getElementById('utab-add');
  if (listEl) listEl.style.display = isAdd ? 'none' : 'block';
  if (addEl)  { addEl.style.display = isAdd ? 'flex' : 'none'; }
  if (tabList) { tabList.style.background = isAdd ? 'transparent' : 'rgba(212,168,83,0.2)'; tabList.style.color = isAdd ? 'rgba(255,255,255,0.4)' : '#D4A853'; }
  if (tabAdd)  { tabAdd.style.background  = isAdd ? 'rgba(212,168,83,0.2)' : 'transparent'; tabAdd.style.color  = isAdd ? '#D4A853' : 'rgba(255,255,255,0.4)'; }
}

let _userList = [];

async function loadUserList() {
  const el = document.getElementById('user-list-container');
  if (!el) return;
  el.innerHTML = '<div style="text-align:center;padding:20px;color:rgba(255,255,255,0.3);font-size:12px"><i class="fa-solid fa-spinner fa-spin"></i> Memuat...</div>';
  try {
    const res = await API.get('/agents');
    _userList = res.data || [];
    if (!_userList.length) { el.innerHTML = '<p style="text-align:center;color:rgba(255,255,255,0.3);font-size:12px;padding:20px">Belum ada user</p>'; return; }
    const roleColor = { superadmin:'#EF4444', principal:'#F97316', kantor:'#fb923c', business_manager:'#A855F7', project_manager:'#8b5cf6', admin:'#D4A853', agen:'#4ade80', koordinator:'#22d3ee' };
    const statusColor = { Aktif:'#4ade80', Cuti:'#9ca3af', Nonaktif:'#ef4444' };
    el.innerHTML = _userList.map(u => `
      <div style="display:flex;align-items:center;gap:12px;background:#131F38;border-radius:14px;padding:12px 14px;border:1px solid rgba(255,255,255,0.06)">
        <div style="width:40px;height:40px;border-radius:50%;overflow:hidden;flex-shrink:0;background:rgba(212,168,83,0.15);display:flex;align-items:center;justify-content:center;font-weight:700;color:#D4A853;font-size:15px">
          ${u.Foto_URL ? `<img src="${u.Foto_URL}" style="width:100%;height:100%;object-fit:cover"/>` : escapeHtml((u.Nama||'U').charAt(0).toUpperCase())}
        </div>
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
            <span style="font-size:13px;font-weight:600;color:#fff">${escapeHtml(u.Nama||'—')}${u.Nomer_LSP ? ', CRA' : ''}</span>
            ${u.Nomer_LSP ? `<span title="CRA Verified — LSP: ${escapeHtml(u.Nomer_LSP)}" style="display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:#2563EB;flex-shrink:0;cursor:default"><i class="fa-solid fa-check" style="color:#fff;font-size:8px"></i></span>` : ''}
          </div>
          <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:1px">${escapeHtml(u.Email||'')}</div>
          <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap">
            <span style="font-size:9px;padding:2px 7px;border-radius:5px;background:${roleColor[u.Role]||'#6B7280'}18;color:${roleColor[u.Role]||'#6B7280'};font-weight:600">${{ superadmin:'Super Admin', principal:'Principal', kantor:'Kantor', business_manager:'Business Mgr', project_manager:'Project Mgr', admin:'Admin', agen:'Agen', koordinator:'Koordinator' }[u.Role] || u.Role || 'agen'}</span>
            <span style="font-size:9px;padding:2px 7px;border-radius:5px;background:${statusColor[u.Status]||'#6B7280'}18;color:${statusColor[u.Status]||'#6B7280'};font-weight:600">● ${u.Status||'Aktif'}</span>
            ${u.Status_Elite === 'ELITE' ? '<span style="font-size:9px;padding:2px 7px;border-radius:5px;background:rgba(212,168,83,0.2);color:#D4A853;font-weight:700">★ ELITE</span>' : ''}
            ${u.Split_Komisi ? `<span style="font-size:9px;padding:2px 7px;border-radius:5px;background:rgba(255,255,255,0.06);color:rgba(255,255,255,0.4)">Split ${escapeHtml(u.Split_Komisi)}%</span>` : ''}
            ${u.Telegram_ID ? '<span style="font-size:9px;padding:2px 7px;border-radius:5px;background:rgba(43,123,255,0.12);color:#60a5fa">TG ✓</span>' : ''}
            ${u.Nomer_LSP ? `<span style="font-size:9px;padding:2px 7px;border-radius:5px;background:rgba(37,99,235,0.12);color:#60a5fa;font-weight:600">LSP ✓</span>` : ''}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;flex-shrink:0">
          <button onclick="openEditUser('${escapeHtml(u.ID)}')" style="font-size:10px;padding:5px 10px;border-radius:7px;background:rgba(212,168,83,0.1);border:1px solid rgba(212,168,83,0.2);color:#D4A853;cursor:pointer"><i class="fa-solid fa-pen"></i></button>
          ${['admin','principal','kantor','superadmin'].includes(STATE.user?.role) && !['admin','principal','kantor','superadmin'].includes(u.Role) ? `<button onclick="openGrantEliteModal('${escapeHtml(u.ID)}','${escapeHtml(u.Nama)}','${escapeHtml(u.Nama_Kantor||'')}')" style="font-size:10px;padding:5px 10px;border-radius:7px;background:rgba(212,168,83,0.08);border:1px solid rgba(212,168,83,0.3);color:#D4A853;cursor:pointer" title="Grant ELITE"><i class="fa-solid fa-crown"></i></button>` : ''}
          ${u.ID !== STATE.user?.id ? `<button onclick="confirmDeleteUser('${escapeHtml(u.ID)}','${escapeHtml(u.Nama)}')" style="font-size:10px;padding:5px 10px;border-radius:7px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.2);color:#ef4444;cursor:pointer"><i class="fa-solid fa-trash"></i></button>` : ''}
        </div>
      </div>
    `).join('');
  } catch (e) {
    el.innerHTML = `<p style="color:#f87171;text-align:center;font-size:12px;padding:16px">${e.message}</p>`;
  }
}

function openEditUser(id) {
  const u = _userList.find(x => x.ID === id);
  if (!u) { showToast('Data user tidak ditemukan', 'error'); return; }
  setVal('eu-id', u.ID||'');
  setVal('eu-nama', u.Nama||'');
  setVal('eu-wa', u.No_WA||'');
  setVal('eu-kantor', (u.Nama_Kantor||'').replace(/^MANSION\s*:\s*/i,'').trim());
  setVal('eu-password', '');
  setVal('eu-telegram', u.Telegram_ID||'');
  setVal('eu-lsp', u.Nomer_LSP||'');
  setVal('eu-role', u.Role||'agen');
  setVal('eu-status', u.Status||'Aktif');
  setVal('eu-split-komisi', u.Split_Komisi||'');
  const splitWrap = document.getElementById('eu-split-wrap');
  if (splitWrap) splitWrap.style.display = ['superadmin','admin','principal','kantor'].includes(STATE.user?.role) ? 'block' : 'none';
  const editorCb = document.getElementById('eu-asset-editor');
  if (editorCb) editorCb.checked = _assetEditorIds.includes(u.ID);
  const photoInput = document.getElementById('eu-photo');
  if (photoInput) photoInput.value = '';
  const wrap = document.getElementById('eu-photo-wrap');
  const nameLbl = document.getElementById('eu-photo-name');
  if (wrap) {
    if (u.Foto_URL) {
      wrap.innerHTML = `<img src="${u.Foto_URL}" style="width:100%;height:100%;object-fit:cover"/>`;
      if (nameLbl) nameLbl.textContent = 'Foto saat ini — klik untuk ganti';
    } else {
      wrap.innerHTML = '<i class="fa-solid fa-camera" style="color:#D4A853;font-size:16px"></i>';
      if (nameLbl) nameLbl.textContent = 'Ganti foto profil...';
    }
  }
  openModal('modal-edit-user');
}

async function submitEditUser() {
  const id = getVal('eu-id');
  if (!id) return;
  const payload = {
    Nama: getVal('eu-nama').trim(),
    No_WA: getVal('eu-wa').trim(),
    Role: getVal('eu-role'),
    Nama_Kantor: getVal('eu-kantor').trim() ? `MANSION : ${getVal('eu-kantor').trim()}` : '',
    Status: getVal('eu-status'),
    Telegram_ID: getVal('eu-telegram').trim(),
    Nomer_LSP: getVal('eu-lsp').trim(),
    Split_Komisi: getVal('eu-split-komisi').trim(),
  };
  const newPass = getVal('eu-password').trim();
  if (newPass) payload.newPassword = newPass;
  const saveBtn = document.querySelector('#modal-edit-user .btn-gold');
  const isEditor = document.getElementById('eu-asset-editor')?.checked || false;
  const wasEditor = _assetEditorIds.includes(id);
  try {
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'Menyimpan...'; }
    await API.put(`/agents/${id}`, payload);
    const photoFile = document.getElementById('eu-photo')?.files[0];
    if (photoFile) {
      const fd = new FormData();
      fd.append('photo', photoFile);
      await API.post(`/agents/${id}/profile-photo`, fd, true);
    }
    if (isEditor && !wasEditor) {
      const u = _userList.find(x => x.ID === id);
      await API.post('/assets/editors', { agen_id: id, agen_nama: u?.Nama || '' });
      _assetEditorIds.push(id);
    } else if (!isEditor && wasEditor) {
      await API.delete(`/assets/editors/${id}`);
      _assetEditorIds = _assetEditorIds.filter(x => x !== id);
    }
    showToast('✅ User berhasil diupdate!', 'success');
    closeModal('modal-edit-user');
    loadUserList();
  } catch (e) { showToast('Gagal: ' + e.message, 'error'); }
  finally {
    if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = 'Simpan'; }
  }
}

async function submitAddUser() {
  const nama  = getVal('nu-nama').trim();
  const email = getVal('nu-email').trim();
  const pass  = getVal('nu-password').trim();
  if (!nama || !email || !pass) { showToast('Nama, email, dan password wajib diisi', 'error'); return; }
  if (pass.length < 6) { showToast('Password minimal 6 karakter', 'error'); return; }
  const payload = {
    Nama: nama, Email: email, Password: pass,
    No_WA: getVal('nu-wa').trim(),
    Role: getVal('nu-role'),
    Nama_Kantor: getVal('nu-kantor').trim() ? `MANSION : ${getVal('nu-kantor').trim()}` : '',
    Status: getVal('nu-status'),
    Telegram_ID: getVal('nu-telegram').trim(),
    Nomer_LSP: getVal('nu-lsp').trim(),
  };
  try {
    const btn = document.querySelector('#user-tab-add .btn-gold');
    if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan...'; }
    const res = await API.post('/agents', payload);
    const newId = res.data?.id;
    const photoFile = document.getElementById('nu-photo')?.files[0];
    if (newId && photoFile) {
      const fd = new FormData();
      fd.append('photo', photoFile);
      await API.post(`/agents/${newId}/profile-photo`, fd, true);
    }
    if (newId && document.getElementById('nu-asset-editor')?.checked) {
      await API.post('/assets/editors', { agen_id: newId, agen_nama: nama });
      _assetEditorIds.push(newId);
    }
    showToast(`✅ User ${nama} berhasil ditambahkan!`, 'success');
    setUserTab('list');
    loadUserList();
    const nuEditorCb = document.getElementById('nu-asset-editor');
    if (nuEditorCb) nuEditorCb.checked = false;
    ['nu-nama','nu-email','nu-password','nu-wa','nu-telegram','nu-kantor','nu-lsp'].forEach(id => setVal(id,''));
    const nuPhoto = document.getElementById('nu-photo');
    if (nuPhoto) nuPhoto.value = '';
    const nuWrap = document.getElementById('nu-photo-wrap');
    if (nuWrap) nuWrap.innerHTML = '<i class="fa-solid fa-camera" style="color:#D4A853;font-size:16px"></i>';
    const nuNameLbl = document.getElementById('nu-photo-name');
    if (nuNameLbl) nuNameLbl.textContent = 'Pilih foto profil...';
  } catch (e) {
    showToast('Gagal: ' + e.message, 'error');
  } finally {
    const btn = document.querySelector('#user-tab-add .btn-gold');
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-user-plus" style="margin-right:6px"></i>Tambah User'; }
  }
}

function confirmDeleteUser(id, nama) {
  const msg = document.getElementById('delete-user-msg');
  if (msg) msg.textContent = `User "${nama}" akan dihapus permanen. Lanjutkan?`;
  const btn = document.getElementById('btn-confirm-delete-user');
  if (btn) btn.onclick = () => doDeleteUser(id, nama);
  openModal('modal-delete-user');
}

async function doDeleteUser(id, nama) {
  closeModal('modal-delete-user');
  try {
    await API.delete(`/agents/${id}`);
    showToast(`✅ User ${nama} berhasil dihapus`, 'success');
    loadUserList();
  } catch (e) { showToast('Gagal hapus: ' + e.message, 'error'); }
}

// Tampilkan menu Manajemen User hanya untuk admin
function checkAdminMenu() {
  const _pRoles = ['superadmin','principal','kantor','admin','agen','business_manager','koordinator'];
  if (_pRoles.includes(STATE.user?.role)) {
// Primary + Asset: visible for all logged-in users
    document.getElementById('nav-primary')?.style.removeProperty('display');
    document.getElementById('nav-asset')?.style.removeProperty('display');
    const sbAsset = document.getElementById('sb-asset');
    if (sbAsset) sbAsset.style.display = 'flex';
    const sbAssetKom = document.getElementById('sb-asset-komersial');
    if (sbAssetKom) sbAssetKom.style.display = 'flex';
  }
  if (['superadmin','principal','kantor','admin'].includes(STATE.user?.role)) {
    const _ab = document.getElementById('btn-add-project');
    if (_ab) _ab.style.display = 'flex';
  }
  const role = STATE.user?.role;
  const btn = document.getElementById('sidebar-user-mgmt');
  if (btn && ['admin','principal','kantor','superadmin'].includes(role)) btn.style.display = 'flex';

  // Legal Perjanjian — semua role bisa lihat milik sendiri
  const btnLegal = document.getElementById('sidebar-legal');
  if (btnLegal) btnLegal.style.display = 'flex';
  const dashLegal = document.getElementById('dash-legal-widget');
  if (dashLegal) dashLegal.style.display = 'block';
  const btnTeam = document.getElementById('sidebar-team-mgmt');
  if (btnTeam && ['principal','kantor','superadmin'].includes(role)) btnTeam.style.display = 'flex';
  const navTeam = document.getElementById('nav-team');
  if (navTeam && ['principal','kantor','business_manager','superadmin'].includes(role)) navTeam.style.display = 'flex';
  const roleBadge = document.getElementById('sidebar-role-badge');
  const roleLabel = { superadmin:'Super Admin', principal:'Principal', kantor:'Kantor', business_manager:'Business Manager', project_manager:'Project Manager', admin:'Admin', agen:'Agen', koordinator:'Koordinator' };
  if (roleBadge) roleBadge.textContent = roleLabel[role] || role;

  // Admin & kantor tidak bisa akses Leads — sembunyikan nav & sidebar
  const navLeads = document.getElementById('nav-leads');
  const sbLeads  = document.getElementById('sb-leads');
  if (['admin','kantor'].includes(role)) {
    if (navLeads) navLeads.style.display = 'none';
    if (sbLeads)  sbLeads.style.display  = 'none';
  } else {
    if (navLeads) navLeads.style.removeProperty('display');
    if (sbLeads)  sbLeads.style.removeProperty('display');
  }

  // ★ Personal Assistant — tampil untuk agen ke atas (Meta credentials sudah siap)
  const sbPA = document.getElementById('sb-pa');
  if (sbPA) {
    const paRoles = ['agen', 'admin', 'kantor', 'business_manager', 'principal', 'superadmin'];
    sbPA.style.display = paRoles.includes(role) ? 'flex' : 'none';
  }

  // ★ WAG Bot — tampil untuk semua role yang boleh akses
  const sbWag = document.getElementById('sb-wag');
  if (sbWag) {
    const wagRoles = ['admin', 'kantor', 'principal', 'superadmin'];
    sbWag.style.display = wagRoles.includes(role) ? 'flex' : 'none';
  }

  // ★ Knowledge Insight AI — superadmin/principal/kantor/admin
  const sbKi = document.getElementById('sb-knowledge-insight');
  if (sbKi) {
    const kiRoles = ['admin', 'kantor', 'principal', 'superadmin'];
    sbKi.style.display = kiRoles.includes(role) ? 'flex' : 'none';
  }

  // ★ RPL Portfolio — hanya admin/principal/kantor/superadmin
  const sbRpl = document.getElementById('sidebar-rpl');
  if (sbRpl) {
    const rplRoles = ['admin', 'kantor', 'principal', 'superadmin'];
    sbRpl.style.display = rplRoles.includes(role) ? 'flex' : 'none';
  }

  // ★ ELITE Partner System
  const sbElitePartnership = document.getElementById('sb-elite-partnership');
  if (sbElitePartnership) sbElitePartnership.style.display = 'flex';

  const sbElitePartner = document.getElementById('sb-elite-partner');
  if (sbElitePartner) {
    const eliteManageRoles = ['admin', 'kantor', 'principal', 'superadmin'];
    sbElitePartner.style.display = eliteManageRoles.includes(role) ? 'flex' : 'none';
  }

  const sbEliteTrx = document.getElementById('sb-elite-trx');
  if (sbEliteTrx) {
    const isElite = STATE.user?.statusElite === 'ELITE';
    sbEliteTrx.style.display = isElite ? 'flex' : 'none';
  }

  // ★ Email Target Manager — semua role
  const sbEmailTargets = document.getElementById('sidebar-email-targets');
  if (sbEmailTargets) sbEmailTargets.style.display = 'flex';

  // ★ Data Leads Mansion — semua role
  const sbBuyerReqs = document.getElementById('sb-buyer-requests');
  if (sbBuyerReqs) sbBuyerReqs.style.display = 'flex';

  // ★ Caption Sosmed — admin/principal/superadmin/kantor
  const sbSosmed = document.getElementById('sb-sosmed-caption');
  if (sbSosmed) {
    const sosmedRoles = ['admin', 'kantor', 'principal', 'superadmin'];
    sbSosmed.style.display = sosmedRoles.includes(role) ? 'flex' : 'none';
  }
}

// ─────────────────────────────────────────────────────────
// RPL PORTFOLIO KKNI VI
// ─────────────────────────────────────────────────────────
let _rplLastData = null;

async function loadRplPage() {
  const sel = document.getElementById('rpl-agent-select');
  if (!sel) return;
  sel.innerHTML = '<option value="">-- Memuat... --</option>';
  try {
    const res  = await API.get('/agents');
    const list = (res.data || []).filter(a => a.ID && a.Status !== 'Nonaktif');
    if (!list.length) {
      sel.innerHTML = '<option value="">-- Tidak ada agen tersedia --</option>';
      return;
    }
    sel.innerHTML = '<option value="">-- Pilih Agen --</option>' +
      list.map(a => {
        const kantor = (a.Nama_Kantor || '').replace('MANSION : ', '');
        const label  = `${a.Nama} (${a.Role}${kantor ? ' · ' + kantor : ''})`;
        return `<option value="${a.ID}">${label}</option>`;
      }).join('');

    const today    = new Date();
    const y        = today.getFullYear();
    const pad      = n => String(n).padStart(2, '0');
    const todayStr = `${y}-${pad(today.getMonth()+1)}-${pad(today.getDate())}`;
    const el1 = document.getElementById('rpl-date-start');
    const el2 = document.getElementById('rpl-date-end');
    if (el1 && !el1.value) el1.value = `${y}-01-01`;
    if (el2 && !el2.value) el2.value = todayStr;

    document.getElementById('rpl-result').style.display  = 'none';
    document.getElementById('rpl-loading').style.display = 'none';
  } catch(e) {
    console.error('[RPL] loadRplPage:', e);
    sel.innerHTML = '<option value="">-- Gagal memuat agen --</option>';
    showToast('Gagal memuat daftar agen: ' + (e.message || ''), 'error');
  }
}

async function generateRplPortfolio() {
  const agenId = document.getElementById('rpl-agent-select')?.value;
  const mulai  = document.getElementById('rpl-date-start')?.value;
  const selesai= document.getElementById('rpl-date-end')?.value;

  if (!agenId)  return showToast('Pilih agen terlebih dahulu', 'error');
  if (!mulai || !selesai) return showToast('Isi rentang tanggal', 'error');
  if (mulai > selesai)    return showToast('Tanggal mulai harus sebelum selesai', 'error');

  const loading = document.getElementById('rpl-loading');
  const result  = document.getElementById('rpl-result');
  loading.style.display = 'block';
  result.style.display  = 'none';

  try {
    const res = await API.get(`/rpl/portfolio?agen_id=${agenId}&tanggal_mulai=${mulai}&tanggal_selesai=${selesai}`);
    _rplLastData = res.data || res;
    renderRplResult(_rplLastData);
    loading.style.display = 'none';
    result.style.display  = 'block';
    result.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch(e) {
    loading.style.display = 'none';
    showToast(e.message || 'Gagal generate portfolio', 'error');
  }
}

function renderRplResult(data) {
  const meta   = data.metadata;
  const summ   = data.summary_skkni;
  const units  = summ.unit_summary;

  // ── Summary card ──
  const memenuhi = summ.unit_memenuhi;
  const pctColor = memenuhi >= 4 ? '#4ade80' : memenuhi >= 3 ? '#f59e0b' : '#f87171';
  const summCard = document.getElementById('rpl-summary-card');
  summCard.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
      <div>
        <div style="font-size:15px;font-weight:700;color:#fff;margin-bottom:2px">${meta.agen.nama}</div>
        <div style="font-size:11px;color:rgba(255,255,255,0.45)">${meta.agen.kantor} · No. LSP: ${meta.agen.nomer_lsp}</div>
        <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:2px">${meta.periode.label}</div>
      </div>
      <div style="text-align:right;flex-shrink:0">
        <div style="font-size:28px;font-weight:800;color:${pctColor};line-height:1">${memenuhi}/5</div>
        <div style="font-size:10px;color:rgba(255,255,255,0.4)">unit memenuhi</div>
      </div>
    </div>
    <div style="margin-top:12px;padding:10px 12px;border-radius:8px;background:rgba(0,0,0,0.2);font-size:12px;color:rgba(255,255,255,0.65);line-height:1.5">
      ${summ.rekomendasi}
    </div>`;

  // ── Unit accordions ──
  const UNIT_ICONS = {
    unit_1:'fa-building', unit_2:'fa-calendar-check',
    unit_3:'fa-calculator', unit_4:'fa-bullhorn', unit_5:'fa-handshake',
  };
  const container = document.getElementById('rpl-units');
  container.innerHTML = '';

  const unitMap = [
    { key:'unit_1', data: data.unit_1_kelola_listing },
    { key:'unit_2', data: data.unit_2_aktivitas_harian },
    { key:'unit_3', data: data.unit_3_kalkulator_finansial },
    { key:'unit_4', data: data.unit_4_pemasaran_digital },
    { key:'unit_5', data: data.unit_5_transaksi },
  ];

  unitMap.forEach(({ key, data: ud }, i) => {
    const u     = units[key];
    const ok    = u.memenuhi;
    const icon  = UNIT_ICONS[key];
    const badge = ok
      ? '<span style="font-size:10px;background:rgba(74,222,128,0.15);color:#4ade80;padding:2px 8px;border-radius:20px;font-weight:700">MEMENUHI</span>'
      : '<span style="font-size:10px;background:rgba(248,113,113,0.15);color:#f87171;padding:2px 8px;border-radius:20px;font-weight:700">PERLU LENGKAP</span>';

    const body = renderRplUnitBody(key, ud);

    const el = document.createElement('div');
    el.className = 'card';
    el.style.cssText = 'padding:0;overflow:hidden';
    el.innerHTML = `
      <div onclick="this.parentElement.querySelector('.rpl-unit-body').classList.toggle('rpl-open')"
           style="padding:14px 16px;display:flex;align-items:center;gap:10px;cursor:pointer">
        <i class="fa-solid ${icon}" style="color:${ok?'#a78bfa':'rgba(255,255,255,0.3)'};width:16px;text-align:center"></i>
        <div style="flex:1;min-width:0">
          <div style="font-size:13px;font-weight:600;color:#fff">${u.nama}</div>
          <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:1px">${u.skkni}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          ${badge}
          <i class="fa-solid fa-chevron-down" style="color:rgba(255,255,255,0.3);font-size:11px;transition:transform .2s"></i>
        </div>
      </div>
      <div class="rpl-unit-body" style="display:none;padding:0 16px 14px;border-top:1px solid rgba(255,255,255,0.06)">
        <div style="font-size:11px;color:rgba(255,255,255,0.4);padding:8px 0 10px">${u.catatan}</div>
        ${body}
      </div>`;
    container.appendChild(el);
  });

  // Toggle chevron
  container.querySelectorAll('.rpl-unit-body').forEach(b => {
    const obs = new MutationObserver(() => {
      const chevron = b.previousElementSibling?.querySelector('.fa-chevron-down');
      if (chevron) chevron.style.transform = b.classList.contains('rpl-open') ? 'rotate(180deg)' : '';
    });
    obs.observe(b, { attributes: true, attributeFilter: ['class'] });
  });
}

function renderRplUnitBody(key, ud) {
  if (!ud) return '';
  const fmt = (n) => n ? `Rp ${Number(n).toLocaleString('id-ID')}` : '-';
  const row = (label, val) =>
    `<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.04);font-size:12px">
      <span style="color:rgba(255,255,255,0.45)">${label}</span>
      <span style="color:#fff;font-weight:500;text-align:right;max-width:60%">${val ?? '-'}</span>
    </div>`;

  if (key === 'unit_1') {
    const r = ud.ringkasan;
    return `
      ${row('Total Listing Portfolio', r.total_listing_portfolio)}
      ${row('Ditambah Periode Ini', r.listing_ditambah_periode)}
      ${row('Aktif / Terjual / Tersewa', `${r.listing_aktif} / ${r.listing_terjual} / ${r.listing_tersewa}`)}
      ${row('Listing dengan Foto', r.listing_dengan_foto)}
      ${row('Listing dengan Video ViGen', r.listing_dengan_video_vigen)}
      ${row('Tayang di Web', r.listing_tayang_web)}
      ${row('Co-Own', r.listing_co_own)}
      <div style="margin-top:10px;font-size:11px;color:rgba(255,255,255,0.35)">*Detail listing tersedia di file JSON</div>`;
  }
  if (key === 'unit_2') {
    const r = ud.ringkasan;
    return `
      ${row('Hari Aktif Input', r.total_hari_aktif)}
      ${row('Input SOP 16.00–21.00', r.input_dalam_sop_1621)}
      ${row('% Compliance SOP', r.pct_sop_compliance)}
      ${row('Leads Baru', r.total_leads_baru)}
      ${row('Viewing (Pengantaran Lokasi)', r.total_viewing)}
      ${row('Meeting', r.total_meeting)}
      ${row('Follow-Up Tasks', r.total_fu_tasks)}
      ${row('WA Terkirim', r.total_wa_terkirim)}
      ${row('Canvasing Lapangan', r.total_canvasing)}
      ${row('Canvasing Converted', r.canvasing_converted)}`;
  }
  if (key === 'unit_3') {
    const r = ud.ringkasan;
    const m = ud.metodologi;
    return `
      ${row('Kalkulasi Vendor Net Sheet', r.total_kalkulasi_vendor)}
      ${row('Kalkulasi Buyer Acquisition', r.total_kalkulasi_buyer)}
      ${row('Kalkulasi Investasi Properti', r.total_kalkulasi_investasi)}
      <div style="margin-top:10px;padding:10px;border-radius:8px;background:rgba(255,255,255,0.04);font-size:11px;color:rgba(255,255,255,0.4);line-height:1.6">
        <b style="color:rgba(255,255,255,0.6)">Metodologi:</b><br>
        PPh Final: ${m.pph_final}<br>
        BPHTB: ${m.bphtb}<br>
        Notaris: ${m.notaris}<br>
        KPR: ${m.kpr}
      </div>`;
  }
  if (key === 'unit_4') {
    const r = ud.ringkasan;
    const sp = r.share_per_platform || {};
    return `
      ${row('Total Share Konten', r.total_share_konten)}
      ${row('Listing Unik Dishare', r.listing_unik_dishare)}
      ${row('KPI Min. 5 Listing Tercapai', r.memenuhi_kpi_min_5 ? '✅ YA' : '❌ BELUM')}
      ${row('WA / WA Business', `${sp.wa||0} / ${sp.wa_business||0}`)}
      ${row('Instagram / TikTok / Facebook', `${sp.instagram||0} / ${sp.tiktok||0} / ${sp.facebook||0}`)}
      ${row('Video ViGen Done', r.total_video_vigen_done)}
      ${row('Video ViGen Request', r.total_video_vigen_request)}
      ${row('PA Jobs Selesai', r.pa_jobs_selesai)}`;
  }
  if (key === 'unit_5') {
    const r = ud.ringkasan;
    const lk = r.legal_per_kategori || {};
    return `
      ${row('Total Deal Closing', r.total_deal_closed)}
      ${row('Komisi Diajukan', r.total_komisi_diajukan)}
      ${row('Komisi Disetujui', r.total_komisi_disetujui)}
      ${row('Total Komisi Earned', r.total_komisi_format)}
      ${row('Rental Aktif', r.total_rental_aktif)}
      ${row('Legal Docs (PJB / Sewa / SPR)', `${lk.PJB||0} / ${lk.Sewa||0} / ${lk.SPR||0}`)}`;
  }
  return '';
}

function downloadRplPdf() {
  if (!_rplLastData) return showToast('Generate portfolio dulu', 'error');
  try {
    const { jsPDF } = window.jspdf;
    const pdf  = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pW   = 210, pH = 297, ml = 18, mr = 18, cW = pW - ml - mr;
    let y = 25;

    const C = {
      purple: [124, 58, 237], gold: [212, 168, 83], white: [255, 255, 255],
      dark: [13, 21, 38], gray: [120, 120, 140], green: [40, 180, 99],
      red: [220, 60, 60], light: [245, 243, 255], lightGray: [230, 230, 240],
    };

    const d       = _rplLastData;
    const meta    = d.metadata;
    const summ    = d.summary_skkni;
    const uSumm   = summ.unit_summary;

    const sc  = (rgb) => pdf.setTextColor(...rgb);
    const sf  = (rgb) => pdf.setFillColor(...rgb);
    const sd  = (rgb) => pdf.setDrawColor(...rgb);
    const tx  = (s, x, yy, o) => pdf.text(String(s ?? ''), x, yy, o || {});
    const np  = () => { pdf.addPage(); y = 22; };
    const cy  = (n) => { if (y + n > pH - 15) np(); };
    const esc = (s) => String(s ?? '').replace(/[^\x00-\x7F]/g, c => {
      const map = { 'a':'a','i':'i','u':'u','e':'e','o':'o','A':'A','I':'I','U':'U','E':'E','O':'O' };
      return map[c] || c;
    });

    const hdr = (title, sub) => {
      cy(14);
      sf(C.purple); pdf.rect(ml, y - 4, cW, 9, 'F');
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9.5); sc(C.white);
      tx(title, ml + 3, y + 1.5);
      if (sub) {
        pdf.setFont('helvetica', 'normal'); pdf.setFontSize(7.5); sc([200, 190, 255]);
        tx(sub, ml + 3, y + 6); y += 13;
      } else { y += 11; }
    };

    const kv = (label, val, alt) => {
      cy(7);
      if (alt) { sf(C.light); pdf.rect(ml, y - 3.5, cW, 6, 'F'); }
      pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); sc(C.gray);
      tx(label, ml + 2, y);
      pdf.setFont('helvetica', 'bold'); sc(C.dark);
      const ws = pdf.splitTextToSize(esc(String(val ?? '-')), 78);
      tx(ws, ml + 90, y); y += 5.5 + Math.max(0, ws.length - 1) * 4;
    };

    // ── COVER ─────────────────────────────────────────────
    sf(C.purple); pdf.rect(0, 0, pW, 48, 'F');
    sf(C.gold);   pdf.rect(0, 48, pW, 2, 'F');

    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(17); sc(C.white);
    tx('BERKAS BUKTI PORTOFOLIO RPL KKNI LEVEL VI', pW/2, 20, { align: 'center' });
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9.5); sc([210, 200, 255]);
    tx('Rekognisi Pembelajaran Lampau - Agen Properti Profesional', pW/2, 30, { align: 'center' });
    pdf.setFontSize(8.5); sc([180, 175, 230]);
    tx('Skema: Agen Properti KKNI Level VI', pW/2, 38, { align: 'center' });

    y = 60;

    // Agent info
    sf(C.light); sd(C.purple);
    pdf.roundedRect(ml, y, cW, 52, 3, 3, 'FD');
    y += 10;
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(14); sc(C.purple);
    tx(esc(meta.agen.nama), pW/2, y, { align: 'center' });
    y += 7;
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(9.5); sc(C.gray);
    tx(esc(meta.agen.kantor), pW/2, y, { align: 'center' });
    y += 6;
    pdf.setFontSize(8.5);
    tx('No. LSP: ' + esc(meta.agen.nomer_lsp) + '   |   Role: ' + meta.agen.role.toUpperCase(), pW/2, y, { align: 'center' });
    y += 6;
    tx('Join: ' + esc(meta.agen.join_date) + '   |   No WA: ' + esc(meta.agen.no_wa), pW/2, y, { align: 'center' });
    y += 9;
    sf(C.purple); pdf.roundedRect(ml + 28, y - 4, cW - 56, 8, 2, 2, 'F');
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9.5); sc(C.white);
    tx('Periode: ' + esc(meta.periode.label), pW/2, y + 1, { align: 'center' });
    y += 14;

    // 5-unit status boxes
    const uKeys  = ['unit_1','unit_2','unit_3','unit_4','unit_5'];
    const uShort = ['Listing','Aktivitas','Kalkulator','Pemasaran','Transaksi'];
    const bW = (cW - 8) / 5;
    uKeys.forEach((k, i) => {
      const u = uSumm[k], ok = u.memenuhi;
      const bx = ml + i * (bW + 2);
      sf(ok ? [220, 252, 231] : [254, 226, 226]); sd(ok ? C.green : C.red);
      pdf.roundedRect(bx, y, bW, 22, 2, 2, 'FD');
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(14);
      sc(ok ? C.green : C.red);
      tx(ok ? 'YA' : 'TDK', bx + bW/2, y + 10, { align: 'center' });
      pdf.setFont('helvetica', 'normal'); pdf.setFontSize(6.5); sc([60, 60, 80]);
      tx(uShort[i], bx + bW/2, y + 16, { align: 'center' });
      tx('(' + u.bukti + ')', bx + bW/2, y + 20, { align: 'center' });
    });
    y += 30;

    // Recommendation box
    sf(C.lightGray); sd(C.gray);
    const recLines = pdf.splitTextToSize(esc(summ.rekomendasi), cW - 8);
    pdf.roundedRect(ml, y, cW, 8 + recLines.length * 5, 2, 2, 'FD');
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(8.5); sc(C.purple);
    tx('REKOMENDASI:', ml + 4, y + 6);
    pdf.setFont('helvetica', 'normal'); sc(C.dark);
    tx(recLines, ml + 4, y + 11);
    y += 14 + Math.max(0, recLines.length - 1) * 5;

    y += 5;
    pdf.setFont('helvetica', 'italic'); pdf.setFontSize(7.5); sc(C.gray);
    tx('Digenerate otomatis oleh Mansion CRM pada ' +
      new Date(meta.generated_at).toLocaleString('id-ID'), pW/2, y, { align: 'center' });
    y += 6;
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(10.5);
    sc(summ.unit_memenuhi >= 4 ? C.green : C.red);
    tx(summ.unit_memenuhi + ' dari ' + summ.total_unit + ' unit memenuhi persyaratan', pW/2, y, { align: 'center' });

    // ── UNIT PAGES ───────────────────────────────────────
    const unitPages = [
      { key:'unit_1', label:'UNIT 1 - KELOLA LISTING',                skkni:'SKKNI Unit 4, 10, 11 & L.68BPR20.009.2',       data: d.unit_1_kelola_listing },
      { key:'unit_2', label:'UNIT 2 - AKTIVITAS HARIAN & PROSPEKSI',  skkni:'SKKNI Unit 7, 8, 13 & L.68BPR20.012.2',        data: d.unit_2_aktivitas_harian },
      { key:'unit_3', label:'UNIT 3 - KALKULATOR FINANSIAL',          skkni:'SKKNI Unit 15, 16 & L.68BPR20.008.2',          data: d.unit_3_kalkulator_finansial },
      { key:'unit_4', label:'UNIT 4 - PEMASARAN DIGITAL & KONTEN',    skkni:'SKKNI Unit 12 & L.68BPR20.013.2, .014.2',      data: d.unit_4_pemasaran_digital },
      { key:'unit_5', label:'UNIT 5 - TRANSAKSI & AKAD NOTARIS',      skkni:'SKKNI Unit 14, 17 & L.68BPR20.015.2, .016.2',  data: d.unit_5_transaksi },
    ];

    unitPages.forEach(({ key, label, skkni, data: ud }) => {
      np();
      const u = uSumm[key], ok = u.memenuhi;

      // page header band
      sf(C.dark); pdf.rect(0, 0, pW, 20, 'F');
      sf(ok ? C.green : C.red); pdf.rect(0, 20, pW, 2, 'F');
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(11.5); sc(C.white);
      tx(label, ml, 12);
      pdf.setFont('helvetica', 'normal'); pdf.setFontSize(7.5); sc([180, 180, 210]);
      tx(skkni, ml, 17.5);
      // badge
      sf(ok ? C.green : C.red);
      pdf.roundedRect(pW - mr - 36, 6.5, 34, 7, 2, 2, 'F');
      pdf.setFont('helvetica', 'bold'); pdf.setFontSize(7.5); sc(C.white);
      tx(ok ? 'MEMENUHI' : 'PERLU LENGKAP', pW - mr - 36 + 17, 11.5, { align: 'center' });
      y = 30;

      // ringkasan
      hdr('RINGKASAN DATA', u.catatan);
      const r = ud.ringkasan || {};
      let alt = false;
      Object.entries(r).forEach(([k2, v]) => {
        if (v && typeof v === 'object' && !Array.isArray(v)) {
          Object.entries(v).forEach(([k3, v3]) => { kv(k3.replace(/_/g,' '), v3, alt); alt=!alt; });
        } else { kv(k2.replace(/_/g,' '), v, alt); alt=!alt; }
      });

      // Unit-specific tables
      if (key === 'unit_1' && ud.records?.length) {
        y += 4; hdr('DAFTAR LISTING (' + ud.records.length + ' total)');
        // table header
        sf(C.purple);
        pdf.rect(ml, y - 3, cW, 6, 'F');
        pdf.setFont('helvetica', 'bold'); pdf.setFontSize(7.5); sc(C.white);
        tx('Kode', ml+2, y+1); tx('Nama Listing', ml+22, y+1);
        tx('Status', ml+112, y+1); tx('Harga', ml+140, y+1);
        y += 7;
        ud.records.slice(0, 25).forEach((l, i) => {
          cy(7);
          if (i%2===0) { sf(C.light); pdf.rect(ml, y-3, cW, 6, 'F'); }
          pdf.setFont('helvetica', 'bold'); pdf.setFontSize(7.5); sc(C.purple);
          tx(esc(l.kode||'-'), ml+2, y);
          pdf.setFont('helvetica', 'normal'); sc(C.dark);
          const n = pdf.splitTextToSize(esc(l.nama||'-'), 86);
          tx(n[0], ml+22, y);
          sc(C.gray); tx(esc(l.status_listing||'-'), ml+112, y);
          tx(esc(l.harga_format||'-'), ml+140, y);
          y += 6.5;
        });
        if (ud.records.length > 25) {
          pdf.setFont('helvetica','italic'); pdf.setFontSize(7.5); sc(C.gray);
          tx('... dan ' + (ud.records.length-25) + ' listing lainnya (lihat file JSON)', ml, y); y+=6;
        }
      }

      if (key === 'unit_3') {
        const vns = ud.vendor_net_sheet || [];
        if (vns.length) {
          y += 4; hdr('VENDOR NET SHEET (' + Math.min(vns.length,8) + ' dari ' + vns.length + ')');
          // right-aligned columns: no overflow between cols
          const C1x=ml+2, C1w=58, C2r=ml+95, C3r=ml+127, C4r=ml+174;
          sf(C.purple); pdf.rect(ml, y-3, cW, 6, 'F');
          pdf.setFont('helvetica','bold'); pdf.setFontSize(7); sc(C.white);
          tx('Kode & Nama Listing', C1x, y+1);
          tx('Harga Jual', C2r, y+1, { align:'right' });
          tx('PPh 2.5%',   C3r, y+1, { align:'right' });
          tx('Net Penjual', C4r, y+1, { align:'right' });
          y += 7;
          vns.slice(0, 8).forEach((v, i) => {
            cy(12);
            if (i%2===0) { sf(C.light); pdf.rect(ml, y-3, cW, 11, 'F'); }
            // kode (line 1, bold purple)
            pdf.setFont('helvetica','bold'); pdf.setFontSize(6.5); sc(C.purple);
            tx(esc(v.kode_listing), C1x, y);
            // nama (line 2, normal dark, max C1w)
            pdf.setFont('helvetica','normal'); sc(C.dark);
            const nl = pdf.splitTextToSize(esc(v.nama_listing||''), C1w);
            tx(nl[0], C1x, y+4.5);
            // values right-aligned at fixed right edges
            pdf.setFontSize(7); sc(C.dark);
            tx(esc(v.harga_jual_format||'-'), C2r, y+2, { align:'right' });
            sc(C.gray);
            tx(esc(v.pph_format||'-'), C3r, y+2, { align:'right' });
            pdf.setFont('helvetica','bold'); sc(C.green);
            tx(esc(v.net_income_format||'-'), C4r, y+2, { align:'right' });
            y += 11;
          });
        }
      }

      if (key === 'unit_5') {
        const deals = ud.deals || [];
        if (deals.length) {
          y += 4; hdr('HISTORY DEAL CLOSING (' + deals.length + ')');
          sf(C.purple); pdf.rect(ml, y-3, cW, 6, 'F');
          pdf.setFont('helvetica','bold'); pdf.setFontSize(7.5); sc(C.white);
          tx('Buyer', ml+2, y+1); tx('Tipe', ml+75, y+1);
          tx('Listing/Proyek', ml+100, y+1); tx('Komisi', ml+148, y+1);
          y += 7;
          deals.slice(0, 12).forEach((dl, i) => {
            cy(8);
            if (i%2===0) { sf(C.light); pdf.rect(ml, y-3, cW, 7, 'F'); }
            pdf.setFont('helvetica','bold'); pdf.setFontSize(7.5); sc(C.dark);
            tx((i+1)+'. '+esc(dl.nama_buyer||'-'), ml+2, y);
            pdf.setFont('helvetica','normal'); sc(C.gray);
            tx(esc(dl.closing_tipe||'-'), ml+75, y);
            const ln = pdf.splitTextToSize(esc(dl.listing_nama||'-'), 44);
            tx(ln[0], ml+100, y);
            if (dl.komisi) { pdf.setFont('helvetica','bold'); sc(C.green); tx(esc(dl.komisi.nominal||'-'), ml+148, y); }
            y += 7;
          });
        }
        const legal = ud.legal_docs || [];
        if (legal.length) {
          y += 4; hdr('DOKUMEN LEGAL (' + legal.length + ')');
          legal.slice(0, 10).forEach((l, i) => {
            cy(8);
            if (i%2===0) { sf(C.light); pdf.rect(ml, y-3, cW, 7, 'F'); }
            pdf.setFont('helvetica','bold'); pdf.setFontSize(7.5); sc(C.purple);
            tx(esc(l.kategori||'-'), ml+2, y);
            pdf.setFont('helvetica','normal'); sc(C.dark);
            tx(esc(l.nama_klien||'-'), ml+20, y);
            sc(C.gray);
            tx(esc(l.alamat_unit||'-'), ml+80, y);
            y += 7;
          });
        }
      }
    });

    // ── page numbers ──────────────────────────────────────
    const totalPages = pdf.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      pdf.setPage(i);
      pdf.setFont('helvetica', 'normal'); pdf.setFontSize(7.5); sc(C.gray);
      tx('Mansion CRM - Portofolio RPL KKNI VI - ' + esc(meta.agen.nama), ml, pH - 8);
      tx('Halaman ' + i + ' / ' + totalPages, pW - mr, pH - 8, { align: 'right' });
    }

    const nama = esc(meta.agen.nama || 'agen').replace(/\s+/g, '_');
    const tgl  = (meta.periode.mulai || '').replace(/-/g, '');
    pdf.save('RPL_KKNI_VI_' + nama + '_' + tgl + '.pdf');
    showToast('PDF berhasil diunduh!', 'success');
  } catch(e) {
    console.error('[RPL PDF]', e);
    showToast('Gagal buat PDF: ' + e.message, 'error');
  }
}

function downloadRplJson() {
  if (!_rplLastData) return;
  const blob = new Blob([JSON.stringify(_rplLastData, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  const nama = (_rplLastData.metadata?.agen?.nama || 'agen').replace(/\s+/g, '_');
  const tgl  = (_rplLastData.metadata?.periode?.mulai || '').replace(/-/g,'');
  a.href     = url;
  a.download = `RPL_KKNI_VI_${nama}_${tgl}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─────────────────────────────────────────────────────────
// NOTIFICATIONS
// ─────────────────────────────────────────────────────────
function updateNotifBadge(count) {
  const badge = document.getElementById('notif-badge');
  if (!badge) return;
  if (count > 0) { badge.textContent = count > 9 ? '9+' : count; badge.style.display = 'inline-flex'; }
  else badge.style.display = 'none';
}

async function loadNotifications() {
  try {
    const res = await API.get('/notifications');
    const notifs = res.data || [];
    updateNotifBadge(res.unread || 0);
    const panel = document.getElementById('notif-list');
    if (!panel) return;
    if (!notifs.length) { panel.innerHTML = emptyState('Belum ada notifikasi'); return; }
    panel.innerHTML = notifs.slice(0, 20).map(n => `
      <div onclick="markNotifRead('${n.Notif_ID}', '${n.Link_Type}', '${n.Link_ID}')"
           style="padding:12px 16px;border-bottom:1px solid rgba(255,255,255,0.05);cursor:pointer;background:${n.Is_Read==='TRUE'?'transparent':'rgba(212,168,83,0.05)'}">
        <div style="display:flex;align-items:flex-start;gap:10px">
          <span style="font-size:18px">${(n.Tipe==='buyer_request'||n.Tipe==='renter_request')?'🔔':n.Tipe==='komisi_request'?'💰':'📢'}</span>
          <div style="flex:1">
            <div style="font-size:13px;font-weight:${n.Is_Read==='TRUE'?'400':'600'};color:${n.Is_Read==='TRUE'?'rgba(255,255,255,0.55)':'#fff'}">${escapeHtml(n.Judul)}</div>
            <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:2px">${escapeHtml(n.Pesan||'')}</div>
            <div style="font-size:10px;color:rgba(255,255,255,0.25);margin-top:4px">${timeAgo(n.Created_At)}</div>
          </div>
          ${n.Is_Read!=='TRUE'?'<span style="width:6px;height:6px;border-radius:50%;background:#D4A853;flex-shrink:0;margin-top:4px"></span>':''}
        </div>
      </div>
    `).join('');
  } catch(e) { console.warn('Notif load error:', e.message); }
}

async function markNotifRead(notifId, linkType, linkId) {
  try {
    await API.patch('/notifications/' + notifId + '/read', {});
    if (linkType === 'lead' && linkId) navigateTo('leads');
    await loadNotifications();
  } catch(_) {}
}

async function markAllNotifRead() {
  try {
    await API.patch('/notifications/read-all', {});
    await loadNotifications();
    showToast('Semua notifikasi sudah dibaca', 'success');
  } catch(_) {}
}

// ─────────────────────────────────────────────────────────
// BUKU KONTAK WA
// ─────────────────────────────────────────────────────────
async function loadWAContacts() {
  const list = document.getElementById('wa-contacts-list');
  if (!list) return;
  list.innerHTML = '<div style="text-align:center;color:rgba(255,255,255,0.3);padding:40px 0;font-size:13px">Memuat...</div>';
  try {
    const res = await API.get('/wa-contacts');
    const contacts = res.data || [];
    if (!contacts.length) {
      list.innerHTML = `<div style="text-align:center;padding:40px 16px">
        <div style="font-size:32px;margin-bottom:12px">📒</div>
        <div style="color:rgba(255,255,255,0.4);font-size:13px;margin-bottom:8px">Buku kontak masih kosong</div>
        <div style="color:rgba(255,255,255,0.25);font-size:11px">Import kontak dari HP atau sync grup WA kamu</div>
      </div>`;
      return;
    }
    const groups   = contacts.filter(c => c.tipe === 'group');
    const personal = contacts.filter(c => c.tipe === 'personal');

    const renderSection = (title, icon, color, items) => {
      if (!items.length) return '';
      return `<div style="margin-bottom:4px">
        <div style="padding:10px 0 6px;font-size:10px;font-weight:700;color:rgba(255,255,255,0.3);letter-spacing:0.08em;text-transform:uppercase">
          ${icon} ${title} (${items.length})
        </div>
        ${items.map(c => `
          <div style="background:#131F38;border-radius:12px;padding:12px 14px;margin-bottom:8px;display:flex;align-items:center;gap:12px;border:1px solid rgba(255,255,255,0.06)">
            <div style="width:38px;height:38px;border-radius:50%;background:rgba(${color},0.12);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:16px">
              ${c.tipe === 'group' ? '👥' : '👤'}
            </div>
            <div style="flex:1;min-width:0">
              <div style="font-size:13px;font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(c.nama)}</div>
              <div style="font-size:10px;color:rgba(${color},0.8);margin-top:2px">${c.tipe === 'group' ? 'Grup WA' : c.nomor}</div>
            </div>
            <button onclick="deleteWAContact('${c.id}','${escapeHtml(c.nama).replace(/'/g,"\\'")}', this)"
              style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:8px;padding:6px 10px;color:#f87171;font-size:11px;cursor:pointer;flex-shrink:0">
              Hapus
            </button>
          </div>`).join('')}
      </div>`;
    };

    list.innerHTML =
      renderSection('Grup WA', '👥', '96,165,250', groups) +
      renderSection('Personal', '👤', '37,211,102', personal);
  } catch (e) {
    list.innerHTML = `<div style="text-align:center;color:#f87171;padding:30px 0;font-size:13px">Gagal memuat: ${e.message}</div>`;
  }
}

async function importWAContacts() {
  if (!('contacts' in navigator && 'ContactsManager' in window)) {
    showToast('Fitur pilih kontak tidak tersedia di browser ini. Gunakan Chrome di Android.', 'error');
    return;
  }
  try {
    const picked = await navigator.contacts.select(['name', 'tel'], { multiple: true });
    if (!picked || !picked.length) return;

    const numbers = picked.flatMap(c =>
      (c.tel || []).map(t => ({ nama: (c.name || [])[0] || t, nomor: t }))
    ).filter(c => c.nomor);

    if (!numbers.length) { showToast('Tidak ada nomor ditemukan', 'warning'); return; }

    showToast(`Memvalidasi ${numbers.length} nomor via WA...`, 'info');

    const res = await API.post('/wa-contacts/validate-import', { numbers });
    const { valid = [], invalid = [] } = res;

    if (!valid.length) {
      // Tampilkan debug info Fonnte jika ada
      if (res._debug) {
        console.warn('[WA-CONTACTS] Fonnte raw response:', res._debug);
        showToast(`Debug: Fonnte status=${res._debug.status} — cek console F12 untuk detail`, 'warning');
      } else {
        showToast(`Tidak ada nomor yang terdaftar di WA (${invalid.length} nomor dikirim ke Fonnte)`, 'error');
      }
      return;
    }

    const confirmed = confirm(
      `✅ ${valid.length} nomor terdaftar di WA\n` +
      `❌ ${invalid.length} nomor tidak ada di WA (akan diabaikan)\n\n` +
      `Simpan ${valid.length} kontak ke Buku Kontak?`
    );
    if (!confirmed) return;

    const saveRes = await API.post('/wa-contacts/import', { contacts: valid });
    showToast(`✅ ${saveRes.saved} kontak disimpan${saveRes.skipped ? ` · ${saveRes.skipped} sudah ada` : ''}`, 'success');
    await loadWAContacts();
  } catch (e) {
    showToast('Gagal import: ' + e.message, 'error');
  }
}

async function syncWAGroups() {
  const btn = document.querySelector('#page-wa-contacts button[onclick="syncWAGroups()"]');
  if (btn) { btn.disabled = true; btn.querySelector('span').textContent = 'Mengambil grup...'; }
  try {
    const res = await API.post('/wa-contacts/groups/sync', {});
    if (!res.groups || res.groups.length === 0) {
      showToast(res.message || 'Tidak ada grup ditemukan', 'info');
      return;
    }
    _showGroupPickerModal(res.groups);
  } catch (e) {
    showToast('Gagal Sync group : ' + e.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.querySelector('span').textContent = 'Sync Grup WA'; }
  }
}

function _showGroupPickerModal(groups) {
  document.getElementById('wa-group-picker-modal')?.remove();

  const newGroups  = groups.filter(g => !g.saved);
  const savedGroups = groups.filter(g => g.saved);

  const modal = document.createElement('div');
  modal.id = 'wa-group-picker-modal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:2000;display:flex;align-items:flex-end';
  modal.innerHTML = `
    <div style="background:#0f1928;border-radius:20px 20px 0 0;width:100%;max-height:85vh;display:flex;flex-direction:column;padding:0 0 env(safe-area-inset-bottom)">
      <div style="padding:16px 20px 12px;border-bottom:1px solid rgba(255,255,255,0.07)">
        <div style="width:36px;height:4px;background:rgba(255,255,255,0.15);border-radius:2px;margin:0 auto 14px"></div>
        <div style="display:flex;align-items:center;justify-content:space-between">
          <div>
            <div style="font-size:16px;font-weight:700;color:#fff">Pilih Grup WA</div>
            <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:2px">${groups.length} grup dari Fonnte · ${newGroups.length} belum disimpan</div>
          </div>
          <button onclick="document.getElementById('wa-group-picker-modal').remove()" style="width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,0.07);border:none;color:rgba(255,255,255,0.5);font-size:16px;cursor:pointer">✕</button>
        </div>
        ${newGroups.length > 0 ? `
        <div style="display:flex;gap:8px;margin-top:12px">
          <button onclick="_selectAllGroups(true)" style="flex:1;padding:7px;border-radius:8px;background:rgba(37,211,102,0.1);border:1px solid rgba(37,211,102,0.25);color:#25d366;font-size:12px;font-weight:600;cursor:pointer">Pilih Semua</button>
          <button onclick="_selectAllGroups(false)" style="flex:1;padding:7px;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);color:rgba(255,255,255,0.5);font-size:12px;cursor:pointer">Batal Semua</button>
        </div>` : ''}
      </div>

      <div style="overflow-y:auto;flex:1;padding:12px 16px">
        ${newGroups.length === 0 ? `<div style="text-align:center;padding:32px 16px;color:rgba(255,255,255,0.35);font-size:13px">Semua grup sudah ada di Buku Kontak</div>` : ''}
        ${newGroups.length > 0 ? `<div style="font-size:10px;font-weight:700;color:rgba(255,255,255,0.3);letter-spacing:0.08em;margin-bottom:8px">BELUM DISIMPAN</div>` : ''}
        ${newGroups.map(g => `
          <label style="display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.03);margin-bottom:6px;cursor:pointer">
            <input type="checkbox" class="wa-group-cb" data-id="${escapeHtml(g.id)}" data-name="${escapeHtml(g.name)}" checked
              style="width:18px;height:18px;accent-color:#25d366;cursor:pointer;flex-shrink:0">
            <div style="overflow:hidden">
              <div style="font-size:13px;font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">👥 ${escapeHtml(g.name)}</div>
              <div style="font-size:10px;color:rgba(255,255,255,0.35);margin-top:1px">${escapeHtml(g.id)}</div>
            </div>
          </label>`).join('')}
        ${savedGroups.length > 0 ? `
          <div style="font-size:10px;font-weight:700;color:rgba(255,255,255,0.2);letter-spacing:0.08em;margin:12px 0 8px">SUDAH DI BUKU KONTAK</div>
          ${savedGroups.map(g => `
          <div style="display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.015);margin-bottom:6px;opacity:0.5">
            <span style="font-size:16px">✅</span>
            <div style="font-size:13px;color:rgba(255,255,255,0.5);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">👥 ${escapeHtml(g.name)}</div>
          </div>`).join('')}` : ''}
      </div>

      ${newGroups.length > 0 ? `
      <div style="padding:12px 16px">
        <button onclick="_saveSelectedGroups()" id="wa-group-save-btn"
          style="width:100%;padding:14px;border-radius:12px;background:#25d366;border:none;color:#fff;font-size:15px;font-weight:700;cursor:pointer">
          Simpan Grup Terpilih
        </button>
      </div>` : ''}
    </div>
  `;
  document.body.appendChild(modal);
}

function _selectAllGroups(checked) {
  document.querySelectorAll('.wa-group-cb').forEach(cb => cb.checked = checked);
}

async function _saveSelectedGroups() {
  const selected = [...document.querySelectorAll('.wa-group-cb:checked')]
    .map(cb => ({ id: cb.dataset.id, name: cb.dataset.name }));

  if (selected.length === 0) {
    showToast('Pilih minimal 1 grup', 'error');
    return;
  }

  const btn = document.getElementById('wa-group-save-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan...'; }

  try {
    const res = await API.post('/wa-contacts/groups/save', { groups: selected });
    document.getElementById('wa-group-picker-modal')?.remove();
    showToast(`✅ ${res.saved} grup disimpan ke Buku Kontak`, 'success');
    await loadWAContacts();
  } catch (e) {
    showToast('Gagal simpan: ' + e.message, 'error');
    if (btn) { btn.disabled = false; btn.textContent = 'Simpan Grup Terpilih'; }
  }
}

async function deleteWAContact(id, nama, btnEl) {
  if (!confirm(`Hapus "${nama}" dari Buku Kontak?`)) return;
  btnEl.disabled = true; btnEl.textContent = '...';
  try {
    await API.delete(`/wa-contacts/${id}`);
    showToast(`"${nama}" dihapus`, 'success');
    await loadWAContacts();
  } catch (e) {
    showToast('Gagal hapus: ' + e.message, 'error');
    btnEl.disabled = false; btnEl.textContent = 'Hapus';
  }
}

// ─────────────────────────────────────────────────────────
// TEAM PAGE (Principal & Business Manager)
// ─────────────────────────────────────────────────────────
async function loadTeamPage() {
  const container = document.getElementById('page-team');
  if (!container) return;
  const role = STATE.user?.role;

  try {
    const [teamsRes, leadsStatsRes, listingStatsRes, agentsRes] = await Promise.allSettled([
      API.get('/teams'),
      API.get('/leads/stats/by-agent'),
      API.get('/listings/stats/by-agent'),
      API.get('/agents'),
    ]);

    const teams = teamsRes.status === 'fulfilled' ? (teamsRes.value?.data || []) : [];
    const leadsStats = leadsStatsRes.status === 'fulfilled' ? (leadsStatsRes.value?.data || []) : [];
    const listingStats = listingStatsRes.status === 'fulfilled' ? (listingStatsRes.value?.data || []) : [];
    const agentsList = agentsRes.status === 'fulfilled' ? (agentsRes.value?.data || []) : [];

    // Build name map: agentId → Nama
    const nameMap = {};
    agentsList.forEach(a => { if(a.ID) nameMap[a.ID] = a.Nama; if(a.id) nameMap[a.id] = a.Nama; });

    // Build lead & listing maps by agent
    const leadMap = {};
    leadsStats.forEach(a => { leadMap[a.agen_id] = a; });
    const listMap = {};
    listingStats.forEach(a => { listMap[a.agen_id] = a; });

    container.innerHTML = `
      <div style="padding:16px">
        ${role === 'principal' || role === 'superadmin' ? `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
          <span style="font-size:13px;color:rgba(255,255,255,0.5)">${teams.length} Tim aktif</span>
          <button onclick="openCreateTeamModal()" style="background:#D4A853;color:#0D1526;border:none;border-radius:10px;padding:8px 14px;font-size:12px;font-weight:700;cursor:pointer">+ Buat Tim</button>
        </div>` : ''}

        ${teams.length === 0 ? emptyState('Belum ada tim. Buat tim baru untuk mulai.') : teams.map(team => `
          <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:16px;padding:16px;margin-bottom:12px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
              <div>
                <div style="font-size:14px;font-weight:700;color:#fff">${escapeHtml(team.Nama_Team)}</div>
                <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:2px">BM: ${craHTML(team.BM_Nama||'-')}</div>
              </div>
              ${(role === 'principal' || role === 'superadmin' || role === 'admin') ? `
              <div style="display:flex;gap:6px">
                <button onclick="openEditTeamModal('${team.Team_ID}')" style="background:rgba(212,168,83,0.15);border:1px solid rgba(212,168,83,0.3);color:#D4A853;border-radius:8px;padding:6px 12px;font-size:11px;cursor:pointer">Edit</button>
                <button onclick="confirmDeleteTeam('${team.Team_ID}','${(team.Nama_Team||'').replace(/'/g,"\\'")}')" style="background:rgba(239,68,68,0.12);border:1px solid rgba(239,68,68,0.3);color:#f87171;border-radius:8px;padding:6px 12px;font-size:11px;cursor:pointer">Hapus</button>
              </div>` : ''}
            </div>

            <!-- Leads stats per agent -->
            <div style="font-size:11px;color:rgba(255,255,255,0.35);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px">Leads Anggota</div>
            ${(team.member_ids || []).map(agentId => {
              const ls = leadMap[agentId] || { agen_nama: nameMap[agentId] || '(Akun Dihapus)', total: 0, hot: 0, deal: 0 };
              const li = listMap[agentId] || { total: 0 };
              return `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:8px;background:rgba(255,255,255,0.02);border-radius:8px;margin-bottom:4px">
                <span style="font-size:12px;color:rgba(255,255,255,0.7)">${craHTML(ls.agen_nama||agentId)}</span>
                <div style="display:flex;gap:12px">
                  <span style="font-size:11px;color:rgba(255,255,255,0.4)">🏠 ${li.total}</span>
                  <span style="font-size:11px;color:#A855F7">Leads: ${ls.total}</span>
                  <span style="font-size:11px;color:#EF4444">Hot: ${ls.hot}</span>
                  <span style="font-size:11px;color:#22C55E">Deal: ${ls.deal}</span>
                </div>
              </div>`;
            }).join('') || '<div style="font-size:11px;color:rgba(255,255,255,0.3);padding:8px">Belum ada anggota</div>'}
          </div>
        `).join('')}
      </div>

      <!-- Create/Edit Team Modal -->
      <div id="team-modal-overlay" class="hidden" onclick="closeTeamModal()" style="position:fixed;inset:0;z-index:50;background:rgba(0,0,0,0.7)"></div>
      <div id="team-modal" class="hidden" style="position:fixed;bottom:0;left:0;right:0;z-index:51;background:#141E35;border-radius:20px 20px 0 0;padding:24px;max-height:85vh;overflow-y:auto">
        <h3 id="team-modal-title" style="color:#fff;font-size:16px;font-weight:700;margin-bottom:20px">Buat Tim Baru</h3>
        <input id="tm-nama" placeholder="Nama Tim" style="width:100%;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);color:#fff;border-radius:10px;padding:12px;font-size:14px;margin-bottom:12px;box-sizing:border-box">
        <div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:6px">Pilih Business Manager <span style="color:#D4A853">(maks. 2)</span>:</div>
        <div id="tm-bm-list" style="max-height:140px;overflow-y:auto;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:4px;margin-bottom:12px"></div>
        <div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:8px">Pilih Anggota Tim:</div>
        <div id="tm-members-list" style="max-height:200px;overflow-y:auto;margin-bottom:16px"></div>
        <button onclick="saveTeam()" style="width:100%;background:#D4A853;color:#0D1526;border:none;border-radius:12px;padding:14px;font-size:14px;font-weight:700;cursor:pointer">Simpan Tim</button>
      </div>
    `;

  } catch(e) {
    container.innerHTML = '<p style="color:rgba(255,255,255,0.4);padding:20px;text-align:center">Gagal memuat data tim: ' + e.message + '</p>';
  }
}

let _teamEditId = null;
let _allAgentsList = [];

async function openCreateTeamModal() {
  _teamEditId = null;
  document.getElementById('team-modal-title').textContent = 'Buat Tim Baru';
  document.getElementById('tm-nama').value = '';
  await loadAgentsForModal();
  document.getElementById('team-modal-overlay').classList.remove('hidden');
  document.getElementById('team-modal').classList.remove('hidden');
}

async function openEditTeamModal(teamId) {
  _teamEditId = teamId;
  document.getElementById('team-modal-title').textContent = 'Edit Tim';
  try {
    const res = await API.get('/teams/' + teamId);
    const team = res.data || {};
    document.getElementById('tm-nama').value = team.Nama_Team || '';
    let bmIds = [];
    try { const p = JSON.parse(team.BM_ID||'[]'); bmIds = Array.isArray(p)?p:(p?[p]:[]); } catch { bmIds = team.BM_ID?[team.BM_ID]:[]; }
    await loadAgentsForModal(bmIds, team.member_ids || []);
    document.getElementById('team-modal-overlay').classList.remove('hidden');
    document.getElementById('team-modal').classList.remove('hidden');
  } catch(e) { showToast('Gagal memuat data tim', 'error'); }
}

async function loadAgentsForModal(selectedBMs = [], selectedMembers = []) {
  try {
    const res = await API.get('/teams/members/available');
    _allAgentsList = res.data || [];
    const bms = _allAgentsList.filter(a => a.Role === 'business_manager');
    const members = _allAgentsList.filter(a => ['agen','koordinator','admin'].includes(a.Role));
    const bmList = document.getElementById('tm-bm-list');
    bmList.innerHTML = bms.length === 0
      ? '<p style="color:rgba(255,255,255,0.4);font-size:12px;padding:8px">Tidak ada BM tersedia</p>'
      : bms.map(a => `
        <label style="display:flex;align-items:center;gap:10px;padding:8px;cursor:pointer">
          <input type="checkbox" value="${a.ID}" ${selectedBMs.includes(a.ID)?'checked':''} style="accent-color:#D4A853" onchange="limitBMSelection(this)">
          <span style="font-size:13px;color:rgba(255,255,255,0.8)">${escapeHtml(a.Nama)} <span style="color:rgba(255,255,255,0.3);font-size:11px">BM</span></span>
        </label>
      `).join('');
    const memberList = document.getElementById('tm-members-list');
    memberList.innerHTML = members.map(a => `
      <label style="display:flex;align-items:center;gap:10px;padding:8px;cursor:pointer">
        <input type="checkbox" value="${a.ID}" ${selectedMembers.includes(a.ID)?'checked':''} style="accent-color:#D4A853">
        <span style="font-size:13px;color:rgba(255,255,255,0.8)">${escapeHtml(a.Nama)} <span style="color:rgba(255,255,255,0.3);font-size:11px">${a.Role}</span></span>
      </label>
    `).join('');
  } catch(e) { document.getElementById('tm-members-list').innerHTML = '<p style="color:rgba(255,255,255,0.4);font-size:12px">Gagal memuat agen</p>'; }
}

function limitBMSelection(checkbox) {
  const checked = document.querySelectorAll('#tm-bm-list input[type=checkbox]:checked');
  if (checked.length > 2) {
    checkbox.checked = false;
    showToast('Maksimal 2 Business Manager per tim', 'error');
  }
}

function closeTeamModal() {
  document.getElementById('team-modal-overlay').classList.add('hidden');
  document.getElementById('team-modal').classList.add('hidden');
}

async function confirmDeleteTeam(teamId, teamName) {
  const ok = confirm(`Hapus tim "${teamName}"?\n\nAnggota tim tidak akan terhapus, hanya struktur timnya saja.`);
  if (!ok) return;
  try {
    await API.delete(`/teams/${teamId}`);
    showToast('✅ Tim berhasil dihapus', 'success');
    // Reload teams section
    const container = document.getElementById('admin-dash-content');
    if (container) {
      const activeSection = container.querySelector('[data-section="teams"]');
      if (activeSection || STATE.currentPage === 'dashboard') {
        await loadAdminDashboard();
      }
    }
  } catch (e) {
    showToast('Gagal hapus tim: ' + e.message, 'error');
  }
}


async function saveTeam() {
  const nama = document.getElementById('tm-nama').value.trim();
  const bmCheckboxes = document.querySelectorAll('#tm-bm-list input[type=checkbox]:checked');
  const bm_ids = [...bmCheckboxes].map(c => c.value);
  const memberCheckboxes = document.querySelectorAll('#tm-members-list input[type=checkbox]:checked');
  const member_ids = [...memberCheckboxes].map(c => c.value);
  if (!nama) { showToast('Nama tim wajib diisi', 'error'); return; }
  try {
    if (_teamEditId) {
      await API.put('/teams/' + _teamEditId, { Nama_Team: nama, BM_IDs: bm_ids, member_ids });
    } else {
      await API.post('/teams', { Nama_Team: nama, BM_IDs: bm_ids, member_ids });
    }
    showToast(_teamEditId ? 'Tim diupdate' : 'Tim berhasil dibuat', 'success');
    closeTeamModal();
    await loadTeamPage();
  } catch(e) { showToast('Gagal simpan tim: ' + e.message, 'error'); }
}

function timeAgo(isoStr) {
  if (!isoStr) return '';
  const diff = Date.now() - new Date(isoStr);
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Baru saja';
  if (m < 60) return m + ' menit lalu';
  const h = Math.floor(m / 60);
  if (h < 24) return h + ' jam lalu';
  return Math.floor(h / 24) + ' hari lalu';
}

// ── Hapus Team ────────────────────────────────────────────
// ════════════════════════════════════════════════════════════
// PRIMARY FEATURE — app-mobile.js patch
// Tambahkan di bagian bawah app-mobile.js
// ════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────────────────
let _projectsData       = [];     // cache semua proyek
let _currentProjectId   = null;   // proyek yang sedang dibuka
let _projectPhotoSlot   = 1;      // slot foto yang sedang diupload
let _projectPhotos      = { 1: { url: '', cloudId: '' }, 2: { url: '', cloudId: '' }, 3: { url: '', cloudId: '' }, 4: { url: '', cloudId: '' } };
let _projectBundle      = null;   // sosmed bundle dari API
const MANAGE_ROLES_PRIMARY = ['superadmin', 'principal', 'admin', 'koordinator'];
let _korModalSlot = 1;          // slot koordinator yang sedang diedit (1|2|'new_project')

// Listing photo state — multi-select + reorder
// Each entry: { _file: File|null, _preview: dataUrl|null, existingUrl: string|null }
let _listingPhotos = [null, null, null];
let _korCandidates = [];        // cache kandidat koordinator

// ─────────────────────────────────────────────────────────
// NAVIGATION HOOK — integrasi ke navigateTo()
// Tambahkan ke dalam switch/case navigateTo yang sudah ada
// ─────────────────────────────────────────────────────────
// Di dalam navigateTo(page), tambahkan case:
//   case 'primary': loadPrimaryPage(); break;
//
// Di checkAdminMenu(), tambahkan:
//   if (['superadmin','principal','admin','agen'].includes(role)) {
//     document.getElementById('nav-primary')?.style.removeProperty('display');
//     document.getElementById('sb-primary')?.style.removeProperty('display');
//   }
//   if (MANAGE_ROLES_PRIMARY.includes(role)) {
//     document.getElementById('btn-add-project')?.style.removeProperty('display');
//     document.getElementById('primary-filter-status').style.display = '';
//     document.getElementById('pd-admin-actions').style.display = '';
//   }

// ─────────────────────────────────────────────────────────
// LOAD PAGE
// ─────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────
// PRIMARY CUSTOM DROPDOWN
// ─────────────────────────────────────────────────────────
function togglePrimaryDropdown(type) {
  const dd = document.getElementById(`primary-dropdown-${type}`);
  if (!dd) return;
  const isOpen = dd.style.display !== 'none';
  // Tutup semua dulu
  ['tipe','status'].forEach(t => {
    const el = document.getElementById(`primary-dropdown-${t}`);
    if (el) el.style.display = 'none';
  });
  if (!isOpen) dd.style.display = 'block';
}

function setPrimaryFilter(type, value, label) {
  const input = document.getElementById(`primary-filter-${type}`);
  const labelEl = document.getElementById(`primary-filter-${type}-label`);
  const dd = document.getElementById(`primary-dropdown-${type}`);
  if (input) input.value = value;
  if (labelEl) {
    labelEl.textContent = label;
    labelEl.style.color = value ? '#D4A853' : '#fff';
  }
  if (dd) dd.style.display = 'none';
  filterProjects();
}

// Tutup dropdown kalau klik di luar
document.addEventListener('click', (e) => {
  if (!e.target.closest('#wrap-filter-tipe') && !e.target.closest('#wrap-filter-status')) {
    ['tipe','status'].forEach(t => {
      const el = document.getElementById(`primary-dropdown-${t}`);
      if (el) el.style.display = 'none';
    });
  }
});

async function loadPrimaryPage() {
  const role      = STATE.user?.role;
  const canManage = MANAGE_ROLES_PRIMARY.includes(role);
  const canFilter = ['superadmin', 'principal', 'admin'].includes(role);

  const addBtn = document.getElementById('btn-add-project');
  if (addBtn) addBtn.style.display = canManage ? 'flex' : 'none';

  const migrateBtn = document.getElementById('btn-migrate-listings');
  if (migrateBtn) migrateBtn.style.display = role === 'superadmin' ? 'inline-flex' : 'none';

  const filterStatusWrap = document.getElementById('wrap-filter-status');
  if (filterStatusWrap) filterStatusWrap.style.display = canFilter ? '' : 'none';

  await fetchProjects();
}

async function fetchProjects(silent = false) {
  if (!silent) renderProjectSkeletons();
  try {
    const params = new URLSearchParams();
    const role = STATE.user?.role;
    if (role === 'agen') params.set('status', 'Publish');
    const search = document.getElementById('primary-search')?.value?.trim();
    const tipe   = document.getElementById('primary-filter-tipe')?.value;
    const status = document.getElementById('primary-filter-status')?.value;
    if (search) params.set('search', search);
    if (tipe)   params.set('tipe', tipe);
    if (status) params.set('status', status);

    const res = await API.get('/projects?' + params.toString());
    _projectsData = res.data || [];
    window._projectsData = _projectsData;
    renderProjectGrid(_projectsData);
  } catch (e) {
    showToast('Gagal load proyek: ' + e.message, 'error');
    renderProjectGrid([]);
  }
}

function renderProjectSkeletons() {
  const grid = document.getElementById('primary-grid');
  if (!grid) return;
  grid.innerHTML = [1, 2, 3].map(() =>
    `<div style="height:280px;border-radius:16px;background:rgba(255,255,255,0.04);animation:pulse 1.5s infinite"></div>`
  ).join('');
  document.getElementById('primary-empty').style.display = 'none';
}

function renderProjectGrid(projects) {
  const grid  = document.getElementById('primary-grid');
  const empty = document.getElementById('primary-empty');
  if (!grid) return;

  if (!projects.length) {
    grid.innerHTML = '';
    if (empty) empty.style.display = 'block';
    return;
  }
  if (empty) empty.style.display = 'none';

  grid.innerHTML = projects.map(p => buildProjectCard(p)).join('');
}

function buildProjectCard(p) {
  const statusColor = p.Status === 'Publish' ? '#4ade80' : '#94a3b8';
  const statusBg    = p.Status === 'Publish' ? 'rgba(34,197,94,0.12)' : 'rgba(148,163,184,0.1)';
  const tipeEmoji   = { Rumah: '🏡', Ruko: '🏪', Apartemen: '🏢', Gudang: '🏭' }[p.Tipe_Properti] || '🏠';
  const foto        = p.Foto_1_URL || '';
  const cara        = p.Cara_Bayar ? p.Cara_Bayar.split(',').join(' · ') : '—';
  const spColor     = p.Status_Project === 'Pending' ? '#fbbf24' : p.Status_Project === 'Nonaktif' ? '#f87171' : '#4ade80';
  const spBg        = p.Status_Project === 'Pending' ? 'rgba(251,191,36,0.12)' : p.Status_Project === 'Nonaktif' ? 'rgba(248,113,113,0.12)' : 'rgba(34,197,94,0.1)';
  const korNama     = [p.Koordinator_Nama, p.Koordinator2_Nama].filter(Boolean).join(' & ') || '';

  return `
  <div onclick="openProjectDetail('${escapeHtml(p.ID)}')"
    style="background:#0D1E36;border:1px solid rgba(255,255,255,0.07);border-radius:16px;overflow:hidden;cursor:pointer;transition:all 0.2s"
    onmouseenter="this.style.borderColor='rgba(212,168,83,0.35)'"
    onmouseleave="this.style.borderColor='rgba(255,255,255,0.07)'">

    <!-- Foto -->
    <div style="height:160px;background:#131F38;position:relative;overflow:hidden">
      ${foto
        ? `<img src="${escapeHtml(foto)}" alt="" style="width:100%;height:100%;object-fit:cover"/>`
        : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:40px">${tipeEmoji}</div>`}
      <!-- Status badge -->
      <span style="position:absolute;top:10px;left:10px;padding:3px 10px;border-radius:20px;font-size:10px;font-weight:700;background:${statusBg};color:${statusColor};border:1px solid ${statusColor}33">
        ${p.Status || 'Draft'}
      </span>
      ${p.Status_Project ? `<span style="position:absolute;top:10px;left:${p.Status === 'Publish' ? '80px' : '72px'};padding:3px 10px;border-radius:20px;font-size:10px;font-weight:700;background:${spBg};color:${spColor};border:1px solid ${spColor}33">${p.Status_Project}</span>` : ''}
      ${p.Foto_2_URL
        ? `<img src="${escapeHtml(p.Foto_2_URL)}" style="position:absolute;bottom:8px;right:8px;width:46px;height:46px;border-radius:8px;object-fit:cover;border:2px solid rgba(255,255,255,0.2)"/>`
        : ''}
    </div>

    <!-- Content -->
    <div style="padding:14px">
      <p style="color:rgba(255,255,255,0.4);font-size:10px;margin:0 0 3px;text-transform:uppercase;letter-spacing:1px">${escapeHtml(p.Kode_Proyek)}</p>
      <h3 style="font-family:'DM Serif Display',serif;font-size:15px;color:#fff;margin:0 0 3px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${escapeHtml(p.Nama_Proyek)}</h3>
      <p style="color:#D4A853;font-size:12px;font-weight:600;margin:0 0 4px">${escapeHtml(p.Nama_Developer)}</p>
      ${(p.Kota || p.Kecamatan) ? `<p style="color:rgba(255,255,255,0.4);font-size:11px;margin:0 0 8px">📍 ${escapeHtml([p.Kecamatan, p.Kota].filter(Boolean).join(', '))}</p>` : '<div style="margin-bottom:10px"></div>'}

      <div style="display:flex;align-items:center;justify-content:space-between">
        <div>
          <p style="color:#fff;font-size:14px;font-weight:700;margin:0">${escapeHtml(p.Harga_Format || 'On Request')}</p>
          <p style="color:rgba(255,255,255,0.4);font-size:11px;margin:2px 0 0">${tipeEmoji} ${escapeHtml(p.Tipe_Properti)} · ${escapeHtml(cara)}</p>
          ${korNama ? `<p style="color:rgba(212,168,83,0.7);font-size:10px;margin:3px 0 0"><i class="fa-solid fa-user-tie" style="font-size:9px;margin-right:3px"></i>${[p.Koordinator_Nama, p.Koordinator2_Nama].filter(Boolean).map(n => craHTML(n)).join(' & ')}</p>` : ''}
        </div>
        <div style="background:rgba(212,168,83,0.1);border:1px solid rgba(212,168,83,0.2);border-radius:8px;padding:6px 12px;font-size:12px;color:#D4A853;font-weight:600">
          Detail →
        </div>
      </div>
    </div>
  </div>`;
}

// ─────────────────────────────────────────────────────────
// FILTER
// ─────────────────────────────────────────────────────────
function filterProjects() {
  if (!_projectsData?.length) return;
  const search = (document.getElementById('primary-search')?.value || '').toLowerCase();
  const tipe   = document.getElementById('primary-filter-tipe')?.value || '';
  const status = document.getElementById('primary-filter-status')?.value || '';

  const filtered = _projectsData.filter(p => {
    const matchSearch = !search || [p.Nama_Proyek, p.Nama_Developer, p.Deskripsi, p.Kota, p.Kecamatan].join(' ').toLowerCase().includes(search);
    const matchTipe   = !tipe   || p.Tipe_Properti === tipe;
    const matchStatus = !status || p.Status === status;
    return matchSearch && matchTipe && matchStatus;
  });

  renderProjectGrid(filtered);
}

// ─────────────────────────────────────────────────────────
// DETAIL MODAL
// ─────────────────────────────────────────────────────────
async function openProjectDetail(id) {
  _currentProjectId = id;
  window._currentProjectId = id;
  const project = _projectsData.find(p => p.ID === id) || await loadProjectById(id);
  if (!project) return showToast('Proyek tidak ditemukan', 'error');

  // Isi konten
  setEl('pd-nama-proyek', project.Nama_Proyek || '');
  setEl('pd-developer',   project.Nama_Developer || '');
  setEl('pd-harga',       project.Harga_Format || project.Harga_Mulai || 'On Request');
  setEl('pd-deskripsi',   project.Deskripsi || '(tidak ada deskripsi)');
  setEl('pd-tipe-badge',  (({ Rumah: '🏡', Ruko: '🏪', Apartemen: '🏢', Gudang: '🏭' }[project.Tipe_Properti] || '🏠') + ' ' + (project.Tipe_Properti || '')));
  setEl('pd-cara-badge',  '💳 ' + (project.Cara_Bayar || '').replace(/,/g, ' · ') || '—');

  // Lokasi (Kota + Kecamatan)
  const lokasiEl   = document.getElementById('pd-lokasi');
  const lokasiText = document.getElementById('pd-lokasi-text');
  const lokasiStr  = [project.Kecamatan, project.Kota].filter(Boolean).join(', ');
  if (lokasiEl && lokasiText) {
    if (lokasiStr) { lokasiText.textContent = lokasiStr; lokasiEl.style.display = ''; }
    else { lokasiEl.style.display = 'none'; }
  }

  // Status badge
  const badge = document.getElementById('pd-status-badge');
  if (badge) {
    badge.textContent = project.Status || 'Draft';
    badge.style.cssText = project.Status === 'Publish'
      ? 'position:absolute;top:12px;left:12px;padding:3px 12px;border-radius:20px;font-size:11px;font-weight:700;background:rgba(34,197,94,0.2);color:#4ade80;border:1px solid rgba(34,197,94,0.4)'
      : 'position:absolute;top:12px;left:12px;padding:3px 12px;border-radius:20px;font-size:11px;font-weight:700;background:rgba(148,163,184,0.15);color:#94a3b8;border:1px solid rgba(148,163,184,0.3)';
  }

  // Foto
  const foto1 = document.getElementById('pd-foto1');
  const foto2 = document.getElementById('pd-foto2-thumb');
  if (foto1) {
    if (project.Foto_1_URL) { foto1.src = project.Foto_1_URL; foto1.style.display = ''; }
    else { foto1.style.display = 'none'; }
  }
  if (foto2) {
    if (project.Foto_2_URL) { foto2.src = project.Foto_2_URL; foto2.style.display = ''; }
    else { foto2.style.display = 'none'; }
  }
  const foto3 = document.getElementById('pd-foto3-thumb');
  if (foto3) {
    if (project.Foto_3_URL) { foto3.src = project.Foto_3_URL; foto3.style.display = ''; }
    else { foto3.style.display = 'none'; }
  }
  const foto4 = document.getElementById('pd-foto4-thumb');
  if (foto4) {
    if (project.Foto_4_URL) { foto4.src = project.Foto_4_URL; foto4.style.display = ''; }
    else { foto4.style.display = 'none'; }
  }

  // Admin actions visibility
  const role          = STATE.user?.role;
  const canManage      = MANAGE_ROLES_PRIMARY.includes(role);
  const canManageNoKor = ['superadmin', 'principal', 'admin'].includes(role);
  // Koordinator bisa edit proyek miliknya sendiri
  const isOwnProject   = role === 'koordinator' && (
    project.Koordinator_ID  === STATE.user?.id ||
    project.Koordinator2_ID === STATE.user?.id
  );
  const canEdit = canManageNoKor || isOwnProject;

  const adminDiv = document.getElementById('pd-admin-actions');
  if (adminDiv) adminDiv.style.display = canEdit ? 'flex' : 'none';

  // Tombol Edit: koordinator proyek sendiri + admin/principal/SA
  const editBtn = document.getElementById('pd-edit-btn');
  if (editBtn) editBtn.style.display = canEdit ? '' : 'none';

  // Tombol Publish: hanya admin/principal/SA
  const pubBtn = document.getElementById('pd-publish-btn');
  if (pubBtn) {
    pubBtn.style.display = canManageNoKor ? '' : 'none';
    pubBtn.textContent = project.Status === 'Publish' ? '📴 Sembunyikan' : '🌐 Publish';
    pubBtn.style.color = project.Status === 'Publish' ? '#f87171' : '#4ade80';
  }

  const delBtn = document.getElementById('pd-delete-btn');
  if (delBtn) delBtn.style.display = canManageNoKor ? '' : 'none';

  // Badge Status_Project
  const spBadge = document.getElementById('pd-status-project-badge');
  if (spBadge && project.Status_Project) {
    const spColor = project.Status_Project === 'Pending' ? '#fbbf24' : project.Status_Project === 'Nonaktif' ? '#f87171' : '#4ade80';
    const spBg    = project.Status_Project === 'Pending' ? 'rgba(251,191,36,0.2)' : project.Status_Project === 'Nonaktif' ? 'rgba(248,113,113,0.15)' : 'rgba(34,197,94,0.15)';
    spBadge.textContent = project.Status_Project;
    spBadge.style.cssText = `position:absolute;top:12px;left:80px;padding:4px 12px;border-radius:20px;font-size:11px;font-weight:700;background:${spBg};color:${spColor};border:1px solid ${spColor}44;display:block`;
  } else if (spBadge) { spBadge.style.display = 'none'; }

  // Seksi koordinator
  const korSection = document.getElementById('pd-koordinator-section');
  const hasKor = project.Koordinator_ID || project.Koordinator2_ID;
  if (korSection) korSection.style.display = (hasKor || canManageNoKor) ? '' : 'none';
  const _kor1El = document.getElementById('pd-kor1-nama');
  const _kor2El = document.getElementById('pd-kor2-nama');
  if (_kor1El) _kor1El.innerHTML = craHTML(project.Koordinator_Nama  || '(belum ada)');
  if (_kor2El) _kor2El.innerHTML = craHTML(project.Koordinator2_Nama || '(belum ada)');
  const kor1Btn = document.getElementById('pd-kor1-btn');
  const kor2Btn = document.getElementById('pd-kor2-btn');
  if (kor1Btn) kor1Btn.style.display = canManageNoKor ? '' : 'none';
  if (kor2Btn) kor2Btn.style.display = canManageNoKor ? '' : 'none';

  // Tombol Approve — hanya principal/SA saat Status_Project=Pending
  const approveSection = document.getElementById('pd-approve-section');
  if (approveSection) {
    const canApprove = ['superadmin', 'principal'].includes(role) && project.Status_Project === 'Pending';
    approveSection.style.display = canApprove ? '' : 'none';
  }

  // Referral section — principal/superadmin only
  const refSection = document.getElementById('pd-referral-section');
  if (refSection) refSection.style.display = ['superadmin','principal'].includes(role) ? '' : 'none';

  // Hit agen section — koordinator proyek, principal, SA
  const hitSection = document.getElementById('pd-hit-section');
  const hitList    = document.getElementById('pd-hit-list');
  if (hitSection) {
    const canSeeHit = ['superadmin','principal'].includes(role) ||
      (role === 'koordinator' && (project.Koordinator_ID === STATE.user?.id || project.Koordinator2_ID === STATE.user?.id));
    // Sederhananya: koordinator dan ke atas semua bisa lihat
    hitSection.style.display = ['superadmin','principal','admin','koordinator'].includes(role) ? '' : 'none';
  }
  if (hitList) hitList.innerHTML = ''; // reset setiap buka

  // Reset shortlink box
  document.getElementById('pd-shortlink-box').style.display = 'none';
  document.getElementById('pd-referral-list').innerHTML = '';

  // Tombol ViGen — disembunyikan sementara (ViGen service offline)
  const viGenBtn = document.getElementById('pd-vigen-btn');
  if (viGenBtn) viGenBtn.style.display = 'none';
  const aiScriptBtn = document.getElementById('pd-aiscript-btn');
  if (aiScriptBtn) aiScriptBtn.style.display = '';

  // Seksi PA — tampil untuk semua role, tombol IG/FB muncul untuk semua
  const paSection = document.getElementById('pd-pa-section');
  if (paSection) paSection.style.display = '';

  const igReelsBtn = document.getElementById('pd-ig-reels-btn');
  const igStoryBtn = document.getElementById('pd-ig-story-btn');
  const fbPostBtn  = document.getElementById('pd-fb-post-btn');
  if (igReelsBtn) igReelsBtn.style.display = '';
  if (igStoryBtn) igStoryBtn.style.display = '';
  if (fbPostBtn)  fbPostBtn.style.display  = '';
  const threadsBtn = document.getElementById('pd-threads-btn');
  if (threadsBtn) threadsBtn.style.display = '';

  openModal('modal-project-detail');
}

async function loadProjectById(id) {
  try {
    const res = await API.get('/projects/' + id);
    return res.data;
  } catch { return null; }
}

function toggleDetailPhoto(fotoNum) {
  const f1 = document.getElementById('pd-foto1');
  if (!f1) return;
  const project = _projectsData.find(p => p.ID === _currentProjectId);
  if (!project) return;
  const urls = [
    project.Foto_1_URL || '',
    project.Foto_2_URL || '',
    project.Foto_3_URL || '',
    project.Foto_4_URL || '',
  ];
  // If called with a specific foto number (1-4), switch to that photo
  if (fotoNum >= 1 && fotoNum <= 4 && urls[fotoNum - 1]) {
    f1.src = urls[fotoNum - 1];
    return;
  }
  // Fallback: cycle to next available photo
  const cur = f1.src;
  const available = urls.filter(Boolean);
  if (available.length < 2) return;
  const idx = available.indexOf(cur);
  f1.src = available[(idx + 1) % available.length];
}

// ─────────────────────────────────────────────────────────
// SHORTLINK
// ─────────────────────────────────────────────────────────
async function generateProjectShortlink() {
  if (!_currentProjectId) return;
  try {
    showToast('Membuat shortlink...', 'info');
    const res = await API.get('/projects/' + _currentProjectId + '/shortlink');
    const ref = res.data;

    const box     = document.getElementById('pd-shortlink-box');
    const urlCode = document.getElementById('pd-shortlink-url');
    if (box && urlCode) {
      urlCode.textContent = ref.Short_URL || '';
      box.style.display   = '';
    }
    showToast('✅ Shortlink siap!', 'success');
  } catch (e) {
    showToast('Gagal buat shortlink: ' + e.message, 'error');
  }
}

async function copyProjectShortlink() {
  const url = document.getElementById('pd-shortlink-url')?.textContent;
  if (!url) return;
  try { await navigator.clipboard.writeText(url); }
  catch { document.execCommand('copy'); }
  showToast('✅ Shortlink disalin!', 'success');
}

// ─────────────────────────────────────────────────────────
// REFERRAL STATS
// ─────────────────────────────────────────────────────────
async function loadReferralStats() {
  if (!_currentProjectId) return;
  const list = document.getElementById('pd-referral-list');
  if (!list) return;
  list.innerHTML = '<p style="color:rgba(255,255,255,0.4);font-size:12px;text-align:center;padding:8px">Memuat...</p>';
  try {
    const res  = await API.get('/projects/' + _currentProjectId + '/referrals');
    const data = res.data || [];
    if (!data.length) {
      list.innerHTML = '<p style="color:rgba(255,255,255,0.3);font-size:12px;text-align:center;padding:8px">Belum ada klik</p>';
      return;
    }
    list.innerHTML = `
      <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;overflow:hidden">
        <div style="padding:8px 14px;border-bottom:1px solid rgba(255,255,255,0.05);display:flex;justify-content:space-between">
          <span style="color:rgba(255,255,255,0.4);font-size:11px;text-transform:uppercase;letter-spacing:1px">Agen</span>
          <span style="color:rgba(255,255,255,0.4);font-size:11px;text-transform:uppercase;letter-spacing:1px">Klik</span>
        </div>
        ${data.map((r, i) => `
          <div style="padding:10px 14px;border-bottom:1px solid rgba(255,255,255,0.04);display:flex;align-items:center;justify-content:space-between;gap:8px">
            <div style="display:flex;align-items:center;gap:8px">
              <span style="font-size:11px;color:#D4A853;font-weight:700;min-width:20px">#${i + 1}</span>
              <span style="color:#fff;font-size:13px">${craHTML(r.Agen_Nama || r.Agen_ID)}</span>
            </div>
            <span style="color:#D4A853;font-size:14px;font-weight:700">${r.Click_Count || 0}</span>
          </div>`).join('')}
      </div>`;
  } catch (e) {
    list.innerHTML = `<p style="color:#ef4444;font-size:12px;text-align:center">${e.message}</p>`;
  }
}

// ─────────────────────────────────────────────────────────
// SHARE WA — PROJECT (dengan picker WA / WA Business)
// ─────────────────────────────────────────────────────────
function _buildProjectShareText(project) {
  const tipeEmoji = { Rumah: '🏡', Ruko: '🏪', Apartemen: '🏢', Gudang: '🏭' }[project.Tipe_Properti] || '🏠';
  const cara        = (project.Cara_Bayar || '').replace(/,/g, ', ');
  const agentNama   = STATE.user?.nama || '';
  const agentKantor = (STATE.user?.nama_kantor || '').replace(/^MANSION\s*:\s*/i, 'Mansion ').trim();
  let agentWA     = (STATE.user?.no_wa || STATE.user?.No_WA || '').replace(/\D/g, '');
  if (agentWA.startsWith('0')) agentWA = '62' + agentWA.slice(1);
  else if (agentWA && !agentWA.startsWith('62')) agentWA = '62' + agentWA;
  let agentWABiz  = (STATE.user?.no_wa_biz || '').replace(/\D/g, '');
  if (agentWABiz.startsWith('0')) agentWABiz = '62' + agentWABiz.slice(1);
  else if (agentWABiz && !agentWABiz.startsWith('62')) agentWABiz = '62' + agentWABiz;
  const agentId     = STATE.user?.id || '';

  const projectSlug = _makeSlug(project.Nama_Proyek || '', project.ID || '');
  const projectUrl  = `${SITE_URL}/projects/${projectSlug}`;
  const agentSlug   = agentNama.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, '-').trim();
  const agentUrl    = agentId ? `${SITE_URL}/agents/${agentSlug}` : '';

  return `${tipeEmoji} *${project.Nama_Proyek}*\n`
    + `Developer: *${project.Nama_Developer}*\n`
    + `Tipe: ${project.Tipe_Properti} | Mulai *${project.Harga_Format || 'On Request'}*\n`
    + `💳 ${cara}\n\n`
    + (project.Deskripsi ? project.Deskripsi.slice(0, 250) + (project.Deskripsi.length > 250 ? '...' : '') + '\n\n' : '')
    + `🔗 *Detail Lengkap:*\n${projectUrl}\n\n`
    + `*Hubungi Agen:*\n`
    + `👤 ${agentNama}\n`
    + (agentKantor ? `🏢 ${agentKantor}\n` : '')
    + (agentWA    ? `📱 : +${agentWA}\n` : '')
    + (agentWABiz ? `💼 : +${agentWABiz}\n` : '')
    + (agentUrl   ? `🌐 Profil Agen: ${agentUrl}\n` : '');
}

function openShareProjectWAPicker() {
  const existing = document.getElementById('wa-project-picker-popup');
  if (existing) { existing.remove(); return; }

  const popup = document.createElement('div');
  popup.id = 'wa-project-picker-popup';
  popup.style.cssText = `
    position:fixed;bottom:160px;left:50%;transform:translateX(-50%);
    background:#141E35;border:1px solid rgba(212,168,83,0.4);border-radius:16px;
    padding:16px;z-index:9999;width:280px;box-shadow:0 8px 32px rgba(0,0,0,0.5);
  `;
  const _pNoWA  = (STATE.user?.no_wa     || '').replace(/\D/g,'');
  const _pNoBiz = (STATE.user?.no_wa_biz || '').replace(/\D/g,'');
  const _pBoth  = _pNoWA && _pNoBiz;
  const _pStatusBtns = _pBoth
    ? `<button onclick="doShareProjectWAStatus('wa')"  style="width:100%;padding:11px;border-radius:12px;background:rgba(212,168,83,0.1);border:1px solid rgba(212,168,83,0.3);color:#D4A853;font-size:13px;font-weight:700;cursor:pointer;margin-bottom:8px;display:flex;align-items:center;justify-content:center;gap:8px"><i class="fa-solid fa-circle-dot" style="font-size:16px"></i> My Status WA</button>
       <button onclick="doShareProjectWAStatus('wab')" style="width:100%;padding:11px;border-radius:12px;background:rgba(212,168,83,0.07);border:1px solid rgba(212,168,83,0.25);color:#c9a14e;font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px"><i class="fa-solid fa-circle-dot" style="font-size:16px"></i> My Status Bisnis</button>`
    : `<button onclick="doShareProjectWAStatus('${_pNoBiz && !_pNoWA ? 'wab' : 'wa'}')" style="width:100%;padding:11px;border-radius:12px;background:rgba(212,168,83,0.1);border:1px solid rgba(212,168,83,0.3);color:#D4A853;font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px"><i class="fa-solid fa-circle-dot" style="font-size:16px"></i> My Status</button>`;

  popup.innerHTML = `
    <div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:12px;text-align:center">Pilih cara share WhatsApp</div>
    <button onclick="doShareProjectWA('wa')" style="width:100%;padding:13px;border-radius:12px;background:rgba(34,197,94,0.15);border:1px solid rgba(34,197,94,0.3);color:#4ade80;font-size:14px;font-weight:700;cursor:pointer;margin-bottom:8px;display:flex;align-items:center;justify-content:center;gap:8px">
      <i class="fa-brands fa-whatsapp" style="font-size:18px"></i> WhatsApp
    </button>
    <button onclick="doShareProjectWA('wab')" style="width:100%;padding:13px;border-radius:12px;background:rgba(37,211,102,0.1);border:1px solid rgba(37,211,102,0.3);color:#25d366;font-size:14px;font-weight:700;cursor:pointer;margin-bottom:8px;display:flex;align-items:center;justify-content:center;gap:8px">
      <i class="fa-brands fa-whatsapp" style="font-size:18px"></i> WA Business
    </button>
    <div style="font-size:10px;color:rgba(255,255,255,0.25);text-align:center;margin:4px 0 8px;letter-spacing:1px">── MY STATUS ──</div>
    ${_pStatusBtns}
    <button onclick="document.getElementById('wa-project-picker-popup')?.remove()" style="width:100%;padding:8px;margin-top:8px;border-radius:10px;background:transparent;border:1px solid rgba(255,255,255,0.1);color:rgba(255,255,255,0.4);font-size:12px;cursor:pointer">Batal</button>
  `;

  document.body.appendChild(popup);

  setTimeout(() => {
    document.addEventListener('click', function handler(e) {
      if (!popup.contains(e.target)) {
        popup.remove();
        document.removeEventListener('click', handler);
      }
    });
  }, 100);
}

function doShareProjectWA(type) {
  document.getElementById('wa-project-picker-popup')?.remove();
  if (!_currentProjectId) return;
  const project = _projectsData.find(p => p.ID === _currentProjectId);
  if (!project) return;

  const text    = _buildProjectShareText(project);
  const encoded = encodeURIComponent(text);
  const platform = type === 'wab' ? 'wa_business' : 'wa';

  if (type === 'wab') {
    const isAndroid = /android/i.test(navigator.userAgent);
    if (isAndroid) {
      window.open(`intent://send?text=${encoded}#Intent;package=com.whatsapp.w4b;scheme=whatsapp;end`, '_blank');
    }
  } else {
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  }

  _logShare('project', project.ID, project.Nama_Proyek || '', platform, project.Koordinator_ID || '');
}

// Share Project ke WA My Status — foto + caption ringkas ≤ 10 baris / 700 char
async function doShareProjectWAStatus(type = 'wa') {
  document.getElementById('wa-project-picker-popup')?.remove();
  if (!_currentProjectId) return;
  const project = _projectsData.find(p => p.ID === _currentProjectId);
  if (!project) return;

  const waNum    = type === 'wab'
    ? (STATE.user?.no_wa_biz || STATE.user?.no_wa || '')
    : (STATE.user?.no_wa || STATE.user?.no_wa_biz || '');
  const text     = _buildProjectStatusText(project, waNum);
  const fotoUrl  = _shareSelectedFotoUrl || project.Foto_1_URL;
  const platform = type === 'wab' ? 'wa_business_status' : 'wa_status';

  // Coba Web Share API dengan foto (Android/iOS modern)
  if (fotoUrl && typeof navigator.canShare === 'function') {
    try {
      const resp = await fetch(fotoUrl);
      const blob = await resp.blob();
      const ext  = (blob.type || '').includes('png') ? 'png' : 'jpg';
      const file = new File([blob], `project.${ext}`, { type: blob.type || 'image/jpeg' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text });
        _logShare('project', project.ID, project.Nama_Proyek || '', platform, project.Koordinator_ID || '');
        return;
      }
    } catch (_) { /* fallthrough */ }
  }

  // Fallback: teks saja
  if (type === 'wab' && /android/i.test(navigator.userAgent)) {
    window.open(`intent://send?text=${encodeURIComponent(text)}#Intent;package=com.whatsapp.w4b;scheme=whatsapp;end`, '_blank');
  } else {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  }
  _logShare('project', project.ID, project.Nama_Proyek || '', platform, project.Koordinator_ID || '');
}

// Caption ringkas Primary untuk WA My Status (max 10 baris & 700 char)
function _buildProjectStatusText(project, waNum = '') {
  const tipeEmoji = { Rumah: '🏡', Ruko: '🏪', Apartemen: '🏢', Gudang: '🏭' }[project.Tipe_Properti] || '🏠';
  let wa        = (waNum || STATE.user?.no_wa || '').replace(/\D/g, '');
  if (wa.startsWith('0')) wa = '62' + wa.slice(1);
  else if (wa && !wa.startsWith('62')) wa = '62' + wa;
  const cara      = (project.Cara_Bayar || '').replace(/,/g, ' / ');
  const slug      = _makeSlug(project.Nama_Proyek || '', project.ID || '');

  const lines = [
    `${tipeEmoji} *${(project.Nama_Proyek || 'Proyek').toUpperCase()}*`,
    `Developer: ${project.Nama_Developer || '-'}`,
    `💰 Mulai *${project.Harga_Format || 'On Request'}*`,
    cara ? `💳 ${cara}` : null,
    `🔗 ${SITE_URL}/projects/${slug}`,
    `📱 ${wa ? '+'+wa : (STATE.user?.nama || '')}`,
  ].filter(Boolean);

  let text = lines.slice(0, 10).join('\n');
  if (text.length > 700) text = text.substring(0, 697) + '...';
  return text;
}

async function shareProjectWA() {
  if (!_currentProjectId) return;
  const project = _projectsData.find(p => p.ID === _currentProjectId);
  if (!project) return;
  const text  = _buildProjectShareText(project);
  const fotos = [project.Foto_1_URL, project.Foto_2_URL, project.Foto_3_URL, project.Foto_4_URL];

  _openFotoPicker(fotos, async (selectedFoto) => {
    _shareSelectedFotoUrl = selectedFoto;
    const shared = await _webShareWithPhotoOrFallback(selectedFoto, text, openShareProjectWAPicker);
    if (shared) _logShare('project', project.ID, project.Nama_Proyek || '', 'wa', project.Koordinator_ID || '');
  });
}

// ─────────────────────────────────────────────────────────
// SIAPKAN KONTEN (sosmed bundle)
// ─────────────────────────────────────────────────────────
async function openProjectContent() {
  if (!_currentProjectId) return;
  const project = _projectsData.find(p => p.ID === _currentProjectId);
  if (!project) return;

  setEl('pc-project-name', project.Nama_Proyek + ' — ' + project.Nama_Developer);

  // Foto
  const f1 = document.getElementById('pc-foto1');
  const f2 = document.getElementById('pc-foto2');
  if (f1) { f1.src = project.Foto_1_URL || ''; f1.style.display = project.Foto_1_URL ? '' : 'none'; }
  if (f2) { f2.src = project.Foto_2_URL || ''; f2.style.display = project.Foto_2_URL ? '' : 'none'; }

  // Load bundle
  try {
    const res = await API.get('/projects/' + _currentProjectId + '/bundle');
    _projectBundle = res.data;
  } catch (_) {
    _projectBundle = null;
  }

  // Reset platform tabs
  document.querySelectorAll('.platform-tab[data-pkey]').forEach(b => {
    b.style.cssText = 'background:rgba(255,255,255,0.05);color:rgba(255,255,255,0.5);border:1px solid rgba(255,255,255,0.08);padding:7px 14px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer';
  });
  const igTab = document.querySelector('.platform-tab[data-pkey="instagram"]');
  if (igTab) igTab.style.cssText = 'background:rgba(212,168,83,0.15);color:#D4A853;border:1px solid rgba(212,168,83,0.3);padding:7px 14px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer';

  switchProjectPlatform('instagram');
  openModal('modal-project-content');
}

function switchProjectPlatform(key) {
  document.querySelectorAll('.platform-tab[data-pkey]').forEach(b => {
    b.style.cssText = 'background:rgba(255,255,255,0.05);color:rgba(255,255,255,0.5);border:1px solid rgba(255,255,255,0.08);padding:7px 14px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer';
  });
  const active = document.querySelector(`.platform-tab[data-pkey="${key}"]`);
  if (active) active.style.cssText = 'background:rgba(212,168,83,0.15);color:#D4A853;border:1px solid rgba(212,168,83,0.3);padding:7px 14px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer';

  const captionEl = document.getElementById('pc-caption-display');
  if (captionEl && _projectBundle) {
    const keyMap = { instagram: 'caption_ig', facebook: 'caption_fb', tiktok: 'caption_tiktok', wa: 'caption_wa' };
    captionEl.textContent = _projectBundle[keyMap[key]] || '—';
  }
}

async function copyProjectCaption() {
  const text = document.getElementById('pc-caption-display')?.textContent;
  if (!text || text === '—') return showToast('Tidak ada caption', 'error');
  try { await navigator.clipboard.writeText(text); }
  catch { const ta = Object.assign(document.createElement('textarea'), { value: text, style: 'position:fixed;opacity:0' }); document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  showToast('✅ Caption disalin!', 'success');

  // Log share — deteksi platform aktif
  if (_currentProjectId) {
    const project  = _projectsData.find(p => p.ID === _currentProjectId);
    const activeTab = document.querySelector('.platform-tab[data-pkey][style*="D4A853"]');
    const platform  = activeTab?.dataset?.pkey || 'instagram'; // wa | instagram | facebook | tiktok
    _logShare('project', _currentProjectId, project?.Nama_Proyek || '', platform, project?.Koordinator_ID || '');
  }
}

async function regenerateProjectCaption() {
  if (!_currentProjectId) return;
  try {
    showToast('Generating caption...', 'info');
    const res = await API.post('/projects/' + _currentProjectId + '/caption', {});
    _projectBundle = res.data;

    // Find active platform
    const active = document.querySelector('.platform-tab[data-pkey][style*="D4A853"]');
    const key = active?.dataset?.pkey || 'instagram';
    switchProjectPlatform(key);

    showToast('✅ Caption baru siap!', 'success');
  } catch (e) {
    showToast('Gagal: ' + e.message, 'error');
  }
}

// ─────────────────────────────────────────────────────────
// FORM: TAMBAH / EDIT
// ─────────────────────────────────────────────────────────
function openAddProject() {
  _projectPhotos = { 1: { url: '', cloudId: '' }, 2: { url: '', cloudId: '' }, 3: { url: '', cloudId: '' }, 4: { url: '', cloudId: '' } };
  document.getElementById('project-form-id').value    = '';
  document.getElementById('project-form-title').textContent = '⭐ Tambah Proyek Primary';
  document.getElementById('project-form-btn-text').textContent = '💾 Simpan Proyek';
  document.getElementById('pf-nama-proyek').value     = '';
  document.getElementById('pf-nama-developer').value  = '';
  document.getElementById('pf-tipe').value            = 'Rumah';
  document.getElementById('pf-harga').value           = '';
  document.getElementById('pf-harga-preview').textContent = '';
  document.getElementById('pf-deskripsi').value       = '';
  document.getElementById('pf-notes').value           = '';
  document.getElementById('pf-kota').value            = '';
  document.getElementById('pf-kecamatan').value       = '';
  document.querySelectorAll('.pf-cara').forEach(cb => cb.checked = false);
  resetProjectPhotoPreview(1);
  resetProjectPhotoPreview(2);
  resetProjectPhotoPreview(3);
  resetProjectPhotoPreview(4);

  // Koordinator field
  const role = STATE.user?.role;
  const korWrap     = document.getElementById('pf-koordinator-wrap');
  const korPickBtn  = document.getElementById('pf-koordinator-pick-btn');
  const korNamaEl   = document.getElementById('pf-koordinator-nama');
  const korIdEl     = document.getElementById('pf-koordinator-id');
  if (korWrap) {
    if (role === 'koordinator') {
      korWrap.style.display = '';
      if (korNamaEl) korNamaEl.value = STATE.user?.nama || '';
      if (korIdEl)   korIdEl.value   = STATE.user?.id   || '';
      if (korPickBtn) korPickBtn.style.display = 'none';
    } else if (['superadmin','principal','admin','kantor'].includes(role)) {
      korWrap.style.display = '';
      if (korNamaEl) korNamaEl.value = '';
      if (korIdEl)   korIdEl.value   = '';
      if (korPickBtn) korPickBtn.style.display = '';
    } else {
      korWrap.style.display = 'none';
    }
  }

  openModal('modal-project-form');
}

function editCurrentProject() {
  if (!_currentProjectId) return;
  const p = _projectsData.find(pr => pr.ID === _currentProjectId);
  if (!p) return;

  closeModal('modal-project-detail');

  document.getElementById('project-form-id').value    = p.ID;
  document.getElementById('project-form-title').textContent = '✏️ Edit Proyek';
  document.getElementById('project-form-btn-text').textContent = '💾 Simpan Perubahan';
  document.getElementById('pf-nama-proyek').value     = p.Nama_Proyek   || '';
  document.getElementById('pf-nama-developer').value  = p.Nama_Developer|| '';
  document.getElementById('pf-tipe').value            = p.Tipe_Properti || 'Rumah';
  document.getElementById('pf-harga').value           = p.Harga_Mulai   || '';
  document.getElementById('pf-harga-preview').textContent = p.Harga_Format || '';
  document.getElementById('pf-deskripsi').value       = p.Deskripsi     || '';
  document.getElementById('pf-notes').value           = p.Notes         || '';
  document.getElementById('pf-kota').value            = p.Kota          || '';
  document.getElementById('pf-kecamatan').value       = p.Kecamatan     || '';

  // Cara bayar checkboxes
  const caraBayar = (p.Cara_Bayar || '').split(',').map(c => c.trim());
  document.querySelectorAll('.pf-cara').forEach(cb => {
    cb.checked = caraBayar.includes(cb.value);
  });

  // Foto previews
  _projectPhotos = {
    1: { url: p.Foto_1_URL || '', cloudId: '' },
    2: { url: p.Foto_2_URL || '', cloudId: '' },
    3: { url: p.Foto_3_URL || '', cloudId: '' },
    4: { url: p.Foto_4_URL || '', cloudId: '' },
  };
  setProjectPhotoPreview(1, p.Foto_1_URL || '');
  setProjectPhotoPreview(2, p.Foto_2_URL || '');
  setProjectPhotoPreview(3, p.Foto_3_URL || '');
  setProjectPhotoPreview(4, p.Foto_4_URL || '');

  // Reset koordinator wrap (hidden saat edit — koordinator diatur via modal terpisah)
  const korWrap = document.getElementById('pf-koordinator-wrap');
  if (korWrap) korWrap.style.display = 'none';

  openModal('modal-project-form');
}

function formatHargaInput(el) {
  const raw = el.value.replace(/[^0-9]/g, '');
  el.value = raw;
  const preview = document.getElementById('pf-harga-preview');
  if (!preview) return;
  const num = parseInt(raw) || 0;
  if (!num) { preview.textContent = ''; return; }
  if (num >= 1_000_000_000) preview.textContent = `≈ Rp ${(num / 1_000_000_000).toFixed(1)} M`;
  else if (num >= 1_000_000) preview.textContent = `≈ Rp ${Math.floor(num / 1_000_000)} Jt`;
  else preview.textContent = `≈ Rp ${num.toLocaleString('id-ID')}`;
}

// Preview harga format untuk field add-harga & add-harga-permeter (tanpa pembulatan)
function previewHargaFormat(el, previewId) {
  const raw = el.value.replace(/[^0-9]/g, '');
  // Jangan ubah nilai input — tulis ulang hanya digits (tidak ada pembulatan)
  // Preserve posisi cursor
  const pos = el.selectionStart - (el.value.length - raw.length);
  el.value = raw;
  try { el.setSelectionRange(pos, pos); } catch(_) {}
  const preview = document.getElementById(previewId);
  if (!preview) return;
  const num = parseInt(raw) || 0;
  if (!num) { preview.textContent = ''; return; }
  if (num >= 1_000_000_000) preview.textContent = `Rp ${(num / 1_000_000_000).toFixed(2).replace(/\.?0+$/, '')} M`;
  else if (num >= 1_000_000) preview.textContent = `Rp ${(num / 1_000_000).toFixed(0)} Juta`;
  else preview.textContent = `Rp ${num.toLocaleString('id-ID')}`;
}

async function submitProjectForm() {
  const id  = document.getElementById('project-form-id').value?.trim();
  const btn = document.getElementById('project-form-btn-text');

  const body = {
    Nama_Proyek:    document.getElementById('pf-nama-proyek').value.trim(),
    Nama_Developer: document.getElementById('pf-nama-developer').value.trim(),
    Tipe_Properti:  document.getElementById('pf-tipe').value,
    Harga_Mulai:    document.getElementById('pf-harga').value.replace(/[^0-9]/g, ''),
    Deskripsi:      document.getElementById('pf-deskripsi').value.trim(),
    Notes:          document.getElementById('pf-notes').value.trim(),
    Cara_Bayar:     [...document.querySelectorAll('.pf-cara:checked')].map(cb => cb.value),
    Kota:           document.getElementById('pf-kota').value.trim(),
    Kecamatan:      document.getElementById('pf-kecamatan').value.trim(),
  };

  // Koordinator — hanya jika role koordinator dan ada nilainya
  const korId = document.getElementById('pf-koordinator-id')?.value?.trim();
  if (korId) {
    body.Koordinator_ID   = korId;
    body.Koordinator_Nama = document.getElementById('pf-koordinator-nama')?.value?.trim() || '';
  }

  if (!body.Nama_Proyek)    return showToast('Nama Proyek wajib diisi', 'error');
  if (!body.Nama_Developer) return showToast('Nama Developer wajib diisi', 'error');

  // Upload foto yang pending jika ada file baru
  await uploadPendingProjectPhotos();

  body.Foto_1_URL     = _projectPhotos[1].url || '';
  body.Foto_2_URL     = _projectPhotos[2].url || '';
  body.Foto_3_URL     = _projectPhotos[3]?.url || '';
  body.Foto_4_URL     = _projectPhotos[4]?.url || '';
  body.Cloudinary_IDs = [_projectPhotos[1].cloudId, _projectPhotos[2].cloudId, _projectPhotos[3]?.cloudId, _projectPhotos[4]?.cloudId].filter(Boolean);

  try {
    if (btn) btn.textContent = '⏳ Menyimpan...';
    let res;
    if (id) {
      res = await API.put('/projects/' + id, body);
      // Langsung update local cache agar card ter-refresh tanpa menunggu fetchProjects
      if (res.data) {
        const idx = _projectsData.findIndex(p => p.ID === id);
        if (idx !== -1) _projectsData[idx] = res.data;
        else _projectsData.unshift(res.data);
        renderProjectGrid(_projectsData);
      }
    } else {
      res = await API.post('/projects', body);
    }
    closeModal('modal-project-form');
    showToast(res.message || '✅ Proyek disimpan!', 'success');
    await fetchProjects(true);
  } catch (e) {
    showToast('Gagal: ' + e.message, 'error');
  } finally {
    if (btn) btn.textContent = id ? '💾 Simpan Perubahan' : '💾 Simpan Proyek';
  }
}

// ─────────────────────────────────────────────────────────
// PUBLISH TOGGLE
// ─────────────────────────────────────────────────────────
async function toggleProjectPublish() {
  if (!_currentProjectId) return;
  const project = _projectsData.find(p => p.ID === _currentProjectId);
  if (!project) return;

  const newStatus = project.Status === 'Publish' ? 'Draft' : 'Publish';
  try {
    const res = await API.patch('/projects/' + _currentProjectId + '/publish', { status: newStatus });
    showToast(res.message || `Status diubah ke ${newStatus}`, 'success');

    // Update cache
    const idx = _projectsData.findIndex(p => p.ID === _currentProjectId);
    if (idx !== -1) _projectsData[idx] = { ..._projectsData[idx], Status: newStatus };

    // Update publish button
    const pubBtn = document.getElementById('pd-publish-btn');
    if (pubBtn) {
      pubBtn.textContent = newStatus === 'Publish' ? '📴 Sembunyikan' : '🌐 Publish';
      pubBtn.style.color = newStatus === 'Publish' ? '#f87171' : '#4ade80';
    }

    // Update badge
    const badge = document.getElementById('pd-status-badge');
    if (badge) {
      badge.textContent = newStatus;
      badge.style.background = newStatus === 'Publish' ? 'rgba(34,197,94,0.2)' : 'rgba(148,163,184,0.15)';
      badge.style.color      = newStatus === 'Publish' ? '#4ade80' : '#94a3b8';
    }

    renderProjectGrid(_projectsData);
  } catch (e) {
    showToast('Gagal: ' + e.message, 'error');
  }
}

// ─────────────────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────────────────
async function deleteCurrentProject() {
  if (!_currentProjectId) return;
  const project = _projectsData.find(p => p.ID === _currentProjectId);
  if (!confirm(`Hapus proyek "${project?.Nama_Proyek}"? Tindakan ini tidak bisa dibatalkan.`)) return;
  try {
    await API.delete('/projects/' + _currentProjectId);
    closeModal('modal-project-detail');
    showToast('✅ Proyek dihapus', 'success');
    _projectsData = _projectsData.filter(p => p.ID !== _currentProjectId);
    window._projectsData = _projectsData;
    _currentProjectId = null;
    renderProjectGrid(_projectsData);
  } catch (e) {
    showToast('Gagal hapus: ' + e.message, 'error');
  }
}

// ─────────────────────────────────────────────────────────
// MIGRATE PROJECT LISTINGS (Superadmin only — one-time)
// ─────────────────────────────────────────────────────────
async function migrateProjectListings() {
  if (!confirm('Buat listing otomatis untuk semua proyek Aktif yang belum punya listing?\n\nOperasi ini aman dijalankan berkali-kali (idempotent).')) return;
  const btn = document.getElementById('btn-migrate-listings');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Migrasi...'; }
  try {
    const res = await API.post('/projects/migrate-listings', {});
    const d = res.data || {};
    const created  = (d.created  || []).map(p => `• ${p.nama} → ${p.koordinator}`).join('\n') || '(tidak ada)';
    const skipped  = (d.skipped  || []).map(p => `• ${p.nama}: ${p.reason}`).join('\n') || '(tidak ada)';
    showToast(res.message || 'Migrasi selesai', 'success');
    alert(`Migrasi selesai!\n\n✅ Dibuat (${d.created?.length || 0}):\n${created}\n\n⏭ Dilewati (${d.skipped?.length || 0}):\n${skipped}`);
  } catch (e) {
    showToast('Migrasi gagal: ' + e.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> Migrasi Listing'; }
  }
}

// APPROVE PROJECT (Principal / Superadmin)
// ─────────────────────────────────────────────────────────
async function approveProject() {
  if (!_currentProjectId) return;
  const project = _projectsData.find(p => p.ID === _currentProjectId);
  if (!confirm(`Approve proyek "${project?.Nama_Proyek}"?\nProyek akan berstatus Aktif.`)) return;
  try {
    const res = await API.patch('/projects/' + _currentProjectId + '/approve', {});
    showToast(res.message || '✅ Proyek diapprove!', 'success');
    // Update cache & UI
    const idx = _projectsData.findIndex(p => p.ID === _currentProjectId);
    if (idx !== -1) _projectsData[idx] = { ..._projectsData[idx], Status_Project: 'Aktif' };
    document.getElementById('pd-approve-section').style.display = 'none';
    const spBadge = document.getElementById('pd-status-project-badge');
    if (spBadge) {
      spBadge.textContent = 'Aktif';
      spBadge.style.background = 'rgba(34,197,94,0.15)';
      spBadge.style.color = '#4ade80';
    }
    renderProjectGrid(_projectsData);
  } catch (e) {
    showToast('Gagal approve: ' + e.message, 'error');
  }
}

// ─────────────────────────────────────────────────────────
// KELOLA KOORDINATOR — Modal pilih slot 1 / 2
// ─────────────────────────────────────────────────────────
async function openKoordinatorModal(slot) {
  if (!_currentProjectId) return;
  _korModalSlot = slot;

  const project = _projectsData.find(p => p.ID === _currentProjectId);
  const titleEl = document.getElementById('kor-modal-title');
  if (titleEl) titleEl.textContent = `Koordinator Slot ${slot}${slot === 2 ? ' (Tandem)' : ''}`;

  // Tombol hapus slot — hanya tampil jika slot sudah terisi
  const clearBtn = document.getElementById('kor-clear-btn');
  const slotFilled = slot === 1 ? !!project?.Koordinator_ID : !!project?.Koordinator2_ID;
  if (clearBtn) clearBtn.style.display = slotFilled ? '' : 'none';

  // Reset search
  const searchEl = document.getElementById('kor-search');
  if (searchEl) searchEl.value = '';

  // Load kandidat
  const listEl = document.getElementById('kor-candidates-list');
  if (listEl) listEl.innerHTML = '<p style="color:rgba(255,255,255,0.3);text-align:center;padding:20px;font-size:13px">Memuat...</p>';

  openModal('modal-koordinator');

  try {
    const res = await API.get('/projects/' + _currentProjectId + '/koordinator-candidates');
    _korCandidates = res.data || [];
    renderKoordinatorList(_korCandidates, project, slot);
  } catch (e) {
    if (listEl) listEl.innerHTML = `<p style="color:#ef4444;text-align:center;padding:20px;font-size:13px">${e.message}</p>`;
  }
}

async function openKoordinatorPickerForNewProject() {
  _korModalSlot = 'new_project';

  const titleEl = document.getElementById('kor-modal-title');
  if (titleEl) titleEl.textContent = 'Pilih Koordinator';

  const clearBtn = document.getElementById('kor-clear-btn');
  if (clearBtn) clearBtn.style.display = 'none';

  const searchEl = document.getElementById('kor-search');
  if (searchEl) searchEl.value = '';

  const listEl = document.getElementById('kor-candidates-list');
  if (listEl) listEl.innerHTML = '<p style="color:rgba(255,255,255,0.3);text-align:center;padding:20px;font-size:13px">Memuat...</p>';

  openModal('modal-koordinator');

  try {
    const res = await API.get('/agents?role=koordinator,business_manager');
    _korCandidates = (res.data || []).map(u => ({ id: u.ID || u.id, nama: u.Nama || u.nama, role: u.Role || u.role, nama_kantor: u.Nama_Kantor || u.nama_kantor || '' }));
    renderKoordinatorList(_korCandidates, null, 'new_project');
  } catch (e) {
    if (listEl) listEl.innerHTML = `<p style="color:#ef4444;text-align:center;padding:20px;font-size:13px">${e.message}</p>`;
  }
}

function renderKoordinatorList(candidates, project, slot) {
  const listEl = document.getElementById('kor-candidates-list');
  if (!listEl) return;
  if (!candidates.length) {
    listEl.innerHTML = '<p style="color:rgba(255,255,255,0.3);text-align:center;padding:20px;font-size:13px">Tidak ada kandidat</p>';
    return;
  }
  const activeId = slot === 'new_project'
    ? (document.getElementById('pf-koordinator-id')?.value || '')
    : (slot === 1 ? project?.Koordinator_ID : project?.Koordinator2_ID);
  listEl.innerHTML = candidates.map(c => {
    const isActive = c.id === activeId;
    return `<div onclick="saveKoordinatorSlot('${c.id}', '${escapeHtml(c.nama)}')"
      style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-radius:10px;cursor:pointer;transition:all 0.15s;background:${isActive ? 'rgba(212,168,83,0.12)' : 'rgba(255,255,255,0.03)'};border:1px solid ${isActive ? 'rgba(212,168,83,0.3)' : 'rgba(255,255,255,0.06)'}"
      onmouseenter="this.style.background='rgba(212,168,83,0.08)'"
      onmouseleave="this.style.background='${isActive ? 'rgba(212,168,83,0.12)' : 'rgba(255,255,255,0.03)'}'">
      <div>
        <p style="color:${isActive ? '#D4A853' : '#fff'};font-size:13px;font-weight:600;margin:0">${escapeHtml(c.nama)}</p>
        <p style="color:rgba(255,255,255,0.35);font-size:11px;margin:2px 0 0">${escapeHtml(c.nama_kantor || '')} · ${c.role}</p>
      </div>
      ${isActive ? '<span style="color:#D4A853;font-size:12px">✓ Aktif</span>' : ''}
    </div>`;
  }).join('');
}

function filterKoordinatorList(query) {
  const project = _projectsData.find(p => p.ID === _currentProjectId);
  const q = query.toLowerCase();
  const filtered = q ? _korCandidates.filter(c =>
    c.nama.toLowerCase().includes(q) || (c.nama_kantor || '').toLowerCase().includes(q)
  ) : _korCandidates;
  renderKoordinatorList(filtered, project, _korModalSlot);
}

async function saveKoordinatorSlot(koordinatorId, koordinatorNama = '') {
  // Mode: pilih koordinator untuk form tambah proyek baru (belum ada project ID)
  if (_korModalSlot === 'new_project') {
    const namaEl = document.getElementById('pf-koordinator-nama');
    const idEl   = document.getElementById('pf-koordinator-id');
    if (namaEl) namaEl.value = koordinatorNama;
    if (idEl)   idEl.value   = koordinatorId;
    closeModal('modal-koordinator');
    showToast(`Koordinator: ${koordinatorNama}`, 'success');
    return;
  }

  if (!_currentProjectId) return;
  try {
    const res = await API.patch('/projects/' + _currentProjectId + '/koordinator', {
      slot: _korModalSlot,
      koordinator_id: koordinatorId,
    });
    showToast(res.message || '✅ Koordinator disimpan', 'success');

    // Update cache & UI
    const idx = _projectsData.findIndex(p => p.ID === _currentProjectId);
    if (idx !== -1) {
      if (_korModalSlot === 1) {
        _projectsData[idx].Koordinator_ID   = koordinatorId;
        _projectsData[idx].Koordinator_Nama = koordinatorNama;
      } else {
        _projectsData[idx].Koordinator2_ID   = koordinatorId;
        _projectsData[idx].Koordinator2_Nama = koordinatorNama;
      }
    }
    setEl('pd-kor' + _korModalSlot + '-nama', koordinatorNama || '(belum ada)');
    closeModal('modal-koordinator');
    renderProjectGrid(_projectsData);
  } catch (e) {
    showToast('Gagal: ' + e.message, 'error');
  }
}

// ─────────────────────────────────────────────────────────
// FOTO UPLOAD
// ─────────────────────────────────────────────────────────
function triggerProjectPhotoUpload(slot) {
  _projectPhotoSlot = slot;
  const input = document.getElementById('pf-photo-input');
  if (input) { input.value = ''; input.click(); }
}

function handleProjectPhotoSelect(event) {
  const files = Array.from(event.target.files || []);
  if (!files.length) return;

  // slot 0 = "Pilih Semua" — isi slot 1-4 dari multi-select
  if (_projectPhotoSlot === 0) {
    const toLoad = files.slice(0, 4);
    let pending = toLoad.length;
    toLoad.forEach((file, i) => {
      const slot = i + 1;
      const existingUrl = _projectPhotos[slot]?.url || '';
      const reader = new FileReader();
      reader.onload = (e) => {
        _projectPhotos[slot] = { url: '', cloudId: '', _file: file, _preview: e.target.result, _existingUrl: existingUrl };
        setProjectPhotoPreview(slot, e.target.result);
        renderProjectPhotoUtamaButtons();
        pending--;
      };
      reader.readAsDataURL(file);
    });
    return;
  }

  const file        = files[0];
  const slot        = _projectPhotoSlot;
  const existingUrl = _projectPhotos[slot]?.url || '';
  const reader      = new FileReader();
  reader.onload = (e) => {
    _projectPhotos[slot] = { url: '', cloudId: '', _file: file, _preview: e.target.result, _existingUrl: existingUrl };
    setProjectPhotoPreview(slot, e.target.result);
    renderProjectPhotoUtamaButtons();
  };
  reader.readAsDataURL(file);
}

function renderProjectPhotoUtamaButtons() {
  for (const slot of [2, 3, 4]) {
    const btn = document.getElementById(`pf-foto${slot}-utama`);
    if (!btn) continue;
    const hasPhoto = !!(_projectPhotos[slot]?._preview || _projectPhotos[slot]?.url);
    btn.style.display = hasPhoto ? '' : 'none';
  }
  // show/hide utama badge on slot 1
  const badge = document.getElementById('pf-foto1-utama-badge');
  if (badge) {
    const hasSlot1 = !!(_projectPhotos[1]?._preview || _projectPhotos[1]?.url);
    badge.style.display = hasSlot1 ? '' : 'none';
  }
}

function setProjectPhotoUtama(slot) {
  if (slot === 1) return;
  const slot1 = _projectPhotos[1];
  const slotN = _projectPhotos[slot];
  if (!slotN?._preview && !slotN?.url) return; // kosong, tidak bisa dijadikan utama

  // Tukar data slot 1 ↔ slot N
  _projectPhotos[1] = slotN;
  _projectPhotos[slot] = slot1;

  // Update preview untuk kedua slot
  const src1 = _projectPhotos[1]?._preview || _projectPhotos[1]?.url || '';
  const srcN = _projectPhotos[slot]?._preview || _projectPhotos[slot]?.url || '';
  setProjectPhotoPreview(1, src1);
  setProjectPhotoPreview(slot, srcN);
  renderProjectPhotoUtamaButtons();
  showToast(`Foto ${slot} dijadikan Foto Utama`, 'success');
}

function setProjectPhotoPreview(slot, src) {
  const preview = document.getElementById(`pf-foto${slot}-preview`);
  const delBtn  = document.getElementById(`pf-foto${slot}-del`);
  if (preview) { preview.src = src; preview.style.display = src ? '' : 'none'; }
  if (delBtn)  { delBtn.style.display = src ? '' : 'none'; }
}

function clearProjectPhoto(slot) {
  _projectPhotos[slot] = { url: '', cloudId: '' };
  resetProjectPhotoPreview(slot);
  renderProjectPhotoUtamaButtons();
}

function resetProjectPhotoPreview(slot) {
  const preview = document.getElementById(`pf-foto${slot}-preview`);
  const delBtn  = document.getElementById(`pf-foto${slot}-del`);
  if (preview) { preview.src = ''; preview.style.display = 'none'; }
  if (delBtn)  { delBtn.style.display = 'none'; }
}

function _dataURLtoBlob(dataURL) {
  const arr  = dataURL.split(',');
  const mime = arr[0].match(/:(.*?);/)[1];
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8 = new Uint8Array(n);
  while (n--) u8[n] = bstr.charCodeAt(n);
  return new Blob([u8], { type: mime });
}

async function _compressImage(dataURL, maxPx = 1600, quality = 0.82) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxPx || height > maxPx) {
        if (width >= height) { height = Math.round(height * maxPx / width); width = maxPx; }
        else                 { width  = Math.round(width  * maxPx / height); height = maxPx; }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataURL); // fallback tanpa kompresi
    img.src = dataURL;
  });
}

async function uploadPendingProjectPhotos() {
  if (!window._CLOUD_NAME) {
    try {
      const cfg = await API.get('/config/cloudinary');
      if (cfg.cloudName) {
        window._CLOUD_NAME    = cfg.cloudName;
        window._UPLOAD_PRESET = cfg.uploadPreset || 'crm_unsigned';
      }
    } catch (_) {}
  }

  const cloudName    = window._CLOUD_NAME;
  const uploadPreset = window._UPLOAD_PRESET || 'crm_unsigned';
  const total = [1,2,3,4].filter(s => _projectPhotos[s]?._preview).length;
  let done = 0;

  for (const slot of [1, 2, 3, 4]) {
    const photo = _projectPhotos[slot];
    if (!photo?._preview) continue;

    if (!cloudName) {
      _projectPhotos[slot] = { url: photo._existingUrl || '', cloudId: '' };
      showToast(`Konfigurasi upload tidak ditemukan. Foto ${slot} dilewati.`, 'error');
      continue;
    }

    try {
      done++;
      showToast(`Mengupload foto ${done}/${total}...`, 'info');

      // Kompres sebelum upload (maks 1600px, JPEG 82%) agar cepat
      const compressed = await _compressImage(photo._preview);
      const blob = _dataURLtoBlob(compressed);

      const formData = new FormData();
      formData.append('file', blob, `foto_${slot}.jpg`);
      formData.append('upload_preset', uploadPreset);
      formData.append('folder', 'crm_projects');

      // Timeout 90 detik per foto
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 90000);
      let res;
      try {
        res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
          method: 'POST', body: formData, signal: controller.signal,
        });
      } finally {
        clearTimeout(timer);
      }

      const data = await res.json();
      if (!data.secure_url) throw new Error(data.error?.message || 'Upload gagal');
      _projectPhotos[slot] = { url: data.secure_url, cloudId: data.public_id };
    } catch (e) {
      const msg = e.name === 'AbortError' ? 'Timeout (foto terlalu besar)' : e.message;
      _projectPhotos[slot] = { url: photo._existingUrl || '', cloudId: '' };
      showToast(`Gagal upload foto ${slot}: ${msg}`, 'error');
    }
  }
}


// ─────────────────────────────────────────────────────────
// FASE 4 — PRIMARY STATS DASHBOARD
// Koordinator: proyek miliknya + status
// Principal / SA: ringkasan semua proyek + koordinator + pending
// ─────────────────────────────────────────────────────────
async function loadPrimaryStats() {
  const container = document.getElementById('primary-stats-container');
  if (!container) return;

  const role = STATE.user?.role;
  container.style.display = '';
  container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
      <h3 style="color:rgba(255,255,255,0.65);font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.1em">
        ⭐ Primary — Proyek Developer
      </h3>
      <button onclick="navigateTo('primary')" style="color:rgba(212,168,83,0.8);font-size:11px;background:none;border:none;cursor:pointer">Lihat semua →</button>
    </div>
    <div style="height:64px;border-radius:14px;background:rgba(255,255,255,0.03);animation:pulse 1.5s infinite"></div>`;

  try {
    const res = await API.get('/projects');
    const projects = res.data || [];

    if (!projects.length) {
      container.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
          <h3 style="color:rgba(255,255,255,0.65);font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.1em">⭐ Primary — Proyek Developer</h3>
          <button onclick="navigateTo('primary')" style="color:rgba(212,168,83,0.8);font-size:11px;background:none;border:none;cursor:pointer">Lihat semua →</button>
        </div>
        <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:14px;padding:18px;text-align:center;color:rgba(255,255,255,0.3);font-size:13px">
          Belum ada proyek
        </div>`;
      return;
    }

    if (role === 'koordinator') {
      _renderKoordinatorStats(container, projects);
    } else {
      _renderPrincipalStats(container, projects);
      // Load top hit data async setelah render selesai
      setTimeout(() => _loadTopProjectHits(), 200);
    }
  } catch (e) {
    container.innerHTML = `<div style="padding:12px;color:rgba(255,255,255,0.3);font-size:12px;text-align:center">Gagal load primary stats: ${e.message}</div>`;
  }
}

function _renderKoordinatorStats(container, projects) {
  // Hitung summary
  const total    = projects.length;
  const pending  = projects.filter(p => p.Status_Project === 'Pending').length;
  const aktif    = projects.filter(p => p.Status_Project === 'Aktif').length;
  const publish  = projects.filter(p => p.Status === 'Publish').length;

  container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
      <h3 style="color:rgba(255,255,255,0.65);font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.1em">⭐ Daftar Primary Aktif</h3>
      <button onclick="navigateTo('primary')" style="color:rgba(212,168,83,0.8);font-size:11px;background:none;border:none;cursor:pointer">Kelola →</button>
    </div>

    <!-- Summary pills -->
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
      <div style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);border-radius:20px;padding:5px 14px;font-size:12px;color:#fff">
        <span style="font-weight:700">${total}</span> <span style="color:rgba(255,255,255,0.45)">total</span>
      </div>
      ${pending > 0 ? `<div style="background:rgba(251,191,36,0.12);border:1px solid rgba(251,191,36,0.3);border-radius:20px;padding:5px 14px;font-size:12px;color:#fbbf24">
        <span style="font-weight:700">${pending}</span> menunggu approval ⏳
      </div>` : ''}
      <div style="background:rgba(34,197,94,0.1);border:1px solid rgba(34,197,94,0.25);border-radius:20px;padding:5px 14px;font-size:12px;color:#4ade80">
        <span style="font-weight:700">${aktif}</span> aktif
      </div>
      <div style="background:rgba(43,123,255,0.1);border:1px solid rgba(43,123,255,0.2);border-radius:20px;padding:5px 14px;font-size:12px;color:#60a5fa">
        <span style="font-weight:700">${publish}</span> publish
      </div>
    </div>

    <!-- Daftar proyek -->
    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:14px;overflow:hidden">
      ${projects.slice(0, 5).map((p, i) => {
        const spColor = p.Status_Project === 'Pending' ? '#fbbf24' : p.Status_Project === 'Nonaktif' ? '#f87171' : '#4ade80';
        return `<div onclick="navigateTo('primary')" style="display:flex;align-items:center;gap:12px;padding:12px 14px;${i < Math.min(projects.length,5)-1 ? 'border-bottom:1px solid rgba(255,255,255,0.05)' : ''};cursor:pointer"
          onmouseenter="this.style.background='rgba(255,255,255,0.03)'"
          onmouseleave="this.style.background=''">
          <div style="flex:1;min-width:0">
            <p style="color:#fff;font-size:13px;font-weight:600;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(p.Nama_Proyek)}</p>
            <p style="color:rgba(255,255,255,0.35);font-size:11px;margin:2px 0 0">${escapeHtml(p.Nama_Developer)} · ${escapeHtml(p.Harga_Format || 'On Request')}</p>
          </div>
          <span style="font-size:10px;font-weight:700;padding:3px 9px;border-radius:20px;background:${spColor}18;color:${spColor};border:1px solid ${spColor}33;white-space:nowrap">
            ${p.Status_Project || 'Aktif'}
          </span>
        </div>`;
      }).join('')}
      ${projects.length > 5 ? `<div style="padding:10px 14px;text-align:center;border-top:1px solid rgba(255,255,255,0.05)">
        <button onclick="navigateTo('primary')" style="background:none;border:none;color:rgba(212,168,83,0.7);font-size:12px;cursor:pointer">+${projects.length - 5} proyek lainnya →</button>
      </div>` : ''}
    </div>`;
}

async function _loadTopProjectHits() {
  // Cari section setelah DOM rendered
  const hitSection = document.getElementById('primary-hit-section');
  if (!hitSection) return;

  hitSection.innerHTML = `<div style="padding:10px 14px;border-bottom:1px solid rgba(255,255,255,0.05)">
    <span style="font-size:11px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:1px">🔥 Top 5 Proyek Terbanyak Di-Share</span>
  </div>
  <div style="padding:12px 14px;color:rgba(255,255,255,0.3);font-size:12px;text-align:center"><i class="fa-solid fa-spinner fa-spin"></i> Memuat...</div>`;

  try {
    const res  = await API.get('/share-log/top-projects?limit=5');
    const data = res.data || [];

    if (!data.length) {
      hitSection.innerHTML = `<div style="padding:10px 14px;border-bottom:1px solid rgba(255,255,255,0.05)">
        <span style="font-size:11px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:1px">🔥 Top 5 Proyek Terbanyak Di-Share</span>
      </div>
      <div style="padding:16px 14px;color:rgba(255,255,255,0.25);font-size:12px;text-align:center">
        Belum ada aktivitas share proyek
      </div>`;
      return;
    }

    hitSection.innerHTML = `
      <div style="padding:10px 14px;border-bottom:1px solid rgba(255,255,255,0.05)">
        <span style="font-size:11px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:1px">🔥 Top 5 Proyek Terbanyak Di-Share</span>
      </div>
      ${data.map((p, i) => `
        <div style="padding:11px 14px;${i < data.length-1 ? 'border-bottom:1px solid rgba(255,255,255,0.04)' : ''}">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px">
            <div style="display:flex;align-items:center;gap:8px">
              <span style="font-size:13px;font-weight:700;color:#D4A853;min-width:18px">#${i+1}</span>
              <span style="color:#fff;font-size:13px;font-weight:600">${escapeHtml(p.konten_nama)}</span>
            </div>
            <span style="background:rgba(212,168,83,0.12);border:1px solid rgba(212,168,83,0.25);border-radius:20px;padding:2px 10px;font-size:11px;color:#D4A853;font-weight:700">${p.total} hit</span>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;padding-left:26px">
            ${(p.agen_list || []).slice(0,5).map(a =>
              `<span style="font-size:10px;color:rgba(255,255,255,0.5);background:rgba(255,255,255,0.05);border-radius:10px;padding:2px 8px">${escapeHtml(a.nama)}</span>`
            ).join('')}
            ${p.agen_list?.length > 5 ? `<span style="font-size:10px;color:rgba(255,255,255,0.3)">+${p.agen_list.length-5} lainnya</span>` : ''}
          </div>
        </div>`).join('')}`;
  } catch (e) {
    if (hitSection) hitSection.innerHTML = `<div style="padding:12px 14px;color:rgba(255,255,255,0.25);font-size:12px;text-align:center">Gagal load hit data</div>`;
  }
}

function _renderPrincipalStats(container, projects) {
  // Hitung summary
  const total   = projects.length;
  const pending = projects.filter(p => p.Status_Project === 'Pending').length;
  const aktif   = projects.filter(p => p.Status_Project === 'Aktif').length;
  const publish = projects.filter(p => p.Status === 'Publish').length;

  // Kumpulkan koordinator unik
  const korMap = {};
  projects.forEach(p => {
    if (p.Koordinator_ID) korMap[p.Koordinator_ID] = {
      nama: p.Koordinator_Nama || p.Koordinator_ID,
      count: (korMap[p.Koordinator_ID]?.count || 0) + 1,
    };
    if (p.Koordinator2_ID) korMap[p.Koordinator2_ID] = {
      nama: p.Koordinator2_Nama || p.Koordinator2_ID,
      count: (korMap[p.Koordinator2_ID]?.count || 0) + 1,
    };
  });
  const korList = Object.values(korMap).sort((a, b) => b.count - a.count);

  container.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
      <h3 style="color:rgba(255,255,255,0.65);font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.1em">⭐ Primary Overview</h3>
      <button onclick="navigateTo('primary')" style="color:rgba(212,168,83,0.8);font-size:11px;background:none;border:none;cursor:pointer">Kelola →</button>
    </div>

    <!-- Summary stats -->
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px">
      ${[
        { label: 'Total', value: total,   color: '#fff',    bg: 'rgba(255,255,255,0.05)', border: 'rgba(255,255,255,0.1)' },
        { label: 'Pending', value: pending, color: '#fbbf24', bg: 'rgba(251,191,36,0.1)',  border: 'rgba(251,191,36,0.25)' },
        { label: 'Aktif',   value: aktif,   color: '#4ade80', bg: 'rgba(34,197,94,0.08)',  border: 'rgba(34,197,94,0.2)'   },
        { label: 'Publish', value: publish, color: '#60a5fa', bg: 'rgba(43,123,255,0.08)', border: 'rgba(43,123,255,0.2)'  },
      ].map(s => `
        <div style="background:${s.bg};border:1px solid ${s.border};border-radius:12px;padding:10px 8px;text-align:center">
          <div style="font-size:20px;font-weight:800;color:${s.color}">${s.value}</div>
          <div style="font-size:10px;color:rgba(255,255,255,0.4);margin-top:2px">${s.label}</div>
        </div>`).join('')}
    </div>

    ${pending > 0 ? `
    <!-- Pending approval alert -->
    <div onclick="navigateTo('primary')" style="background:rgba(251,191,36,0.08);border:1px solid rgba(251,191,36,0.3);border-radius:12px;padding:12px 14px;margin-bottom:14px;cursor:pointer;display:flex;align-items:center;gap:10px">
      <span style="font-size:20px">⏳</span>
      <div style="flex:1">
        <p style="color:#fbbf24;font-size:13px;font-weight:700;margin:0">${pending} proyek menunggu approval</p>
        <p style="color:rgba(251,191,36,0.6);font-size:11px;margin:2px 0 0">Tap untuk review & approve</p>
      </div>
      <span style="color:rgba(251,191,36,0.5);font-size:16px">›</span>
    </div>` : ''}

    <!-- Koordinator aktif -->
    ${korList.length > 0 ? `
    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:14px;overflow:hidden;margin-bottom:14px">
      <div style="padding:10px 14px;border-bottom:1px solid rgba(255,255,255,0.05)">
        <span style="font-size:11px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:1px">Koordinator Aktif</span>
      </div>
      ${korList.map((k, i) => `
        <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;${i < korList.length-1 ? 'border-bottom:1px solid rgba(255,255,255,0.04)' : ''}">
          <div style="width:30px;height:30px;border-radius:8px;background:rgba(212,168,83,0.12);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#D4A853">
            ${escapeHtml((k.nama||'?')[0].toUpperCase())}
          </div>
          <span style="flex:1;font-size:13px;color:#fff;font-weight:500">${escapeHtml(k.nama)}</span>
          <span style="font-size:11px;color:rgba(255,255,255,0.35)">${k.count} proyek</span>
        </div>`).join('')}
    </div>` : ''}

    <!-- Top hit section (diisi oleh _loadTopProjectHits) -->
    <div id="primary-hit-section" style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:14px;overflow:hidden;margin-bottom:14px">
      <div style="padding:10px 14px"><span style="font-size:11px;color:rgba(255,255,255,0.3)">Memuat data hit...</span></div>
    </div>

    <!-- Top proyek (terbaru) -->
    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:14px;overflow:hidden">
      <div style="padding:10px 14px;border-bottom:1px solid rgba(255,255,255,0.05)">
        <span style="font-size:11px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:1px">Proyek Terbaru</span>
      </div>
      ${projects.slice(0, 4).map((p, i) => {
        const spColor = p.Status_Project === 'Pending' ? '#fbbf24' : p.Status_Project === 'Nonaktif' ? '#f87171' : '#4ade80';
        const kor = [p.Koordinator_Nama, p.Koordinator2_Nama].filter(Boolean).join(' & ') || '—';
        return `<div onclick="navigateTo('primary')" style="display:flex;align-items:center;gap:10px;padding:11px 14px;${i < Math.min(projects.length,4)-1 ? 'border-bottom:1px solid rgba(255,255,255,0.04)' : ''};cursor:pointer"
          onmouseenter="this.style.background='rgba(255,255,255,0.02)'"
          onmouseleave="this.style.background=''">
          <div style="flex:1;min-width:0">
            <p style="color:#fff;font-size:13px;font-weight:600;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(p.Nama_Proyek)}</p>
            <p style="color:rgba(255,255,255,0.35);font-size:11px;margin:2px 0 0"><i class="fa-solid fa-user-tie" style="font-size:9px;margin-right:3px"></i>${escapeHtml(kor)}</p>
          </div>
          <span style="font-size:10px;font-weight:700;padding:3px 9px;border-radius:20px;background:${spColor}18;color:${spColor};white-space:nowrap">
            ${p.Status_Project || 'Aktif'}
          </span>
        </div>`;
      }).join('')}
    </div>`;
}



// ─────────────────────────────────────────────────────────
// HIT AGEN PER PROYEK — modal section
// Akses: koordinator proyek, principal, SA
// ─────────────────────────────────────────────────────────
async function loadProjectHits() {
  if (!_currentProjectId) return;
  const listEl = document.getElementById('pd-hit-list');
  if (!listEl) return;

  listEl.innerHTML = '<p style="color:rgba(255,255,255,0.3);font-size:12px;text-align:center;padding:12px"><i class="fa-solid fa-spinner fa-spin"></i> Memuat...</p>';

  try {
    const res  = await API.get('/share-log/project/' + _currentProjectId);
    const data = res.data || [];
    const total = res.total_hits || 0;

    if (!data.length) {
      listEl.innerHTML = '<p style="color:rgba(255,255,255,0.3);font-size:12px;text-align:center;padding:12px">Belum ada agen yang share proyek ini</p>';
      return;
    }

    const platIcon = { wa:'💬', wa_business:'🟢', instagram:'📸', tiktok:'🎵', facebook:'👤' };

    listEl.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;margin-bottom:6px;border-bottom:1px solid rgba(255,255,255,0.06)">
        <span style="color:rgba(255,255,255,0.4);font-size:11px;text-transform:uppercase;letter-spacing:1px">Agen</span>
        <span style="color:rgba(212,168,83,0.7);font-size:11px">Total: <strong style="color:#D4A853">${total} hit</strong></span>
      </div>
      ${data.map((a, i) => {
        const plats = Object.entries(a.platforms || {})
          .map(([p, c]) => `${platIcon[p]||'📤'}${c}`).join(' ');
        return `<div style="display:flex;align-items:center;gap:10px;padding:10px 0;${i < data.length-1 ? 'border-bottom:1px solid rgba(255,255,255,0.04)' : ''}">
          <div style="width:32px;height:32px;border-radius:8px;background:rgba(212,168,83,0.1);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;color:#D4A853;flex-shrink:0">
            ${escapeHtml((a.agen_nama||'?')[0].toUpperCase())}
          </div>
          <div style="flex:1;min-width:0">
            <p style="color:#fff;font-size:13px;font-weight:600;margin:0">${craHTML(a.agen_nama)}</p>
            <p style="color:rgba(255,255,255,0.35);font-size:11px;margin:2px 0 0">${plats} · terakhir ${_timeAgo(a.last_share)}</p>
          </div>
          <span style="font-size:14px;font-weight:800;color:#D4A853">${a.total}</span>
        </div>`;
      }).join('')}`;
  } catch (e) {
    listEl.innerHTML = `<p style="color:#ef4444;font-size:12px;text-align:center;padding:12px">${e.message}</p>`;
  }
}

// ─────────────────────────────────────────────────────────
// SHARE LOG — HIT TRACKER
// ─────────────────────────────────────────────────────────

// Fire & forget — tidak boleh crash UI
function _logShare(tipe_konten, konten_id, konten_nama, platform, koordinator_id = '') {
  if (!STATE.token || !konten_id) return; // jangan log kalau belum login
  API.post('/share-log', { tipe_konten, konten_id, konten_nama, platform, koordinator_id })
    .catch(e => console.warn('[ShareLog] gagal catat:', e.message));
}

// ─────────────────────────────────────────────────────────
// HALAMAN LOG SHARE — modal drawer
// ─────────────────────────────────────────────────────────
async function openShareLog() {
  openModal('modal-share-log');
  await loadShareLogData();
}

async function loadShareLogData(tipe = '', platform = '') {
  const listEl = document.getElementById('share-log-list');
  const summEl = document.getElementById('share-log-summary');
  if (!listEl) return;

  listEl.innerHTML = '<p style="color:rgba(255,255,255,0.3);text-align:center;padding:20px;font-size:13px"><i class="fa-solid fa-spinner fa-spin"></i> Memuat...</p>';

  try {
    const params = new URLSearchParams({ limit: 100 });
    if (tipe)     params.set('tipe', tipe);
    if (platform) params.set('platform', platform);

    const [logRes, sumRes] = await Promise.allSettled([
      API.get('/share-log/mine?' + params),
      API.get('/share-log/summary'),
    ]);

    const logs    = logRes.status    === 'fulfilled' ? logRes.value?.data    || [] : [];
    const summary = sumRes.status === 'fulfilled' ? sumRes.value?.data || {} : {};

    // Render summary pills
    if (summEl) {
      const platIcon = { wa:'💬', wa_business:'🟢', instagram:'📸', tiktok:'🎵', facebook:'👤' };
      const byPlat = summary.by_platform || {};
      summEl.innerHTML = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
          <div style="background:rgba(212,168,83,0.12);border:1px solid rgba(212,168,83,0.25);border-radius:20px;padding:5px 14px;font-size:12px;color:#D4A853">
            <span style="font-weight:700">${summary.total || 0}</span> total hit
          </div>
          ${Object.entries(byPlat).map(([p, c]) => `
            <div onclick="loadShareLogData('','${p}')" style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:20px;padding:5px 12px;font-size:12px;color:rgba(255,255,255,0.7);cursor:pointer">
              ${platIcon[p]||'📤'} ${p} <span style="font-weight:700;color:#fff">${c}</span>
            </div>`).join('')}
        </div>`;
    }

    if (!logs.length) {
      listEl.innerHTML = '<p style="color:rgba(255,255,255,0.3);text-align:center;padding:30px;font-size:13px">Belum ada aktivitas share</p>';
      return;
    }

    const platIcon  = { wa:'💬 WA', wa_business:'🟢 WA Bisnis', instagram:'📸 Instagram', tiktok:'🎵 TikTok', facebook:'👤 Facebook' };
    const tipeColor = { listing:'#60a5fa', project:'#D4A853' };

    listEl.innerHTML = logs.map((r, i) => `
      <div style="display:flex;align-items:flex-start;gap:10px;padding:12px 0;${i < logs.length-1 ? 'border-bottom:1px solid rgba(255,255,255,0.05)' : ''}">
        <div style="width:36px;height:36px;border-radius:10px;background:rgba(255,255,255,0.05);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0">
          ${{ wa:'💬', wa_business:'🟢', instagram:'📸', tiktok:'🎵', facebook:'👤' }[r.Platform] || '📤'}
        </div>
        <div style="flex:1;min-width:0">
          <p style="color:#fff;font-size:13px;font-weight:600;margin:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(r.Konten_Nama || r.Konten_ID)}</p>
          <p style="color:rgba(255,255,255,0.4);font-size:11px;margin:3px 0 0">
            <span style="color:${tipeColor[r.Tipe_Konten]||'#fff'};font-weight:600">${r.Tipe_Konten}</span>
            · ${platIcon[r.Platform] || r.Platform}
            · ${_timeAgo(r.Timestamp)}
          </p>
        </div>
      </div>`).join('');

  } catch (e) {
    listEl.innerHTML = `<p style="color:#ef4444;text-align:center;padding:20px;font-size:13px">${e.message}</p>`;
  }
}

function _timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)   return 'baru saja';
  if (m < 60)  return `${m} menit lalu`;
  const h = Math.floor(m / 60);
  if (h < 24)  return `${h} jam lalu`;
  const d = Math.floor(h / 24);
  return `${d} hari lalu`;
}

// ─────────────────────────────────────────────────────────
// DEEPLINK: buka detail dari shortlink redirect
// Tambahkan di showApp() atau setelah navigateTo('primary')
// ─────────────────────────────────────────────────────────
function checkPrimaryDeeplink() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('primary') === '1') {
    const pid = params.get('pid');
    navigateTo('primary');
    if (pid) setTimeout(() => openProjectDetail(pid), 600);
    // Bersihkan URL
    history.replaceState({}, '', '/');
  }
}

// ─────────────────────────────────────────────────────────
// INTEGRASI navigateTo — tambahkan ini ke fungsi navigateTo:
// ─────────────────────────────────────────────────────────
// Tambah ke dalam switch (page) di navigateTo():
//
//   case 'primary':
//     showSection('page-primary');
//     loadPrimaryPage();
//     break;
//
// Dan di bagian update nav buttons di navigateTo():
//   document.getElementById('nav-primary')?.classList.toggle('active', page === 'primary');

// ── Canvasing ─────────────────────────────────────────
let _canvasingData   = [];
let _canvasingFilter = '';
let _editCanvasingId = null;

async function loadCanvasing() {
  const list = document.getElementById('canvasing-list');
  if (!list) return;
  list.innerHTML = '<div class="skeleton" style="height:90px;border-radius:14px"></div>'.repeat(3);
  try {
    const res = await API.get('/canvasing');
    _canvasingData = res.data || [];
    renderCanvasingList();
  } catch (e) {
    list.innerHTML = `<div style="color:#f87171;text-align:center;padding:30px;font-size:13px">${e.message}</div>`;
  }
}

function filterCanvasing(val) {
  _canvasingFilter = val;
  document.querySelectorAll('[id^="cf-"]').forEach(b => b.classList.remove('on'));
  const map = { '': 'cf-all', 'Deal': 'cf-deal', 'Tertarik': 'cf-tertarik', 'Follow Up': 'cf-fu', 'Tidak Tertarik': 'cf-tidak', '__converted': 'cf-converted' };
  const btn = document.getElementById(map[val]);
  if (btn) btn.classList.add('on');
  renderCanvasingList();
}

function renderCanvasingList() {
  const list = document.getElementById('canvasing-list');
  if (!list) return;
  let data = [..._canvasingData];
  if (_canvasingFilter === '__converted') {
    data = data.filter(r => r.Status === 'Converted');
  } else if (_canvasingFilter) {
    data = data.filter(r => r.Hasil === _canvasingFilter && r.Status !== 'Converted');
  }
  if (!data.length) {
    list.innerHTML = '<div style="text-align:center;padding:40px;color:rgba(255,255,255,0.3);font-size:13px">Belum ada data canvasing</div>';
    return;
  }
  const hasilColor = { 'Deal':'#818cf8', 'Tertarik':'#4ade80', 'Follow Up':'#D4A853', 'Tidak Tertarik':'#f87171' };
  list.innerHTML = data.map(r => {
    const hc = r.Status === 'Converted' ? '#818cf8' : (hasilColor[r.Hasil] || '#6B7280');
    const label = r.Status === 'Converted' ? '🏠 Converted' : r.Hasil === 'Deal' ? '🤝 Deal' : (r.Hasil || '—');
    return `
    <div style="background:#131F38;border-radius:14px;padding:14px;border:1px solid rgba(255,255,255,0.06)">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">
        <div style="flex:1;min-width:0">
          <div style="font-size:13px;font-weight:700;color:#fff;margin-bottom:3px">${escapeHtml(r.Nama_Pemilik||'Pemilik tidak dicatat')}</div>
          <div style="font-size:11px;color:rgba(255,255,255,0.5);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(r.Alamat||'—')}</div>
        </div>
        <span style="font-size:10px;padding:3px 9px;border-radius:6px;background:${hc}18;color:${hc};font-weight:600;white-space:nowrap;margin-left:8px">${label}</span>
      </div>
      <div style="display:flex;gap:12px;font-size:10px;color:rgba(255,255,255,0.4);margin-bottom:10px;flex-wrap:wrap">
        ${r.Tipe_Properti ? `<span><i class="fa-solid fa-house" style="margin-right:3px"></i>${escapeHtml(r.Tipe_Properti)}</span>` : ''}
        ${r.Estimasi_Harga ? `<span><i class="fa-solid fa-tag" style="margin-right:3px"></i>${formatRupiah(r.Estimasi_Harga)}</span>` : ''}
        <span><i class="fa-solid fa-calendar" style="margin-right:3px"></i>${r.Tanggal_Canvasing||'—'}</span>
        ${r.Tanggal_FU ? `<span style="color:#D4A853"><i class="fa-solid fa-clock" style="margin-right:3px"></i>FU: ${r.Tanggal_FU}</span>` : ''}
      </div>
      <div style="display:flex;gap:8px">
        <button onclick="openEditCanvasing('${escapeHtml(r.ID)}')"
          style="flex:1;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);color:rgba(255,255,255,0.6);border-radius:8px;padding:8px;font-size:11px;cursor:pointer">
          <i class="fa-solid fa-pen" style="margin-right:4px"></i>Edit
        </button>
        ${r.Maps_URL ? `
        <button onclick="window.open('${escapeHtml(r.Maps_URL)}','_blank')"
          style="background:rgba(34,197,94,0.08);border:1px solid rgba(34,197,94,0.2);color:#4ade80;border-radius:8px;padding:8px 12px;font-size:11px;cursor:pointer">
          <i class="fa-solid fa-map-location-dot"></i>
        </button>` : ''}
        ${(['Tertarik','Deal'].includes(r.Hasil) && r.Status !== 'Converted') ? `
        <button onclick="convertCanvasingToListing('${escapeHtml(r.ID)}')"
          style="flex:1;background:rgba(212,168,83,0.12);border:1px solid rgba(212,168,83,0.25);color:#D4A853;border-radius:8px;padding:8px;font-size:11px;font-weight:600;cursor:pointer">
          <i class="fa-solid fa-house-circle-check" style="margin-right:4px"></i>Konversi ke Listing
        </button>` : ''}
      </div>
    </div>`;
  }).join('');
}

function openCanvasingModal() {
  _editCanvasingId = null;
  document.getElementById('modal-canvasing-title').textContent = 'Tambah Canvasing';
  document.getElementById('cv-tanggal').value       = new Date().toISOString().slice(0,10);
  document.getElementById('cv-tipe').value           = '';
  document.getElementById('cv-alamat').value         = '';
  document.getElementById('cv-maps-url').value       = '';
  document.getElementById('cv-nama-pemilik').value   = '';
  document.getElementById('cv-wa-pemilik').value     = '';
  document.getElementById('cv-harga').value          = '';
  document.getElementById('cv-hasil').value          = 'Follow Up';
  document.getElementById('cv-tanggal-fu').value     = '';
  document.getElementById('cv-catatan').value        = '';
  toggleCanvasingFU();
  openModal('modal-canvasing');
}

function openEditCanvasing(id) {
  const r = _canvasingData.find(x => x.ID === id);
  if (!r) return;
  _editCanvasingId = id;
  document.getElementById('modal-canvasing-title').textContent = 'Edit Canvasing';
  document.getElementById('cv-tanggal').value       = r.Tanggal_Canvasing || '';
  document.getElementById('cv-tipe').value           = r.Tipe_Properti    || '';
  document.getElementById('cv-alamat').value         = r.Alamat            || '';
  document.getElementById('cv-maps-url').value       = r.Maps_URL          || '';
  document.getElementById('cv-nama-pemilik').value   = r.Nama_Pemilik      || '';
  document.getElementById('cv-wa-pemilik').value     = r.No_WA_Pemilik     || '';
  document.getElementById('cv-harga').value          = r.Estimasi_Harga    || '';
  document.getElementById('cv-hasil').value          = r.Hasil             || 'Follow Up';
  document.getElementById('cv-tanggal-fu').value     = r.Tanggal_FU        || '';
  document.getElementById('cv-catatan').value        = r.Catatan           || '';
  toggleCanvasingFU();
  openModal('modal-canvasing');
}

function toggleCanvasingFU() {
  const hasil = document.getElementById('cv-hasil')?.value;
  const wrap  = document.getElementById('cv-fu-wrap');
  // Sembunyikan FU untuk Tidak Tertarik dan Deal (langsung buat listing)
  if (wrap) wrap.style.display = ['Tidak Tertarik', 'Deal'].includes(hasil) ? 'none' : 'block';
}

async function saveCanvasing() {
  const alamat = document.getElementById('cv-alamat')?.value?.trim();
  if (!alamat) { showToast('Alamat wajib diisi', 'warning'); return; }

  const btn = document.getElementById('cv-save-btn');
  if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan…'; }

  const body = {
    Tanggal_Canvasing: document.getElementById('cv-tanggal')?.value,
    Tipe_Properti:     document.getElementById('cv-tipe')?.value,
    Alamat:            alamat,
    Maps_URL:          document.getElementById('cv-maps-url')?.value?.trim(),
    Nama_Pemilik:      document.getElementById('cv-nama-pemilik')?.value?.trim(),
    No_WA_Pemilik:     document.getElementById('cv-wa-pemilik')?.value?.trim(),
    Estimasi_Harga:    document.getElementById('cv-harga')?.value,
    Hasil:             document.getElementById('cv-hasil')?.value,
    Tanggal_FU:        document.getElementById('cv-tanggal-fu')?.value,
    Catatan:           document.getElementById('cv-catatan')?.value?.trim(),
  };

  try {
    let savedId;
    if (_editCanvasingId) {
      await API.patch(`/canvasing/${_editCanvasingId}`, body);
      savedId = _editCanvasingId;
      showToast('✅ Data canvasing diupdate', 'success');
    } else {
      const res = await API.post('/canvasing', body);
      savedId = res.data?.ID || res.ID || null;
      showToast('✅ Canvasing tersimpan', 'success');
    }
    closeModal('modal-canvasing');
    await loadCanvasing();

    // Jika Hasil = Deal → otomatis buka modal Add Listing
    if (body.Hasil === 'Deal' && savedId) {
      setTimeout(() => convertCanvasingToListing(savedId, body), 350);
    }
  } catch (e) {
    showToast(e.message || 'Gagal menyimpan', 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'Simpan'; }
  }
}

// Konversi canvasing → pre-fill form add listing
// canvasingData opsional: fallback jika belum ada di _canvasingData
let _convertingCanvasingId = null;

function convertCanvasingToListing(canvasingId, canvasingData) {
  const r = _canvasingData.find(x => x.ID === canvasingId) || canvasingData || {};
  if (!r.Alamat && !r.Tipe_Properti) return;
  _convertingCanvasingId = canvasingId;
  _clearListingForm();

  // Pre-fill data dari canvasing
  setVal('add-tipe',         r.Tipe_Properti    || '');
  setVal('add-transaksi',    'Jual');
  setVal('add-harga',        r.Estimasi_Harga   || '');
  setVal('add-nama-pemilik', r.Nama_Pemilik      || '');
  setVal('add-deskripsi',    `Alamat: ${r.Alamat}${r.Maps_URL ? '\nMaps: ' + r.Maps_URL : ''}${r.Catatan ? '\n\n' + r.Catatan : ''}`);
  if (r.Estimasi_Harga) {
    const hEl = document.getElementById('add-harga');
    if (hEl) previewHargaFormat(hEl, 'add-harga-preview');
  }

  const titleEl = document.getElementById('modal-listing-title');
  if (titleEl) titleEl.textContent = 'Listing dari Canvasing';

  openModal('modal-add-listing');
}

// ── Export Excel ──────────────────────────────────────
// sheet: 'leads' | 'listings' | 'agents' | 'rental' | 'payment'
// scope: 'all' | 'mine' (principal only)
async function exportExcel(sheet, scope) {
  const labels = { leads: 'Leads', listings: 'Listings', agents: 'Agen', rental: 'Sewa', payment: 'Payment' };
  const role   = STATE.user?.role;

  // Principal & BM: tampilkan pilihan scope jika belum dipilih
  const scopeSheets = ['leads','listings','rental','payment'];
  if (!scope && scopeSheets.includes(sheet) && ['principal','business_manager'].includes(role)) {
    _showExportScopeModal(sheet);
    return;
  }

  try {
    const qs  = scope === 'mine' ? '?scope=mine' : '';
    showToast(`Menyiapkan Excel ${labels[sheet] || sheet}...`, 'info');
    const res = await fetch(`/api/v1/export/${sheet}${qs}`, {
      headers: { Authorization: `Bearer ${STATE.token}` }
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      showToast(err.message || 'Gagal export Excel', 'error');
      return;
    }
    const blob = await res.blob();
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url;
    a.download = `${sheet}-${new Date().toISOString().slice(0,10)}.xlsx`;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a); URL.revokeObjectURL(url);
    showToast(`✅ Excel ${labels[sheet] || sheet} berhasil didownload!`, 'success');
  } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

function _showExportScopeModal(sheet) {
  const label = { leads: 'Leads', listings: 'Listings', rental: 'Sewa', payment: 'Lap. Transaksi' }[sheet] || sheet;
  const existing = document.getElementById('export-scope-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'export-scope-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,0.5)';
  modal.innerHTML = `
    <div style="background:#1A2540;border-radius:20px 20px 0 0;padding:24px 20px 32px;width:100%;max-width:480px;box-shadow:0 -4px 30px rgba(0,0,0,0.4)">
      <div style="text-align:center;margin-bottom:18px">
        <div style="font-size:13px;font-weight:700;color:#fff">Download Excel ${label}</div>
        <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:4px">Pilih cakupan data</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <button onclick="document.getElementById('export-scope-modal').remove(); exportExcel('${sheet}','all')"
          style="background:#131F38;border:1px solid rgba(255,255,255,0.1);color:#fff;border-radius:12px;padding:14px;font-size:13px;font-weight:600;cursor:pointer;text-align:left;display:flex;align-items:center;gap:12px">
          <i class="fa-solid fa-building" style="color:#D4A853;width:18px"></i>
          <div><div style="font-weight:700">Semua Data</div><div style="font-size:11px;color:rgba(255,255,255,0.45);margin-top:2px">Seluruh ${label} di kantor</div></div>
        </button>
        <button onclick="document.getElementById('export-scope-modal').remove(); exportExcel('${sheet}','mine')"
          style="background:#131F38;border:1px solid rgba(255,255,255,0.1);color:#fff;border-radius:12px;padding:14px;font-size:13px;font-weight:600;cursor:pointer;text-align:left;display:flex;align-items:center;gap:12px">
          <i class="fa-solid fa-user" style="color:#4ade80;width:18px"></i>
          <div><div style="font-weight:700">Milik Saya</div><div style="font-size:11px;color:rgba(255,255,255,0.45);margin-top:2px">${label} atas nama saya saja</div></div>
        </button>
        <button onclick="document.getElementById('export-scope-modal').remove()"
          style="background:transparent;border:1px solid rgba(255,255,255,0.08);color:rgba(255,255,255,0.4);border-radius:12px;padding:11px;font-size:12px;cursor:pointer;margin-top:2px">
          Batal
        </button>
      </div>
    </div>`;
  modal.addEventListener('click', e => { if (e.target === modal) modal.remove(); });
  document.body.appendChild(modal);
}
// ── Expose showToast untuk pa-dashboard.js ──────────────
window.showToast = showToast;

// ── Auto-save draft listing: event delegation pada modal ──
(function _initListingDraftAutoSave() {
  const modal = document.getElementById('modal-add-listing');
  if (!modal) return;
  modal.addEventListener('input',  _saveDraftListing);
  modal.addEventListener('change', _saveDraftListing);
})();

// ═══════════════════════════════════════════════════════════
// FITUR ASSET — Properti Lelang / Eksekusi
// ═══════════════════════════════════════════════════════════

async function _ensureAssetModals() {
  if (document.getElementById('modal-asset-detail')) return true;
  try {
    const html = await fetch('/?_t=' + Date.now()).then(r => r.text());
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    ['modal-asset-form', 'modal-asset-detail', 'modal-asset-editors'].forEach(id => {
      if (!document.getElementById(id)) {
        const el = parsed.getElementById(id);
        if (el) document.body.appendChild(el);
      }
    });
    return !!document.getElementById('modal-asset-detail');
  } catch(e) {
    return false;
  }
}

let _assetsData = [];
let _assetPage = 1;
let _sortedAssetsCache = [];
let _currentAsset = null;
let _assetEditorIds = [];
let _assetPhotoPending = { 1: null, 2: null, 3: null }; // { slot: File }
let _assetCanEdit = false;
let _assetViewMode = 'card';
let _assetGridListenerAdded = false;
let _assetFavs = new Set(JSON.parse(localStorage.getItem('assetFavs') || '[]'));

const MANAGE_ROLES_ASSET  = ['superadmin', 'principal', 'kantor', 'business_manager', 'admin'];
const PUBLISH_ROLES_ASSET = ['superadmin', 'principal', 'kantor', 'admin'];
const SYNC_ROLES_ASSET    = ['superadmin', 'principal', 'kantor'];

// ── Load Asset Page ───────────────────────────────────────
async function loadAssetPage() {
  await _ensureAssetModals();
  const role = STATE.user?.role;

  // Cek apakah user bisa edit via dedicated endpoint (semua role bisa akses)
  try {
    const res = await API.get('/assets/editors/me');
    _assetCanEdit = res.canEdit === true;
  } catch (_) {
    _assetCanEdit = MANAGE_ROLES_ASSET.includes(role);
  }

  // Event delegation untuk card klik (lebih reliable dari inline onclick)
  if (!_assetGridListenerAdded) {
    const grid = document.getElementById('asset-grid');
    if (grid) {
      grid.addEventListener('click', (e) => {
        if (e.target.closest('.asset-fav-btn')) return;
        const card = e.target.closest('[data-id]');
        if (card && card.dataset.id) openAssetDetail(card.dataset.id);
      });
      _assetGridListenerAdded = true;
    }
  }

  // Admin bar: tampil jika punya hak sync ATAU publish
  const adminBar = document.getElementById('asset-admin-bar');
  if (adminBar) {
    const showBar = SYNC_ROLES_ASSET.includes(role) || PUBLISH_ROLES_ASSET.includes(role);
    adminBar.style.display = showBar ? 'flex' : 'none';
  }
  const syncBtn = document.getElementById('btn-sync-asset');
  if (syncBtn) syncBtn.style.display = SYNC_ROLES_ASSET.includes(role) ? 'inline-flex' : 'none';
  const resetSyncBtn = document.getElementById('btn-reset-sync-asset');
  if (resetSyncBtn) resetSyncBtn.style.display = SYNC_ROLES_ASSET.includes(role) ? 'inline-flex' : 'none';
  const publishAllBtn = document.getElementById('btn-publish-all-asset');
  if (publishAllBtn) publishAllBtn.style.display = PUBLISH_ROLES_ASSET.includes(role) ? 'inline-flex' : 'none';
  const reseqBtn = document.getElementById('btn-resequence-asset');
  if (reseqBtn) reseqBtn.style.display = SYNC_ROLES_ASSET.includes(role) ? 'inline-flex' : 'none';
  const dedupBtn = document.getElementById('btn-dedup-asset');
  if (dedupBtn) dedupBtn.style.display = SYNC_ROLES_ASSET.includes(role) ? 'inline-flex' : 'none';
  const migrateBtn = document.getElementById('btn-migrate-manual-asset');
  if (migrateBtn) migrateBtn.style.display = SYNC_ROLES_ASSET.includes(role) ? 'inline-flex' : 'none';

  const filterStatusWrap = document.getElementById('asset-wrap-filter-status');
  if (filterStatusWrap) filterStatusWrap.style.display = _assetCanEdit ? '' : 'none';

  const tabelBtn = document.getElementById('btn-tabel-asset');
  if (tabelBtn && !_assetCanEdit) tabelBtn.style.display = 'none';

  _updateAssetFavCount();
  await fetchAssets();
}

// ── Fetch Assets ──────────────────────────────────────────
async function fetchAssets(silent = false) {
  if (!silent) renderAssetSkeletons();
  try {
    const params = new URLSearchParams();
    const search = document.getElementById('asset-search')?.value?.trim();
    const tipe   = document.getElementById('asset-filter-tipe')?.value;
    const status = document.getElementById('asset-filter-status')?.value;
    if (search) params.set('search', search);
    if (tipe)   params.set('tipe', tipe);
    if (status) params.set('status', status);

    const res = await API.get('/assets?' + params.toString());
    _assetsData = res.data || [];
    if (!silent) _assetPage = 1;
    populateAssetFilters();
    renderAssetGrid(_assetsData);
  } catch (e) {
    showToast('Gagal load aset: ' + e.message, 'error');
    renderAssetGrid([]);
  }
}

function renderAssetSkeletons() {
  const grid = document.getElementById('asset-grid');
  if (!grid) return;
  grid.innerHTML = [1, 2, 3].map(() =>
    `<div style="height:280px;border-radius:16px;background:rgba(255,255,255,0.04);animation:pulse 1.5s infinite"></div>`
  ).join('');
  const empty = document.getElementById('asset-empty');
  if (empty) empty.style.display = 'none';
}

function renderAssetGrid(assets) {
  const grid    = document.getElementById('asset-grid');
  const empty   = document.getElementById('asset-empty');
  const countEl = document.getElementById('asset-total-count');
  if (countEl) countEl.textContent = assets.length;
  if (!grid) return;
  if (!assets.length) {
    grid.innerHTML = '';
    const _pbarEmpty = document.getElementById('asset-pagination');
    if (_pbarEmpty) _pbarEmpty.innerHTML = '';
    const _tblWrapEmpty = document.getElementById('asset-table-wrap');
    if (_tblWrapEmpty) _tblWrapEmpty.style.display = 'none';
    const _topScrollEmpty = document.getElementById('asset-table-top-scroll');
    if (_topScrollEmpty) _topScrollEmpty.style.display = 'none';
    if (empty) {
      empty.style.display = 'block';
      const hint = document.getElementById('asset-empty-hint');
      if (hint) {
        const role = STATE.user?.role;
        hint.textContent = SYNC_ROLES_ASSET.includes(role)
          ? 'Klik "Sync Data" untuk import dari sumber, atau tambah manual.'
          : _assetCanEdit
            ? 'Belum ada aset yang ditambahkan. Klik "+ Tambah Aset".'
            : 'Belum ada aset yang dipublikasikan.';
      }
    }
    return;
  }
  if (empty) empty.style.display = 'none';
  const tblWrap = document.getElementById('asset-table-wrap');

  // Sort: Group 1 = ada foto real, Group 2 = tanpa foto. Dalam tiap group: ratio ↓ → disc ↓
  // Ratio: pakai Est_Harga_Pasar/Harga_Limit_Lelang, fallback ke liquidRatio di Source_Data
  const _getAssetRatio = a => {
    const lim = parseFloat(a.Harga_Limit_Lelang) || 0;
    const ps  = parseFloat(a.Est_Harga_Pasar) || 0;
    if (lim > 0 && ps > 0) return ps / lim;
    try { return parseFloat(JSON.parse(a.Source_Data || '{}').liquidRatio) || 0; } catch(_) { return 0; }
  };
  const _sorted = [...assets].sort((a, b) => {
    const aPhoto = a.Foto_1_URL ? 1 : 0;
    const bPhoto = b.Foto_1_URL ? 1 : 0;
    if (aPhoto !== bPhoto) return bPhoto - aPhoto;
    const aRatio = _getAssetRatio(a);
    const bRatio = _getAssetRatio(b);
    if (Math.abs(aRatio - bRatio) > 0.001) return bRatio - aRatio;
    const aLim  = parseFloat(a.Harga_Limit_Lelang) || 0;
    const bLim  = parseFloat(b.Harga_Limit_Lelang) || 0;
    const aPs   = parseFloat(a.Est_Harga_Pasar) || 0;
    const bPs   = parseFloat(b.Est_Harga_Pasar) || 0;
    const aDisc = (aPs > 0 && aLim > 0 && aPs > aLim) ? (aPs - aLim) / aPs : 0;
    const bDisc = (bPs > 0 && bLim > 0 && bPs > bLim) ? (bPs - bLim) / bPs : 0;
    return bDisc - aDisc;
  });

  const topScroll = document.getElementById('asset-table-top-scroll');
  if (_assetViewMode === 'table') {
    grid.style.display = 'none';
    if (tblWrap) tblWrap.style.display = 'block';
    renderAssetTable(_sorted, _getAssetRatio);
  } else {
    grid.style.display = 'grid';
    if (tblWrap) tblWrap.style.display = 'none';
    if (topScroll) topScroll.style.display = 'none';
    _sortedAssetsCache = _sorted;
    const _aTotalPages = Math.max(1, Math.ceil(_sorted.length / 15));
    if (_assetPage > _aTotalPages) _assetPage = _aTotalPages;
    grid.innerHTML = _sorted.slice((_assetPage - 1) * 15, _assetPage * 15).map(a => buildAssetCard(a)).join('');
    _renderAssetPagination(_sorted.length, _aTotalPages);
  }
}

function _renderAssetPagination(total, totalPages) {
  const grid = document.getElementById('asset-grid');
  if (!grid) return;
  let bar = document.getElementById('asset-pagination');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'asset-pagination';
    grid.parentNode.insertBefore(bar, grid.nextSibling);
  }
  if (total <= 15) { bar.innerHTML = ''; return; }
  const canPrev = _assetPage > 1;
  const canNext = _assetPage < totalPages;
  const btnStyle = (active) =>
    `padding:6px 16px;border-radius:8px;border:1px solid rgba(255,255,255,${active?'0.12':'0.05'});` +
    `background:rgba(255,255,255,${active?'0.07':'0.02'});color:${active?'#fff':'rgba(255,255,255,0.2)'};` +
    `font-size:12px;font-weight:600;cursor:${active?'pointer':'default'}`;
  bar.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:12px;padding:14px 0 6px';
  bar.innerHTML =
    `<button onclick="prevAssetPage()" ${canPrev?'':'disabled'} style="${btnStyle(canPrev)}">← Prev</button>` +
    `<span style="font-size:12px;color:rgba(255,255,255,0.4)">Hal ${_assetPage} dari ${totalPages}</span>` +
    `<button onclick="nextAssetPage()" ${canNext?'':'disabled'} style="${btnStyle(canNext)}">Next →</button>`;
}

function prevAssetPage() {
  if (_assetPage <= 1) return;
  _assetPage--;
  renderAssetGrid(_assetsData);
  document.getElementById('asset-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function nextAssetPage() {
  if (_assetPage >= Math.ceil(_sortedAssetsCache.length / 15)) return;
  _assetPage++;
  renderAssetGrid(_assetsData);
  document.getElementById('asset-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function buildAssetCard(a) {
  const foto     = a.Foto_1_URL || '';
  const lokasi   = [a.Kecamatan, a.Kota].filter(Boolean).join(', ');
  const limitFmt = a.Harga_Limit_Format || (parseInt(a.Harga_Limit_Lelang) > 0 ? a.Harga_Limit_Lelang : '—');
  const _fmLuas  = v => { const n = parseFloat(v); return (!v || !n) ? null : `${Number.isInteger(n) ? n : n.toFixed(1).replace('.', ',')}m²`; };
  const lt   = _fmLuas(a.Luas_Tanah);
  const lb   = _fmLuas(a.Luas_Bangunan);
  const sert = (a.Sertifikat && a.Sertifikat !== '0') ? a.Sertifikat : null;
  const _srcData = (() => { try { return JSON.parse(a.Source_Data || '{}'); } catch(_) { return {}; } })();
  const _ratio   = _srcData.liquidRatio || 0;
  const ratioFmt = _ratio ? (Number.isInteger(_ratio) ? String(_ratio) : _ratio.toFixed(1).replace('.', ',')) : '';

  const tipePic = {
    Rumah: '/assets/Rumah.png', Ruko: '/assets/Ruko.png',
    Apartemen: '/assets/apartemen.png', Gudang: '/assets/gudang.png',
    Gedung: '/assets/gedung.png', Tanah: '/assets/kavling.png',
    Kavling: '/assets/kavling.png', Kios: '/assets/Ruko.png'
  }[a.Tipe_Properti] || '/assets/Rumah.png';

  const isTerjualCard = a.Status === 'Terjual';
  const sc = a.Status === 'Publish' ? '#22C55E' : isTerjualCard ? '#ef4444' : '#6B7280';
  const specs = [lt ? `LT ${lt}` : null, lb ? `LB ${lb}` : null, sert].filter(Boolean);

  // Quick discount badge
  const _limit = parseFloat(a.Harga_Limit_Lelang) || 0;
  const _pasar = parseFloat(a.Est_Harga_Pasar) || 0;
  const _disc  = (_pasar > 0 && _limit > 0 && _pasar > _limit) ? Math.round((_pasar - _limit) / _pasar * 100) : 0;
  const discBadge = _disc > 0
    ? `<span style="font-size:9px;padding:2px 6px;border-radius:5px;font-weight:700;background:${_disc>=30?'rgba(34,197,94,0.15)':_disc>=20?'rgba(212,168,83,0.15)':'rgba(148,163,184,0.1)'};color:${_disc>=30?'#4ade80':_disc>=20?'#D4A853':'#94a3b8'}">↓${_disc}%</span>`
    : '';
  // Ratio Harga Pasar / Harga Limit — berlaku semua label (Lelang, Cessie, AYDA)
  const _ratioCalc = (_pasar > 0 && _limit > 0) ? _pasar / _limit : 0;
  const ratioBadge = _ratioCalc > 1
    ? `<span style="font-size:9px;padding:2px 6px;border-radius:5px;font-weight:700;background:rgba(96,165,250,0.12);color:#60a5fa">${_ratioCalc.toFixed(2).replace('.', ',')}× pasar</span>`
    : '';

  // Label_Asset badge (Lelang / Cessie / AYDA)
  const LABEL_STYLE = {
    'Lelang': 'background:rgba(245,158,11,0.18);color:#f59e0b',
    'Cessie': 'background:rgba(167,139,250,0.18);color:#a78bfa',
    'Cassie': 'background:rgba(167,139,250,0.18);color:#a78bfa',
    'AYDA':   'background:rgba(248,113,113,0.18);color:#f87171',
  };
  const LABEL_ICON = { 'Lelang':'🔨', 'Cessie':'📋', 'Cassie':'📋', 'AYDA':'🏛️' };
  const labelVal  = (a.Label_Asset || '').trim();
  const labelStyle = LABEL_STYLE[labelVal] || 'background:rgba(255,255,255,0.08);color:rgba(255,255,255,0.5)';
  const labelIcon  = LABEL_ICON[labelVal] || '';
  const labelBadge = labelVal
    ? `<span style="font-size:9px;padding:2px 7px;border-radius:5px;font-weight:700;${labelStyle}">${labelIcon} ${escapeHtml(labelVal)}</span>`
    : '';

  const isFav = _assetFavs.has(a.ID);
  const _cardBorder    = isFav ? 'rgba(239,68,68,0.35)' : isTerjualCard ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.06)';
  const _cardBorderHov = isFav ? 'rgba(239,68,68,0.5)'  : isTerjualCard ? 'rgba(239,68,68,0.35)' : 'rgba(212,168,83,0.25)';
  const _cardOpacity   = isTerjualCard ? 'opacity:0.6;' : '';
  return `
  <div data-id="${escapeHtml(a.ID)}"
    style="display:flex;gap:12px;background:#131F38;border:1px solid ${_cardBorder};border-radius:14px;padding:12px;cursor:pointer;transition:border-color 0.2s;${_cardOpacity}"
    onmouseenter="this.style.borderColor='${_cardBorderHov}'"
    onmouseleave="this.style.borderColor='${_cardBorder}'">
    <!-- Foto 80×80 + fav button overlay kanan atas -->
    <div style="width:80px;height:80px;border-radius:10px;background:#1C2D52;overflow:hidden;flex-shrink:0;position:relative">
      ${foto
        ? `<img src="${escapeHtml(foto)}" style="width:100%;height:100%;object-fit:cover" loading="lazy"/>`
        : `<img src="${tipePic}" style="width:100%;height:100%;object-fit:cover;opacity:0.55" loading="lazy"/>`}
      <button class="asset-fav-btn" onclick="toggleAssetFav('${escapeHtml(a.ID)}')" title="${isFav ? 'Hapus dari Favorit' : 'Tambah ke Favorit'}"
        style="position:absolute;top:4px;right:4px;background:rgba(0,0,0,0.35);border:none;padding:2px 3px;border-radius:4px;cursor:pointer;font-size:11px;line-height:1;z-index:2">${isFav ? '❤️' : '🤍'}</button>
    </div>
    <!-- Konten -->
    <div style="flex:1;min-width:0">
      <!-- Baris 1: nama + status badge -->
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:4px;margin-bottom:4px">
        <span style="font-size:12px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">${escapeHtml(a.Nama_Asset || a.Nama_Debitur || 'Aset Lelang')}</span>
        <div style="display:flex;align-items:center;gap:4px;flex-shrink:0">
          <span style="font-size:9px;padding:2px 6px;border-radius:5px;background:${sc}18;color:${sc};font-weight:600">${escapeHtml(a.Status || 'Draft')}</span>
          ${a.Tampilkan_di_Web === 'TRUE' ? `<span style="font-size:9px;padding:2px 6px;border-radius:5px;background:rgba(43,123,255,0.15);color:#60a5fa;font-weight:600"><i class="fa-solid fa-globe"></i></span>` : ''}
        </div>
      </div>
      <!-- Baris 2: Kode + Label + Tipe + Lokasi -->
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;flex-wrap:wrap">
        ${a.Kode_Asset ? `<span style="font-size:9px;font-weight:700;color:rgba(245,158,11,0.7);letter-spacing:0.5px">${escapeHtml(a.Kode_Asset)}</span>` : ''}
        ${labelBadge}
        <span style="font-size:10px;color:rgba(255,255,255,0.3)">${escapeHtml(a.Tipe_Properti || '')}</span>
        ${lokasi ? `<span style="font-size:10px;color:rgba(255,255,255,0.3)">· ${escapeHtml(lokasi)}</span>` : ''}
      </div>
      <!-- Baris 3: bank · harga limit -->
      ${a.Bank_Kreditur ? `<div style="font-size:10px;color:#D4A853;margin-bottom:4px">🏦 ${escapeHtml(a.Bank_Kreditur)}</div>` : ''}
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
        <span style="font-size:14px;font-weight:700;color:#D4A853">Limit: ${escapeHtml(limitFmt)}</span>
        ${ratioBadge}
        ${discBadge}
        ${ratioFmt ? `<span style="font-size:10px;font-weight:500;color:#f87171">Rasio ${escapeHtml(ratioFmt)}</span>` : ''}
      </div>
      <!-- Baris 4: specs + maps -->
      ${specs.length || a.Gmaps_Link ? `<div style="display:flex;gap:8px;margin-top:3px;flex-wrap:wrap;align-items:center">${specs.map(s=>`<span style="font-size:9px;color:rgba(255,255,255,0.3)">${escapeHtml(s)}</span>`).join('')}${a.Gmaps_Link ? `<a href="${escapeHtml(a.Gmaps_Link)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" style="font-size:9px;color:#4ade80;text-decoration:none;margin-left:auto"><i class="fa-solid fa-location-dot"></i> Maps</a>` : ''}</div>` : ''}
    </div>
  </div>`;
}

function filterAssets() {
  if (!_assetsData?.length) return;
  const search   = (document.getElementById('asset-search')?.value || '').toLowerCase();
  const kode     = (document.getElementById('asset-search-kode')?.value || '').replace(/\D/g, '');
  const tipe     = document.getElementById('asset-filter-tipe')?.value     || '';
  const status   = document.getElementById('asset-filter-status')?.value   || '';
  const provinsi = document.getElementById('asset-filter-provinsi')?.value || '';
  const kota     = document.getElementById('asset-filter-kota')?.value     || '';
  const bank     = document.getElementById('asset-filter-bank')?.value     || '';
  const label    = document.getElementById('asset-filter-label')?.value    || '';

  const filtered = _assetsData.filter(a => {
    const matchS  = !search || [a.Nama_Asset, a.Nama_Debitur, a.Bank_Kreditur, a.Kota, a.Kecamatan, a.No_Perkara, a.Alamat].join(' ').toLowerCase().includes(search);
    const kodeAkhir = (a.Kode_Asset || '').split('-').pop().replace(/\D/g, '');
    const matchKode = !kode || kodeAkhir.endsWith(kode) || kodeAkhir === kode.padStart(kodeAkhir.length, '0');
    const matchT  = !tipe     || a.Tipe_Properti === tipe;
    const matchSt = !status ? a.Status !== 'Terjual' : a.Status === status;
    const matchP  = !provinsi || (a.Provinsi || '').toLowerCase() === provinsi.toLowerCase();
    const matchK  = !kota     || a.Kota === kota;
    const matchB  = !bank     || a.Bank_Kreditur === bank;
    const aLabel  = (a.Label_Asset || '').trim();
    const matchL  = !label || aLabel === label || (label === 'Cessie' && aLabel === 'Cassie') || (label === 'Cassie' && aLabel === 'Cessie');
    return matchS && matchKode && matchT && matchSt && matchP && matchK && matchB && matchL;
  });
  renderAssetGrid(filtered);
}

// ── Toggle Card / Table view ──────────────────────────────
function toggleAssetTableView() {
  _assetViewMode = _assetViewMode === 'table' ? 'card' : 'table';
  const btn = document.getElementById('btn-tabel-asset');
  if (btn) {
    const isTable = _assetViewMode === 'table';
    btn.style.background   = isTable ? 'rgba(96,165,250,0.25)' : 'rgba(96,165,250,0.1)';
    btn.style.borderColor  = isTable ? '#60a5fa' : 'rgba(96,165,250,0.35)';
    btn.innerHTML = isTable
      ? '<i class="fa-solid fa-grip"></i> Card View'
      : '<i class="fa-solid fa-table-list"></i> Tabel List';
  }
  filterAssets();
}

// ══════════════════════════════════════════════════════
// ASSET FAVORITE + PRINT PDF
// ══════════════════════════════════════════════════════

function toggleAssetFav(id) {
  if (_assetFavs.has(id)) {
    _assetFavs.delete(id);
  } else {
    _assetFavs.add(id);
  }
  localStorage.setItem('assetFavs', JSON.stringify([..._assetFavs]));
  _updateAssetFavCount();
  // re-render hanya kartu yang bersangkutan agar tidak scroll-jump
  const card = document.querySelector(`#asset-grid [data-id="${CSS.escape(id)}"]`);
  if (card) {
    const a = _assetsData.find(x => x.ID === id);
    if (a) card.outerHTML = buildAssetCard(a);
  }
  // re-render fav panel jika terbuka
  if (document.getElementById('modal-asset-fav')?.classList.contains('open')) {
    _renderFavPanel();
  }
}

function _updateAssetFavCount() {
  const n = _assetFavs.size;
  const badge = document.getElementById('asset-fav-count');
  if (badge) {
    badge.textContent = n || '';
    badge.style.display = n ? 'inline-flex' : 'none';
  }
  const btn = document.getElementById('btn-asset-fav-main');
  if (btn) btn.style.borderColor = n ? 'rgba(239,68,68,0.6)' : 'rgba(239,68,68,0.35)';
}

function openAssetFavPanel() {
  let modal = document.getElementById('modal-asset-fav');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-asset-fav';
    modal.style.cssText = 'display:none;position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,0.7);overflow-y:auto';
    modal.innerHTML = `
      <div style="min-height:100%;display:flex;align-items:flex-start;justify-content:center;padding:20px">
        <div style="background:#0D1526;border-radius:16px;width:100%;max-width:600px;overflow:hidden;border:1px solid rgba(212,168,83,0.2)">
          <div style="padding:20px 20px 0;display:flex;align-items:center;justify-content:space-between">
            <div>
              <h2 style="color:#fff;font-size:18px;margin:0 0 4px">❤️ Favorit Aset</h2>
              <p id="fav-panel-count" style="color:rgba(255,255,255,0.45);font-size:13px;margin:0">0 aset dipilih</p>
            </div>
            <button onclick="closeModal('modal-asset-fav')"
              style="background:none;border:none;color:rgba(255,255,255,0.5);font-size:22px;cursor:pointer;padding:4px">✕</button>
          </div>
          <!-- Action Bar -->
          <div style="padding:14px 20px;border-bottom:1px solid rgba(255,255,255,0.06)">
            <!-- A4 row -->
            <div style="font-size:10px;font-weight:700;color:rgba(255,255,255,0.35);letter-spacing:0.8px;margin-bottom:8px">A4 · 3 CARD PER HALAMAN</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
              <button onclick="printAssetPDF('all','a4')"
                style="background:#D4A853;color:#0D1526;border:none;padding:9px 16px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px">
                <i class="fa-solid fa-print"></i> Print Semua
              </button>
              <button onclick="printAssetPDF('selected','a4')"
                style="background:rgba(212,168,83,0.15);border:1px solid rgba(212,168,83,0.4);color:#D4A853;padding:9px 16px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px">
                <i class="fa-solid fa-check-square"></i> Print Pilihan
              </button>
            </div>
            <!-- Mobile row -->
            <div style="font-size:10px;font-weight:700;color:rgba(255,255,255,0.35);letter-spacing:0.8px;margin-bottom:8px">MOBILE · 1 CARD PER HALAMAN</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
              <button onclick="printAssetPDF('all','mobile')"
                style="background:rgba(96,165,250,0.15);border:1px solid rgba(96,165,250,0.4);color:#60a5fa;padding:9px 16px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px">
                <i class="fa-solid fa-mobile-screen"></i> Print Semua
              </button>
              <button onclick="printAssetPDF('selected','mobile')"
                style="background:rgba(96,165,250,0.08);border:1px solid rgba(96,165,250,0.3);color:#60a5fa;padding:9px 16px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:6px">
                <i class="fa-solid fa-check-square"></i> Print Pilihan
              </button>
            </div>
            <!-- Select helpers -->
            <div style="display:flex;gap:8px">
              <button onclick="_favSelectAll(true)"
                style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);color:rgba(255,255,255,0.7);padding:7px 12px;border-radius:8px;font-size:11px;cursor:pointer">
                Pilih Semua
              </button>
              <button onclick="_favSelectAll(false)"
                style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);color:rgba(255,255,255,0.7);padding:7px 12px;border-radius:8px;font-size:11px;cursor:pointer">
                Batal Semua
              </button>
            </div>
          </div>
          <!-- Fav List -->
          <div id="fav-panel-list" style="padding:16px 20px;display:flex;flex-direction:column;gap:10px"></div>
        </div>
      </div>`;
    modal.dataset.modalDisplay = 'flex';
    modal.addEventListener('click', e => { if (e.target === modal) closeModal('modal-asset-fav'); });
    document.body.appendChild(modal);
  }
  openModal('modal-asset-fav', 'flex');
  _renderFavPanel();
}

function _renderFavPanel() {
  const list = document.getElementById('fav-panel-list');
  const countEl = document.getElementById('fav-panel-count');
  if (!list) return;

  const favAssets = _assetsData.filter(a => _assetFavs.has(a.ID));
  if (countEl) countEl.textContent = `${favAssets.length} aset difavoritkan`;

  if (!favAssets.length) {
    list.innerHTML = `<div style="text-align:center;padding:40px;color:rgba(255,255,255,0.3);font-size:14px">
      Belum ada aset favorit.<br>Tap 🤍 pada kartu aset untuk menambahkan.
    </div>`;
    return;
  }

  list.innerHTML = favAssets.map(a => {
    const foto   = a.Foto_1_URL || '';
    const lokasi = [a.Kecamatan, a.Kota].filter(Boolean).join(', ');
    const limitFmt = a.Harga_Limit_Format || (parseInt(a.Harga_Limit_Lelang) > 0 ? a.Harga_Limit_Lelang : '—');
    return `
    <div style="display:flex;align-items:center;gap:10px;background:#131F38;border-radius:10px;padding:10px;border:1px solid rgba(255,255,255,0.06)">
      <input type="checkbox" class="fav-item-check" data-id="${escapeHtml(a.ID)}" checked
        style="width:16px;height:16px;accent-color:#D4A853;flex-shrink:0;cursor:pointer">
      <div style="width:52px;height:52px;border-radius:8px;overflow:hidden;flex-shrink:0;background:#1C2D52">
        ${foto ? `<img src="${escapeHtml(foto)}" style="width:100%;height:100%;object-fit:cover">` : ''}
      </div>
      <div style="flex:1;min-width:0">
        <div style="font-size:12px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(a.Nama_Asset || a.Nama_Debitur || 'Aset Lelang')}</div>
        <div style="font-size:11px;color:rgba(255,255,255,0.4);margin:2px 0">${escapeHtml(a.Kode_Asset || '')} · ${escapeHtml(lokasi)}</div>
        <div style="font-size:13px;font-weight:700;color:#D4A853">${escapeHtml(limitFmt)}</div>
      </div>
      <button onclick="toggleAssetFav('${escapeHtml(a.ID)}')"
        style="background:none;border:none;color:#f87171;font-size:18px;cursor:pointer;padding:4px" title="Hapus dari Favorit">🗑️</button>
    </div>`;
  }).join('');
}

function _favSelectAll(checked) {
  document.querySelectorAll('.fav-item-check').forEach(cb => cb.checked = checked);
}

function printAssetPDF(mode, format) {
  const favAssets = _assetsData.filter(a => _assetFavs.has(a.ID));
  if (!favAssets.length) { showToast('Belum ada aset favorit', 'warning'); return; }

  let targets = favAssets;
  if (mode === 'selected') {
    const checked = [...document.querySelectorAll('.fav-item-check:checked')].map(cb => cb.dataset.id);
    targets = favAssets.filter(a => checked.includes(a.ID));
    if (!targets.length) { showToast('Pilih minimal 1 aset terlebih dahulu', 'warning'); return; }
  }

  const isMobile = format === 'mobile';
  const user   = STATE.user || {};
  const waNum  = (user.no_wa || '').replace(/\D/g, '');
  const waFmt  = waNum ? '+' + (waNum.startsWith('62') ? waNum : '62' + waNum.replace(/^0/, '')) : '';
  const kantor = (user.nama_kantor || '').replace(/^MANSION\s*:\s*/i, 'MANSION : ').trim();
  const tgl    = new Date().toLocaleDateString('id-ID', { day:'2-digit', month:'long', year:'numeric' });
  const logoUrl = window.location.origin + '/assets/mansion-logo.png';

  const _fmLuas = v => { const n = parseFloat(v); return (!v || !n) ? null : `${Number.isInteger(n) ? n : n.toFixed(1)} m²`; };

  // ── Helper: build inner desc content (shared A4 & Mobile) ──
  const _descContent = (a) => {
    const lokasi = [a.Kecamatan, a.Kota, a.Provinsi].filter(Boolean).join(', ');
    const lt    = _fmLuas(a.Luas_Tanah);
    const lb    = _fmLuas(a.Luas_Bangunan);
    const sert  = (a.Sertifikat && a.Sertifikat !== '0') ? a.Sertifikat : null;
    const specs = [lt ? `LT ${lt}` : null, lb ? `LB ${lb}` : null, sert].filter(Boolean);
    const limitFmt = a.Harga_Limit_Format || (parseInt(a.Harga_Limit_Lelang) > 0 ? 'Rp ' + parseInt(a.Harga_Limit_Lelang).toLocaleString('id-ID') : '—');
    const pasarFmt = a.Est_Harga_Pasar_Format || (parseInt(a.Est_Harga_Pasar) > 0 ? 'Rp ' + parseInt(a.Est_Harga_Pasar).toLocaleString('id-ID') : '');
    const labelBadge = a.Label_Asset ? `<span class="label-badge">${escapeHtml(a.Label_Asset)}</span>` : '';
    return `
      <div class="pdf-id">${escapeHtml(a.Kode_Asset || a.ID)}${labelBadge}</div>
      ${a.Nama_Asset || a.Nama_Debitur ? `<div class="pdf-nama">${escapeHtml(a.Nama_Asset || a.Nama_Debitur)}</div>` : ''}
      ${a.Alamat ? `<div class="pdf-row"><span class="pdf-label-cap">Alamat</span><span>${escapeHtml(a.Alamat)}</span></div>` : ''}
      ${lokasi ? `<div class="pdf-row"><span class="pdf-label-cap">Lokasi</span><span>${escapeHtml(lokasi)}</span></div>` : ''}
      ${specs.length ? `<div class="pdf-row"><span class="pdf-label-cap">Spesifikasi</span><span>${specs.map(s => escapeHtml(s)).join(' · ')}</span></div>` : ''}
      ${a.No_Perkara ? `<div class="pdf-row"><span class="pdf-label-cap">No. Perkara</span><span>${escapeHtml(a.No_Perkara)}</span></div>` : ''}
      ${a.Gmaps_Link ? `<div class="pdf-maps"><a href="${escapeHtml(a.Gmaps_Link)}" target="_blank">📌 Lihat di Google Maps</a></div>` : ''}
      <div class="pdf-harga">
        <div class="harga-item"><span>Harga Limit</span><strong>${escapeHtml(limitFmt)}</strong></div>
        ${pasarFmt ? `<div class="harga-item"><span>Est. Pasar</span><strong>${escapeHtml(pasarFmt)}</strong></div>` : ''}
      </div>
      <div class="pdf-agen">
        <div class="agen-nama">${escapeHtml(user.nama || '—')}</div>
        ${kantor ? `<div class="agen-info">${escapeHtml(kantor)}</div>` : ''}
        ${waFmt ? `<div class="agen-info">📱 ${escapeHtml(waFmt)}</div>` : ''}
      </div>`;
  };

  // ── Mini header bar (dipakai di setiap page Mobile) ──
  const _miniHeader = (idx) => `
    <div class="pdf-mini-header">
      <div>
        <div class="mh-title">Properti Lelang &amp; Eksekusi Bank</div>
        <div class="mh-sub">Dicetak: ${tgl} · ${idx + 1} / ${targets.length}</div>
      </div>
      <img src="${logoUrl}" class="mh-logo" alt="Mansion" onerror="this.style.display='none'">
    </div>`;

  let bodyHtml = '';

  if (isMobile) {
    // 1 card per page — vertical layout, foto full-width atas
    bodyHtml = targets.map((a, idx) => {
      const foto = a.Foto_1_URL || '';
      return `
      <div class="pdf-page-mobile${idx === targets.length - 1 ? ' last' : ''}">
        ${_miniHeader(idx)}
        <div class="pdf-card-mobile">
          <div class="pdf-foto-mobile">
            ${foto
              ? `<img src="${escapeHtml(foto)}" alt="Foto Aset">`
              : `<div class="no-foto">Foto belum tersedia</div>`}
          </div>
          <div class="pdf-desc-mobile">
            ${_descContent(a)}
          </div>
        </div>
      </div>`;
    }).join('');

  } else {
    // A4 — 3 card per halaman, tinggi tetap 83mm
    const a4Header = `
      <div class="pdf-header">
        <div>
          <div class="pdf-header-title">Properti Lelang &amp; Eksekusi Bank</div>
          <div class="pdf-header-sub">Dicetak: ${tgl} · ${targets.length} aset</div>
        </div>
        <img src="${logoUrl}" class="pdf-logo" alt="Mansion Logo" onerror="this.style.display='none'">
      </div>`;

    const cardRows = targets.map(a => {
      const foto = a.Foto_1_URL || '';
      return `
      <div class="pdf-card">
        <div class="pdf-foto">
          ${foto
            ? `<img src="${escapeHtml(foto)}" alt="Foto Aset">`
            : `<div class="no-foto">Foto belum tersedia</div>`}
        </div>
        <div class="pdf-desc">
          ${_descContent(a)}
        </div>
      </div>`;
    }).join('');

    bodyHtml = a4Header + cardRows;
  }

  // ── CSS ──────────────────────────────────────────────
  const commonCss = `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 11px; color: #1e293b; background: #fff; }

    .pdf-id   { font-size: 11px; font-weight: 700; color: #0A2342; letter-spacing: 0.3px; margin-bottom: 2px; }
    .pdf-nama { font-size: 12px; font-weight: 600; color: #1e293b; line-height: 1.3; margin-bottom: 2px; }
    .pdf-bank { font-size: 10px; color: #92400e; font-weight: 600; margin-bottom: 3px; }
    .pdf-row  { margin-bottom: 3px; }
    .pdf-label-cap { display: block; font-size: 8px; color: #94a3b8; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; }
    .pdf-row > span:last-child { font-size: 10px; color: #374151; }
    .pdf-maps { margin: 3px 0; }
    .pdf-maps a { color: #16a34a; font-size: 10px; font-weight: 600; text-decoration: none; }
    .label-badge { display:inline-block; padding:1px 6px; border-radius:3px; font-size:9px; font-weight:700; background:#FFF3CD; color:#856404; margin-left:5px; }
    .no-foto { display:flex; align-items:center; justify-content:center; height:100%; color:#94a3b8; font-size:12px; }

    .pdf-harga { display:flex; gap:8px; background:#f8fafc; border-radius:5px; padding:6px 8px; margin-top:4px; }
    .harga-item { flex:1; }
    .harga-item span { font-size:8px; color:#64748b; display:block; }
    .harga-item strong { font-size:14px; color:#0A2342; font-weight:700; display:block; margin-top:1px; }

    .pdf-agen { margin-top:auto; padding-top:6px; border-top:1px solid #f1f5f9; }
    .agen-nama { font-size:11px; font-weight:700; color:#0A2342; }
    .agen-info { font-size:9px; color:#374151; }

    @media print { body { -webkit-print-color-adjust:exact; print-color-adjust:exact; } }`;

  const a4Css = `
    @page { size: A4 portrait; margin: 10mm 12mm; }
    .pdf-header { display:flex; align-items:center; justify-content:space-between; border-bottom:2px solid #0A2342; padding-bottom:8px; margin-bottom:8px; }
    .pdf-header-title { font-size:14px; font-weight:700; color:#0A2342; }
    .pdf-header-sub { font-size:9px; color:#64748b; margin-top:2px; }
    .pdf-logo { height:36px; object-fit:contain; }

    .pdf-card {
      display: flex;
      height: 83mm;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      overflow: hidden;
      margin-bottom: 5mm;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .pdf-foto { width:60%; flex-shrink:0; background:#f1f5f9; overflow:hidden; }
    .pdf-foto img { width:100%; height:100%; object-fit:cover; display:block; }
    .pdf-desc { width:40%; padding:9px 11px; display:flex; flex-direction:column; border-left:1px solid #e2e8f0; overflow:hidden; }`;

  const mobileCss = `
    @page { size: A4 portrait; margin: 8mm 10mm; }

    .pdf-page-mobile {
      height: 281mm;
      display: flex;
      flex-direction: column;
      page-break-after: always;
      break-after: page;
    }
    .pdf-page-mobile.last { page-break-after: auto; break-after: auto; }

    .pdf-mini-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid #0A2342;
      padding-bottom: 7px;
      margin-bottom: 8px;
      flex-shrink: 0;
    }
    .mh-title { font-size:13px; font-weight:700; color:#0A2342; }
    .mh-sub   { font-size:9px; color:#64748b; margin-top:1px; }
    .mh-logo  { height:32px; object-fit:contain; }

    .pdf-card-mobile {
      flex: 1;
      display: flex;
      flex-direction: column;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      overflow: hidden;
      min-height: 0;
    }
    .pdf-foto-mobile { flex: 0 0 58%; overflow: hidden; background: #f1f5f9; }
    .pdf-foto-mobile img { width:100%; height:100%; object-fit:cover; display:block; }
    .pdf-desc-mobile {
      flex: 1;
      padding: 12px 16px;
      display: flex;
      flex-direction: column;
      border-top: 1px solid #e2e8f0;
      overflow: hidden;
    }
    .pdf-desc-mobile .pdf-nama { font-size:14px; }
    .pdf-desc-mobile .pdf-row > span:last-child { font-size:12px; }
    .pdf-desc-mobile .harga-item strong { font-size:17px; }
    .pdf-desc-mobile .agen-nama { font-size:13px; }
    .pdf-desc-mobile .agen-info { font-size:11px; }`;

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${isMobile ? 'Mobile' : 'A4'} — Aset Properti Lelang</title>
  <style>
    ${commonCss}
    ${isMobile ? mobileCss : a4Css}
  </style>
</head>
<body>
  ${bodyHtml}
</body>
</html>`;

  const win = window.open('', '_blank');
  if (!win) { showToast('Pop-up diblokir browser. Izinkan pop-up lalu coba lagi.', 'error'); return; }
  win.document.write(html);
  win.document.close();
  win.addEventListener('load', () => setTimeout(() => win.print(), 400));
}

function renderAssetTable(sorted, getRatio) {
  const tbody = document.getElementById('asset-table-body');
  if (!tbody) return;
  const _fmt = v => { const n = parseFloat(v); return (!v || !n) ? null : `${Number.isInteger(n) ? n : n.toFixed(1)}m²`; };
  // Init top scrollbar sync (desktop / pointer:fine only)
  const _wrap      = document.getElementById('asset-table-wrap');
  const _topScroll = document.getElementById('asset-table-top-scroll');
  const _topInner  = document.getElementById('asset-table-top-scroll-inner');
  const _tbl       = document.getElementById('asset-table');
  if (_wrap && _topScroll && _topInner && _tbl) {
    const isDesktop = window.matchMedia('(pointer:fine)').matches;
    if (isDesktop) {
      _topScroll.style.display = 'block';
      requestAnimationFrame(() => {
        _topInner.style.width = _tbl.scrollWidth + 'px';
      });
      _topScroll.onscroll = () => { _wrap.scrollLeft = _topScroll.scrollLeft; };
      _wrap.onscroll      = () => { _topScroll.scrollLeft = _wrap.scrollLeft; };
    } else {
      _topScroll.style.display = 'none';
    }
  }

  tbody.innerHTML = sorted.map((a, i) => {
    const hasFoto = !!a.Foto_1_URL;
    const lim  = parseFloat(a.Harga_Limit_Lelang) || 0;
    const ps   = parseFloat(a.Est_Harga_Pasar) || 0;
    const ratio = getRatio(a);
    const ratioTxt = ratio > 0 ? ratio.toFixed(2).replace('.', ',') + '×' : '—';
    const disc  = (ps > 0 && lim > 0 && ps > lim) ? Math.round((ps - lim) / ps * 100) : 0;
    const discTxt = disc > 0 ? '↓' + disc + '%' : '—';
    const lt   = _fmt(a.Luas_Tanah);
    const lb   = _fmt(a.Luas_Bangunan);
    const sert = (a.Sertifikat && a.Sertifikat !== '0') ? a.Sertifikat : null;
    const specs = [lt ? 'LT ' + lt : null, lb ? 'LB ' + lb : null, sert].filter(Boolean).join(' / ');
    const rowBg = i % 2 === 0 ? '#0D1526' : '#111827';
    const discColor = disc >= 30 ? '#4ade80' : disc >= 20 ? '#D4A853' : '#94a3b8';
    return `<tr style="background:${rowBg};border-bottom:1px solid rgba(255,255,255,0.04);cursor:pointer"
        onclick="openAssetDetail('${escapeHtml(a.ID)}')">
      <td style="padding:8px 12px;white-space:nowrap;font-weight:600;color:#D4A853;font-size:11px">${escapeHtml(a.Kode_Asset || a.ID || '—')}</td>
      <td style="padding:8px 12px;text-align:center;font-size:15px">${hasFoto
        ? '<span style="color:#4ade80;font-weight:700">✓</span>'
        : '<span style="color:#f87171;font-weight:700">✗</span>'}</td>
      <td style="padding:8px 12px;white-space:nowrap;color:#60a5fa;font-weight:700">${escapeHtml(ratioTxt)}</td>
      <td style="padding:8px 12px;white-space:nowrap;color:${discColor};font-weight:600">${escapeHtml(discTxt)}</td>
      <td style="padding:8px 12px;min-width:180px;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:rgba(255,255,255,0.75)"
          title="${escapeHtml(a.Alamat || '')}">${escapeHtml(a.Alamat || '—')}</td>
      <td style="padding:8px 12px;white-space:nowrap">${escapeHtml(a.Kecamatan || '—')}</td>
      <td style="padding:8px 12px;white-space:nowrap">${escapeHtml(a.Kota || '—')}</td>
      <td style="padding:8px 12px;white-space:nowrap">${escapeHtml(a.Tipe_Properti || '—')}</td>
      <td style="padding:8px 12px;white-space:nowrap;color:rgba(255,255,255,0.45);font-size:11px">${escapeHtml(specs || '—')}</td>
      <td style="padding:8px 12px;white-space:nowrap;color:#D4A853;font-weight:600">${escapeHtml(a.Harga_Limit_Format || (lim ? '—' : '—'))}</td>
      <td style="padding:8px 12px;white-space:nowrap;color:#a78bfa;font-weight:600">${escapeHtml(a.Est_Harga_Pasar_Format || (ps ? '—' : '—'))}</td>
      <td style="padding:8px 12px;white-space:nowrap;color:#94a3b8">${escapeHtml(a.Est_Harga_Eksekusi_Format || '—')}</td>
      <td style="padding:8px 12px;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:rgba(255,255,255,0.35);font-size:11px"
          title="${escapeHtml(a.Keterangan_Debitur || '')}">${escapeHtml(a.Keterangan_Debitur || '—')}</td>
    </tr>`;
  }).join('');
}

// ── Dropdown filter ──────────────────────────────────────
function toggleAssetDropdown(type) {
  const el = document.getElementById(`asset-dropdown-${type}`);
  if (!el) return;
  const opening = el.style.display === 'none';
  el.style.display = opening ? 'block' : 'none';
  if (opening) {
    // Reset ke kanan dulu, lalu cek apakah melewati tepi kiri viewport
    el.style.right = '0';
    el.style.left  = 'auto';
    requestAnimationFrame(() => {
      const rect = el.getBoundingClientRect();
      if (rect.left < 4) {
        el.style.right = 'auto';
        el.style.left  = '0';
      }
    });
  }
}

function setAssetFilter(type, value, label) {
  const inp = document.getElementById(`asset-filter-${type}`);
  const lbl = document.getElementById(`asset-filter-${type}-label`);
  if (inp) inp.value = value;
  if (lbl) lbl.textContent = label;
  const dd = document.getElementById(`asset-dropdown-${type}`);
  if (dd) dd.style.display = 'none';
  filterAssets();
}

function populateAssetFilters() {
  const JATIM_KOTA = new Set(['surabaya','malang','kediri','blitar','madiun','mojokerto','pasuruan','probolinggo','batu']);
  const JATIM_KAB  = new Set(['pacitan','ponorogo','trenggalek','tulungagung','blitar','kediri','malang','lumajang','jember','banyuwangi','bondowoso','situbondo','probolinggo','pasuruan','sidoarjo','mojokerto','jombang','nganjuk','madiun','magetan','ngawi','bojonegoro','tuban','lamongan','gresik','bangkalan','sampang','pamekasan','sumenep']);
  const ALL_JATIM  = new Set([...JATIM_KOTA, ...JATIM_KAB]);

  const getLabel = (kota) => {
    const raw = kota.toLowerCase();
    if (raw.startsWith('kota '))        return 'Kota ' + kota.slice(5).trim();
    if (raw.match(/^kab(upaten)?\. ?/)) return 'Kab. ' + kota.replace(/^kab(upaten)?\. ?/i, '').trim();
    const key = raw.trim();
    const cap = kota.charAt(0).toUpperCase() + kota.slice(1);
    if (JATIM_KOTA.has(key) && !JATIM_KAB.has(key)) return 'Kota ' + cap;
    if (JATIM_KAB.has(key)  && !JATIM_KOTA.has(key)) return 'Kab. ' + cap;
    return cap;
  };

  const isJatim = (kota) => {
    const key = kota.toLowerCase().replace(/^(kota|kab(upaten)?\.?)\s+/, '').trim();
    return ALL_JATIM.has(key);
  };

  const kotaSet     = new Set();
  const bankSet     = new Set();
  const provinsiSet = new Set();
  (_assetsData || []).forEach(a => {
    if (a.Kota && isJatim(a.Kota)) kotaSet.add(a.Kota);
    if (a.Bank_Kreditur) bankSet.add(a.Bank_Kreditur);
    if (a.Provinsi) provinsiSet.add(a.Provinsi);
  });

  const ddStyle = 'padding:10px 14px;color:rgba(255,255,255,0.8);font-size:13px;cursor:pointer';

  const makeItem = (label, onClick) => {
    const div = document.createElement('div');
    div.textContent = label;
    div.style.cssText = ddStyle;
    div.addEventListener('click', onClick);
    div.addEventListener('mouseenter', () => { div.style.background = 'rgba(245,158,11,0.1)'; });
    div.addEventListener('mouseleave', () => { div.style.background = ''; });
    return div;
  };

  const kotaDd = document.getElementById('asset-dropdown-kota');
  if (kotaDd) {
    kotaDd.innerHTML = '';
    kotaDd.appendChild(makeItem('Semua Kota', () => setAssetFilter('kota', '', '📍 Kota')));
    [...kotaSet].sort((a, b) => getLabel(a).localeCompare(getLabel(b))).forEach(k => {
      const lbl = getLabel(k);
      kotaDd.appendChild(makeItem(lbl, () => setAssetFilter('kota', k, lbl)));
    });
  }

  const bankDd = document.getElementById('asset-dropdown-bank');
  if (bankDd) {
    bankDd.innerHTML = '';
    bankDd.appendChild(makeItem('Semua Bank', () => setAssetFilter('bank', '', '🏦 Bank')));
    [...bankSet].sort().forEach(b => {
      bankDd.appendChild(makeItem(b, () => setAssetFilter('bank', b, b)));
    });
  }

  const provinsiDd = document.getElementById('asset-dropdown-provinsi');
  if (provinsiDd) {
    provinsiDd.innerHTML = '';
    provinsiDd.appendChild(makeItem('Semua Provinsi', () => setAssetFilter('provinsi', '', '🗺️ Provinsi')));
    [...provinsiSet].sort().forEach(p => {
      provinsiDd.appendChild(makeItem(p, () => setAssetFilter('provinsi', p, p)));
    });
  }
}

document.addEventListener('click', (e) => {
  const ASSET_FILTER_IDS = ['tipe', 'status', 'provinsi', 'kota', 'bank', 'label'];
  if (!ASSET_FILTER_IDS.some(t => e.target.closest(`#asset-wrap-filter-${t}`))) {
    ASSET_FILTER_IDS.forEach(t => {
      const el = document.getElementById(`asset-dropdown-${t}`);
      if (el) el.style.display = 'none';
    });
  }
});

// ── Open Detail ───────────────────────────────────────────
async function openAssetDetail(id) {
  _currentAsset = null;
  if (!document.getElementById('modal-asset-detail')) await _ensureAssetModals();
  const modal = document.getElementById('modal-asset-detail');
  if (!modal) { showToast('Gagal memuat modal, coba refresh halaman', 'error'); return; }
  openModal('modal-asset-detail');
  document.getElementById('ad-foto1').src = '';
  document.getElementById('ad-nama').textContent = 'Memuat…';

  try {
    const res = await API.get(`/assets/${id}`);
    const a = res.data;
    _currentAsset = a;

    // Foto
    const foto1 = document.getElementById('ad-foto1');
    if (a.Foto_1_URL) { foto1.src = a.Foto_1_URL; foto1.style.display = ''; }
    else { foto1.style.display = 'none'; }
    const thumb2 = document.getElementById('ad-foto2-thumb');
    const thumb3 = document.getElementById('ad-foto3-thumb');
    if (thumb2) { if (a.Foto_2_URL) { thumb2.src = a.Foto_2_URL; thumb2.style.display = ''; } else { thumb2.style.display = 'none'; } }
    if (thumb3) { if (a.Foto_3_URL) { thumb3.src = a.Foto_3_URL; thumb3.style.display = ''; } else { thumb3.style.display = 'none'; } }

    // Status badge
    const sBadge = document.getElementById('ad-status-badge');
    if (sBadge) {
      sBadge.textContent = a.Status || 'Draft';
      const _isTj = a.Status === 'Terjual', _isPb = a.Status === 'Publish';
      sBadge.style.background = _isPb ? 'rgba(34,197,94,0.2)' : _isTj ? 'rgba(239,68,68,0.2)' : 'rgba(148,163,184,0.15)';
      sBadge.style.color = _isPb ? '#4ade80' : _isTj ? '#ef4444' : '#94a3b8';
    }
    const wBadge = document.getElementById('ad-web-badge');
    if (wBadge) {
      wBadge.style.display = a.Tampilkan_di_Web === 'TRUE' ? '' : 'none';
    }

    // Info fields
    setText('ad-kode', a.Kode_Asset || '');
    setText('ad-nama', a.Nama_Asset || a.Nama_Debitur || 'Aset Lelang');
    setText('ad-bank', a.Bank_Kreditur ? `🏦 ${a.Bank_Kreditur}` : '');
    const lokasiEl = document.getElementById('ad-lokasi');
    if (lokasiEl) {
      const lok = [a.Kecamatan, a.Kota, a.Provinsi].filter(Boolean).join(', ');
      lokasiEl.style.display = lok ? '' : 'none';
      setText('ad-lokasi-text', lok);
    }
    setText('ad-tipe-badge', `${({Rumah:'🏡',Ruko:'🏪',Apartemen:'🏢',Gudang:'🏭',Tanah:'🌿',Kios:'🏬'}[a.Tipe_Properti]||'🏠')} ${a.Tipe_Properti||''}`);
    setText('ad-perkara', a.No_Perkara || '—');
    setText('ad-debitur-nama', a.Nama_Debitur || '—');
    setText('ad-harga-limit', a.Harga_Limit_Format || a.Harga_Limit_Lelang || 'On Request');
    setText('ad-est-pasar', a.Est_Harga_Pasar_Format || a.Est_Harga_Pasar || '—');
    setText('ad-est-eksekusi', a.Est_Harga_Eksekusi_Format || a.Est_Harga_Eksekusi || '—');
    setText('ad-spek', [
      a.Luas_Tanah ? `LT: ${a.Luas_Tanah} m²` : '',
      a.Luas_Bangunan ? `LB: ${a.Luas_Bangunan} m²` : '',
      a.Sertifikat || '',
    ].filter(Boolean).join(' · ') || '—');
    const kerEl = document.getElementById('ad-keterangan-debitur-wrap');
    if (kerEl) {
      const kd = a.Keterangan_Debitur;
      kerEl.style.display = kd ? '' : 'none';
      setText('ad-keterangan-debitur', kd || '');
    }
    setText('ad-alamat', a.Alamat || '—');
    setText('ad-notes', a.Notes || '—');

    // Maps link
    const mapsWrap = document.getElementById('ad-maps-wrap');
    const mapsLink = document.getElementById('ad-maps-link');
    if (mapsWrap && mapsLink) {
      if (a.Gmaps_Link) { mapsWrap.style.display = ''; mapsLink.href = a.Gmaps_Link; }
      else { mapsWrap.style.display = 'none'; }
    }

    // Admin actions
    const role = STATE.user?.role;
    const adminActions = document.getElementById('ad-admin-actions');
    if (adminActions) adminActions.style.display = _assetCanEdit ? 'flex' : 'none';

    // Publish button
    const pubBtn = document.getElementById('ad-publish-btn');
    if (pubBtn) {
      const isPublish = a.Status === 'Publish';
      pubBtn.textContent = isPublish ? '🔒 Sembunyikan' : '🌐 Publish ke Web';
      pubBtn.style.color  = isPublish ? '#f87171' : '#4ade80';
      pubBtn.style.borderColor = isPublish ? 'rgba(248,113,113,0.3)' : 'rgba(34,197,94,0.3)';
      pubBtn.style.background  = isPublish ? 'rgba(248,113,113,0.08)' : 'rgba(34,197,94,0.08)';
      pubBtn.style.display = (PUBLISH_ROLES_ASSET.includes(role) && a.Status !== 'Terjual') ? '' : 'none';
    }

    // Tandai Terjual button
    const terjualBtn = document.getElementById('ad-terjual-btn');
    if (terjualBtn) {
      if (PUBLISH_ROLES_ASSET.includes(role)) {
        terjualBtn.style.display = '';
        const isTj = a.Status === 'Terjual';
        terjualBtn.textContent = isTj ? '↩️ Batalkan Terjual' : '🏷️ Tandai Terjual';
        terjualBtn.style.color = isTj ? '#94a3b8' : '#ef4444';
        terjualBtn.style.borderColor = isTj ? 'rgba(148,163,184,0.3)' : 'rgba(239,68,68,0.25)';
        terjualBtn.style.background  = isTj ? 'rgba(148,163,184,0.08)' : 'rgba(239,68,68,0.08)';
      } else {
        terjualBtn.style.display = 'none';
      }
    }

    // Cessie/Cassie — selain superadmin/principal/admin hanya read-only:
    // sembunyikan WA/Email/Konten + Buat Flyer, ganti dengan Kontak Tim Support Asset
    const _cessieLocked = _isCessieReadOnly(a);
    const shareActs = document.getElementById('ad-share-actions');
    if (shareActs) shareActs.style.display = _cessieLocked ? 'none' : 'grid';
    const flyerBtn = document.getElementById('ad-flyer-btn');
    if (flyerBtn) flyerBtn.style.display = _cessieLocked ? 'none' : 'flex';
    const adPaSection = document.getElementById('ad-pa-section');
    if (adPaSection) adPaSection.style.display = _cessieLocked ? 'none' : 'grid';
    const supportBtn = document.getElementById('ad-support-btn');
    if (supportBtn) supportBtn.style.display = _cessieLocked ? 'flex' : 'none';

    // Delete button — editor + publish roles
    const delBtn = document.getElementById('ad-delete-btn');
    if (delBtn) delBtn.style.display = _assetCanEdit ? '' : 'none';

    // Sync source data
    const srcWrap = document.getElementById('ad-source-wrap');
    if (srcWrap) srcWrap.style.display = a.Source_Row_ID ? '' : 'none';

    // Analisis Investasi — Due Diligence, Scoring, Case Study
    if (window.kcInitAssetAnalysis) kcInitAssetAnalysis(a);

  } catch (e) {
    showToast('Gagal load detail aset: ' + e.message, 'error');
    closeModal('modal-asset-detail');
  }
}

// ── Cessie read-only gating ───────────────────────────────
const CESSIE_FULL_ROLES = ['superadmin', 'principal', 'admin'];
function _isCessieReadOnly(a) {
  const lbl = String(a?.Label_Asset || '').trim().toLowerCase();
  if (lbl !== 'cessie' && lbl !== 'cassie') return false;
  return !CESSIE_FULL_ROLES.includes(STATE.user?.role);
}

async function openAssetSupportModal() {
  document.getElementById('asset-support-popup')?.remove();
  const overlay = document.createElement('div');
  overlay.id = 'asset-support-popup';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;padding:16px';
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
  overlay.innerHTML = `
    <div style="background:#141E35;border:1px solid rgba(167,139,250,0.35);border-radius:16px;padding:20px;width:100%;max-width:340px;box-shadow:0 8px 32px rgba(0,0,0,0.5)">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <p style="color:#a78bfa;font-size:15px;font-weight:700;margin:0"><i class="fa-solid fa-headset" style="margin-right:6px"></i>Tim Support Asset</p>
        <button onclick="document.getElementById('asset-support-popup')?.remove()" style="background:none;border:none;color:rgba(255,255,255,0.5);font-size:18px;cursor:pointer">✕</button>
      </div>
      <div id="asset-support-list" style="color:rgba(255,255,255,0.5);font-size:13px">Memuat…</div>
    </div>`;
  document.body.appendChild(overlay);

  const SUPPORT_NAMES = ['Robert Sutanto', 'Susanto Saputro', 'Jonathan Gerwyn'];
  let team = SUPPORT_NAMES.map(nama => ({ nama, no_wa: '' }));
  try {
    const res = await API.get('/assets/support-team');
    if (Array.isArray(res.data) && res.data.length) team = res.data;
  } catch (_) {}

  const list = document.getElementById('asset-support-list');
  if (!list) return;
  const kode = _currentAsset?.Kode_Asset || '';
  list.innerHTML = team.map(t => {
    let wa = String(t.no_wa || '').replace(/\D/g, '');
    if (wa.startsWith('0')) wa = '62' + wa.slice(1);
    const msg = encodeURIComponent(`Halo ${t.nama}, saya ingin menanyakan aset Cessie${kode ? ' ' + kode : ''}.`);
    return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.06)">
        <div style="min-width:0">
          <p style="color:#fff;font-size:13px;font-weight:600;margin:0">- ${escapeHtml(t.nama)}</p>
          <p style="color:rgba(255,255,255,0.5);font-size:12px;margin:2px 0 0">${escapeHtml(t.no_wa || 'No WA belum tersedia')}</p>
        </div>
        ${wa ? `<a href="https://wa.me/${wa}?text=${msg}" target="_blank" rel="noopener"
          style="flex-shrink:0;padding:7px 12px;border-radius:10px;background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.3);color:#4ade80;font-size:12px;font-weight:600;text-decoration:none">
          <i class="fa-brands fa-whatsapp"></i> Chat</a>` : ''}
      </div>`;
  }).join('');
}

function toggleAssetDetailPhoto(slot) {
  const foto = document.getElementById('ad-foto1');
  if (!_currentAsset) return;
  const url = slot === 2 ? _currentAsset.Foto_2_URL : slot === 3 ? _currentAsset.Foto_3_URL : _currentAsset.Foto_1_URL;
  if (foto && url) foto.src = url;
}

function openAssetPhotoViewer(startSlot) {
  if (!_currentAsset) return;
  openPhotoViewer(
    _currentAsset.Foto_1_URL,
    _currentAsset.Foto_2_URL,
    _currentAsset.Foto_3_URL,
    (startSlot || 1) - 1
  );
}

// ── Open Content / Caption Modal ─────────────────────────
async function openAssetContent() {
  if (!_currentAsset) return;
  const modal = document.getElementById('modal-asset-content');
  if (!modal) return;
  openModal('modal-asset-content');
  document.getElementById('asc-caption-text').textContent = 'Memuat…';

  try {
    const res = await API.get(`/assets/${_currentAsset.ID}/bundle`);
    const bundle = res.data;
    window._assetBundle = bundle;
    switchAssetPlatform('instagram');
  } catch (e) {
    showToast('Gagal load caption: ' + e.message, 'error');
  }
}

function switchAssetPlatform(key) {
  window._assetPlatform = key;
  const bundle = window._assetBundle;
  if (!bundle) return;
  const map = { instagram: bundle.caption_ig, facebook: bundle.caption_fb, tiktok: bundle.caption_tiktok, wa: _buildAssetShareText(_currentAsset) };
  document.getElementById('asc-caption-text').textContent = map[key] || '';

  ['instagram','facebook','tiktok','wa'].forEach(p => {
    const btn = document.getElementById(`asc-tab-${p}`);
    if (btn) {
      btn.style.background = p === key ? 'rgba(212,168,83,0.2)' : 'transparent';
      btn.style.color = p === key ? '#D4A853' : 'rgba(255,255,255,0.5)';
      btn.style.border = p === key ? '1px solid rgba(212,168,83,0.3)' : '1px solid transparent';
    }
  });
}

async function copyAssetCaption() {
  const text = document.getElementById('asc-caption-text')?.textContent;
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    showToast('Caption disalin!');
  } catch (_) {
    showToast('Gagal copy caption', 'error');
  }
}

async function regenerateAssetCaption() {
  if (!_currentAsset) return;
  try {
    const res = await API.post(`/assets/${_currentAsset.ID}/caption`);
    window._assetBundle = res.data;
    switchAssetPlatform(window._assetPlatform || 'instagram');
    showToast('Caption berhasil di-generate ulang!');
  } catch (e) {
    showToast('Gagal generate caption: ' + e.message, 'error');
  }
}

// ── Share WA ──────────────────────────────────────────────
function _buildAssetShareText(asset) {
  const a = asset;
  const FIRE = '🔥';  // 🔥
  const PIN  = '📍';  // 📍
  const SPEC = '📐';  // 📐
  const CASH = '💰';  // 💰

  const tipe     = a.Tipe_Properti || 'Properti';
  const limitFmt = a.Harga_Limit_Format || a.Harga_Limit_Lelang || 'On Request';
  // Alamat: strip nomor rumah (No. X / Blok XX No X), ambil jalan + Kota saja
  const streetRaw = (a.Alamat || '')
    .replace(/[\s,]*(blok\s+\S+[\s,]*)?(no\.?\s*\d+.*)$/gi, '')
    .trim().replace(/[\s,]+$/, '');
  const alamat   = [streetRaw || a.Kecamatan, a.Kota].filter(Boolean).join(', ') || '—';
  const label    = a.Label_Asset ? '*' + a.Label_Asset + '*\n' : '';
  const catatan  = a.Keterangan_Debitur ? '\n_' + a.Keterangan_Debitur + '_\n' : '';
  const lt       = a.Luas_Tanah    ? 'LT : ' + a.Luas_Tanah + ' m²' : '';
  const lb       = a.Luas_Bangunan ? 'LB : ' + a.Luas_Bangunan + ' m²' : '';
  const spek     = [lt, lb].filter(Boolean).join('\n') || '—';
  const user     = STATE.user || {};
  const kantor   = (user.nama_kantor || '').replace(/^MANSION\s*:\s*/i, 'MANSION : ').trim();
  const agentId  = user.id || '';
  const agentSlug = (user.nama || '').toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, '-').trim();
  const agentUrl  = agentId ? `https://www.mansionpro.id/agents/${agentSlug}` : '';

  return FIRE + ' *HOT ITEM*\n'
    + label
    + '*' + tipe + '*\n'
    + PIN + ' ' + alamat + '\n'
    + '\n'
    + SPEC + ' *Spesifikasi :*\n'
    + spek + '\n'
    + catatan
    + '\n'
    + CASH + ' *Best Price : ' + limitFmt + '*\n'
    + '_Cash Only, No Viewing, Asset Bank_\n'
    + '\nHubungi :\n'
    + '*' + (user.nama || '') + '*\n'
    + (user.no_wa || '').replace(/[^0-9]/g, '') + '\n'
    + kantor + '\n'
    + (agentUrl ? '🌐 ' + agentUrl + '\n' : '')
    + (a.Kode_Asset ? '\n' + a.Kode_Asset : '');
}

async function shareAssetWA() {
  if (!_currentAsset) return;
  document.getElementById('asset-wa-picker-popup')?.remove();
  const text = _buildAssetShareText(_currentAsset);
  await _webShareWithPhotoOrFallback(_currentAsset.Foto_1_URL, text, _openAssetWAPicker);
}

function _openAssetWAPicker() {
  document.getElementById('asset-wa-picker-popup')?.remove();
  const popup = document.createElement('div');
  popup.id = 'asset-wa-picker-popup';
  popup.style.cssText = `position:fixed;bottom:160px;left:50%;transform:translateX(-50%);
    background:#141E35;border:1px solid rgba(245,158,11,0.4);border-radius:16px;
    padding:16px;z-index:9999;width:280px;box-shadow:0 8px 32px rgba(0,0,0,0.5)`;

  popup.innerHTML = `
    <div style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:12px;text-align:center">Pilih cara share WhatsApp</div>
    <button onclick="doShareAssetWA('wa')" style="width:100%;padding:13px;border-radius:12px;background:rgba(34,197,94,0.15);border:1px solid rgba(34,197,94,0.3);color:#4ade80;font-size:14px;font-weight:700;cursor:pointer;margin-bottom:8px;display:flex;align-items:center;justify-content:center;gap:8px">
      <i class="fa-brands fa-whatsapp" style="font-size:18px"></i> WhatsApp
    </button>
    <button onclick="doShareAssetWA('wab')" style="width:100%;padding:13px;border-radius:12px;background:rgba(37,211,102,0.1);border:1px solid rgba(37,211,102,0.3);color:#25d366;font-size:14px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px">
      <i class="fa-brands fa-whatsapp" style="font-size:18px"></i> WA Business
    </button>
    <button onclick="document.getElementById('asset-wa-picker-popup')?.remove()" style="width:100%;padding:8px;margin-top:8px;border-radius:10px;background:transparent;border:1px solid rgba(255,255,255,0.1);color:rgba(255,255,255,0.4);font-size:12px;cursor:pointer">Batal</button>
  `;
  document.body.appendChild(popup);
  setTimeout(() => {
    document.addEventListener('click', function h(e) {
      if (!popup.contains(e.target)) { popup.remove(); document.removeEventListener('click', h); }
    });
  }, 100);
}

function doShareAssetWA(type) {
  document.getElementById('asset-wa-picker-popup')?.remove();
  if (!_currentAsset) return;
  const text    = _buildAssetShareText(_currentAsset);
  const encoded = encodeURIComponent(text);
  if (type === 'wab') {
    const isAndroid = /android/i.test(navigator.userAgent);
    if (isAndroid) {
      window.open(`intent://send?text=${encoded}#Intent;package=com.whatsapp.w4b;scheme=whatsapp;end`, '_blank');
    } else {
      window.open(`https://wa.me/?text=${encoded}`, '_blank');
    }
  } else {
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  }
  const platform = type === 'wab' ? 'wa_business' : 'wa';
  const nama = _currentAsset.Nama_Debitur || _currentAsset.Bank_Kreditur || _currentAsset.Kode_Asset || '';
  _logShare('aset', _currentAsset.ID, nama, platform);
}

// ── Add / Edit Form ───────────────────────────────────────
function _populateBankDatalist() {
  const dl = document.getElementById('af-bank-list');
  if (!dl) return;
  const banks = [...new Set((_assetsData || []).map(a => a.Bank_Kreditur).filter(Boolean))].sort();
  dl.innerHTML = banks.map(b => `<option value="${escapeHtml(b)}">`).join('');
}

function openAddAsset() {
  if (!_assetCanEdit) { showToast('Akses ditolak', 'error'); return; }
  document.getElementById('asset-form-id').value = '';
  document.getElementById('asset-form-title').textContent = '⚖️ Tambah Aset Lelang';
  document.getElementById('asset-form-btn-text').textContent = '💾 Simpan Aset';

  // Reset fields
  ['af-nama','af-debitur','af-perkara','af-bank','af-alamat','af-kecamatan','af-kota',
   'af-provinsi','af-lt','af-lb','af-sertifikat','af-harga-limit','af-est-pasar',
   'af-est-eksekusi','af-keterangan-debitur','af-notes','af-gmaps'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  document.getElementById('af-tipe').value  = 'Rumah';
  document.getElementById('af-label').value = '';

  _assetPhotoPending = { 1: null, 2: null, 3: null };
  [1,2,3].forEach(i => {
    setAssetPhotoPreview(i, '');
  });

  const _lockBtnAdd = document.getElementById('af-harga-limit-lock');
  if (_lockBtnAdd) _lockBtnAdd.style.display = 'none';

  _populateBankDatalist();
  openModal('modal-asset-form');
}

function editCurrentAsset() {
  if (!_currentAsset || !_assetCanEdit) return;
  const a = _currentAsset;
  document.getElementById('asset-form-id').value = a.ID;
  document.getElementById('asset-form-title').textContent = '✏️ Edit Aset Lelang';
  document.getElementById('asset-form-btn-text').textContent = '💾 Simpan Perubahan';

  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
  setVal('af-nama', a.Nama_Asset);
  setVal('af-debitur', a.Nama_Debitur);
  setVal('af-perkara', a.No_Perkara);
  setVal('af-bank', a.Bank_Kreditur);
  setVal('af-alamat', a.Alamat);
  setVal('af-kecamatan', a.Kecamatan);
  setVal('af-kota', a.Kota);
  setVal('af-provinsi', a.Provinsi);
  setVal('af-lt', a.Luas_Tanah);
  setVal('af-lb', a.Luas_Bangunan);
  setVal('af-sertifikat', a.Sertifikat);
  setVal('af-harga-limit', a.Harga_Limit_Lelang);
  setVal('af-est-pasar', a.Est_Harga_Pasar);
  setVal('af-est-eksekusi', a.Est_Harga_Eksekusi);
  setVal('af-keterangan-debitur', a.Keterangan_Debitur);
  setVal('af-notes', a.Notes);
  setVal('af-gmaps', a.Gmaps_Link);
  document.getElementById('af-tipe').value  = a.Tipe_Properti || 'Rumah';
  // Normalise Cassie → Cessie untuk tampil di dropdown
  const labelNorm = (a.Label_Asset || '').trim();
  document.getElementById('af-label').value = labelNorm === 'Cassie' ? 'Cessie' : labelNorm;

  _assetPhotoPending = { 1: null, 2: null, 3: null };
  setAssetPhotoPreview(1, a.Foto_1_URL || '');
  setAssetPhotoPreview(2, a.Foto_2_URL || '');
  setAssetPhotoPreview(3, a.Foto_3_URL || '');

  // Tampilkan lock icon jika Harga_Limit_Lelang dikunci manual
  const _overrides = (() => { try { return JSON.parse(a.Manual_Override_Fields || '[]'); } catch { return []; } })();
  const _lockBtn = document.getElementById('af-harga-limit-lock');
  if (_lockBtn) _lockBtn.style.display = _overrides.includes('Harga_Limit_Lelang') ? 'inline-block' : 'none';

  _populateBankDatalist();
  // Swap detail→form dengan replaceState, bukan closeModal()+openModal()
  // closeModal memanggil history.back() ASYNC lalu openModal pushState SYNC →
  // race condition: back() akhirnya mundur dari form state ke detail state,
  // lalu back() saat save mundur lagi ke luar scope PWA → Chrome Windows force close.
  const _detailEl = document.getElementById('modal-asset-detail');
  if (_detailEl) { _detailEl.style.display = 'none'; _detailEl.classList.remove('open'); }
  const _didx = _modalStack.lastIndexOf('modal-asset-detail');
  if (_didx !== -1) _modalStack.splice(_didx, 1);
  _modalStack.push('modal-asset-form');
  history.replaceState({ modal: 'modal-asset-form' }, '');
  _lastModalOpenTime = Date.now();
  const _formEl = document.getElementById('modal-asset-form');
  if (_formEl) { _formEl.style.display = 'block'; _formEl.classList.add('open'); _formEl.scrollTop = 0; }
}

async function submitAssetForm() {
  const id = document.getElementById('asset-form-id').value.trim();
  const isEdit = !!id;

  const getVal = (elId) => (document.getElementById(elId)?.value || '').trim();

  const data = {
    Tipe_Properti:       getVal('af-tipe'),
    Nama_Asset:          getVal('af-nama'),
    Nama_Debitur:        getVal('af-debitur'),
    No_Perkara:          getVal('af-perkara'),
    Bank_Kreditur:       getVal('af-bank'),
    Alamat:              getVal('af-alamat'),
    Kecamatan:           getVal('af-kecamatan'),
    Kota:                getVal('af-kota'),
    Provinsi:            getVal('af-provinsi'),
    Luas_Tanah:          getVal('af-lt'),
    Luas_Bangunan:       getVal('af-lb'),
    Sertifikat:          getVal('af-sertifikat'),
    Harga_Limit_Lelang:  getVal('af-harga-limit').replace(/[^0-9]/g, ''),
    Est_Harga_Pasar:     getVal('af-est-pasar').replace(/[^0-9]/g, ''),
    Est_Harga_Eksekusi:  getVal('af-est-eksekusi').replace(/[^0-9]/g, ''),
    Keterangan_Debitur:  getVal('af-keterangan-debitur'),
    Notes:               getVal('af-notes'),
    Gmaps_Link:          getVal('af-gmaps'),
    Label_Asset:         getVal('af-label'),
  };

  if (!data.Nama_Asset) { showToast('Nama aset wajib diisi', 'error'); return; }

  const btn = document.getElementById('asset-form-btn-text');
  if (btn) btn.textContent = '⏳ Menyimpan…';

  try {
    let savedId = id;

    if (isEdit) {
      await API.put(`/assets/${id}`, data);
    } else {
      const res = await API.post('/assets', data);
      savedId = res.data?.ID;
    }

    // Upload pending photos
    if (savedId) {
      await uploadPendingAssetPhotos(savedId);
    }

    closeModal('modal-asset-form');
    showToast(isEdit ? 'Aset berhasil diupdate ✅' : 'Aset berhasil ditambah ✅');
    await fetchAssets(true);
  } catch (e) {
    showToast('Gagal simpan: ' + e.message, 'error');
  } finally {
    if (btn) btn.textContent = '💾 Simpan Aset';
  }
}

// ── Unlock field dari manual override (buka kunci sync) ───
async function unlockAssetField(fieldName) {
  const id = document.getElementById('asset-form-id').value.trim();
  if (!id) return;
  if (!confirm(`Buka kunci "${fieldName}"?\nNilai akan ikut Sheet sumber saat sync berikutnya.`)) return;
  try {
    await API.put(`/assets/${id}`, { _unlock_fields: [fieldName] });
    const lockBtn = document.getElementById('af-harga-limit-lock');
    if (lockBtn && fieldName === 'Harga_Limit_Lelang') lockBtn.style.display = 'none';
    showToast('Kunci dibuka — nilai akan ikut Sheet saat sync ✅');
    if (_currentAsset && _currentAsset.ID === id) {
      const fresh = await API.get(`/assets/${id}`);
      if (fresh?.data) _currentAsset = fresh.data;
    }
    await fetchAssets(true);
  } catch (e) {
    showToast('Gagal buka kunci: ' + e.message, 'error');
  }
}

// ── Komersial Luar Jatim Page ─────────────────────────────
let _komersialAllData = [];
let _komersialGridListenerAdded = false;

const KOMERSIAL_TYPES = new Set(['Ruko', 'Gudang', 'Kios', 'Apartemen', 'Properti']);
const JATIM_ALIASES   = ['jawa timur', 'jatim', 'east java'];
// Kota & kabupaten Jawa Timur (untuk filter aset tanpa provinsi)
const JATIM_CITIES = new Set([
  'surabaya','sidoarjo','malang','gresik','mojokerto','pasuruan','probolinggo',
  'kediri','blitar','madiun','batu','lamongan','tuban','bojonegoro','ngawi',
  'magetan','ponorogo','pacitan','trenggalek','tulungagung','nganjuk','jombang',
  'lumajang','situbondo','bondowoso','jember','banyuwangi','sumenep','pamekasan',
  'sampang','bangkalan',
  // kecamatan umum yg sering dipakai sbg kota
  'wonokromo','gubeng','sukomanunggal','kedungkandang','buduran','tanggulangin',
  'sukodono','kebomas','mojoanyar','krian','waru','taman','gedangan','porong',
  'karangpilang','rungkut','semampir','tambaksari','kenjeran','bulak','asemrowo',
  'benowo','pakal','sambikerep','lakarsantri','wiyung','dukuh pakis','gayungan',
  'jambangan','wonocolo','tenggilis mejoyo','gunung anyar','sukolilo','mulyorejo',
]);

async function loadKomersialPage() {
  const grid = document.getElementById('komersial-grid');
  if (grid) grid.innerHTML = '<div style="color:rgba(255,255,255,0.3);font-size:13px;padding:20px 0">Memuat data…</div>';

  // Event delegation untuk card klik (sekali saja)
  if (!_komersialGridListenerAdded) {
    const _addClickTo = (gridId) => {
      const g = document.getElementById(gridId);
      if (!g) return;
      g.addEventListener('click', (e) => {
        if (e.target.closest('.asset-fav-btn')) return;
        const card = e.target.closest('[data-id]');
        if (card && card.dataset.id) openAssetDetail(card.dataset.id);
      });
    };
    _addClickTo('komersial-grid');
    _addClickTo('komersial-unconfirmed-grid');
    _komersialGridListenerAdded = true;
  }

  try {
    const res = await API.get('/assets');
    const all = Array.isArray(res.data) ? res.data : [];
    _komersialAllData = all.filter(a => KOMERSIAL_TYPES.has(a.Tipe_Properti));
  } catch (e) {
    if (grid) grid.innerHTML = `<div style="color:#f87171;font-size:13px">Gagal memuat: ${escapeHtml(e.message)}</div>`;
    return;
  }

  filterKomersialGrid();
}

function filterKomersialGrid() {
  const search = (document.getElementById('komersial-search')?.value || '').toLowerCase().trim();
  const tipe   = document.getElementById('komersial-filter-tipe')?.value || '';

  let filtered = _komersialAllData;
  if (tipe)   filtered = filtered.filter(a => a.Tipe_Properti === tipe);
  if (search) filtered = filtered.filter(a =>
    [a.Nama_Asset, a.Nama_Debitur, a.Bank_Kreditur, a.Kota, a.Kecamatan, a.Provinsi, a.Alamat]
      .join(' ').toLowerCase().includes(search)
  );

  // Split: confirmed luar Jatim vs belum ada provinsi (dan kota bukan Jatim)
  const _isJatim = a => {
    const p = (a.Provinsi || '').toLowerCase().trim();
    if (p) return JATIM_ALIASES.some(j => p.includes(j));
    // Tidak ada provinsi → cek kota
    const k = (a.Kota || '').toLowerCase().trim();
    return JATIM_CITIES.has(k) || JATIM_ALIASES.some(j => k.includes(j));
  };
  const confirmed   = filtered.filter(a => (a.Provinsi || '').trim() && !_isJatim(a));
  const unconfirmed = filtered.filter(a => !(a.Provinsi || '').trim() && !_isJatim(a));

  const countEl = document.getElementById('komersial-total-count');
  if (countEl) countEl.textContent = confirmed.length + (unconfirmed.length ? ` + ${unconfirmed.length} tanpa provinsi` : '');

  const grid      = document.getElementById('komersial-grid');
  const emptyEl   = document.getElementById('komersial-empty');
  const unconfWrap = document.getElementById('komersial-unconfirmed-wrap');
  const unconfGrid = document.getElementById('komersial-unconfirmed-grid');

  if (grid) {
    if (confirmed.length) {
      grid.innerHTML = confirmed.map(a => buildAssetCard(a)).join('');
      if (emptyEl) emptyEl.style.display = 'none';
    } else {
      grid.innerHTML = '';
      if (emptyEl) emptyEl.style.display = unconfirmed.length ? 'none' : 'block';
    }
  }

  if (unconfWrap && unconfGrid) {
    if (unconfirmed.length) {
      unconfWrap.style.display = 'block';
      unconfGrid.innerHTML = unconfirmed.map(a => buildAssetCard(a)).join('');
    } else {
      unconfWrap.style.display = 'none';
    }
  }
}

// ── Photo Upload (max 3) ──────────────────────────────────
function triggerAssetPhotoUpload(slot) {
  const input = document.getElementById('af-photo-input');
  if (!input) return;
  if (slot === 0) {
    input.removeAttribute('data-slot');
    input.multiple = true;
  } else {
    input.dataset.slot = slot;
    input.multiple = false;
  }
  input.value = '';
  input.click();
}

function handleAssetPhotoSelect(event) {
  const files = Array.from(event.target.files || []);
  if (!files.length) return;
  const targetSlot = parseInt(event.target.dataset.slot) || 0;

  if (targetSlot) {
    // Single slot
    _assetPhotoPending[targetSlot] = files[0];
    setAssetPhotoPreview(targetSlot, URL.createObjectURL(files[0]));
  } else {
    // Multi-select: fill slots 1-3
    files.slice(0, 3).forEach((f, i) => {
      const s = i + 1;
      _assetPhotoPending[s] = f;
      setAssetPhotoPreview(s, URL.createObjectURL(f));
    });
  }
}

function setAssetPhotoPreview(slot, url) {
  const preview = document.getElementById(`af-foto${slot}-preview`);
  const delBtn  = document.getElementById(`af-foto${slot}-del`);
  const icon    = document.getElementById(`af-foto${slot}-icon`);
  if (url) {
    if (preview) { preview.src = url; preview.style.display = ''; }
    if (delBtn)  delBtn.style.display = '';
    if (icon)    icon.style.display = 'none';
  } else {
    if (preview) { preview.src = ''; preview.style.display = 'none'; }
    if (delBtn)  delBtn.style.display = 'none';
    if (icon)    icon.style.display = '';
  }
}

function clearAssetPhoto(slot) {
  _assetPhotoPending[slot] = null;
  // If this slot had existing URL from edit mode, clear it
  setAssetPhotoPreview(slot, '');
  // If editing, mark photo as cleared
  if (document.getElementById('asset-form-id').value) {
    const clearMap = { 1: 'Foto_1_URL', 2: 'Foto_2_URL', 3: 'Foto_3_URL' };
    document.getElementById(`af-foto${slot}-clear`).value = '1';
  }
}

async function uploadPendingAssetPhotos(assetId) {
  const hasPending = Object.values(_assetPhotoPending).some(f => f);
  if (!hasPending) return;

  // Get Cloudinary config
  let cloudName, uploadPreset;
  try {
    const cfg = await API.get('/config/cloudinary');
    cloudName    = cfg.cloudName;
    uploadPreset = cfg.uploadPreset;
  } catch (_) { return; }

  const photoUpdates = {};

  for (const [slotStr, file] of Object.entries(_assetPhotoPending)) {
    if (!file) continue;
    const slot = parseInt(slotStr);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('upload_preset', uploadPreset);
    fd.append('folder', `mansion_properti/assets/${assetId}`);

    try {
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: 'POST', body: fd });
      const data = await res.json();
      if (data.secure_url) {
        const fotoKey = slot === 1 ? 'Foto_1_URL' : slot === 2 ? 'Foto_2_URL' : 'Foto_3_URL';
        photoUpdates[fotoKey] = data.secure_url;
      }
    } catch (err) {
      console.warn(`[Asset] Photo slot ${slot} upload failed:`, err.message);
    }
  }

  if (Object.keys(photoUpdates).length) {
    await API.put(`/assets/${assetId}`, photoUpdates);
  }
}

// ── Publish Toggle ────────────────────────────────────────
async function toggleAssetPublish() {
  if (!_currentAsset) return;
  if (_currentAsset.Status === 'Terjual') {
    showToast('Batalkan status Terjual terlebih dahulu', 'warning');
    return;
  }
  const newStatus = _currentAsset.Status === 'Publish' ? 'Draft' : 'Publish';
  try {
    const res = await API.patch(`/assets/${_currentAsset.ID}/publish`, { status: newStatus });
    showToast(res.message || `Aset ${newStatus === 'Publish' ? 'dipublikasikan ✅' : 'disembunyikan'}`);
    _currentAsset = res.data;
    // Update publish button
    const pubBtn = document.getElementById('ad-publish-btn');
    if (pubBtn) {
      const isPublish = _currentAsset.Status === 'Publish';
      pubBtn.textContent = isPublish ? '🔒 Sembunyikan' : '🌐 Publish ke Web';
      pubBtn.style.color  = isPublish ? '#f87171' : '#4ade80';
      pubBtn.style.borderColor = isPublish ? 'rgba(248,113,113,0.3)' : 'rgba(34,197,94,0.3)';
      pubBtn.style.background  = isPublish ? 'rgba(248,113,113,0.08)' : 'rgba(34,197,94,0.08)';
    }
    await fetchAssets(true);
  } catch (e) {
    showToast('Gagal: ' + e.message, 'error');
  }
}

// ── Tandai / Batalkan Terjual ─────────────────────────────
async function toggleAssetTerjual() {
  if (!_currentAsset) return;
  const newStatus = _currentAsset.Status === 'Terjual' ? 'Draft' : 'Terjual';
  if (newStatus === 'Terjual') {
    const nama = _currentAsset.Nama_Asset || _currentAsset.Kode_Asset || 'aset ini';
    if (!confirm(`Tandai "${nama}" sebagai TERJUAL?\n\nAset akan disembunyikan dari daftar dan tidak tampil di Web.`)) return;
  }
  try {
    const res = await API.patch(`/assets/${_currentAsset.ID}/publish`, { status: newStatus });
    showToast(res.message || (newStatus === 'Terjual' ? 'Aset ditandai Terjual 🏷️' : 'Status dikembalikan ke Draft'));
    _currentAsset = res.data;
    const isTj = _currentAsset.Status === 'Terjual';
    const isPb = _currentAsset.Status === 'Publish';
    const sBadge = document.getElementById('ad-status-badge');
    if (sBadge) {
      sBadge.textContent = _currentAsset.Status;
      sBadge.style.background = isPb ? 'rgba(34,197,94,0.2)' : isTj ? 'rgba(239,68,68,0.2)' : 'rgba(148,163,184,0.15)';
      sBadge.style.color = isPb ? '#4ade80' : isTj ? '#ef4444' : '#94a3b8';
    }
    const pubBtn = document.getElementById('ad-publish-btn');
    if (pubBtn) pubBtn.style.display = isTj ? 'none' : pubBtn.style.display;
    const terjualBtn = document.getElementById('ad-terjual-btn');
    if (terjualBtn) {
      terjualBtn.textContent = isTj ? '↩️ Batalkan Terjual' : '🏷️ Tandai Terjual';
      terjualBtn.style.color = isTj ? '#94a3b8' : '#ef4444';
      terjualBtn.style.borderColor = isTj ? 'rgba(148,163,184,0.3)' : 'rgba(239,68,68,0.25)';
      terjualBtn.style.background  = isTj ? 'rgba(148,163,184,0.08)' : 'rgba(239,68,68,0.08)';
    }
    await fetchAssets(true);
  } catch (e) {
    showToast('Gagal: ' + e.message, 'error');
  }
}

// ── Publish All ───────────────────────────────────────────
async function publishAllAssets() {
  if (!confirm('Publish SEMUA aset ke Web?\n\nSemua aset berstatus Draft akan langsung tampil di website publik.')) return;
  const btn = document.getElementById('btn-publish-all-asset');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memproses…'; }
  try {
    const res = await API.post('/assets/publish-all');
    const d   = res.data || {};
    const msg = res.message || `${d.published || 0} aset dipublikasikan ✅`;
    showToast(msg, d.skipped > 0 ? 'warning' : 'success');
    await fetchAssets(true);
  } catch (e) {
    showToast('Gagal: ' + e.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-globe"></i> Publish All'; }
  }
}

// ── Delete ────────────────────────────────────────────────
async function deleteCurrentAsset() {
  if (!_currentAsset) return;
  if (!confirm(`Hapus aset "${_currentAsset.Nama_Asset || _currentAsset.Kode_Asset}"? Data tidak dapat dikembalikan.`)) return;
  try {
    await API.delete(`/assets/${_currentAsset.ID}`);
    showToast('Aset berhasil dihapus');
    closeModal('modal-asset-detail');
    _currentAsset = null;
    await fetchAssets(true);
  } catch (e) {
    showToast('Gagal hapus: ' + e.message, 'error');
  }
}

// ── Sync from Source ──────────────────────────────────────
async function syncAssetsFromSource(reset = false) {
  const msg = reset
    ? '⚠️ RESET & SYNC: Semua data aset lama akan dihapus dan diganti data baru dari sumber. Lanjut?'
    : 'Sync data aset dari Google Sheet sumber?';
  if (!confirm(msg)) return;

  const btn      = document.getElementById('btn-sync-asset');
  const btnReset = document.getElementById('btn-reset-sync-asset');
  const setLoading = (on) => {
    if (btn)      { btn.disabled = on;      btn.innerHTML = on ? '<i class="fa-solid fa-spinner fa-spin"></i> Sync…' : '<i class="fa-solid fa-arrows-rotate"></i> Sync Data'; }
    if (btnReset) { btnReset.disabled = on; btnReset.innerHTML = on ? '<i class="fa-solid fa-spinner fa-spin"></i> Reset…' : '<i class="fa-solid fa-trash-can-arrow-up"></i> Reset & Sync'; }
  };

  setLoading(true);
  try {
    const url = reset ? '/assets/sync?reset=true' : '/assets/sync';
    const res = await API.post(url);
    showToast(res.message || 'Sync selesai', 'success');
    await fetchAssets(true);
  } catch (e) {
    showToast('Sync gagal: ' + e.message, 'error');
  } finally {
    setLoading(false);
  }
}

// ── Resequence Kode Asset ──────────────────────────────────
async function resequenceAssetKodes() {
  // Hitung duplikat dulu sebelum konfirmasi
  let previewMsg = 'Perbaiki nomor ID aset yang duplikat?\n\nSemua aset akan dinomor ulang per tipe (Rumah, Ruko, dll) secara berurutan berdasarkan tanggal input.\n\nContoh: AST-RMH-2026-001, 002, 003...\n\nLanjut?';
  if (!confirm(previewMsg)) return;

  const btn = document.getElementById('btn-resequence-asset');
  const origLabel = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memproses…'; }

  try {
    const res = await API.post('/assets/resequence');
    const d = res.data || {};

    let detail = `✅ Resequence selesai!\n\n`;
    detail += `📊 Diperiksa   : ${d.scanned || 0} aset\n`;
    detail += `🔴 Duplikat    : ${d.duplicates || 0} kode\n`;
    detail += `✏️ Diperbaiki  : ${d.changed || 0} aset\n`;
    if (d.errors) detail += `⚠️ Error       : ${d.errors} aset\n`;

    if (d.changes && d.changes.length > 0 && d.changes.length <= 20) {
      detail += `\nRincian perubahan:\n`;
      d.changes.forEach(c => { detail += `  ${c.oldKode} → ${c.newKode}\n`; });
    } else if (d.changes && d.changes.length > 20) {
      detail += `\n(${d.changes.length} perubahan — terlalu banyak untuk ditampilkan)`;
    }

    showToast(res.message || 'Resequence selesai', d.errors ? 'warning' : 'success');
    if (d.changed > 0) alert(detail);
    await fetchAssets(true);
  } catch (e) {
    showToast('Resequence gagal: ' + e.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = origLabel; }
  }
}

// ── Migrasi manual data lama → baru (setelah sync ID berubah) ─
async function migrateManualData() {
  const migrateBtn = document.getElementById('btn-migrate-manual-asset');

  // Step 1: Preview dulu
  if (migrateBtn) { migrateBtn.disabled = true; migrateBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Cek preview…'; }
  let preview;
  try {
    const res = await API.post('/assets/migrate-manual?dry_run=true');
    preview = res.data || {};
  } catch (e) {
    showToast('Gagal preview: ' + e.message, 'error');
    if (migrateBtn) { migrateBtn.disabled = false; migrateBtn.innerHTML = '<i class="fa-solid fa-right-left"></i> Migrasi Data Manual'; }
    return;
  } finally {
    if (migrateBtn && !preview) { migrateBtn.disabled = false; migrateBtn.innerHTML = '<i class="fa-solid fa-right-left"></i> Migrasi Data Manual'; }
  }

  if (preview.error) { showToast(preview.error, 'error'); if (migrateBtn) { migrateBtn.disabled = false; migrateBtn.innerHTML = '<i class="fa-solid fa-right-left"></i> Migrasi Data Manual'; } return; }

  const msg = `📊 Preview Migrasi Data Manual\n\n` +
    `📦 Baris LAMA : ${preview.oldCount}\n` +
    `🆕 Baris BARU  : ${preview.newCount}\n` +
    `✅ Cocok       : ${preview.matched} (${preview.withManual} punya data manual)\n` +
    `❌ Tidak cocok : ${preview.unmatched}\n\n` +
    (preview.unmatched > 0 ? `⚠️ ${preview.unmatched} baris lama tidak cocok — akan TETAP ada setelah migrasi.\n\n` : '') +
    `Lanjutkan? Data foto/maps/estimasi akan dipindahkan ke baris baru yang cocok, baris lama yang cocok dihapus.`;

  if (!confirm(msg)) {
    if (migrateBtn) { migrateBtn.disabled = false; migrateBtn.innerHTML = '<i class="fa-solid fa-right-left"></i> Migrasi Data Manual'; }
    return;
  }

  // Step 2: Eksekusi
  if (migrateBtn) migrateBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memproses…';
  try {
    const res = await API.post('/assets/migrate-manual');
    const d = res.data || {};
    const detail = `✅ Migrasi selesai!\n\n` +
      `📤 Data ditransfer : ${d.transferred}\n` +
      `🗑️ Baris lama dihapus : ${d.deleted}\n` +
      `⚠️ Tidak cocok (tetap) : ${d.unmatched}\n\n` +
      (d.unmatched > 0 ? `Sisa ${d.unmatched} baris lama yang tidak cocok mungkin perlu dihapus manual.\n` : 'Semua baris lama berhasil dimigrasi!');
    showToast('Migrasi selesai ✅');
    alert(detail);
    await fetchAssets(true);
  } catch (e) {
    showToast('Migrasi gagal: ' + e.message, 'error');
  } finally {
    if (migrateBtn) { migrateBtn.disabled = false; migrateBtn.innerHTML = '<i class="fa-solid fa-right-left"></i> Migrasi Data Manual'; }
  }
}

// ── Dedup Source_Row_ID ────────────────────────────────────
async function dedupAssets() {
  if (!confirm('Hapus baris duplikat akibat sync ganda?\n\nBaris dengan Source Row ID yang sama akan dihapus — hanya yang tertua yang dipertahankan.\n\nData foto, maps, dan estimasi pada baris tertua aman.\n\nLanjut?')) return;

  const btn = document.getElementById('btn-dedup-asset');
  const origLabel = btn ? btn.innerHTML : '';
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memproses…'; }

  try {
    const res = await API.post('/assets/dedup');
    const d = res.data || {};
    showToast(res.message || d.message || 'Dedup selesai ✅');
    if (d.removed > 0) alert(`✅ Dedup selesai!\n\n📊 Total diperiksa : ${d.total || 0} baris\n🔑 Unik Source ID : ${d.unique || 0}\n🗑️ Dihapus         : ${d.removed} baris duplikat\n\nSilakan Sync ulang jika diperlukan.`);
    else alert('Tidak ada duplikat ditemukan — data sudah bersih ✅');
    await fetchAssets(true);
  } catch (e) {
    showToast('Dedup gagal: ' + e.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = origLabel; }
  }
}

// ── Editors Management ─────────────────────────────────────
async function openAssetEditors() {
  if (!document.getElementById('modal-asset-editors')) await _ensureAssetModals();
  const modal = document.getElementById('modal-asset-editors');
  if (!modal) { showToast('Gagal memuat modal, coba refresh halaman', 'error'); return; }
  openModal('modal-asset-editors');
  await loadAssetEditors();
}

async function loadAssetEditors() {
  const list = document.getElementById('ae-editors-list');
  if (!list) return;
  list.innerHTML = '<p style="color:rgba(255,255,255,0.4);font-size:13px">Memuat…</p>';
  try {
    const res = await API.get('/assets/editors');
    const editors = res.data || [];
    if (!editors.length) {
      list.innerHTML = '<p style="color:rgba(255,255,255,0.35);font-size:13px;text-align:center;padding:20px 0">Belum ada editor tambahan</p>';
      return;
    }
    list.innerHTML = editors.map(e => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;background:rgba(255,255,255,0.03);border-radius:10px;margin-bottom:8px">
        <div>
          <p style="color:#fff;font-size:13px;font-weight:600;margin:0">${escapeHtml(e.Agen_Nama)}</p>
          <p style="color:rgba(255,255,255,0.4);font-size:11px;margin:2px 0 0">Ditambah oleh ${escapeHtml(e.Added_By_Nama)} · ${e.Created_At ? new Date(e.Created_At).toLocaleDateString('id-ID') : ''}</p>
        </div>
        <button onclick="removeAssetEditor('${escapeHtml(e.Agen_ID)}')"
          style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.25);color:#ef4444;border-radius:8px;padding:5px 10px;font-size:11px;cursor:pointer">
          Hapus
        </button>
      </div>`).join('');
  } catch (e) {
    list.innerHTML = `<p style="color:#ef4444;font-size:13px">Error: ${e.message}</p>`;
  }
}

async function addAssetEditor() {
  const agenId   = document.getElementById('ae-agen-id')?.value?.trim();
  const agenNama = document.getElementById('ae-agen-nama')?.value?.trim();
  if (!agenId || !agenNama) { showToast('Isi ID dan nama user terlebih dahulu', 'error'); return; }
  try {
    await API.post('/assets/editors', { agen_id: agenId, agen_nama: agenNama });
    showToast(`${agenNama} berhasil ditambah sebagai editor aset`);
    document.getElementById('ae-agen-id').value = '';
    document.getElementById('ae-agen-nama').value = '';
    await loadAssetEditors();
    // Refresh canEdit state
    _assetCanEdit = true;
  } catch (e) {
    showToast('Gagal: ' + e.message, 'error');
  }
}

async function removeAssetEditor(agenId) {
  if (!confirm('Hapus editor ini?')) return;
  try {
    await API.delete(`/assets/editors/${agenId}`);
    showToast('Editor berhasil dihapus');
    await loadAssetEditors();
  } catch (e) {
    showToast('Gagal: ' + e.message, 'error');
  }
}

// Helper untuk search user saat tambah editor
async function searchAssetEditorUser() {
  const query = document.getElementById('ae-search-user')?.value?.trim();
  if (!query) return;
  try {
    const res = await API.get('/agents');
    const agents = (res.data || []).filter(a =>
      a.Nama?.toLowerCase().includes(query.toLowerCase()) ||
      a.Email?.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 8);
    const results = document.getElementById('ae-search-results');
    if (!results) return;
    results.innerHTML = agents.map(a =>
      `<div onclick="selectAssetEditorUser('${escapeHtml(a.ID)}','${escapeHtml(a.Nama)}')"
        style="padding:8px 12px;cursor:pointer;color:rgba(255,255,255,0.8);font-size:13px"
        onmouseenter="this.style.background='rgba(212,168,83,0.1)'"
        onmouseleave="this.style.background=''"
      >${escapeHtml(a.Nama)} <span style="color:rgba(255,255,255,0.4);font-size:11px">(${escapeHtml(a.Role)})</span></div>`
    ).join('') || '<div style="padding:10px 12px;color:rgba(255,255,255,0.4);font-size:13px">Tidak ditemukan</div>';
    results.style.display = 'block';
  } catch (e) {
    showToast('Error: ' + e.message, 'error');
  }
}

function selectAssetEditorUser(id, nama) {
  document.getElementById('ae-agen-id').value = id;
  document.getElementById('ae-agen-nama').value = nama;
  const results = document.getElementById('ae-search-results');
  if (results) results.style.display = 'none';
  document.getElementById('ae-search-user').value = nama;
}

// ══════════════════════════════════════════════════════
// FLYER BUILDER — html2canvas export PNG
// ══════════════════════════════════════════════════════

let _flyerData   = null;
let _flyerSize   = 'post'; // 'post' | 'story'
let _flyerKode   = '';

function _parseSpekFromDeskripsi(text) {
  const spek = { lt: null, lb: null, kt: null, km: null };
  if (!text) return spek;
  text.split('\n').forEach(raw => {
    const line = raw.trim();
    const lt = line.match(/\bLT\s*[:：]?\s*(\d[\d.,]*)/i);       if (lt && !spek.lt) spek.lt = lt[1].replace(',','.') + ' m²';
    const lb = line.match(/\bLB\s*[:：]?\s*(\d[\d.,]*)/i);       if (lb && !spek.lb) spek.lb = lb[1].replace(',','.') + ' m²';
    const kt = line.match(/\bKT\s*[:：]?\s*(\d+)|(\d+)\s*KT\b/i); if (kt && !spek.kt) spek.kt = kt[1] || kt[2];
    const km = line.match(/\bKM\s*[:：]?\s*(\d+)|(\d+)\s*KM\b/i); if (km && !spek.km) spek.km = km[1] || km[2];
    const kmar = line.match(/Kamar\s+Tidur\s*[:：]?\s*(\d+)/i);   if (kmar && !spek.kt) spek.kt = kmar[1];
    const kmnd = line.match(/Kamar\s+Mandi\s*[:：]?\s*(\d+)/i);   if (kmnd && !spek.km) spek.km = kmnd[1];
    const ltx  = line.match(/Luas\s+Tanah\s*[:：]?\s*(\d[\d.,]*)/i);     if (ltx && !spek.lt) spek.lt = ltx[1].replace(',','.') + ' m²';
    const lbx  = line.match(/Luas\s+Bangunan\s*[:：]?\s*(\d[\d.,]*)/i);  if (lbx && !spek.lb) spek.lb = lbx[1].replace(',','.') + ' m²';
  });
  return spek;
}

// ── Buka modal flyer ──────────────────────────────────
function openFlyerModal(type, listingId) {
  let data = null;

  if (type === 'listing') {
    const listing = _allListings.find(l => l.ID === (listingId || _shareWAListingId));
    if (!listing) return showToast('Data listing tidak ditemukan', 'error');
    const tipeEmoji = {Rumah:'🏡',Ruko:'🏪',Apartemen:'🏢',Gudang:'🏭',Tanah:'🌿',Kios:'🏬'}[listing.Tipe_Properti] || '🏠';
    const _ls = _parseSpekFromDeskripsi(listing.Deskripsi || '');
    data = {
      foto_url:    listing.Foto_Utama_URL || '',
      foto2_url:   listing.Foto_2_URL || '',
      status:      (listing.Status_Transaksi || 'JUAL').toUpperCase(),
      tipe:        tipeEmoji + ' ' + (listing.Tipe_Properti || '').toUpperCase(),
      harga:       listing.Harga_Format || formatRupiah(listing.Harga) || 'On Request',
      judul:       listing.Judul || [listing.Tipe_Properti, listing.Kecamatan, listing.Kota].filter(Boolean).join(' '),
      lokasi:      [listing.Kecamatan, listing.Kota].filter(Boolean).join(', ') || '—',
      lt:          listing.Luas_Tanah    ? listing.Luas_Tanah + ' m²'    : (_ls.lt || '—'),
      lb:          listing.Luas_Bangunan ? listing.Luas_Bangunan + ' m²' : (_ls.lb || '—'),
      kt:          listing.Kamar_Tidur   || _ls.kt || '—',
      km:          listing.Kamar_Mandi   || _ls.km || '—',
      sertifikat:  listing.Sertifikat   || '',
      deskripsi:   (listing.Deskripsi || '').slice(0, 350),
      kode:        listing.Kode_Listing || '',
    };
  } else if (type === 'project') {
    const project = _projectsData?.find(p => p.ID === _currentProjectId);
    if (!project) return showToast('Data properti tidak ditemukan', 'error');
    const tipeEmoji = {Rumah:'🏡',Ruko:'🏪',Apartemen:'🏢',Gudang:'🏭',Tanah:'🌿'}[project.Tipe_Properti] || '🏠';
    data = {
      foto_url:   project.Foto_1_URL || '',
      foto2_url:  project.Foto_2_URL || '',
      status:     'JUAL',
      tipe:       tipeEmoji + ' ' + (project.Tipe_Properti || '').toUpperCase(),
      harga:      project.Harga_Format || 'On Request',
      judul:      project.Nama_Proyek || '',
      lokasi:     [project.Kota, project.Provinsi].filter(Boolean).join(', ') || '—',
      hideSpek:   true,
      sertifikat: project.Sertifikat    || '',
      deskripsi:  (project.Deskripsi || '').slice(0, 350),
      kode:       project.Kode_Proyek   || '',
    };
  } else if (type === 'asset') {
    const a = _currentAsset;
    if (!a) return showToast('Data aset tidak ditemukan', 'error');
    const tipeEmoji = {Rumah:'🏡',Ruko:'🏪',Apartemen:'🏢',Gudang:'🏭',Tanah:'🌿',Kios:'🏬'}[a.Tipe_Properti] || '🏠';
    const _as = _parseSpekFromDeskripsi((a.Notes || '') + '\n' + (a.Keterangan_Debitur || ''));
    data = {
      foto_url:   a.Foto_1_URL || '',
      foto2_url:  a.Foto_2_URL || '',
      status:     'LELANG',
      tipe:       tipeEmoji + ' ' + (a.Tipe_Properti || '').toUpperCase(),
      harga:      a.Harga_Limit_Format || 'On Request',
      judul:      a.Nama_Asset || a.Nama_Debitur || 'Aset Lelang',
      lokasi:     [a.Kecamatan, a.Kota].filter(Boolean).join(', ') || '—',
      lt:         a.Luas_Tanah    ? a.Luas_Tanah + ' m²'    : (_as.lt || '—'),
      lb:         a.Luas_Bangunan ? a.Luas_Bangunan + ' m²' : (_as.lb || '—'),
      kt:         null,
      km:         null,
      isAsset:    true,
      sertifikat: a.Sertifikat   || '',
      deskripsi:  a.No_Perkara ? 'No. Perkara: ' + a.No_Perkara : '',
      kode:       a.Kode_Asset   || '',
    };
  }

  if (!data) return;
  _flyerData = data;
  _flyerKode = data.kode;
  _flyerSize = 'post';

  openModal('modal-flyer');
  _renderFlyerPreview();
  switchFlyerSize('post');
}

// ── Render flyer ke preview wrap ──────────────────────
function _renderFlyerPreview(targetWrap, skipScale) {
  const wrap = targetWrap || document.getElementById('flyer-preview-wrap');
  if (!wrap || !_flyerData) return;

  const isStory = _flyerSize === 'story';
  const fotoH   = isStory ? 300 : 210;
  const W       = 432;

  const user    = STATE.user || {};
  const initial = (user.nama || 'M').charAt(0).toUpperCase();
  const kantor  = (user.nama_kantor || '').replace(/^MANSION\s*:\s*/i, 'MANSION : ').trim();
  const waNum   = (user.no_wa || '').replace(/\D/g,'');
  const waFmt   = waNum ? '+' + (waNum.startsWith('62') ? waNum : '62' + waNum.replace(/^0/,'')) : '';

  const d = _flyerData;
  const statusColor = d.status === 'LELANG' ? '#f59e0b' : '#D4A853';

  // Sertifikat badge
  const sertBadge = d.sertifikat
    ? `<div style="display:inline-block;font-size:8.5px;font-weight:800;letter-spacing:1px;padding:2px 9px;border-left:3px solid #D4A853;background:#faf8f2;color:#0D1526;margin-right:8px">${escapeHtml(d.sertifikat)}</div><span style="font-size:8.5px;color:#bbb">Sertifikat</span>`
    : '';

  // Deskripsi — newline diganti " · " agar tidak jadi banyak baris, clamp 3 baris
  const descText = d.deskripsi
    ? d.deskripsi.replace(/\n+/g, ' · ').replace(/\s{2,}/g, ' ').trim().slice(0, 250)
    : '';
  const descHtml = descText
    ? `<div style="padding:10px 14px;border-bottom:1px solid #ececec;font-size:9.5px;color:#555;line-height:1.5;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical">${escapeHtml(descText)}</div>`
    : '';

  wrap.innerHTML = `
  <div id="flyer-dom" style="
    width:${W}px;background:#fff;position:relative;overflow:hidden;
    box-shadow:0 8px 32px rgba(0,0,0,0.3);
    display:flex;flex-direction:column;
    font-family:'Inter',Arial,sans-serif;
  ">
    <!-- HEADER -->
    <div style="background:#0D1526;padding:10px 15px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0;min-height:46px">
      <div style="display:flex;align-items:center">
        <div style="width:26px;height:26px;flex-shrink:0;margin-right:8px;background-image:url('/assets/mansion-logo.png');background-size:contain;background-position:center;background-repeat:no-repeat"></div>
        <div>
          <div style="font-family:'DM Serif Display',Georgia,serif;font-size:16px;color:#D4A853;letter-spacing:2px;line-height:1">MANSION</div>
          <div style="font-size:6.5px;color:rgba(212,168,83,0.65);letter-spacing:2px;text-transform:uppercase;line-height:1;margin-top:3px">Properti Indonesia</div>
        </div>
      </div>
      <div style="font-size:9px;font-weight:800;letter-spacing:2px;text-transform:uppercase;padding:5px 12px 4px;border:1.5px solid ${statusColor};color:${statusColor};line-height:1;flex-shrink:0;white-space:nowrap">${escapeHtml(d.status)}</div>
    </div>

    <!-- FOTO -->
    <div style="position:relative;height:${fotoH}px;background:#ddd;overflow:hidden;flex-shrink:0">
      ${d.foto_url ? `<div style="width:100%;height:100%;background-image:url('${escapeHtml(d.foto_url)}');background-size:cover;background-position:center;background-repeat:no-repeat"></div>` : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:48px;color:#ccc">🏠</div>`}
      <!-- Watermark -->
      <div style="position:absolute;bottom:12px;left:0;right:0;text-align:center;font-family:'DM Serif Display',Georgia,serif;font-size:20px;color:rgba(255,255,255,0.28);letter-spacing:8px;text-transform:uppercase;pointer-events:none">MANSION</div>
      <!-- Chevron pojok kanan atas -->
      <div style="position:absolute;top:0;right:0;width:72px;height:72px;overflow:hidden;pointer-events:none">
        <svg width="72" height="72" viewBox="0 0 72 72" style="display:block">
          <polygon points="72,0 72,72 0,0" fill="#D4A853" opacity="0.9"/>
          <text x="50" y="22" font-size="16" font-weight="900" fill="#0D1526" font-family="Arial,sans-serif" text-anchor="middle">»</text>
        </svg>
      </div>
      <!-- Tipe tag -->
      <div style="position:absolute;bottom:0;left:0;background:#D4A853;color:#0D1526;font-size:9px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;padding:4px 12px">${escapeHtml(d.tipe)}</div>
    </div>

    <!-- SPLIT ROW harga | judul -->
    <div style="display:flex;border-bottom:1px solid #ececec;flex-shrink:0">
      <div style="background:#0D1526;padding:13px 14px;display:flex;flex-direction:column;justify-content:center;position:relative;flex-shrink:0;width:${isStory?168:152}px">
        <div style="font-size:9px;font-weight:900;color:rgba(212,168,83,0.8);letter-spacing:3px;text-transform:uppercase;margin-bottom:5px;line-height:1">HARGA</div>
        <div style="font-family:'DM Serif Display',Georgia,serif;color:#D4A853;font-size:${isStory?26:23}px;font-weight:700;line-height:1">${escapeHtml(d.harga)}</div>
        <div style="position:absolute;right:-2px;top:0;bottom:0;display:flex;align-items:center;font-size:30px;color:#D4A853;line-height:1;z-index:2">»</div>
      </div>
      <div style="flex:1;padding:12px 16px;display:flex;flex-direction:column;justify-content:center">
        <div style="font-family:'DM Serif Display',Georgia,serif;font-size:${isStory?15:13}px;color:#0D1526;line-height:1.2;margin-bottom:4px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">${escapeHtml(d.judul)}</div>
        <div style="font-size:9.5px;color:#888">📍 ${escapeHtml(d.lokasi)}</div>
      </div>
    </div>

    <!-- SPEK: Listing=4col, Asset=2col, Primary=hidden -->
    ${!d.hideSpek && [d.lt, d.lb, d.kt, d.km].some(v => v && v !== '—') ? `
    <div style="padding:11px 15px;border-bottom:1px solid #ececec;flex-shrink:0">
      <div style="font-size:7.5px;font-weight:800;color:#0D1526;letter-spacing:2px;text-transform:uppercase;margin-bottom:9px;display:flex;align-items:center;gap:7px">
        SPESIFIKASI
        <span style="flex:1;height:1px;background:linear-gradient(90deg,#D4A853,transparent);display:inline-block"></span>
      </div>
      <div style="display:grid;grid-template-columns:${d.isAsset ? 'repeat(2,1fr)' : 'repeat(4,1fr)'};gap:6px">
        <div style="text-align:center">
          <div style="font-size:13px;font-weight:800;color:#0D1526">${escapeHtml(d.lt)}</div>
          <div style="font-size:7px;color:#aaa;text-transform:uppercase;letter-spacing:0.5px;margin-top:1px">LT</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:13px;font-weight:800;color:#0D1526">${escapeHtml(d.lb)}</div>
          <div style="font-size:7px;color:#aaa;text-transform:uppercase;letter-spacing:0.5px;margin-top:1px">LB</div>
        </div>
        ${!d.isAsset ? `
        <div style="text-align:center">
          <div style="font-size:13px;font-weight:800;color:#0D1526">${escapeHtml(d.kt)}</div>
          <div style="font-size:7px;color:#aaa;text-transform:uppercase;letter-spacing:0.5px;margin-top:1px">KT</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:13px;font-weight:800;color:#0D1526">${escapeHtml(d.km)}</div>
          <div style="font-size:7px;color:#aaa;text-transform:uppercase;letter-spacing:0.5px;margin-top:1px">KM</div>
        </div>` : ''}
      </div>
      ${sertBadge ? `<div style="margin-top:9px;display:flex;align-items:center">${sertBadge}</div>` : ''}
    </div>` : (sertBadge ? `<div style="padding:9px 15px;border-bottom:1px solid #ececec;flex-shrink:0;display:flex;align-items:center">${sertBadge}</div>` : '')}

    <!-- DESKRIPSI / INFO TAMBAHAN -->
    ${descHtml}

    <!-- AGENT -->
    ${d.noAgentInfo ? `
    <div style="background:#0D1526;border-top:3px solid #D4A853;padding:10px 14px;display:flex;align-items:center;justify-content:center;gap:10px;flex-shrink:0">
      <div style="width:26px;height:26px;flex-shrink:0;background-image:url('/assets/mansion-logo.png');background-size:contain;background-position:center;background-repeat:no-repeat"></div>
      <div>
        <div style="font-family:'DM Serif Display',Georgia,serif;font-size:14px;color:#D4A853;letter-spacing:2px;line-height:1">MANSION</div>
        <div style="font-size:7px;color:rgba(212,168,83,0.6);letter-spacing:2px;text-transform:uppercase;margin-top:2px">Properti Indonesia · mansionpro.id</div>
      </div>
    </div>` : `
    <div style="background:#0D1526;border-top:3px solid #D4A853;padding:10px 14px;display:flex;align-items:center;gap:11px;flex-shrink:0">
      <div style="width:34px;height:34px;border-radius:50%;border:1.5px solid #D4A853;background:rgba(212,168,83,0.12);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;color:#D4A853;flex-shrink:0">${escapeHtml(initial)}</div>
      <div style="flex:1;min-width:0">
        <div style="font-size:11px;font-weight:700;color:#fff">${escapeHtml(user.nama || '')}</div>
        <div style="font-size:8px;color:rgba(212,168,83,0.65);margin-top:1px">${escapeHtml(kantor)}</div>
        ${waFmt ? `<div style="font-size:8px;color:rgba(255,255,255,0.4);margin-top:2px">📱 ${escapeHtml(waFmt)}</div>` : ''}
      </div>
    </div>`}

    <!-- FOOTER -->
    <div style="background:#D4A853;padding:5px 14px;display:flex;align-items:center;justify-content:space-between;flex-shrink:0">
      <span style="font-size:7.5px;font-weight:800;color:#0D1526;letter-spacing:1.5px;text-transform:uppercase">${escapeHtml(d.kode)}</span>
      <span style="font-size:7.5px;color:rgba(13,21,38,0.6);letter-spacing:1px">mansionpro.id</span>
    </div>
  </div>`;

  if (skipScale) return;

  // Scale preview supaya muat di layar
  const maxW = Math.min(window.innerWidth - 64, 432);
  const scale = maxW / W;
  const dom = document.getElementById('flyer-dom');
  if (dom && scale < 1) {
    dom.style.transform = `scale(${scale})`;
    dom.style.transformOrigin = 'top left';
    wrap.style.width  = (W * scale) + 'px';
    wrap.style.height = (dom.offsetHeight * scale) + 'px';
  } else {
    if (dom) { dom.style.transform = ''; dom.style.transformOrigin = ''; }
    wrap.style.width  = '';
    wrap.style.height = '';
  }
}

// ── Toggle POST / STORY ───────────────────────────────
function switchFlyerSize(size) {
  _flyerSize = size;
  ['post','story'].forEach(s => {
    const btn = document.getElementById('flyer-tab-' + s);
    if (!btn) return;
    if (s === size) {
      btn.style.background = 'rgba(212,168,83,0.2)';
      btn.style.border     = '1px solid rgba(212,168,83,0.4)';
      btn.style.color      = '#D4A853';
    } else {
      btn.style.background = 'transparent';
      btn.style.border     = '1px solid rgba(255,255,255,0.15)';
      btn.style.color      = 'rgba(255,255,255,0.5)';
    }
  });
  _renderFlyerPreview();
}

// ── Download PNG ──────────────────────────────────────
async function _captureFlyerCanvas() {
  if (!_flyerData) return null;

  async function urlToDataUrl(url) {
    try {
      const r = await fetch(url, { mode: 'cors', cache: 'force-cache' });
      const b = await r.blob();
      return await new Promise(res => { const rd = new FileReader(); rd.onload = () => res(rd.result); rd.readAsDataURL(b); });
    } catch (_) { return null; }
  }

  const [logoData, fotoData] = await Promise.all([
    urlToDataUrl(location.origin + '/assets/mansion-logo.png'),
    _flyerData.foto_url ? urlToDataUrl(_flyerData.foto_url) : Promise.resolve(null),
  ]);

  const origFoto = _flyerData.foto_url;
  if (fotoData) _flyerData.foto_url = fotoData;

  const tempWrap = document.createElement('div');
  // width eksplisit 432px agar flex/text layout tidak terpengaruh lebar viewport
  tempWrap.style.cssText = 'position:fixed;top:0;left:0;z-index:9999;pointer-events:none;width:432px;';
  document.body.appendChild(tempWrap);

  _renderFlyerPreview(tempWrap, true);

  if (fotoData) _flyerData.foto_url = origFoto;

  if (logoData) {
    tempWrap.querySelectorAll('[style*="mansion-logo.png"]').forEach(el => {
      el.style.backgroundImage = `url('${logoData}')`;
    });
  }

  const captureDom = tempWrap.firstElementChild;
  if (!captureDom) { document.body.removeChild(tempWrap); return null; }

  await new Promise(r => setTimeout(r, 400));

  const isStory = _flyerSize === 'story';
  // scale 2.5 → card width = 432×2.5 = 1080px (match lebar IG canvas untuk post & story)
  const scale = 2.5;
  const W = captureDom.offsetWidth;
  const H = captureDom.offsetHeight;

  try {
    // Tanpa style.height agar konten auto-size di SVG context;
    // canvas diberi 10% ekstra supaya tidak terpotong, lalu di-trim
    const canvas = await domtoimage.toCanvas(captureDom, {
      width:  Math.round(W * scale),
      height: Math.round(H * scale * 1.1),
      style: {
        width:           W + 'px',
        transform:       `scale(${scale})`,
        transformOrigin: 'top left',
      },
      bgcolor: '#ffffff',
    });
    document.body.removeChild(tempWrap);
    const cardCanvas = _trimCanvasBottom(canvas);

    if (isStory) {
      // Wrap ke 9:16 (1080×1920) background gelap agar full screen di IG Story
      const storyCanvas = document.createElement('canvas');
      storyCanvas.width  = 1080;
      storyCanvas.height = 1920;
      const ctx = storyCanvas.getContext('2d');
      ctx.fillStyle = '#0d0d0d';
      ctx.fillRect(0, 0, 1080, 1920);
      ctx.drawImage(cardCanvas, 0, Math.round((1920 - cardCanvas.height) / 2));
      return storyCanvas;
    }

    // POST: wrap ke 1:1 (1080×1080) agar tidak terpotong di IG feed
    const postCanvas = document.createElement('canvas');
    postCanvas.width  = 1080;
    postCanvas.height = 1080;
    const ctx = postCanvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 1080, 1080);
    ctx.drawImage(cardCanvas, 0, Math.max(0, Math.round((1080 - cardCanvas.height) / 2)));
    return postCanvas;
  } catch (e) {
    if (document.body.contains(tempWrap)) document.body.removeChild(tempWrap);
    throw e;
  }
}

function _trimCanvasBottom(canvas) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  // Scan dari bawah, cari baris terakhir dengan piksel non-putih
  let lastRow = height - 1;
  outer: for (let y = height - 1; y >= 0; y--) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (data[i] < 250 || data[i + 1] < 250 || data[i + 2] < 250) {
        lastRow = y;
        break outer;
      }
    }
  }
  const out = document.createElement('canvas');
  out.width  = width;
  out.height = lastRow + 2;
  out.getContext('2d').drawImage(canvas, 0, 0);
  return out;
}

// ══════════════════════════════════════════════════════
// STORY TEMPLATE ENGINE — 9:16 (360×640 → 1080×1920)
// ══════════════════════════════════════════════════════

function _renderStoryTemplate({ photoDataUrl, logoDataUrl, lines, status, kode }) {
  const { line1, line2, line3, line4 } = lines || {};
  const user    = STATE.user || {};
  const statusColor = status === 'LELANG' ? '#f59e0b' : '#D4A853';
  const agentNama   = escapeHtml(user.nama || '');
  const agentKantor = escapeHtml((user.nama_kantor || '').replace(/^MANSION\s*:\s*/i, 'MANSION : ').trim());
  const waNum  = (user.no_wa || '').replace(/\D/g, '');
  const waFmt  = waNum ? escapeHtml('+' + (waNum.startsWith('62') ? waNum : '62' + waNum.replace(/^0/, ''))) : '';

  // FORMAT ASLI Buat Flyer: full photo background + gradient + text overlay
  return `<div id="story-dom" style="
    width:360px;height:640px;position:relative;overflow:hidden;
    background:#111;font-family:'Inter',Arial,sans-serif;flex-shrink:0;
  ">
    <div style="position:absolute;inset:0;background-image:url('${photoDataUrl || ''}');background-size:cover;background-position:center"></div>
    <div style="position:absolute;top:0;left:0;right:0;height:120px;background:linear-gradient(to bottom,rgba(0,0,0,0.65) 0%,transparent 100%)"></div>
    <div style="position:absolute;bottom:0;left:0;right:0;height:360px;background:linear-gradient(to top,rgba(0,0,0,0.92) 0%,rgba(0,0,0,0.65) 55%,transparent 100%)"></div>
    <div style="position:absolute;top:28px;left:14px;display:flex;align-items:center;gap:8px">
      ${logoDataUrl ? `<div style="width:22px;height:22px;flex-shrink:0;background-image:url('${logoDataUrl}');background-size:contain;background-position:center;background-repeat:no-repeat"></div>` : ''}
      <div>
        <div style="font-family:'DM Serif Display',Georgia,serif;font-size:13px;color:#D4A853;letter-spacing:2px;line-height:1">MANSION</div>
        <div style="font-size:6px;color:rgba(212,168,83,0.6);letter-spacing:1.5px;text-transform:uppercase;margin-top:1px">Properti Indonesia</div>
      </div>
    </div>
    <div style="position:absolute;top:28px;right:14px;font-size:7px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;padding:4px 9px;border:1.5px solid ${statusColor};color:${statusColor};background:rgba(0,0,0,0.3);white-space:nowrap">${escapeHtml(status || '')}</div>
    <div style="position:absolute;bottom:52px;left:14px;right:14px;display:flex;flex-direction:column;gap:4px">
      <div style="font-size:17px;font-weight:700;color:#fff;line-height:1.1;text-shadow:0 2px 8px rgba(0,0,0,0.9)">${escapeHtml(line1 || '')}</div>
      <div style="font-size:11px;color:#E8E8E8;text-shadow:0 1px 4px rgba(0,0,0,0.9)">📍 ${escapeHtml(line2 || '')}</div>
      ${line3 ? `<div style="font-size:10px;color:#90EE90;text-shadow:0 1px 4px rgba(0,0,0,0.9)">${escapeHtml(line3)}</div>` : ''}
      <div style="font-size:26px;font-weight:800;color:#FFD700;line-height:1;text-shadow:0 2px 8px rgba(0,0,0,0.9);margin-top:2px">${escapeHtml(line4 || '')}</div>
      <div style="height:1px;background:rgba(212,168,83,0.35);margin:3px 0"></div>
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div>
          <div style="font-size:10px;font-weight:600;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,0.8)">${agentNama}</div>
          ${agentKantor ? `<div style="font-size:8px;color:rgba(212,168,83,0.7);margin-top:1px">${agentKantor}</div>` : ''}
        </div>
        <div style="text-align:right">
          ${waFmt ? `<div style="font-size:8px;color:rgba(255,255,255,0.5)">📱 ${waFmt}</div>` : ''}
          ${kode ? `<div style="font-size:7px;font-weight:700;color:rgba(212,168,83,0.45);letter-spacing:0.8px;margin-top:2px">${escapeHtml(kode)}</div>` : ''}
        </div>
      </div>
    </div>
  </div>`;
}

// Template khusus untuk PA posting / Buka di IG — split design agar tidak crop di editor 20:9
function _renderStoryPostTemplate({ photoDataUrl, logoDataUrl, lines, status, kode }) {
  const { line1, line2, line3, line4 } = lines || {};
  const user    = STATE.user || {};
  const statusColor = status === 'LELANG' ? '#f59e0b' : '#D4A853';
  const agentNama   = escapeHtml(user.nama || '');
  const agentKantor = escapeHtml((user.nama_kantor || '').replace(/^MANSION\s*:\s*/i, 'MANSION : ').trim());
  const waNum  = (user.no_wa || '').replace(/\D/g, '');
  const waFmt  = waNum ? escapeHtml('+' + (waNum.startsWith('62') ? waNum : '62' + waNum.replace(/^0/, ''))) : '';

  return `<div id="story-dom" style="
    width:360px;height:640px;position:relative;overflow:hidden;
    background:#0d0d0d;font-family:'Inter',Arial,sans-serif;flex-shrink:0;
  ">
    <div style="position:absolute;top:0;left:0;right:0;height:460px;overflow:hidden;background:#0d0d0d;">
      <div style="width:100%;height:100%;background-image:url('${photoDataUrl || ''}');background-size:contain;background-repeat:no-repeat;background-position:center center"></div>
      <div style="position:absolute;top:12px;left:12px;display:flex;align-items:center;gap:6px">
        ${logoDataUrl ? `<div style="width:20px;height:20px;flex-shrink:0;background-image:url('${logoDataUrl}');background-size:contain;background-position:center;background-repeat:no-repeat"></div>` : ''}
        <div>
          <div style="font-family:'DM Serif Display',Georgia,serif;font-size:12px;color:#D4A853;letter-spacing:2px;line-height:1;text-shadow:0 1px 6px rgba(0,0,0,0.95)">MANSION</div>
          <div style="font-size:5.5px;color:rgba(212,168,83,0.75);letter-spacing:1.5px;text-transform:uppercase;margin-top:1px;text-shadow:0 1px 4px rgba(0,0,0,0.95)">Properti Indonesia</div>
        </div>
      </div>
      <div style="position:absolute;top:12px;right:12px;font-size:7px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;padding:3px 8px;border:1.5px solid ${statusColor};color:${statusColor};background:rgba(0,0,0,0.5);white-space:nowrap">${escapeHtml(status || '')}</div>
    </div>
    <div style="position:absolute;top:460px;left:0;right:0;height:2px;background:linear-gradient(to right,#D4A853 0%,rgba(212,168,83,0.2) 100%)"></div>
    <div style="position:absolute;top:462px;left:0;right:0;background:#0d0d0d;padding:10px 16px 10px 16px;">
      <div style="font-size:15px;font-weight:700;color:#fff;line-height:1.1">${escapeHtml(line1 || '')}</div>
      <div style="font-size:9.5px;color:#ccc;margin-top:3px">📍 ${escapeHtml(line2 || '')}</div>
      ${line3 ? `<div style="font-size:8.5px;color:#90EE90;margin-top:2px">${escapeHtml(line3)}</div>` : ''}
      <div style="font-size:21px;font-weight:800;color:#FFD700;line-height:1;margin-top:5px">${escapeHtml(line4 || '')}</div>
      <div style="height:1px;background:rgba(212,168,83,0.3);margin:7px 0"></div>
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div>
          <div style="font-size:9.5px;font-weight:600;color:#fff">${agentNama}</div>
          ${agentKantor ? `<div style="font-size:7px;color:rgba(212,168,83,0.7);margin-top:1px">${agentKantor}</div>` : ''}
        </div>
        <div style="text-align:right">
          ${waFmt ? `<div style="font-size:7px;color:rgba(255,255,255,0.45)">📱 ${waFmt}</div>` : ''}
          ${kode ? `<div style="font-size:6px;font-weight:700;color:rgba(212,168,83,0.4);letter-spacing:0.8px;margin-top:2px">${escapeHtml(kode)}</div>` : ''}
        </div>
      </div>
    </div>
  </div>`;
}

function _renderStoryPreview(targetWrap, skipScale) {
  const wrap = targetWrap || document.getElementById('flyer-preview-wrap');
  if (!wrap || !_flyerData) return;

  const d = _flyerData;
  const lines = {
    line1: d.tipe || '',
    line2: d.lokasi || '',
    line3: [d.lt && d.lt !== '—' ? 'LT ' + d.lt : '', d.lb && d.lb !== '—' ? 'LB ' + d.lb : '', d.kt && d.kt !== '—' ? d.kt + ' KT' : ''].filter(Boolean).join(' / '),
    line4: d.harga || '',
  };

  wrap.innerHTML = _renderStoryTemplate({ photoDataUrl: d.foto_url, lines, status: d.status, kode: d.kode });

  if (skipScale) return;

  const W = 360, H = 640;
  const maxW = Math.min(window.innerWidth - 48, W);
  const scale = maxW / W;
  const dom = document.getElementById('story-dom');
  if (dom && scale < 1) {
    dom.style.transform       = `scale(${scale})`;
    dom.style.transformOrigin = 'top left';
    wrap.style.width  = (W * scale) + 'px';
    wrap.style.height = (H * scale) + 'px';
  } else {
    if (dom) { dom.style.transform = ''; dom.style.transformOrigin = ''; }
    wrap.style.width  = '';
    wrap.style.height = '';
  }
}

async function _captureStoryCanvas(photoUrl, lines, opts = {}) {
  async function _toDataUrl(url) {
    if (!url) return null;
    try {
      const r = await fetch(url, { mode: 'cors', cache: 'force-cache' });
      const b = await r.blob();
      return await new Promise(res => { const rd = new FileReader(); rd.onload = () => res(rd.result); rd.readAsDataURL(b); });
    } catch { return null; }
  }

  const [logoData, fotoData] = await Promise.all([
    _toDataUrl(location.origin + '/assets/mansion-logo.png'),
    photoUrl ? _toDataUrl(photoUrl) : Promise.resolve(null),
  ]);

  const tempWrap = document.createElement('div');
  tempWrap.style.cssText = 'position:fixed;top:0;left:0;z-index:9999;pointer-events:none;width:360px;';
  document.body.appendChild(tempWrap);

  const _tmpl = opts.postMode ? _renderStoryPostTemplate : _renderStoryTemplate;
  tempWrap.innerHTML = _tmpl({
    photoDataUrl: fotoData || photoUrl,
    logoDataUrl:  logoData,
    lines,
    status:       opts.status || '',
    kode:         opts.kode   || '',
  });

  await new Promise(r => setTimeout(r, 400));

  const scale = 3;
  const W = 360, H = 640;

  try {
    const canvas = await domtoimage.toCanvas(tempWrap.firstElementChild, {
      width:  W * scale,   // 1080
      height: H * scale,   // 1920
      style: {
        width:           W + 'px',
        transform:       `scale(${scale})`,
        transformOrigin: 'top left',
      },
      bgcolor: '#111111',
    });
    document.body.removeChild(tempWrap);
    return canvas;
  } catch (e) {
    if (document.body.contains(tempWrap)) document.body.removeChild(tempWrap);
    throw e;
  }
}

async function downloadFlyer() {
  if (!_flyerData) return;

  const btn = document.querySelector('#modal-flyer button[onclick*="downloadFlyer"]');
  const origText = btn?.innerHTML;
  if (btn) btn.innerHTML = '⏳ Memproses…';

  try {
    const canvas = await _captureFlyerCanvas();
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `flyer-mansion-${(_flyerKode || 'properti').toLowerCase().replace(/[^a-z0-9]/g,'-')}.png`;
    link.href = canvas.toDataURL('image/png', 1.0);
    link.click();
  } catch (e) {
    showToast('Gagal export: ' + e.message, 'error');
  } finally {
    if (btn && origText) btn.innerHTML = origText;
  }
}

// ── Share flyer via Web Share API ─────────────────────
async function shareFlyer() {
  if (!_flyerData) return;

  const btn = document.querySelector('#modal-flyer button[onclick*="shareFlyer"]');
  const origText = btn?.innerHTML;
  if (btn) btn.innerHTML = '⏳ Memproses…';

  try {
    const canvas = await _captureFlyerCanvas();
    if (!canvas) return;

    canvas.toBlob(async blob => {
      const file = new File([blob], `flyer-mansion-${(_flyerKode||'properti').replace(/[^a-z0-9]/gi,'-')}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file] });
      } else {
        showToast('Share tidak didukung di browser ini, gunakan Download', 'error');
      }
      if (btn && origText) btn.innerHTML = origText;
    }, 'image/png', 1.0);
  } catch (e) {
    if (btn && origText) btn.innerHTML = origText;
    showToast('Gagal share: ' + e.message, 'error');
  }
}

// ─────────────────────────────────────────────────────────
// WAG BOT SETTINGS
// ─────────────────────────────────────────────────────────

const _wagState = { groups: [], config: [], fonnte: false };

async function openWagSettings() {
  openModal('modal-wag-settings');
  await wagRefreshStatus();
}

async function _wagFetch(url, opts = {}, timeoutMs = 15000) {
  const ctrl  = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...opts,
      signal: ctrl.signal,
      headers: {
        'Authorization': `Bearer ${STATE.token}`,
        'Content-Type': 'application/json',
        ...(opts.headers || {}),
      },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || res.statusText);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

async function wagRefreshStatus() {
  const dot     = document.getElementById('wag-status-dot');
  const txt     = document.getElementById('wag-status-text');
  const sec     = document.getElementById('wag-groups-section');
  const pairBox = document.getElementById('wag-pairing-code-box');
  const qrBox   = document.getElementById('wag-qr-box');
  const qrImg   = document.getElementById('wag-qr-img');
  const btnQr   = document.getElementById('wag-btn-qr');
  const btnDisc = document.getElementById('wag-btn-disconnect');
  const btnSave = document.getElementById('wag-btn-save-config');

  const isManager = ['superadmin', 'principal'].includes(STATE.user?.role);

  try {
    const r = await _wagFetch('/api/v1/wag/status');
    const s = r.status;
    _wagState.fonnte = !!r.fonnte;
    const colors = { connected:'#25D366', pairing:'#f59e0b', qr_pending:'#f59e0b', initializing:'#60a5fa', disconnected:'#6b7280', reconnecting:'#f59e0b' };
    const labels = { connected:'Terhubung ✓', pairing:'Menunggu kode...', qr_pending:'Scan QR di WA...', initializing:'Menghubungkan...', disconnected:'Tidak terhubung', reconnecting:'Mencoba ulang...' };
    if (dot) dot.style.background = colors[s] || '#6b7280';
    if (txt) txt.textContent = r.fonnte && s === 'connected' ? 'Aktif via Fonnte ✓' : (labels[s] || s);
    if (pairBox) pairBox.style.display = s === 'pairing' ? '' : 'none';

    // Tombol QR: tampil saat belum connected untuk semua role
    //            tampil saat connected hanya untuk manager (force reconnect)
    if (btnQr) btnQr.style.display = (s !== 'connected' || isManager) ? '' : 'none';

    // Tombol Putus: hanya manager
    if (btnDisc) btnDisc.style.display = isManager ? '' : 'none';

    // QR box
    if (qrBox) qrBox.style.display = s === 'qr_pending' ? '' : 'none';
    if (s === 'qr_pending' && r.qrDataUrl && qrImg) {
      qrImg.src = r.qrDataUrl;
      setTimeout(wagRefreshStatus, 4000);
    }
    if (s === 'pairing' && r.pairingCode) {
      const codeEl = document.getElementById('wag-pairing-code');
      if (codeEl) codeEl.textContent = r.pairingCode;
      setTimeout(wagRefreshStatus, 4000);
    }
    if (s === 'connected') {
      if (qrBox) qrBox.style.display = 'none';
      if (sec) sec.style.display = '';
      if (btnSave) btnSave.style.display = isManager ? '' : 'none';
      await wagLoadConfig();
      if (r.fonnte) {
        // Fonnte mode: tidak butuh Baileys — render dari config yang tersimpan
        wagRenderFromConfig(!isManager);
      } else {
        await wagLoadGroups(!isManager);
      }
    } else {
      if (sec) sec.style.display = 'none';
    }
    // Poll saat reconnecting/initializing
    if (s === 'reconnecting' || s === 'initializing') {
      setTimeout(wagRefreshStatus, 5000);
    }
  } catch (e) {
    if (txt) txt.textContent = 'Gagal cek status';
  }
}

async function wagShowQR() {
  const btn = document.getElementById('wag-btn-qr');
  const txt = document.getElementById('wag-status-text');
  if (btn) { btn._orig = btn.innerHTML; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memuat...'; btn.disabled = true; }
  if (txt) txt.textContent = 'Menghubungkan ke WA...';
  try {
    const r = await _wagFetch('/api/v1/wag/qr', { method: 'POST' }, 30000);
    if (r.status === 'qr_pending') {
      const qrBox = document.getElementById('wag-qr-box');
      const qrImg = document.getElementById('wag-qr-img');
      if (qrBox) qrBox.style.display = '';
      if (qrImg && r.qrDataUrl) qrImg.src = r.qrDataUrl;
      showToast('QR siap — buka WA Business → Linked Devices → scan', 'success');
      setTimeout(wagRefreshStatus, 4000);
    } else if (r.status === 'connected') {
      showToast('Sudah terhubung!', 'success');
      await wagRefreshStatus();
    } else {
      // Jika server masih sibuk (initializing/reconnecting), coba lagi 3 detik
      showToast('Server sedang menghubungkan, coba lagi...', 'info');
      setTimeout(wagShowQR, 3000);
    }
  } catch (e) {
    showToast('Gagal generate QR: ' + e.message, 'error');
    if (txt) txt.textContent = 'Gagal';
  } finally {
    if (btn && btn._orig) { btn.innerHTML = btn._orig; btn.disabled = false; }
  }
}

async function wagPair() {
  const phone = document.getElementById('wag-phone-input')?.value?.trim();
  if (!phone) return showToast('Masukkan nomor kantor dulu', 'error');
  const btn = document.getElementById('wag-btn-pair');
  if (btn) { btn._orig = btn.innerHTML; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memproses...'; btn.disabled = true; }
  try {
    const r = await _wagFetch('/api/v1/wag/pair', { method: 'POST', body: JSON.stringify({ phone }) });
    if (r.status === 'pairing') {
      const pairBox = document.getElementById('wag-pairing-code-box');
      const codeEl  = document.getElementById('wag-pairing-code');
      if (pairBox) pairBox.style.display = '';
      if (codeEl)  codeEl.textContent = r.code || '--------';
      showToast('Kode pairing siap. Buka WA Bisnis → Linked Devices → Link with Phone Number', 'success');
      setTimeout(wagRefreshStatus, 5000);
    } else if (r.status === 'connected') {
      showToast('Sudah terhubung!', 'success');
      await wagRefreshStatus();
    }
  } catch (e) {
    showToast('Gagal pair: ' + e.message, 'error');
  } finally {
    if (btn && btn._orig) { btn.innerHTML = btn._orig; btn.disabled = false; }
  }
}

async function wagDisconnect() {
  if (!confirm('Putus koneksi WAG Bot dan hapus session?')) return;
  try {
    await _wagFetch('/api/v1/wag/disconnect', { method: 'DELETE' });
    showToast('WAG Bot terputus', 'info');
    await wagRefreshStatus();
  } catch (e) {
    showToast('Gagal putus: ' + e.message, 'error');
  }
}

async function wagLoadGroups(readOnly = false) {
  const list = document.getElementById('wag-groups-list');
  if (!list) return;
  // Fonnte mode: tidak butuh Baileys, render dari config
  if (_wagState.fonnte) {
    await wagLoadConfig();
    wagRenderFromConfig(readOnly);
    return;
  }
  list.innerHTML = '<div style="color:rgba(255,255,255,0.4);font-size:13px;padding:8px">Memuat daftar grup...</div>';
  try {
    const r = await _wagFetch('/api/v1/wag/groups');
    _wagState.groups = r.groups || [];
    _wagState.readOnly = readOnly;
    wagRenderGroupList();
  } catch (e) {
    list.innerHTML = '<div style="color:#f87171;font-size:13px;padding:8px">' + e.message + '</div>';
  }
}

async function wagLoadConfig() {
  try {
    const r = await _wagFetch('/api/v1/wag/config');
    _wagState.config = r.config || [];
  } catch (_) { _wagState.config = []; }
}

function wagRenderGroupList() {
  const list = document.getElementById('wag-groups-list');
  if (!list) return;
  const configMap = {};
  _wagState.config.forEach(c => { configMap[c.jid] = c; });
  const readOnly = !!_wagState.readOnly;
  if (!_wagState.groups.length) {
    list.innerHTML = '<div style="color:rgba(255,255,255,0.4);font-size:13px;padding:8px">Tidak ada grup ditemukan</div>';
    return;
  }
  const tipeLabel = { listing: 'Listing', aset: 'Aset', all: 'All (Listing+Aset)', all_news: 'All (Listing+Aset+Berita)', news: 'Berita', listing_news: 'Listing+Berita' };
  const katLabel  = { internal: 'Internal', external: 'External' };
  list.innerHTML = _wagState.groups.map(g => {
    const cfg        = configMap[g.jid];
    const active     = !!cfg?.aktif;
    const tipe       = cfg?.tipe       || 'all';
    const kategori   = cfg?.kategori   || 'internal';
    const kotaFilter = cfg?.kotaFilter || '';
    const showKat    = tipe === 'listing' || tipe === 'all' || tipe === 'all_news' || tipe === 'listing_news';
    if (readOnly) {
      const katChip  = active && showKat
        ? ` · <span style="color:${kategori==='external'?'#f59e0b':'#60a5fa'}">${katLabel[kategori]||kategori}</span>`
        : '';
      const kotaChip = active && kotaFilter
        ? ` · <span style="color:#a78bfa">📍 ${escapeHtml(kotaFilter)}</span>`
        : '';
      return `<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:#0d1829;border:1px solid ${active ? 'rgba(37,211,102,0.25)' : 'rgba(255,255,255,0.08)'};border-radius:10px">
        <span style="width:8px;height:8px;border-radius:50%;background:${active ? '#25D366' : '#374151'};flex-shrink:0"></span>
        <div style="flex:1">
          <div style="color:#fff;font-size:13px;font-weight:600">${escapeHtml(g.nama)}</div>
          <div style="color:rgba(255,255,255,0.35);font-size:11px">${g.anggota} anggota${active ? ` · <span style="color:#25D366">Aktif</span> · <span style="color:#94a3b8">${tipeLabel[tipe]||tipe}</span>${katChip}${kotaChip}` : ''}</div>
        </div>
      </div>`;
    }
    return `<div style="padding:10px 12px;background:#0d1829;border:1px solid rgba(255,255,255,0.08);border-radius:10px">
      <div style="display:flex;align-items:center;gap:10px">
        <input type="checkbox" data-jid="${g.jid}" data-nama="${escapeHtml(g.nama)}" ${active ? 'checked' : ''}
          style="width:16px;height:16px;accent-color:#25D366;flex-shrink:0">
        <div style="flex:1;min-width:0">
          <div style="color:#fff;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(g.nama)}</div>
          <div style="color:rgba(255,255,255,0.35);font-size:11px">${g.anggota} anggota</div>
        </div>
        <select data-jid-tipe="${g.jid}" onchange="wagToggleKatSelect(this)"
          style="background:#1a2744;border:1px solid rgba(255,255,255,0.15);border-radius:6px;color:#e2e8f0;font-size:11px;padding:3px 6px;flex-shrink:0">
          <option value="all"          ${tipe==='all'?'selected':''}>All (Listing+Aset)</option>
          <option value="all_news"     ${tipe==='all_news'?'selected':''}>All (Listing+Aset+Berita)</option>
          <option value="listing"      ${tipe==='listing'?'selected':''}>Listing</option>
          <option value="aset"         ${tipe==='aset'?'selected':''}>Aset</option>
          <option value="news"         ${tipe==='news'?'selected':''}>Berita</option>
          <option value="listing_news" ${tipe==='listing_news'?'selected':''}>Listing+Berita</option>
        </select>
        <select data-jid-kat="${g.jid}"
          style="background:#1a2744;border:1px solid rgba(255,255,255,0.15);border-radius:6px;color:#e2e8f0;font-size:11px;padding:3px 6px;flex-shrink:0;${showKat ? '' : 'display:none'}">
          <option value="internal" ${kategori==='internal'?'selected':''}>Internal</option>
          <option value="external" ${kategori==='external'?'selected':''}>External</option>
        </select>
      </div>
      <input type="text" data-jid-kota="${g.jid}" value="${escapeHtml(kotaFilter)}" placeholder="Filter kota listing (mis: malang,batu) — kosong = semua"
        style="width:100%;margin-top:6px;padding:5px 8px;background:#1a2744;border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#e2e8f0;font-size:11px;box-sizing:border-box">
    </div>`;
  }).join('');
}

function wagRenderFromConfig(readOnly = false) {
  const list = document.getElementById('wag-groups-list');
  if (!list) return;
  const cfg = _wagState.config;
  if (!cfg.length) {
    list.innerHTML = '<div style="color:rgba(255,255,255,0.4);font-size:13px;padding:8px">Belum ada grup terkonfigurasi. Hubungkan via QR/Pairing untuk tambah grup baru.</div>';
    return;
  }
  const tipeLabel = { listing: 'Listing', aset: 'Aset', all: 'All (Listing+Aset)', all_news: 'All (Listing+Aset+Berita)', news: 'Berita', listing_news: 'Listing+Berita' };
  const katLabel  = { internal: 'Internal', external: 'External' };
  list.innerHTML = cfg.map(g => {
    const tipe       = g.tipe       || 'all';
    const kategori   = g.kategori   || 'internal';
    const kotaFilter = g.kotaFilter || '';
    const showKat    = tipe === 'listing' || tipe === 'all' || tipe === 'all_news' || tipe === 'listing_news';
    if (readOnly) {
      const katChip  = g.aktif && showKat
        ? ` · <span style="color:${kategori==='external'?'#f59e0b':'#60a5fa'}">${katLabel[kategori]||kategori}</span>`
        : '';
      const kotaChip = g.aktif && kotaFilter
        ? ` · <span style="color:#a78bfa">📍 ${escapeHtml(kotaFilter)}</span>`
        : '';
      return `<div style="display:flex;align-items:center;gap:10px;padding:10px 12px;background:#0d1829;border:1px solid ${g.aktif?'rgba(37,211,102,0.25)':'rgba(255,255,255,0.08)'};border-radius:10px">
        <span style="width:8px;height:8px;border-radius:50%;background:${g.aktif?'#25D366':'#374151'};flex-shrink:0"></span>
        <div style="flex:1">
          <div style="color:#fff;font-size:13px;font-weight:600">${escapeHtml(g.nama||g.jid)}</div>
          <div style="color:rgba(255,255,255,0.35);font-size:11px">${g.aktif?`<span style="color:#25D366">Aktif</span> · <span style="color:#94a3b8">${tipeLabel[tipe]||tipe}</span>${katChip}${kotaChip}`:''}</div>
        </div>
      </div>`;
    }
    return `<div style="padding:10px 12px;background:#0d1829;border:1px solid rgba(255,255,255,0.08);border-radius:10px">
      <div style="display:flex;align-items:center;gap:10px">
        <input type="checkbox" data-jid="${g.jid}" data-nama="${escapeHtml(g.nama||g.jid)}" ${g.aktif?'checked':''}
          style="width:16px;height:16px;accent-color:#25D366;flex-shrink:0">
        <div style="flex:1;min-width:0">
          <div style="color:#fff;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(g.nama||g.jid)}</div>
          <div style="color:rgba(255,255,255,0.35);font-size:11px">${g.jid}</div>
        </div>
        <select data-jid-tipe="${g.jid}" onchange="wagToggleKatSelect(this)"
          style="background:#1a2744;border:1px solid rgba(255,255,255,0.15);border-radius:6px;color:#e2e8f0;font-size:11px;padding:3px 6px;flex-shrink:0">
          <option value="all"          ${tipe==='all'?'selected':''}>All (Listing+Aset)</option>
          <option value="all_news"     ${tipe==='all_news'?'selected':''}>All (Listing+Aset+Berita)</option>
          <option value="listing"      ${tipe==='listing'?'selected':''}>Listing</option>
          <option value="aset"         ${tipe==='aset'?'selected':''}>Aset</option>
          <option value="news"         ${tipe==='news'?'selected':''}>Berita</option>
          <option value="listing_news" ${tipe==='listing_news'?'selected':''}>Listing+Berita</option>
        </select>
        <select data-jid-kat="${g.jid}"
          style="background:#1a2744;border:1px solid rgba(255,255,255,0.15);border-radius:6px;color:#e2e8f0;font-size:11px;padding:3px 6px;flex-shrink:0;${showKat?'':'display:none'}">
          <option value="internal" ${kategori==='internal'?'selected':''}>Internal</option>
          <option value="external" ${kategori==='external'?'selected':''}>External</option>
        </select>
      </div>
      <input type="text" data-jid-kota="${g.jid}" value="${escapeHtml(kotaFilter)}" placeholder="Filter kota listing (mis: malang,batu) — kosong = semua"
        style="width:100%;margin-top:6px;padding:5px 8px;background:#1a2744;border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:#e2e8f0;font-size:11px;box-sizing:border-box">
    </div>`;
  }).join('') +
  '<div style="color:rgba(255,255,255,0.3);font-size:10px;margin-top:8px;padding:0 4px">💡 Untuk tambah grup baru, hubungkan via QR/Pairing terlebih dahulu.</div>';
}

function wagToggleKatSelect(tipeEl) {
  const jid   = tipeEl.dataset.jidTipe;
  const katEl = document.querySelector(`[data-jid-kat="${jid}"]`);
  if (!katEl) return;
  const show  = ['listing', 'all', 'all_news', 'listing_news'].includes(tipeEl.value);
  katEl.style.display = show ? '' : 'none'; // disembunyikan untuk aset & news
}

async function wagTestPost(type) {
  const btn = event?.target;
  const origText = btn?.innerHTML;
  if (btn) { btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Mengirim...'; btn.disabled = true; }
  try {
    const r = await _wagFetch('/api/v1/wag/test', { method: 'POST', body: JSON.stringify({ type }) }, 35000);
    if (r.success) {
      showToast(r.message || 'Terkirim ✓', 'success');
    } else {
      showToast(r.message || 'Gagal kirim', 'error');
    }
  } catch (e) {
    showToast('Gagal test: ' + e.message, 'error');
    setTimeout(wagRefreshStatus, 3000);
  } finally {
    if (btn && origText) { btn.innerHTML = origText; btn.disabled = false; }
  }
}

async function wagSaveConfig() {
  const checkboxes = document.querySelectorAll('#wag-groups-list input[type=checkbox]');
  const selected = [];
  checkboxes.forEach(cb => {
    const tipeEl = document.querySelector(`[data-jid-tipe="${cb.dataset.jid}"]`);
    const katEl  = document.querySelector(`[data-jid-kat="${cb.dataset.jid}"]`);
    const kotaEl = document.querySelector(`[data-jid-kota="${cb.dataset.jid}"]`);
    const tipe   = tipeEl?.value || 'all';
    selected.push({
      jid:        cb.dataset.jid,
      nama:       cb.dataset.nama,
      aktif:      cb.checked,
      tipe,
      kategori:   ['listing', 'all', 'all_news', 'listing_news'].includes(tipe) ? (katEl?.value || 'internal') : 'internal',
      kotaFilter: (kotaEl?.value || '').trim(),
    });
  });
  const aktifCount = selected.filter(g => g.aktif).length;
  if (aktifCount > 15) return showToast('Maksimal 15 WAG aktif', 'error');
  try {
    await _wagFetch('/api/v1/wag/config', { method: 'POST', body: JSON.stringify({ groups: selected }) });
    _wagState.config = selected;
    showToast(`Config WAG disimpan — ${aktifCount} grup aktif`, 'success');
  } catch (e) {
    showToast('Gagal simpan config: ' + e.message, 'error');
  }
}

// ─────────────────────────────────────────────────────────
// MATERI TRAINING
// ─────────────────────────────────────────────────────────
async function loadTrainingPage() {
  const el = document.getElementById('training-content');
  if (!el) return;
  el.innerHTML = '<div style="text-align:center;padding:48px 0"><i class="fa-solid fa-spinner fa-spin" style="font-size:24px;color:rgba(255,255,255,0.25)"></i></div>';
  try {
    const res = await API.get('/training/materials');
    renderTrainingPage(res.data || []);
  } catch (e) {
    el.innerHTML = '<div style="text-align:center;padding:48px 0;color:rgba(255,255,255,0.25);font-size:13px"><i class="fa-solid fa-circle-exclamation" style="font-size:28px;display:block;margin-bottom:10px"></i>Gagal memuat materi</div>';
  }
}

function renderTrainingPage(categories) {
  const el = document.getElementById('training-content');
  if (!el) return;
  if (!categories.length) {
    el.innerHTML = '<div style="text-align:center;padding:48px 0;color:rgba(255,255,255,0.25);font-size:13px"><i class="fa-solid fa-book-open" style="font-size:32px;display:block;margin-bottom:12px"></i>Belum ada materi tersedia</div>';
    return;
  }
  const role = STATE.user?.role;
  const canUpload = ['superadmin', 'principal', 'kantor', 'koordinator'].includes(role);

  window._pkSubfolders = [];
  el.innerHTML = categories.map(cat => {
    const isPK = cat.type === 'product-knowledge' || cat.name.trim().toLowerCase() === 'product knowledge';
    if (isPK) window._pkSubfolders = (cat.subfolders || []).map(s => s.name.trim()).filter(Boolean);
    if (isPK) {
      const totalFiles = (cat.subfolders || []).reduce((n, s) => n + s.files.length, 0);
      return `
        <div style="margin-bottom:24px">
          <div style="display:flex;align-items:center;gap:8px;padding:6px 0 10px;border-bottom:1px solid rgba(255,255,255,0.08);margin-bottom:12px">
            <i class="fa-solid fa-folder-open" style="color:#D4A853;font-size:13px"></i>
            <span style="font-size:14px;font-weight:700;color:#fff">${escapeHtml(cat.name)}</span>
            <span style="font-size:10px;color:rgba(255,255,255,0.25);margin-left:auto">${totalFiles} file</span>
            ${canUpload ? `<button onclick="openPKUploadModal()" style="margin-left:8px;padding:4px 10px;border-radius:7px;background:rgba(212,168,83,0.15);border:1px solid rgba(212,168,83,0.3);color:#D4A853;font-size:11px;font-weight:600;cursor:pointer"><i class="fa-solid fa-plus" style="margin-right:4px;font-size:9px"></i>Add File</button>` : ''}
          </div>
          ${!cat.subfolders?.length
            ? `<p style="font-size:12px;color:rgba(255,255,255,0.2);padding:4px 0 0 4px;margin:0">Belum ada konten</p>`
            : cat.subfolders.map(sub => `
              <div style="margin-bottom:14px">
                <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px">
                  <i class="fa-solid fa-folder" style="color:rgba(212,168,83,0.6);font-size:11px"></i>
                  <span style="font-size:12px;font-weight:600;color:rgba(255,255,255,0.7)">${escapeHtml(sub.name)}</span>
                  <span style="font-size:10px;color:rgba(255,255,255,0.2)">${sub.files.length} file</span>
                </div>
                ${sub.files.length === 0
                  ? `<p style="font-size:11px;color:rgba(255,255,255,0.15);padding:0 0 0 18px;margin:0">Kosong</p>`
                  : sub.files.map(f => _trainingFileCard(f, canUpload)).join('')}
              </div>
            `).join('')}
        </div>
      `;
    }
    // Regular category
    return `
      <div style="margin-bottom:22px">
        <div style="display:flex;align-items:center;gap:8px;padding:6px 0 10px;border-bottom:1px solid rgba(255,255,255,0.06);margin-bottom:10px">
          <i class="fa-solid fa-folder-open" style="color:#D4A853;font-size:13px"></i>
          <span style="font-size:13px;font-weight:700;color:#fff">${escapeHtml(cat.name)}</span>
          <span style="font-size:10px;color:rgba(255,255,255,0.25);margin-left:auto">${(cat.files||[]).length} file</span>
        </div>
        ${!(cat.files||[]).length
          ? `<p style="font-size:12px;color:rgba(255,255,255,0.2);padding:4px 0 0 4px;margin:0">Belum ada file di folder ini</p>`
          : cat.files.map(f => _trainingFileCard(f, false)).join('')}
      </div>
    `;
  }).join('');
}

function _trainingFileCard(f, canDelete = false) {
  const isPdf = f.mimeType === 'application/pdf';
  const icon  = isPdf ? 'fa-file-pdf' : 'fa-file-image';
  const color = isPdf ? '#ef4444' : '#3b82f6';
  const bg    = isPdf ? 'rgba(239,68,68,0.1)' : 'rgba(59,130,246,0.1)';
  const rawHref = f.url || `https://drive.google.com/file/d/${escapeHtml(f.id)}/view`;
  const href = (isPdf && f.url) ? `https://drive.google.com/viewerng/viewer?url=${encodeURIComponent(f.url)}` : rawHref;
  const deleteBtn = (canDelete && f.id)
    ? `<button onclick="event.preventDefault();event.stopPropagation();deletePKFile('${escapeHtml(f.id)}',this)"
        style="margin-left:6px;width:28px;height:28px;border-radius:7px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.2);color:#ef4444;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0"
        title="Hapus file">
        <i class="fa-solid fa-trash" style="font-size:11px;pointer-events:none"></i>
      </button>`
    : '';
  return `
    <a href="${href}" target="_blank" rel="noopener"
      style="display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:10px;background:#131F38;border:1px solid rgba(255,255,255,0.06);margin-bottom:8px;cursor:pointer;text-decoration:none"
      onmouseenter="this.style.borderColor='rgba(212,168,83,0.3)'" onmouseleave="this.style.borderColor='rgba(255,255,255,0.06)'">
      <div style="width:38px;height:38px;border-radius:9px;background:${bg};display:flex;align-items:center;justify-content:center;flex-shrink:0">
        <i class="fa-solid ${icon}" style="color:${color};font-size:17px"></i>
      </div>
      <div style="flex:1;min-width:0">
        <div style="font-size:13px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(f.name.replace(/\.(pdf|jpg|jpeg|png)$/i,''))}</div>
        <div style="font-size:10px;color:rgba(255,255,255,0.25);margin-top:2px">${f.size ? _trainingFmtSize(f.size) : (isPdf?'PDF':'Gambar')}</div>
      </div>
      <i class="fa-solid fa-arrow-up-right-from-square" style="color:rgba(255,255,255,0.25);font-size:11px;flex-shrink:0"></i>
      ${deleteBtn}
    </a>
  `;
}

async function deletePKFile(fileId, btnEl) {
  if (!confirm('Hapus file ini?')) return;
  btnEl.disabled = true;
  btnEl.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="font-size:11px;pointer-events:none"></i>';
  try {
    const r = await fetch(`/api/v1/training/product-knowledge/${fileId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${STATE.token}` },
    });
    const data = await r.json();
    if (!data.success) throw new Error(data.message || 'Gagal menghapus');
    // Remove the card from DOM
    btnEl.closest('a')?.remove();
  } catch (e) {
    alert('Gagal hapus: ' + e.message);
    btnEl.disabled = false;
    btnEl.innerHTML = '<i class="fa-solid fa-trash" style="font-size:11px;pointer-events:none"></i>';
  }
}

function _trainingFmtSize(bytes) {
  const b = parseInt(bytes);
  if (b > 1024 * 1024) return (b / 1024 / 1024).toFixed(1) + ' MB';
  if (b > 1024) return Math.round(b / 1024) + ' KB';
  return b + ' B';
}

async function refreshTrainingCache() {
  const btn = document.getElementById('btn-training-refresh');
  if (btn) btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="font-size:12px"></i>';
  try {
    await API.post('/training/refresh');
    await loadTrainingPage();
    showToast('Materi diperbarui', 'success');
  } catch (e) {
    showToast('Gagal refresh: ' + e.message, 'error');
  } finally {
    if (btn) btn.innerHTML = '<i class="fa-solid fa-rotate-right" style="font-size:12px"></i>';
  }
}

function openPKUploadModal() {
  // Bangun ulang modal setiap kali supaya chips folder selalu fresh
  const old = document.getElementById('modal-pk-upload');
  if (old) old.remove();

  const existingFolders = window._pkSubfolders || [];
  const chipsHtml = existingFolders.length
    ? `<div style="margin-bottom:14px">
        <label style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:8px;display:block">Pilih folder yang sudah ada:</label>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${existingFolders.map(name => `
            <button type="button" onclick="document.getElementById('pk-folder-name').value=this.dataset.name;document.querySelectorAll('.pk-chip').forEach(c=>c.style.background='rgba(255,255,255,0.05)');this.style.background='rgba(212,168,83,0.2)'"
              class="pk-chip" data-name="${escapeHtml(name)}"
              style="padding:5px 12px;border-radius:20px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);color:rgba(255,255,255,0.7);font-size:12px;cursor:pointer">
              <i class="fa-solid fa-folder" style="color:rgba(212,168,83,0.6);margin-right:5px;font-size:10px"></i>${escapeHtml(name)}
            </button>
          `).join('')}
        </div>
        <div style="margin:12px 0;display:flex;align-items:center;gap:8px">
          <div style="flex:1;height:1px;background:rgba(255,255,255,0.06)"></div>
          <span style="font-size:10px;color:rgba(255,255,255,0.25)">atau ketik nama folder baru</span>
          <div style="flex:1;height:1px;background:rgba(255,255,255,0.06)"></div>
        </div>
      </div>`
    : '';

  const modal = document.createElement('div');
  modal.id = 'modal-pk-upload';
  modal.style.cssText = 'position:fixed;inset:0;z-index:200;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,0.65)';
  modal.innerHTML = `
    <div style="background:#0D1526;border-radius:20px 20px 0 0;width:100%;max-width:540px;padding:24px 20px 32px;border-top:1px solid rgba(255,255,255,0.08);max-height:90vh;overflow-y:auto">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px">
        <div>
          <div style="font-size:15px;font-weight:700;color:#fff">Add File — Product Knowledge</div>
          <div style="font-size:11px;color:rgba(255,255,255,0.35);margin-top:2px">PDF atau Gambar (JPG/PNG), maks. 30MB/file</div>
        </div>
        <button onclick="closePKUploadModal()" style="width:32px;height:32px;border-radius:8px;background:rgba(255,255,255,0.06);border:none;color:rgba(255,255,255,0.5);font-size:16px;cursor:pointer">×</button>
      </div>

      ${chipsHtml}

      <div style="margin-bottom:14px">
        <label style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:6px;display:block">Nama Folder <span style="color:#ef4444">*</span></label>
        <input id="pk-folder-name" type="text" placeholder="cth: Teknik Negosiasi, Pengenalan Produk..."
          style="width:100%;padding:10px 12px;border-radius:10px;background:#131F38;border:1px solid rgba(255,255,255,0.1);color:#fff;font-size:13px;box-sizing:border-box;outline:none"
          onfocus="this.style.borderColor='rgba(212,168,83,0.4)'" onblur="this.style.borderColor='rgba(255,255,255,0.1)'"/>
        <div style="font-size:10px;color:rgba(255,255,255,0.25);margin-top:4px">Folder baru dibuat otomatis, atau file ditambahkan ke folder yang sudah ada</div>
      </div>

      <div style="margin-bottom:20px">
        <label style="font-size:12px;color:rgba(255,255,255,0.5);margin-bottom:6px;display:block">File <span style="color:#ef4444">*</span></label>
        <label for="pk-file-input"
          style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:20px;border-radius:10px;border:1.5px dashed rgba(255,255,255,0.15);background:rgba(255,255,255,0.02);cursor:pointer"
          onmouseenter="this.style.borderColor='rgba(212,168,83,0.3)'" onmouseleave="this.style.borderColor='rgba(255,255,255,0.15)'">
          <i class="fa-solid fa-cloud-arrow-up" style="font-size:24px;color:rgba(255,255,255,0.3)"></i>
          <span style="font-size:12px;color:rgba(255,255,255,0.4)">Tap untuk pilih file</span>
          <span style="font-size:10px;color:rgba(255,255,255,0.25)">PDF, JPG, PNG — multi-file diizinkan</span>
        </label>
        <input id="pk-file-input" type="file" accept=".pdf,.jpg,.jpeg,.png" multiple style="display:none" onchange="onPKFilesSelected(this)"/>
        <div id="pk-file-preview" style="margin-top:10px;display:flex;flex-direction:column;gap:6px"></div>
      </div>

      <button onclick="submitPKUpload()" id="btn-pk-upload-save"
        style="width:100%;padding:12px;border-radius:12px;background:#D4A853;border:none;color:#000;font-size:14px;font-weight:700;cursor:pointer">
        <i class="fa-solid fa-cloud-arrow-up" style="margin-right:6px"></i>Upload ke Product Knowledge
      </button>
    </div>
  `;
  document.body.appendChild(modal);
  modal.addEventListener('click', e => { if (e.target === modal) closePKUploadModal(); });
  _modalStack.push('modal-pk-upload');
  history.pushState({ modal: 'modal-pk-upload' }, '');
}

function closePKUploadModal() {
  const modal = document.getElementById('modal-pk-upload');
  if (modal) modal.style.display = 'none';
}

function onPKFilesSelected(input) {
  const preview = document.getElementById('pk-file-preview');
  if (!preview) return;
  const files = Array.from(input.files);
  if (!files.length) { preview.innerHTML = ''; return; }
  preview.innerHTML = files.map((f, i) => {
    const isPdf = f.type === 'application/pdf';
    const icon  = isPdf ? 'fa-file-pdf' : 'fa-file-image';
    const color = isPdf ? '#ef4444' : '#3b82f6';
    const size  = _trainingFmtSize(f.size);
    return `
      <div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,0.04)">
        <i class="fa-solid ${icon}" style="color:${color};font-size:14px;width:16px;text-align:center"></i>
        <span style="font-size:12px;color:rgba(255,255,255,0.7);flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(f.name)}</span>
        <span style="font-size:10px;color:rgba(255,255,255,0.3)">${size}</span>
      </div>
    `;
  }).join('');
}

async function submitPKUpload() {
  const folderName = document.getElementById('pk-folder-name')?.value?.trim();
  const fileInput  = document.getElementById('pk-file-input');
  const btn        = document.getElementById('btn-pk-upload-save');

  if (!folderName) { showToast('Nama folder wajib diisi', 'error'); return; }
  if (!fileInput?.files?.length) { showToast('Pilih minimal 1 file', 'error'); return; }

  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="margin-right:6px"></i>Mengupload…';

  try {
    const fd = new FormData();
    fd.append('folderName', folderName);
    Array.from(fileInput.files).forEach(f => fd.append('files', f));

    const res = await fetch('/api/v1/training/product-knowledge/upload', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('crm_token')}` },
      body: fd,
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);

    showToast(`✅ ${data.message}`, 'success');
    closePKUploadModal();
    await loadTrainingPage();
  } catch (e) {
    showToast('Upload gagal: ' + e.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up" style="margin-right:6px"></i>Upload ke Product Knowledge';
  }
}

// ─────────────────────────────────────────────────────────
// ELITE PARTNER SYSTEM
// ─────────────────────────────────────────────────────────

function fmtRp(n) {
  const num = parseFloat(n) || 0;
  if (num >= 1e9) return 'Rp ' + (num/1e9).toFixed(2).replace(/\.?0+$/,'') + ' M';
  if (num >= 1e6) return 'Rp ' + (num/1e6).toFixed(1).replace('.0','') + ' Jt';
  return 'Rp ' + Math.round(num).toLocaleString('id-ID');
}

function eliteSisaHariLabel(sisaHari) {
  if (sisaHari === null || sisaHari === undefined) return '<span style="color:rgba(255,255,255,0.3)">—</span>';
  if (sisaHari < 0) return '<span style="color:#f87171">Berakhir</span>';
  if (sisaHari <= 30) return `<span style="color:#f87171">${sisaHari} hari</span>`;
  if (sisaHari <= 60) return `<span style="color:#fbbf24">${sisaHari} hari</span>`;
  return `<span style="color:#4ade80">${sisaHari} hari</span>`;
}

function eliteStatusBadge(status) {
  const map = {
    Aktif:          ['#D4A853','rgba(212,168,83,0.15)'],
    Draft:          ['#60a5fa','rgba(96,165,250,0.15)'],
    Gugur_Expired:  ['#f87171','rgba(239,68,68,0.12)'],
    Gugur_Kinerja:  ['#fb923c','rgba(251,146,60,0.12)'],
    Gugur_Manual:   ['#9ca3af','rgba(156,163,175,0.12)'],
    Non_Aktif:      ['#9ca3af','rgba(156,163,175,0.12)'],
  };
  const [color, bg] = map[status] || ['#9ca3af','rgba(156,163,175,0.12)'];
  return `<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:20px;background:${bg};color:${color}">${status}</span>`;
}

// Konversi URL dalam teks plain menjadi <a> yang bisa diklik
function linkifyText(text) {
  if (!text) return '';
  const escaped = text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  return escaped.replace(/(https?:\/\/[^\s<]+)/g,
    '<a href="$1" target="_blank" rel="noopener" style="color:#D4A853;text-decoration:underline;word-break:break-all">$1</a>');
}

// ── Page: ELITE Partnership (info) ───────────────────────

async function loadElitePartnershipPage() {
  const el = document.getElementById('page-elite-partnership');
  if (!el) return;
  const contentEl = document.getElementById('elite-partnership-content');
  if (contentEl) contentEl.innerHTML = '<div style="text-align:center;padding:40px"><i class="fa-solid fa-spinner fa-spin" style="color:#D4A853;font-size:24px"></i></div>';

  const editBtn = document.getElementById('btn-elite-content-edit');
  const manageRoles = ['superadmin','principal','kantor','admin'];
  const isRegisterRole = ['agen','business_manager'].includes(STATE.user?.role);
  if (editBtn) editBtn.style.display = manageRoles.includes(STATE.user?.role) ? 'flex' : 'none';

  try {
    const [contentRes, e1Res, quizRes, kontrakRes] = await Promise.all([
      API.get('/elite/content'),
      isRegisterRole ? API.get('/form-e1/my-status').catch(() => ({ submitted: false }))        : Promise.resolve({ submitted: false }),
      isRegisterRole ? API.get('/elite-quiz/my-results').catch(() => ({ data: [] }))           : Promise.resolve({ data: [] }),
      isRegisterRole ? API.get('/elite-kontrak/my-status').catch(() => ({ submitted: false }))  : Promise.resolve({ submitted: false }),
    ]);

    // NB: API.get mengembalikan body JSON apa adanya — my-status = { success, submitted, status }
    const c = contentRes.data || {};
    const e1Submitted = isRegisterRole && e1Res?.submitted === true;
    const e1Status    = e1Res?.status || '';
    const quizList    = Array.isArray(quizRes?.data) ? quizRes.data : [];
    const retake      = quizRes?.retake || {};
    const quizPassed  = retake.passed === true || quizList.some(r => r.Status === 'Lulus');
    const quizLocked  = !quizPassed && retake.locked === true;
    const step1Done = e1Submitted && e1Status === 'Disetujui';
    const step2Done = isRegisterRole && quizPassed;
    const step3Done = isRegisterRole && kontrakRes?.submitted === true;
    const fmtTgl = iso => iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

    const renderCaraMendaftar = () => {
      if (!isRegisterRole) {
        return `<p style="font-size:13px;color:rgba(255,255,255,0.75);line-height:1.7;white-space:pre-line">${c.Cara_Daftar ? linkifyText(c.Cara_Daftar) : '<span style="color:rgba(255,255,255,0.3)">—</span>'}</p>`;
      }

      const allDone = step1Done && step2Done && step3Done;
      if (allDone) {
        return `<div style="text-align:center;padding:10px 0">
          <i class="fa-solid fa-star" style="color:#D4A853;font-size:22px;margin-bottom:10px;display:block"></i>
          <div style="font-size:14px;font-weight:700;color:#D4A853;margin-bottom:6px">Semua Langkah Selesai!</div>
          <div style="font-size:12px;color:rgba(255,255,255,0.45);line-height:1.6">Pendaftaran Anda sedang diproses.<br>Tunggu konfirmasi dari admin untuk aktivasi ELITE.</div>
        </div>`;
      }

      const steps = [
        {
          title : 'Isi Form Pendaftaran E-1',
          desc  : 'Lengkapi data diri dan dokumen persyaratan ELITE',
          href  : '/form-e1.html',
          done  : step1Done,
          locked: false,
          // Sudah submit tapi belum Disetujui → tampilkan status, jangan tawarkan isi ulang
          note  : !e1Submitted ? '' :
                  e1Status === 'Ditolak' ? { color: '#f87171', icon: 'fa-circle-xmark', text: 'Form E-1 ditolak admin — hubungi admin, lalu isi ulang', reopen: true } :
                  e1Status !== 'Disetujui' ? { color: '#fbbf24', icon: 'fa-hourglass-half', text: 'Menunggu verifikasi admin' } : '',
        },
        {
          title : 'Ikuti ELITE Qualification Test (EQT)',
          desc  : 'Kerjakan soal ujian kualifikasi ELITE',
          href  : '/elite-quiz.html',
          done  : step2Done,
          locked: !step1Done,
          note  : quizLocked
                  ? { color: '#f87171', icon: 'fa-lock', text: `Belum lulus — Q Test terkunci ${retake.lockDays || 14} hari, aktif kembali ${fmtTgl(retake.unlockAt)}` }
                  : (!quizPassed && quizList.length ? { color: '#fbbf24', icon: 'fa-rotate-right', text: 'Belum lulus — Q Test sudah aktif, silakan ikuti kembali', reopen: true } : ''),
        },
        {
          title : 'Tandatangani Kontrak ELITE',
          desc  : 'Setujui Surat Perjanjian program ELITE',
          href  : '/Kontrak%20Elite.html',
          done  : step3Done,
          locked: !step2Done,
        },
      ];

      return steps.map((s, i) => {
        const isLast = i === steps.length - 1;
        const circleContent = s.done
          ? `<i class="fa-solid fa-check" style="color:#0A1628;font-size:12px"></i>`
          : s.locked
          ? `<i class="fa-solid fa-lock" style="color:rgba(255,255,255,0.25);font-size:11px"></i>`
          : `<span style="color:#D4A853;font-weight:700;font-size:13px">${i + 1}</span>`;
        const circleBg     = s.done ? '#4ade80' : s.locked ? 'rgba(255,255,255,0.04)' : 'rgba(212,168,83,0.15)';
        const circleBorder = s.done ? '#4ade80' : s.locked ? 'rgba(255,255,255,0.1)'  : 'rgba(212,168,83,0.5)';
        const lineColor    = s.done ? 'rgba(74,222,128,0.35)' : 'rgba(255,255,255,0.07)';
        const titleColor   = s.locked ? 'rgba(255,255,255,0.3)' : '#fff';

        let statusEl;
        if (s.done) {
          statusEl = `<span style="font-size:11px;color:#4ade80;font-weight:600"><i class="fa-solid fa-circle-check" style="margin-right:4px"></i>Selesai</span>`;
        } else if (s.locked) {
          statusEl = `<span style="font-size:11px;color:rgba(255,255,255,0.25)"><i class="fa-solid fa-lock" style="margin-right:4px"></i>Selesaikan langkah sebelumnya terlebih dahulu</span>`;
        } else if (s.note && !s.note.reopen) {
          statusEl = `<span style="font-size:11px;color:${s.note.color};font-weight:600"><i class="fa-solid ${s.note.icon}" style="margin-right:4px"></i>${s.note.text}</span>`;
        } else {
          statusEl = (s.note ? `<div style="font-size:11px;color:${s.note.color};font-weight:600;margin-bottom:8px"><i class="fa-solid ${s.note.icon}" style="margin-right:4px"></i>${s.note.text}</div>` : '') +
            `<a href="${s.href}" target="_blank" style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#D4A853;background:rgba(212,168,83,0.12);border:1px solid rgba(212,168,83,0.3);padding:6px 14px;border-radius:8px;text-decoration:none">Buka <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:10px"></i></a>`;
        }

        return `<div style="display:flex;gap:14px">
          <div style="display:flex;flex-direction:column;align-items:center;flex-shrink:0">
            <div style="width:32px;height:32px;border-radius:50%;background:${circleBg};border:2px solid ${circleBorder};display:flex;align-items:center;justify-content:center;flex-shrink:0">${circleContent}</div>
            ${!isLast ? `<div style="width:2px;height:28px;background:${lineColor};margin:3px 0"></div>` : ''}
          </div>
          <div style="flex:1;padding-bottom:${!isLast ? '4px' : '0'}">
            <div style="font-size:13px;font-weight:700;color:${titleColor};margin-bottom:3px">${s.title}</div>
            <div style="font-size:12px;color:rgba(255,255,255,0.4);margin-bottom:10px;line-height:1.5">${s.desc}</div>
            ${statusEl}
          </div>
        </div>`;
      }).join('');
    };

    if (contentEl) contentEl.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px">
        <div style="background:rgba(212,168,83,0.06);border:1px solid rgba(212,168,83,0.2);border-radius:14px;padding:16px">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
            <i class="fa-solid fa-star" style="color:#D4A853"></i>
            <span style="font-size:14px;font-weight:700;color:#D4A853">Penjelasan Program</span>
          </div>
          <p style="font-size:13px;color:rgba(255,255,255,0.75);line-height:1.7;white-space:pre-line">${c.Penjelasan_Program ? linkifyText(c.Penjelasan_Program) : '<span style="color:rgba(255,255,255,0.3)">Belum ada konten. Klik Edit Konten untuk mengisi.</span>'}</p>
        </div>
        <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:16px">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
            <i class="fa-solid fa-scroll" style="color:#a78bfa"></i>
            <span style="font-size:14px;font-weight:700;color:#a78bfa">Ketentuan Program</span>
          </div>
          <p style="font-size:13px;color:rgba(255,255,255,0.75);line-height:1.7;white-space:pre-line">${c.Ketentuan_Program ? linkifyText(c.Ketentuan_Program) : '<span style="color:rgba(255,255,255,0.3)">—</span>'}</p>
        </div>
        <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:16px">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px">
            <i class="fa-solid fa-list-check" style="color:#4ade80"></i>
            <span style="font-size:14px;font-weight:700;color:#4ade80">Cara Mendaftar</span>
          </div>
          ${renderCaraMendaftar()}
        </div>
        ${c.Updated_At ? `<p style="font-size:10px;color:rgba(255,255,255,0.25);text-align:right">Terakhir diperbarui: ${c.Updated_At.slice(0,10)} oleh ${c.Updated_By || '—'}</p>` : ''}
      </div>`;
  } catch(e) {
    if (contentEl) contentEl.innerHTML = '<p style="color:#f87171;padding:16px">Gagal memuat: ' + e.message + '</p>';
  }
}

function openEliteContentEdit() {
  API.get('/elite/content').then(res => {
    const c = res.data || {};
    const p = document.getElementById('ec-penjelasan');
    const k = document.getElementById('ec-ketentuan');
    const d = document.getElementById('ec-cara-daftar');
    if (p) p.value = c.Penjelasan_Program || '';
    if (k) k.value = c.Ketentuan_Program || '';
    if (d) d.value = c.Cara_Daftar || '';
    openModal('modal-elite-content');
  }).catch(e => showToast('Gagal: ' + e.message, 'error'));
}

async function saveEliteContent() {
  const penjelasanProgram = document.getElementById('ec-penjelasan')?.value?.trim() || '';
  const ketentuanProgram  = document.getElementById('ec-ketentuan')?.value?.trim() || '';
  const caraDaftar        = document.getElementById('ec-cara-daftar')?.value?.trim() || '';
  try {
    await API.put('/elite/content', { penjelasanProgram, ketentuanProgram, caraDaftar });
    showToast('Konten ELITE berhasil diperbarui', 'success');
    closeModal('modal-elite-content');
    await loadElitePartnershipPage();
  } catch(e) { showToast('Gagal: ' + e.message, 'error'); }
}

// ── Page: ELITE Partner Mgmt ─────────────────────────────

async function loadElitePartnerPage() {
  const el = document.getElementById('page-elite-partner');
  if (!el) return;
  const contentEl = document.getElementById('elite-partner-content');

  // Render tab wrapper sekali saja
  if (!document.getElementById('ep-tab-content-partners')) {
    contentEl.innerHTML = `
      <div style="display:flex;gap:8px;margin-bottom:14px">
        <button id="ep-tab-partners" onclick="elitePartnerTabSwitch('partners')"
          style="flex:1;padding:8px 10px;border-radius:10px;border:1px solid rgba(212,168,83,0.4);background:rgba(212,168,83,0.15);color:#D4A853;font-size:12px;font-weight:600;cursor:pointer">
          <i class="fa-solid fa-crown" style="margin-right:5px"></i>ELITE Partners
        </button>
        <button id="ep-tab-form-e1" onclick="elitePartnerTabSwitch('form-e1')"
          style="flex:1;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,0.08);background:transparent;color:rgba(255,255,255,0.4);font-size:12px;font-weight:600;cursor:pointer">
          <i class="fa-solid fa-clipboard-list" style="margin-right:5px"></i>Form E-1 <span class="fe1-badge" style="background:rgba(245,158,11,0.2);color:#f59e0b;padding:1px 6px;border-radius:6px;font-size:10px"></span>
        </button>
      </div>
      <div id="ep-tab-content-partners"></div>
      <div id="ep-tab-content-form-e1" style="display:none"></div>`;
  }

  _fe1ActiveTab = 'partners';
  const partnersDiv = document.getElementById('ep-tab-content-partners');
  if (partnersDiv) partnersDiv.innerHTML = '<div style="text-align:center;padding:40px"><i class="fa-solid fa-spinner fa-spin" style="color:#D4A853;font-size:24px"></i></div>';

  try {
    const res = await API.get('/elite/agents');
    const list = res.data || [];
    if (!list.length) {
      if (partnersDiv) partnersDiv.innerHTML = `
        <div style="text-align:center;padding:40px">
          <i class="fa-solid fa-crown" style="color:rgba(212,168,83,0.3);font-size:40px;margin-bottom:12px"></i>
          <p style="color:rgba(255,255,255,0.4);font-size:13px">Belum ada ELITE Partner</p>
        </div>`;
      return;
    }
    const rows = list.map(p => `
      <div style="background:#131F38;border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:14px;margin-bottom:10px">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">
          <div style="flex:1">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
              <span style="font-size:14px;font-weight:700;color:#fff">${escapeHtml(p.Agen_Nama)}</span>
              ${eliteStatusBadge(p.Status)}
            </div>
            <p style="font-size:11px;color:rgba(255,255,255,0.4);margin:0 0 8px">${escapeHtml(p.Nama_Kantor || '—')}</p>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:11px;color:rgba(255,255,255,0.5)">
              <span><i class="fa-solid fa-calendar-check" style="margin-right:4px;color:#4ade80"></i>${p.Tanggal_Mulai || '—'}</span>
              <span><i class="fa-solid fa-calendar-xmark" style="margin-right:4px;color:#f87171"></i>${p.Tanggal_Berakhir || '—'}</span>
              <span><i class="fa-solid fa-hourglass-half" style="margin-right:4px;color:#D4A853"></i>${eliteSisaHariLabel(p.sisaHari)}</span>
              <span><i class="fa-solid fa-chart-line" style="margin-right:4px;color:#60a5fa"></i>${fmtRp(p.totalTrxEfektif)}</span>
            </div>
            ${p.Target_Kuartal_Nilai ? `<p style="font-size:10px;color:rgba(255,255,255,0.35);margin:6px 0 0">Target 80%: ${fmtRp(p.target80)}</p>` : ''}
          </div>
          <div style="display:flex;flex-direction:column;gap:6px">
            <button onclick="openGrantEliteModal('${escapeHtml(p.Agent_ID)}','${escapeHtml(p.Agen_Nama)}','${escapeHtml(p.Nama_Kantor || '')}')"
              style="padding:6px 10px;border-radius:8px;background:rgba(212,168,83,0.12);border:1px solid rgba(212,168,83,0.3);color:#D4A853;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap">
              <i class="fa-solid fa-pen"></i>
            </button>
            ${p.Status === 'Aktif' ? `
            <button onclick="openTerminateEliteModal('${escapeHtml(p.ID)}','${escapeHtml(p.Agen_Nama)}')"
              style="padding:6px 10px;border-radius:8px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.25);color:#f87171;font-size:11px;cursor:pointer;white-space:nowrap">
              <i class="fa-solid fa-ban"></i>
            </button>` : ''}
          </div>
        </div>
      </div>`).join('');

    if (partnersDiv) partnersDiv.innerHTML = `
      <div style="display:flex;justify-content:flex-end;margin-bottom:14px">
        <button onclick="openEliteGrantSearch()" style="padding:8px 16px;border-radius:10px;background:rgba(212,168,83,0.12);border:1px solid rgba(212,168,83,0.3);color:#D4A853;font-size:12px;font-weight:600;cursor:pointer">
          <i class="fa-solid fa-plus" style="margin-right:6px"></i>Grant ELITE ke Agen
        </button>
      </div>
      ${rows}`;
  } catch(e) {
    if (partnersDiv) partnersDiv.innerHTML = '<p style="color:#f87171;padding:16px">Gagal memuat: ' + e.message + '</p>';
  }
}

// ── Page: Form E-1 Review (tab di dalam page-elite-partner) ──

let _fe1ActiveTab = 'partners';

function elitePartnerTabSwitch(tab) {
  _fe1ActiveTab = tab;
  const tabs = ['partners', 'form-e1'];
  tabs.forEach(t => {
    const btn = document.getElementById(`ep-tab-${t}`);
    if (btn) {
      btn.style.background    = t === tab ? 'rgba(212,168,83,0.15)' : 'transparent';
      btn.style.borderColor   = t === tab ? 'rgba(212,168,83,0.4)'  : 'rgba(255,255,255,0.08)';
      btn.style.color         = t === tab ? '#D4A853'               : 'rgba(255,255,255,0.4)';
    }
  });
  const partnersDiv = document.getElementById('ep-tab-content-partners');
  const formsDiv    = document.getElementById('ep-tab-content-form-e1');
  if (partnersDiv) partnersDiv.style.display = tab === 'partners' ? 'block' : 'none';
  if (formsDiv)    formsDiv.style.display    = tab === 'form-e1'  ? 'block' : 'none';
  if (tab === 'form-e1') loadFormE1Reviews();
}

async function loadFormE1Reviews() {
  const container = document.getElementById('ep-tab-content-form-e1');
  if (!container) return;
  container.innerHTML = '<div style="text-align:center;padding:32px"><i class="fa-solid fa-spinner fa-spin" style="color:#D4A853;font-size:22px"></i></div>';
  try {
    const res = await API.get('/form-e1');
    const list = (res.data || []).slice().reverse();

    if (!list.length) {
      container.innerHTML = '<p style="text-align:center;color:rgba(255,255,255,0.3);padding:32px;font-size:13px">Belum ada submission Form E-1</p>';
      return;
    }

    const statusColor = { Pending:'#f59e0b', Diproses:'#60a5fa', Disetujui:'#4ade80', Ditolak:'#f87171' };
    const rows = list.map(f => `
      <div style="background:#131F38;border:1px solid rgba(255,255,255,0.07);border-radius:10px;padding:12px;margin-bottom:8px;cursor:pointer" onclick="openFormE1Review('${escapeHtml(f.ID)}')">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
          <div style="flex:1;min-width:0">
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px">
              <span style="font-size:13px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(f.Nama_Lengkap || '—')}</span>
              <span style="font-size:10px;font-weight:600;color:${statusColor[f.Status] || '#aaa'};background:rgba(255,255,255,0.05);padding:1px 7px;border-radius:6px;flex-shrink:0">${f.Status || 'Pending'}</span>
            </div>
            <div style="font-size:11px;color:rgba(255,255,255,0.4)">
              ${escapeHtml(f.Kode_Agent || '—')} &nbsp;·&nbsp; ${escapeHtml(f.No_WA || '—')} &nbsp;·&nbsp; ${(f.Tanggal_Submit || '').slice(0,10)}
            </div>
          </div>
          <i class="fa-solid fa-chevron-right" style="color:rgba(255,255,255,0.2);font-size:11px;flex-shrink:0"></i>
        </div>
      </div>`).join('');

    container.innerHTML = rows;

    // Update badge count di tab button
    const tabBtn = document.getElementById('ep-tab-form-e1');
    const pending = list.filter(f => f.Status === 'Pending').length;
    if (tabBtn && pending > 0) {
      const badge = tabBtn.querySelector('.fe1-badge');
      if (badge) badge.textContent = pending;
    }
  } catch(e) {
    container.innerHTML = `<p style="color:#f87171;padding:16px;font-size:13px">Gagal memuat: ${e.message}</p>`;
  }
}

let _fe1ReviewCache = {};

async function openFormE1Review(id) {
  try {
    const res = await API.get('/form-e1');
    const list = res.data || [];
    const item = list.find(f => f.ID === id);
    if (!item) { showToast('Data tidak ditemukan', 'error'); return; }
    _fe1ReviewCache[id] = item;

    document.getElementById('fe1r-id').value = id;
    document.getElementById('fe1r-status').value  = item.Status || 'Pending';
    document.getElementById('fe1r-catatan').value = item.Catatan_Admin || '';

    const ya  = s => `<span style="color:#4ade80;font-weight:600">${s}</span>`;
    const tdk = s => `<span style="color:#f87171;font-weight:600">${s}</span>`;
    const kv  = (label, val) => `<span style="color:rgba(255,255,255,0.4)">${label}:</span> <span style="color:#fff">${escapeHtml(val || '—')}</span>`;

    document.getElementById('fe1r-info').innerHTML = `
      ${kv('Nama', item.Nama_Lengkap)}<br>
      ${kv('Kode Agen', item.Kode_Agent)}<br>
      ${kv('No WA', item.No_WA)}<br>
      ${kv('Email', item.Email)}<br>
      ${kv('Team Leader / BM', item.Team_Leader_BM)}<br>
      ${kv('Project Manager', item.Project_Manager_PM)}<br>
      ${kv('Tgl Bergabung', item.Tanggal_Bergabung)}<br>
      ${kv('Tgl Pengajuan', item.Tanggal_Pengajuan)}`;

    const kriteriaCheck = (val, label) => {
      const ok = val === 'Ya';
      return `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.05);font-size:12px">
        <i class="fa-solid fa-${ok ? 'check-circle' : 'circle-xmark'}" style="color:${ok ? '#4ade80' : '#f87171'};font-size:14px"></i>
        <span style="color:rgba(255,255,255,0.7);flex:1">${label}</span>
        ${ok ? ya('Ya') : tdk('Tidak')}
      </div>`;
    };

    document.getElementById('fe1r-kriteria').innerHTML = `
      <p style="font-size:11px;font-weight:600;color:rgba(255,255,255,0.35);text-transform:uppercase;letter-spacing:0.05em;margin-bottom:8px">Prasyarat</p>
      ${kriteriaCheck(item.Kriteria_1_MBT,     'Selesai MBT D1 & D2')}
      ${kriteriaCheck(item.Kriteria_2_Closing, 'Min 1x closing')}
      ${kriteriaCheck(item.Kriteria_3_SP,      'Bebas sanksi / SP')}
      ${kriteriaCheck(item.Kriteria_4_Biaya,   'Sanggup biaya promosi mandiri')}`;

    openModal('modal-form-e1-review');
  } catch(e) { showToast('Gagal: ' + e.message, 'error'); }
}

async function saveFormE1Review() {
  const id      = document.getElementById('fe1r-id').value;
  const status  = document.getElementById('fe1r-status').value;
  const catatan = document.getElementById('fe1r-catatan').value.trim();
  if (!id) return;
  try {
    await API.put(`/form-e1/${id}`, { status, catatan });
    showToast('Status berhasil diperbarui', 'success');
    closeModal('modal-form-e1-review');
    loadFormE1Reviews();
  } catch(e) { showToast('Gagal: ' + e.message, 'error'); }
}

async function openEliteGrantSearch() {
  const agentName = prompt('Masukkan nama atau ID agen:');
  if (!agentName) return;
  try {
    const res = await API.get('/agents');
    const agents = (res.data || []).filter(a => a.Status === 'Aktif' &&
      (a.Nama.toLowerCase().includes(agentName.toLowerCase()) || a.ID === agentName));
    if (!agents.length) { showToast('Agen tidak ditemukan', 'error'); return; }
    if (agents.length === 1) {
      openGrantEliteModal(agents[0].ID, agents[0].Nama, agents[0].Nama_Kantor || '');
    } else {
      const names = agents.map((a,i) => `${i+1}. ${a.Nama} (${a.Nama_Kantor || '—'})`).join('\n');
      const idx = parseInt(prompt(`Pilih agen (nomor):\n${names}`)) - 1;
      if (idx >= 0 && idx < agents.length) {
        openGrantEliteModal(agents[idx].ID, agents[idx].Nama, agents[idx].Nama_Kantor || '');
      }
    }
  } catch(e) { showToast('Gagal: ' + e.message, 'error'); }
}

let _eliteCurrentAgentId = null;
let _eliteCurrentAgentNama = null;
let _eliteCurrentKantor = null;

async function openGrantEliteModal(agentId, agenNama, namaKantor) {
  _eliteCurrentAgentId = agentId;
  _eliteCurrentAgentNama = agenNama;
  _eliteCurrentKantor = namaKantor;

  const label = document.getElementById('elite-checklist-agent-label');
  const hiddenId = document.getElementById('elite-checklist-agent-id');
  if (label) label.textContent = `Agen: ${agenNama} — ${namaKantor || '—'}`;
  if (hiddenId) hiddenId.value = agentId;

  const resetFields = () => {
    ['ec-form-e1-verified','ec-eqt-verified','ec-kontrak-verified','ec-target-verified'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.checked = false;
    });
    ['ec-form-e1-catatan','ec-eqt-nilai','ec-target-nilai'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
  };
  resetFields();

  try {
    const res = await API.get(`/elite/agent/${agentId}`);
    const p = res.data;
    if (p) {
      const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = val === 'TRUE'; };
      setChk('ec-form-e1-verified', p.Form_E1_Verified);
      setChk('ec-eqt-verified', p.EQT_Verified);
      setChk('ec-kontrak-verified', p.Kontrak_Verified);
      setChk('ec-target-verified', p.Target_Kuartal_Verified);
      const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
      setVal('ec-form-e1-catatan', p.Form_E1_Catatan);
      setVal('ec-eqt-nilai', p.EQT_Nilai);
      setVal('ec-target-nilai', p.Target_Kuartal_Nilai);
    }
  } catch(e) { console.warn('[ELITE] load draft:', e.message); }

  updateEliteChecklistUI();
  openModal('modal-elite-checklist');
}

function updateEliteChecklistUI() {
  const ids = ['ec-form-e1-verified','ec-eqt-verified','ec-kontrak-verified','ec-target-verified'];
  const allChecked = ids.every(id => document.getElementById(id)?.checked);
  const btn = document.getElementById('btn-activate-elite');
  if (btn) btn.style.display = allChecked ? 'block' : 'none';
}

async function saveEliteChecklist() {
  const agentId = document.getElementById('elite-checklist-agent-id')?.value;
  if (!agentId) { showToast('Agent ID tidak ditemukan', 'error'); return; }
  const payload = {
    agentId,
    agenNama: _eliteCurrentAgentNama || '',
    namaKantor: _eliteCurrentKantor || '',
    formE1Verified: document.getElementById('ec-form-e1-verified')?.checked ? 'TRUE' : 'FALSE',
    formE1Catatan:  document.getElementById('ec-form-e1-catatan')?.value || '',
    eqtNilai:       document.getElementById('ec-eqt-nilai')?.value || '',
    eqtVerified:    document.getElementById('ec-eqt-verified')?.checked ? 'TRUE' : 'FALSE',
    kontrakVerified: document.getElementById('ec-kontrak-verified')?.checked ? 'TRUE' : 'FALSE',
    targetKuartalNilai: document.getElementById('ec-target-nilai')?.value || '',
    targetKuartalVerified: document.getElementById('ec-target-verified')?.checked ? 'TRUE' : 'FALSE',
  };
  try {
    await API.post('/elite/grant', payload);
    showToast('Checklist disimpan', 'success');
    closeModal('modal-elite-checklist');
    if (typeof loadElitePartnerPage === 'function') loadElitePartnerPage();
  } catch(e) { showToast('Gagal: ' + e.message, 'error'); }
}

async function activateElite(agentId) {
  if (!agentId) return;
  if (!confirm('Aktifkan ELITE Partner untuk agen ini?\n\nSplit komisi akan berubah menjadi 70:30 dan berlaku selama 365 hari.')) return;
  try {
    await API.post(`/elite/activate/${agentId}`, {});
    showToast('ELITE Partner berhasil diaktifkan!', 'success');
    closeModal('modal-elite-checklist');
    if (typeof loadElitePartnerPage === 'function') loadElitePartnerPage();
  } catch(e) { showToast('Gagal: ' + e.message, 'error'); }
}

function openTerminateEliteModal(programId, agenNama) {
  const idEl = document.getElementById('elite-terminate-program-id');
  const lbl  = document.getElementById('elite-terminate-agent-label');
  const reason = document.getElementById('elite-terminate-reason');
  if (idEl) idEl.value = programId;
  if (lbl) lbl.textContent = `Agen: ${agenNama}`;
  if (reason) reason.value = '';
  openModal('modal-elite-terminate');
}

async function confirmTerminateElite() {
  const programId = document.getElementById('elite-terminate-program-id')?.value;
  const reason    = document.getElementById('elite-terminate-reason')?.value?.trim();
  if (!programId) return;
  if (!reason) { showToast('Alasan wajib diisi', 'error'); return; }
  try {
    await API.put(`/elite/terminate/${programId}`, { reason });
    showToast('Program ELITE dihentikan', 'success');
    closeModal('modal-elite-terminate');
    if (typeof loadElitePartnerPage === 'function') loadElitePartnerPage();
  } catch(e) { showToast('Gagal: ' + e.message, 'error'); }
}

// ── Page: ELITE Transaksi ────────────────────────────────

async function loadEliteTrxPage() {
  const el = document.getElementById('page-elite-trx');
  if (!el) return;
  const contentEl = document.getElementById('elite-trx-content');
  if (contentEl) contentEl.innerHTML = '<div style="text-align:center;padding:40px"><i class="fa-solid fa-spinner fa-spin" style="color:#D4A853;font-size:24px"></i></div>';
  try {
    const agentId = STATE.user?.id;
    const res = await API.get(`/elite-transactions/${agentId}`);
    const list = res.data || [];
    const monthly = res.monthlySummary || [];

    const monthlyHtml = monthly.length ? `
      <div style="margin-bottom:16px">
        <p style="font-size:12px;font-weight:600;color:rgba(255,255,255,0.5);margin-bottom:8px;text-transform:uppercase;letter-spacing:0.05em">Rekap Bulanan</p>
        <div style="display:flex;gap:8px;overflow-x:auto;padding-bottom:6px">
          ${monthly.map(m => `
            <div style="flex-shrink:0;min-width:130px;background:#131F38;border:1px solid rgba(212,168,83,0.2);border-radius:10px;padding:10px 12px">
              <p style="font-size:10px;color:rgba(255,255,255,0.4);margin-bottom:4px">${m.bulan}</p>
              <p style="font-size:13px;font-weight:700;color:#D4A853;margin:0">${fmtRp(m.totalEfektif)}</p>
              <p style="font-size:10px;color:rgba(255,255,255,0.35);margin:2px 0 0">${m.count} transaksi</p>
            </div>`).join('')}
        </div>
      </div>` : '';

    const trxRows = list.length ? list.map(t => `
      <div style="background:#131F38;border:1px solid rgba(255,255,255,0.07);border-radius:10px;padding:12px;margin-bottom:8px">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">
          <div style="flex:1">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
              <span style="font-size:11px;font-weight:700;color:#D4A853;background:rgba(212,168,83,0.12);padding:2px 8px;border-radius:6px">${escapeHtml(t.ID)}</span>
              <span style="font-size:10px;color:rgba(255,255,255,0.4)">${t.Tanggal}</span>
            </div>
            <p style="font-size:13px;font-weight:600;color:#fff;margin:0 0 4px">${escapeHtml(t.Alamat_Transaksi || '—')}</p>
            <div style="display:flex;gap:10px;font-size:11px;color:rgba(255,255,255,0.5)">
              <span>${t.Tipe || 'Jual'}</span>
              ${t.Co_Broke === 'TRUE' ? '<span style="color:#fb923c">Co-Broke</span>' : ''}
              <span>${fmtRp(t.Nilai_Transaksi)}</span>
              <span style="color:#4ade80">Efektif: ${fmtRp(t.Nilai_Efektif)}</span>
            </div>
          </div>
          <div style="display:flex;gap:6px">
            <button onclick="openEliteTrxModal('${escapeHtml(t.ID)}')"
              style="width:30px;height:30px;border-radius:8px;background:rgba(96,165,250,0.1);border:1px solid rgba(96,165,250,0.2);color:#60a5fa;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button onclick="deleteEliteTrx('${escapeHtml(t.ID)}')"
              style="width:30px;height:30px;border-radius:8px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.2);color:#f87171;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </div>
      </div>`).join('') : '<p style="color:rgba(255,255,255,0.3);text-align:center;padding:24px;font-size:13px">Belum ada transaksi</p>';

    if (contentEl) contentEl.innerHTML = monthlyHtml + trxRows;
  } catch(e) {
    if (contentEl) contentEl.innerHTML = '<p style="color:#f87171;padding:16px">Gagal memuat: ' + e.message + '</p>';
  }
}

let _eliteTrxEditId = null;

function openEliteTrxModal(trxId) {
  _eliteTrxEditId = trxId;
  const title = document.getElementById('elite-trx-modal-title');
  if (title) title.innerHTML = trxId
    ? '<i class="fa-solid fa-pen" style="color:#D4A853;margin-right:8px"></i>Edit Transaksi'
    : '<i class="fa-solid fa-plus" style="color:#D4A853;margin-right:8px"></i>Tambah Transaksi';

  const today = new Date().toISOString().slice(0,10);
  if (!trxId) {
    const tgl = document.getElementById('et-tanggal');
    if (tgl) tgl.value = today;
    const alamat = document.getElementById('et-alamat');
    if (alamat) alamat.value = '';
    const tipe = document.getElementById('et-tipe');
    if (tipe) tipe.value = 'Jual';
    const nilaiTrx = document.getElementById('et-nilai-trx');
    if (nilaiTrx) nilaiTrx.value = '';
    const komisi = document.getElementById('et-komisi-persen');
    if (komisi) komisi.value = '';
    const cobroke = document.getElementById('et-cobroke');
    if (cobroke) cobroke.checked = false;
    openModal('modal-elite-trx');
    return;
  }
  API.get(`/elite-transactions/${STATE.user.id}`).then(res => {
    const trx = (res.data || []).find(t => t.ID === trxId);
    if (!trx) { showToast('Transaksi tidak ditemukan', 'error'); return; }
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
    set('et-tanggal', trx.Tanggal);
    set('et-alamat', trx.Alamat_Transaksi);
    set('et-tipe', trx.Tipe);
    set('et-nilai-trx', trx.Nilai_Transaksi);
    set('et-komisi-persen', trx.Komisi_Persen);
    const cobroke = document.getElementById('et-cobroke');
    if (cobroke) cobroke.checked = trx.Co_Broke === 'TRUE';
    openModal('modal-elite-trx');
  }).catch(e => showToast('Gagal: ' + e.message, 'error'));
}

async function saveEliteTrx() {
  const tanggal = document.getElementById('et-tanggal')?.value;
  const alamat  = document.getElementById('et-alamat')?.value?.trim();
  const nilaiTrx = document.getElementById('et-nilai-trx')?.value;
  if (!tanggal || !alamat || !nilaiTrx) { showToast('Tanggal, alamat, dan nilai transaksi wajib diisi', 'error'); return; }

  const payload = {
    tanggal,
    alamatTransaksi: alamat,
    tipe:        document.getElementById('et-tipe')?.value || 'Jual',
    nilaiTransaksi: nilaiTrx,
    komisiPersen: document.getElementById('et-komisi-persen')?.value || '0',
    coBroke: document.getElementById('et-cobroke')?.checked || false,
  };

  try {
    if (_eliteTrxEditId) {
      await API.put(`/elite-transactions/${_eliteTrxEditId}`, payload);
      showToast('Transaksi diperbarui', 'success');
    } else {
      await API.post('/elite-transactions', payload);
      showToast('Transaksi berhasil ditambahkan', 'success');
    }
    closeModal('modal-elite-trx');
    await loadEliteTrxPage();
  } catch(e) { showToast('Gagal: ' + e.message, 'error'); }
}

async function deleteEliteTrx(id) {
  if (!confirm('Hapus transaksi ini?')) return;
  try {
    await API.delete(`/elite-transactions/${id}`);
    showToast('Transaksi dihapus', 'success');
    await loadEliteTrxPage();
  } catch(e) { showToast('Gagal: ' + e.message, 'error'); }
}

// ─────────────────────────────────────────────────────────
// CAMERAX — Live Camera + Camera Roll (Option A)
// ─────────────────────────────────────────────────────────
let _camStream      = null;
let _camFacing      = 'environment'; // 'environment' = belakang, 'user' = depan
let _camFlashOn     = false;
let _camCaptureBlob = null;          // blob hasil capture, menunggu disimpan
let _rollFilter     = 'all';
let _rollPickerSlot = 1;             // slot yang sedang dipilih (1/2/3)
let _rollPickerTarget = 'apl';       // 'apl' = Tambah Foto Listing, 'lp' = form + Listing Baru
// URL dari roll yang dipilih untuk tiap slot foto listing
let _aplRollUrls    = { 1: null, 2: null, 3: null };

// ── Buka modal camera ─────────────────────────────────────
async function openCameraModal() {
  const modal = document.getElementById('modal-camera');
  if (!modal) return;
  modal.style.display = 'flex';
  _camCaptureBlob = null;
  _resetCameraUI();
  await _startCameraStream();
}

function closeCameraModal() {
  _stopCameraStream();
  const modal = document.getElementById('modal-camera');
  if (modal) modal.style.display = 'none';
  _camCaptureBlob = null;
}

// ── Start / stop stream ───────────────────────────────────
async function _startCameraStream() {
  _stopCameraStream();
  const video = document.getElementById('cam-video');
  const noSupport = document.getElementById('cam-no-support');
  if (!navigator.mediaDevices?.getUserMedia) {
    if (noSupport) noSupport.style.display = 'flex';
    return;
  }
  try {
    _camStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: _camFacing, width: { ideal: 1920 }, height: { ideal: 1440 } },
      audio: false,
    });
    if (video) {
      video.srcObject = _camStream;
      await video.play();
    }
    if (noSupport) noSupport.style.display = 'none';
    _updateFlashBtn();
  } catch (e) {
    console.warn('[CameraX]', e.message);
    if (noSupport) { noSupport.style.display = 'flex'; }
  }
}

function _stopCameraStream() {
  if (_camStream) {
    _camStream.getTracks().forEach(t => t.stop());
    _camStream = null;
  }
  _camFlashOn = false;
}

// ── Flip kamera ───────────────────────────────────────────
async function flipCamera() {
  _camFacing = _camFacing === 'environment' ? 'user' : 'environment';
  await _startCameraStream();
}

// ── Flash / torch ─────────────────────────────────────────
async function toggleCameraFlash() {
  const track = _camStream?.getVideoTracks?.()?.[0];
  if (!track) return;
  const caps = track.getCapabilities?.() || {};
  if (!caps.torch) { showToast('Flash tidak tersedia di perangkat ini', 'error'); return; }
  _camFlashOn = !_camFlashOn;
  try {
    await track.applyConstraints({ advanced: [{ torch: _camFlashOn }] });
    _updateFlashBtn();
  } catch (e) { showToast('Gagal toggle flash', 'error'); }
}

function _updateFlashBtn() {
  const icon = document.getElementById('cam-flash-icon');
  if (!icon) return;
  const track = _camStream?.getVideoTracks?.()?.[0];
  const hasTorch = track?.getCapabilities?.()?.torch;
  const btn = document.getElementById('cam-flash-btn');
  if (btn) btn.style.opacity = hasTorch ? '1' : '0.3';
  icon.className = 'fa-solid fa-bolt'; // fa-bolt-slash hanya ada di FA Pro — status on/off lewat warna
  icon.style.color = _camFlashOn ? '#FACC15' : 'rgba(255,255,255,0.5)';
}

// ── Capture foto dari video ────────────────────────────────
function captureFromCamera() {
  const video = document.getElementById('cam-video');
  if (!video || !video.videoWidth) { showToast('Kamera belum siap', 'error'); return; }
  const canvas = document.createElement('canvas');
  canvas.width  = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  // Mirror jika kamera depan
  if (_camFacing === 'user') {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, 0, 0);
  canvas.toBlob(blob => {
    _camCaptureBlob = blob;
    const url = URL.createObjectURL(blob);
    const img = document.getElementById('cam-preview-img');
    if (img) img.src = url;
    _showCameraPreview();
  }, 'image/jpeg', 0.92);
}

function retakePhoto() {
  _camCaptureBlob = null;
  _resetCameraUI();
}

function _showCameraPreview() {
  document.getElementById('cam-preview-overlay').style.display = 'block';
  document.getElementById('cam-controls-live').style.display    = 'none';
  document.getElementById('cam-controls-preview').style.display = 'flex';
  setEl('cam-save-status', '');
}

function _resetCameraUI() {
  const overlay = document.getElementById('cam-preview-overlay');
  if (overlay) overlay.style.display = 'none';
  document.getElementById('cam-controls-live').style.display    = 'flex';
  document.getElementById('cam-controls-preview').style.display = 'none';
  const lbl = document.getElementById('cam-label');
  if (lbl && !lbl.value) lbl.value = '';
}

// ── Simpan ke Camera Roll (upload Cloudinary + POST API) ──
async function saveToCameraRoll() {
  if (!_camCaptureBlob) { showToast('Belum ada foto', 'error'); return; }
  const btn    = document.getElementById('cam-save-btn');
  const status = document.getElementById('cam-save-status');
  const label  = document.getElementById('cam-label')?.value?.trim() || '';

  if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan…'; }
  if (status) status.textContent = 'Mengupload ke Cloudinary…';

  try {
    // 1. Compress + upload ke Cloudinary folder camera_roll
    const fileName = `cam_${Date.now()}.jpg`;
    const file = new File([_camCaptureBlob], fileName, { type: 'image/jpeg' });
    const agentId = STATE.user?.id || 'agent';
    const fotoUrl = await uploadToCloudinary(file, `camera_roll/${agentId}`);

    if (status) status.textContent = 'Menyimpan metadata…';

    // 2. Simpan metadata ke CAMERA_ROLL sheet via API
    const res = await API.post('/camera-roll', {
      foto_url:      fotoUrl,
      cloudinary_id: '',
      sesi_label:    label,
    });

    if (status) status.textContent = '✓ Tersimpan di Camera Roll!';

    // Update badge jumlah
    _refreshRollCount();

    setTimeout(() => {
      showToast('Foto disimpan ke Camera Roll', 'success');
      // Reset ke mode live camera untuk foto berikutnya
      retakePhoto();
      if (label) { const lbl = document.getElementById('cam-label'); if (lbl) lbl.value = ''; }
    }, 900);
  } catch (e) {
    if (status) status.textContent = '';
    showToast('Gagal simpan: ' + e.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-floppy-disk" style="margin-right:6px"></i>Simpan ke Roll'; }
  }
}

// ── Hitung total foto di roll (untuk badge) ───────────────
async function _refreshRollCount() {
  try {
    const res = await API.get('/camera-roll');
    const count = res?.data?.length || 0;
    const badge = document.getElementById('cam-roll-count');
    if (badge) {
      if (count > 0) { badge.textContent = count; badge.style.display = 'flex'; }
      else badge.style.display = 'none';
    }
  } catch (_) {}
}

// ── Buka Camera Roll viewer ───────────────────────────────
async function openCameraRoll() {
  openModal('modal-camera-roll');
  await loadCameraRoll();
}

let _rollAllPhotos = [];

async function loadCameraRoll() {
  const grid = document.getElementById('roll-grid');
  if (!grid) return;
  grid.innerHTML = `<div class="skeleton" style="aspect-ratio:1;border-radius:10px"></div>`.repeat(6);
  try {
    const res = await API.get('/camera-roll');
    _rollAllPhotos = res?.data || [];
    _renderRollGrid(_rollAllPhotos);
  } catch (e) {
    grid.innerHTML = `<p style="grid-column:1/-1;color:rgba(255,255,255,0.3);font-size:12px;text-align:center;padding:20px">Gagal memuat roll</p>`;
  }
}

function setRollFilter(filter, btn) {
  _rollFilter = filter;
  document.querySelectorAll('#roll-filter-bar .chip').forEach(b => b.classList.remove('on'));
  btn.classList.add('on');
  let photos = _rollAllPhotos;
  if (filter === 'unassigned') photos = photos.filter(p => !p.Listing_ID);
  if (filter === 'assigned')   photos = photos.filter(p =>  p.Listing_ID);
  _renderRollGrid(photos);
}

function _renderRollGrid(photos) {
  const grid = document.getElementById('roll-grid');
  if (!grid) return;
  if (!photos.length) {
    grid.innerHTML = `<p style="grid-column:1/-1;color:rgba(255,255,255,0.3);font-size:12px;text-align:center;padding:24px">Belum ada foto di Camera Roll</p>`;
    return;
  }
  grid.innerHTML = photos.map(p => {
    const tgl = p.Tanggal ? new Date(p.Tanggal).toLocaleDateString('id-ID',{day:'numeric',month:'short'}) : '';
    const badge = p.Listing_ID
      ? `<div style="position:absolute;bottom:4px;left:4px;right:4px;background:rgba(34,197,94,0.85);border-radius:5px;padding:2px 4px;font-size:8px;font-weight:600;color:#000;text-align:center;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">✓ ${p.Listing_Judul || 'Assigned'}</div>`
      : `<div style="position:absolute;bottom:4px;left:4px;right:4px;background:rgba(0,0,0,0.6);border-radius:5px;padding:2px 4px;font-size:8px;color:rgba(255,255,255,0.7);text-align:center">${tgl}</div>`;
    return `
      <div style="position:relative;border-radius:10px;overflow:hidden;aspect-ratio:1;background:#131F38;cursor:pointer" onclick="openRollPhotoAction('${p.ID}','${p.Foto_URL}','${(p.Listing_ID||'')}','${encodeURIComponent(p.Sesi_Label||'')}')">
        <img src="${p.Foto_URL}" alt="" style="width:100%;height:100%;object-fit:cover" loading="lazy"/>
        ${badge}
      </div>`;
  }).join('');
}

// ── Aksi pada foto roll (assign / delete) ─────────────────
function openRollPhotoAction(id, url, listingId, labelEnc) {
  const label = decodeURIComponent(labelEnc);
  const assigned = listingId ? `<p style="font-size:11px;color:#4ade80;margin-bottom:8px">✓ Sudah di-assign ke listing</p>` : '';
  const options = listingId ? '' : `<button onclick="closeModal('__rollaction');_rollAssignListing('${id}')" style="width:100%;padding:12px;border-radius:12px;background:rgba(43,123,255,0.12);border:1px solid rgba(43,123,255,0.25);color:#60a5fa;font-size:13px;font-weight:600;cursor:pointer;margin-bottom:8px"><i class="fa-solid fa-link" style="margin-right:6px"></i>Assign ke Listing</button>`;

  // Pakai toast confirm inline — buat mini modal sementara
  if (document.getElementById('__rollaction')) document.getElementById('__rollaction').remove();
  const el = document.createElement('div');
  el.id = '__rollaction';
  el.style.cssText = 'position:fixed;inset:0;z-index:70;background:rgba(0,0,0,0.7);display:flex;align-items:flex-end';
  el.innerHTML = `
    <div style="background:#0D1526;border-radius:24px 24px 0 0;width:100%;padding:20px 16px 32px">
      <div style="width:36px;height:4px;background:rgba(255,255,255,0.12);border-radius:2px;margin:0 auto 16px"></div>
      <img src="${url}" style="width:100%;height:160px;object-fit:cover;border-radius:12px;margin-bottom:12px"/>
      ${label ? `<p style="font-size:11px;color:rgba(255,255,255,0.45);margin-bottom:8px"><i class="fa-solid fa-location-dot" style="margin-right:4px"></i>${label}</p>` : ''}
      ${assigned}${options}
      <button onclick="this.closest('#__rollaction').remove();_deleteRollPhoto('${id}')" style="width:100%;padding:12px;border-radius:12px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.25);color:#f87171;font-size:13px;font-weight:600;cursor:pointer;margin-bottom:8px"><i class="fa-solid fa-trash" style="margin-right:6px"></i>Hapus Foto</button>
      <button onclick="this.closest('#__rollaction').remove()" style="width:100%;padding:12px;border-radius:12px;background:rgba(255,255,255,0.06);border:none;color:rgba(255,255,255,0.6);font-size:13px;cursor:pointer">Tutup</button>
    </div>`;
  el.addEventListener('click', e => { if (e.target === el) el.remove(); });
  document.body.appendChild(el);
}

// helper untuk closeModal dari inline action
function closeModal(id) {
  const el = id === '__rollaction' ? document.getElementById('__rollaction') : document.getElementById(id);
  if (!el) return;
  if (id === '__rollaction') { el.remove(); return; }
  el.classList.remove('open');
}

async function _rollAssignListing(rollId) {
  // Buka listing picker — filter aktif saja
  try {
    const res = await API.get('/listings');
    const listings = (res?.data || []).filter(l => l.Status_Listing === 'Aktif');
    if (!listings.length) { showToast('Tidak ada listing aktif', 'error'); return; }

    const el = document.createElement('div');
    el.id = '__assignpicker';
    el.style.cssText = 'position:fixed;inset:0;z-index:75;background:rgba(0,0,0,0.75);display:flex;align-items:flex-end';
    el.innerHTML = `
      <div style="background:#0D1526;border-radius:24px 24px 0 0;width:100%;padding:20px 16px;max-height:70vh;display:flex;flex-direction:column">
        <div style="width:36px;height:4px;background:rgba(255,255,255,0.12);border-radius:2px;margin:0 auto 14px"></div>
        <p style="font-size:13px;color:rgba(255,255,255,0.6);margin-bottom:12px">Pilih listing untuk foto ini:</p>
        <div style="overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:8px">
          ${listings.map(l => `
            <button onclick="_doAssignToListing('${rollId}','${l.ID}','${encodeURIComponent(l.Judul||l.Kode_Listing||l.ID)}')" style="text-align:left;padding:12px;border-radius:12px;background:#131F38;border:1px solid rgba(255,255,255,0.07);cursor:pointer;color:#fff;font-size:12px">
              <span style="color:#D4A853;font-size:10px;display:block;margin-bottom:2px">${l.Kode_Listing||''}</span>
              ${l.Judul || l.Alamat || l.ID}
            </button>`).join('')}
        </div>
        <button onclick="this.closest('#__assignpicker').remove()" style="margin-top:12px;width:100%;padding:12px;border-radius:12px;background:rgba(255,255,255,0.06);border:none;color:rgba(255,255,255,0.5);font-size:13px;cursor:pointer">Batal</button>
      </div>`;
    el.addEventListener('click', e => { if (e.target === el) el.remove(); });
    document.body.appendChild(el);
  } catch (e) { showToast('Gagal load listings', 'error'); }
}

async function _doAssignToListing(rollId, listingId, titleEnc) {
  document.getElementById('__assignpicker')?.remove();
  try {
    const title = decodeURIComponent(titleEnc);
    await API.patch(`/camera-roll/${rollId}`, { listing_id: listingId, listing_judul: title });
    showToast('Foto berhasil di-assign ke listing', 'success');
    await loadCameraRoll();
  } catch (e) { showToast('Gagal assign: ' + e.message, 'error'); }
}

async function _deleteRollPhoto(rollId) {
  if (!confirm('Hapus foto dari Camera Roll?')) return;
  try {
    await API.delete(`/camera-roll/${rollId}`);
    showToast('Foto dihapus', 'success');
    await loadCameraRoll();
    _refreshRollCount();
  } catch (e) { showToast('Gagal hapus: ' + e.message, 'error'); }
}

// ── Roll Picker untuk slot foto listing ───────────────────
async function openRollPicker(slot, target = 'apl') {
  _rollPickerTarget = target;
  const labels = { 1: 'Foto Utama', 2: 'Foto 2', 3: 'Foto 3' };
  if (target === 'lp') {
    // Form + Listing Baru: isi slot kosong pertama
    const emptyIdx = _listingPhotos.findIndex(p => !p);
    if (emptyIdx === -1) { showToast('Slot foto sudah penuh (maks. 3). Hapus salah satu dulu.', 'error'); return; }
    slot = emptyIdx + 1;
  }
  _rollPickerSlot = slot;
  setEl('roll-picker-slot-label', labels[slot] || 'Foto');

  openModal('modal-roll-picker');

  const grid  = document.getElementById('roll-picker-grid');
  const empty = document.getElementById('roll-picker-empty');
  if (grid)  grid.innerHTML = `<div class="skeleton" style="aspect-ratio:1;border-radius:10px"></div>`.repeat(6);
  if (empty) empty.style.display = 'none';

  try {
    const res    = await API.get('/camera-roll?unassigned=true');
    const photos = res?.data || [];
    if (!photos.length) {
      if (grid)  grid.innerHTML = '';
      if (empty) empty.style.display = 'block';
      return;
    }
    if (grid) grid.innerHTML = photos.map(p => `
      <div style="position:relative;border-radius:10px;overflow:hidden;aspect-ratio:1;background:#131F38;cursor:pointer;border:2px solid transparent" onclick="pickRollPhoto('${p.ID}','${p.Foto_URL}',this)">
        <img src="${p.Foto_URL}" alt="" style="width:100%;height:100%;object-fit:cover" loading="lazy"/>
        <div style="position:absolute;bottom:3px;left:3px;right:3px;background:rgba(0,0,0,0.6);border-radius:4px;padding:2px 4px;font-size:8px;color:rgba(255,255,255,0.65);text-align:center;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${p.Sesi_Label||p.Tanggal||''}</div>
      </div>`).join('');
  } catch (e) {
    if (grid) grid.innerHTML = `<p style="grid-column:1/-1;color:rgba(255,255,255,0.3);font-size:12px;text-align:center;padding:20px">Gagal memuat roll</p>`;
  }
}

function pickRollPhoto(rollId, url, el) {
  // Highlight pilihan
  document.querySelectorAll('#roll-picker-grid > div').forEach(d => d.style.borderColor = 'transparent');
  el.style.borderColor = '#fb923c';

  if (_rollPickerTarget === 'lp') {
    // Form + Listing Baru — foto sudah di Cloudinary, pakai URL langsung (tanpa upload ulang)
    _listingPhotos[_rollPickerSlot - 1] = { _file: null, _preview: url, existingUrl: url, _rollId: rollId };
    renderListingPhotoSlots();
    setTimeout(() => closeModal('modal-roll-picker'), 300);
    return;
  }

  // Simpan URL ke state
  _aplRollUrls[_rollPickerSlot] = url;

  // Update preview di modal-add-photo-listing
  const prevId = `apl-prev${_rollPickerSlot}`;
  const prevEl = document.getElementById(prevId);
  if (prevEl) {
    prevEl.innerHTML = `<img src="${url}" style="width:100%;height:100%;object-fit:cover"/>`;
  }
  // Kosongkan input file agar tidak bentrok saat save
  const fileInput = document.getElementById(`apl-foto${_rollPickerSlot}`);
  if (fileInput) fileInput.value = '';

  // Tutup picker setelah 300ms
  setTimeout(() => closeModal('modal-roll-picker'), 300);
}

// ─────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────
// SHARED: Listing Picker (Compass + Ukur)
// ─────────────────────────────────────────────────────────

async function _loadPickerListings(listElId, clickFnName) {
  const el = document.getElementById(listElId);
  if (!el) return;
  el.innerHTML = '<div style="text-align:center;color:rgba(255,255,255,0.3);font-size:12px;padding:14px">Memuat...</div>';
  try {
    const data = await API.get('/listings');
    const rows = (data.data || data.listings || []).filter(l => l.Status_Listing === 'Aktif');
    if (!rows.length) {
      el.innerHTML = '<div style="text-align:center;color:rgba(255,255,255,0.3);font-size:12px;padding:14px">Tidak ada listing aktif</div>';
      return;
    }
    el.innerHTML = rows.map(l => {
      const judul = (l.Judul || l.Kode_Listing || l.ID).replace(/'/g, '&#39;');
      const kode  = (l.Kode_Listing || '').replace(/'/g, '&#39;');
      return `<div onclick="${clickFnName}('${l.ID}','${judul}','${kode}')"
        data-listing-id="${l.ID}"
        style="padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.08);cursor:pointer;margin-bottom:6px;transition:all 0.15s">
        <div style="font-size:12px;font-weight:600;color:#fff;margin-bottom:2px">${l.Judul || l.Kode_Listing || l.ID}</div>
        <div style="font-size:10px;color:rgba(255,255,255,0.35)">${l.Kode_Listing || ''} · ${l.Kota || ''}</div>
      </div>`;
    }).join('');
  } catch(e) {
    el.innerHTML = `<div style="color:#ef4444;font-size:12px;padding:10px">${e.message}</div>`;
  }
}

function _filterPickerListings(listElId, q) {
  q = (q || '').toLowerCase();
  document.querySelectorAll(`#${listElId} > div[data-listing-id]`).forEach(el => {
    el.style.display = el.textContent.toLowerCase().includes(q) ? '' : 'none';
  });
}

function _highlightPickerItem(listElId, selectedId) {
  document.querySelectorAll(`#${listElId} > div[data-listing-id]`).forEach(el => {
    const sel = el.dataset.listingId === selectedId;
    el.style.borderColor = sel ? '#D4A853' : 'rgba(255,255,255,0.08)';
    el.style.background  = sel ? 'rgba(212,168,83,0.08)' : '';
  });
}

// ─────────────────────────────────────────────────────────
// KOMPAS PROPERTI (My Menu → Compass)
// ─────────────────────────────────────────────────────────

let _compassActive  = false;
let _compassLat     = null;
let _compassLng     = null;
let _compassTarget  = null; // { id, judul, kode }
let _compassMode    = 'listing'; // 'listing' | 'aset'

function openCompassModal() {
  openModal('modal-compass');
  _compassActive = true;
  _compassLat    = null;
  _compassLng    = null;
  _compassTarget = null;
  _compassMode   = 'listing';
  const savBtn = document.getElementById('compass-save-btn');
  if (savBtn) { savBtn.disabled = true; savBtn.style.opacity = '0.5'; savBtn.innerHTML = '<i class="fa-solid fa-floppy-disk" style="margin-right:6px"></i>Simpan ke Listing'; }
  const si = document.getElementById('compass-selected-info');
  if (si) si.style.display = 'none';
  document.getElementById('compass-mode-listing')?.classList.add('on');
  document.getElementById('compass-mode-aset')?.classList.remove('on');
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(pos => {
      _compassLat = pos.coords.latitude;
      _compassLng = pos.coords.longitude;
      setEl('compass-lat', _compassLat.toFixed(6));
      setEl('compass-lng', _compassLng.toFixed(6));
      _updateCompassSaveBtn();
    }, () => {});
  }
  _loadPickerListings('compass-picker-list', 'compassSelectTarget');
}

function closeCompassModal() {
  _compassActive = false;
  closeModal('modal-compass');
  if (window._compassHandler) {
    window.removeEventListener('deviceorientationabsolute', window._compassHandler);
    window.removeEventListener('deviceorientation', window._compassHandler);
    delete window._compassHandler;
  }
}

function setCompassMode(mode) {
  _compassMode   = mode;
  _compassTarget = null;
  document.getElementById('compass-mode-listing')?.classList.toggle('on', mode === 'listing');
  document.getElementById('compass-mode-aset')?.classList.toggle('on', mode === 'aset');
  const si = document.getElementById('compass-selected-info');
  if (si) si.style.display = 'none';
  const search = document.getElementById('compass-picker-search');
  if (search) search.value = '';
  const savBtn = document.getElementById('compass-save-btn');
  if (savBtn) { savBtn.innerHTML = `<i class="fa-solid fa-floppy-disk" style="margin-right:6px"></i>Simpan ke ${mode === 'listing' ? 'Listing' : 'Aset'}`; }
  _updateCompassSaveBtn();
  if (mode === 'listing') {
    _loadPickerListings('compass-picker-list', 'compassSelectTarget');
  } else {
    _loadPickerAssets('compass-picker-list', 'compassSelectTarget');
  }
}

async function _loadPickerAssets(listElId, clickFnName) {
  const el = document.getElementById(listElId);
  if (!el) return;
  el.innerHTML = '<div style="text-align:center;color:rgba(255,255,255,0.3);font-size:12px;padding:14px">Memuat...</div>';
  try {
    const data = await API.get('/assets');
    const rows = (data.data || data.assets || []);
    if (!rows.length) { el.innerHTML = '<div style="text-align:center;color:rgba(255,255,255,0.3);font-size:12px;padding:14px">Tidak ada aset</div>'; return; }
    el.innerHTML = rows.map(a => {
      const nama = (a.Nama_Asset || a.Kode_Asset || a.ID).replace(/'/g, '&#39;');
      const kode = (a.Kode_Asset || '').replace(/'/g, '&#39;');
      return `<div onclick="${clickFnName}('${a.ID}','${nama}','${kode}')"
        data-listing-id="${a.ID}"
        style="padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.08);cursor:pointer;margin-bottom:6px;transition:all 0.15s">
        <div style="font-size:12px;font-weight:600;color:#fff;margin-bottom:2px">${a.Nama_Asset || a.Kode_Asset || a.ID}</div>
        <div style="font-size:10px;color:rgba(255,255,255,0.35)">${a.Kode_Asset || ''} · ${a.Kota || ''}</div>
      </div>`;
    }).join('');
  } catch(e) {
    el.innerHTML = `<div style="color:#ef4444;font-size:12px;padding:10px">${e.message}</div>`;
  }
}

function compassSelectTarget(id, judul, kode) {
  _compassTarget = { id, judul, kode };
  _highlightPickerItem('compass-picker-list', id);
  setEl('compass-selected-name', judul || kode || id);
  document.getElementById('compass-selected-info').style.display = 'block';
  _updateCompassSaveBtn();
}

function _updateCompassSaveBtn() {
  const btn = document.getElementById('compass-save-btn');
  if (!btn) return;
  const ready = _compassLat !== null && _compassTarget !== null;
  btn.disabled      = !ready;
  btn.style.opacity = ready ? '1' : '0.5';
}

async function requestCompassPermission() {
  const DIRS = ['U (N)','TL','T (E)','TG','S','BD','B (W)','BL'];
  const handler = (e) => {
    if (!_compassActive) return;
    let heading = e.webkitCompassHeading != null
      ? e.webkitCompassHeading
      : (360 - (e.alpha ?? 0)) % 360;
    heading = ((heading % 360) + 360) % 360;
    const rose = document.getElementById('compass-rose');
    if (rose) rose.style.transform = `rotate(${-heading}deg)`;
    setEl('compass-heading', Math.round(heading) + '°');
    setEl('compass-direction', DIRS[Math.round(heading / 45) % 8]);
  };
  if (typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'function') {
    try {
      const perm = await DeviceOrientationEvent.requestPermission();
      if (perm !== 'granted') { showToast('Izin sensor ditolak', 'error'); return; }
    } catch(e) { showToast('Gagal minta izin sensor', 'error'); return; }
  }
  window._compassHandler = handler;
  const hasAbsolute = 'ondeviceorientationabsolute' in window;
  window.addEventListener(hasAbsolute ? 'deviceorientationabsolute' : 'deviceorientation', handler);
  const btn = document.getElementById('compass-activate-btn');
  if (btn) btn.style.display = 'none';
}

async function saveCompassCoords() {
  if (!_compassTarget?.id || _compassLat === null) { showToast('GPS atau target belum siap', 'error'); return; }
  const btn = document.getElementById('compass-save-btn');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>'; }
  try {
    const mapsUrl = `https://maps.google.com/?q=${_compassLat},${_compassLng}`;
    if (_compassMode === 'listing') {
      await API.patch(`/listings/${_compassTarget.id}`, {
        Koordinat_Lat: String(_compassLat),
        Koordinat_Lng: String(_compassLng),
        Maps_URL: mapsUrl,
      });
    } else {
      await API.put(`/assets/${_compassTarget.id}`, { Gmaps_Link: mapsUrl });
    }
    showToast(`Koordinat disimpan ke "${_compassTarget.judul}"`, 'success');
    closeCompassModal();
  } catch(e) {
    showToast('Gagal: ' + e.message, 'error');
    if (btn) {
      btn.disabled = false; btn.style.opacity = '1';
      btn.innerHTML = `<i class="fa-solid fa-floppy-disk" style="margin-right:6px"></i>Simpan ke ${_compassMode === 'listing' ? 'Listing' : 'Aset'}`;
    }
  }
}

// ─────────────────────────────────────────────────────────
// KALKULATOR APPRAISAL (My Menu → Appraisal)
// ─────────────────────────────────────────────────────────

function openAppraisalModal() {
  openModal('modal-appraisal');
  const inputs = ['mapr-nama-pemilik','mapr-alamat','mapr-luas-tanah','mapr-harga-tanah',
    'mapr-luas-bangunan','mapr-harga-bangunan','mapr-harga-pasar','mapr-tahun'];
  inputs.forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  const feeEl = document.getElementById('mapr-fee'); if (feeEl) feeEl.value = '2.5';
  const resEl = document.getElementById('mapr-result');
  if (resEl) { resEl.style.display = 'none'; resEl.innerHTML = ''; }
  setMaprLokasiScore(3);
  updateMaprFormVisibility();
}

function updateMaprFormVisibility() {
  const tipe = (document.getElementById('mapr-tipe')?.value || '').toLowerCase();
  const isApartemen = tipe === 'apartemen';
  const isTanah = tipe === 'tanah';
  document.getElementById('mapr-section-tanah').style.display   = !isApartemen ? 'block' : 'none';
  document.getElementById('mapr-section-bangunan').style.display = !isTanah     ? 'block' : 'none';
  document.getElementById('mapr-section-pasar').style.display    = isApartemen  ? 'block' : 'none';
}

function setMaprLokasiScore(score) {
  const hiddenEl = document.getElementById('mapr-lokasi');
  if (hiddenEl) hiddenEl.value = score;
  for (let i = 1; i <= 5; i++) {
    const btn = document.getElementById('mapr-lokasi-btn-' + i);
    if (!btn) continue;
    if (i === score) { btn.style.background='#D4A853'; btn.style.color='#0D1526'; btn.style.border='none'; }
    else { btn.style.background='#131F38'; btn.style.color='rgba(255,255,255,0.55)'; btn.style.border='1px solid rgba(255,255,255,0.12)'; }
  }
}

function hitungAppraisalModal() {
  const tipe       = (document.getElementById('mapr-tipe')?.value || '').toLowerCase();
  const transaksi  = (document.getElementById('mapr-transaksi')?.value || 'jual').toLowerCase();
  const luasTanah   = parseFloat(document.getElementById('mapr-luas-tanah')?.value)    || 0;
  const luasBangunan= parseFloat(document.getElementById('mapr-luas-bangunan')?.value)  || 0;
  const hargaTanah  = parseFloat(document.getElementById('mapr-harga-tanah')?.value)    || 0;
  const hargaBangunan=parseFloat(document.getElementById('mapr-harga-bangunan')?.value) || 0;
  const hargaPasarM2= parseFloat(document.getElementById('mapr-harga-pasar')?.value)    || 0;
  const lokasiScore = parseInt(document.getElementById('mapr-lokasi')?.value)           || 3;
  const feeAgen     = parseFloat(document.getElementById('mapr-fee')?.value)            || 0;
  const tahunBangun = document.getElementById('mapr-tahun')?.value || '';
  const namaPemilik = (document.getElementById('mapr-nama-pemilik')?.value || '').trim();
  const alamat      = (document.getElementById('mapr-alamat')?.value || '').trim();

  const koefMap = {1:1.0, 2:1.1, 3:1.2, 4:1.35, 5:1.5};
  const koef = koefMap[lokasiScore] || 1.2;

  let hargaWajarDasar = 0;
  if (tipe === 'tanah') hargaWajarDasar = luasTanah * hargaTanah;
  else if (tipe === 'apartemen') hargaWajarDasar = luasBangunan * (hargaPasarM2 > 0 ? hargaPasarM2 : hargaBangunan);
  else hargaWajarDasar = (luasTanah * hargaTanah) + (luasBangunan * hargaBangunan);

  if (hargaWajarDasar <= 0) { showToast('Isi data luas dan harga properti terlebih dahulu', 'error'); return; }

  const fmtRp = n => 'Rp ' + Math.round(n).toLocaleString('id-ID');
  const usiaB = tahunBangun ? (new Date().getFullYear() - Number(tahunBangun)) : null;
  const hargaWajarMax = (tipe === 'apartemen') ? hargaWajarDasar : Math.round(hargaWajarDasar * koef);

  const infoBlock = (namaPemilik || alamat) ? `
    <div style="background:#131F38;border-radius:14px;padding:12px 16px;margin-bottom:12px;border:1px solid rgba(212,168,83,0.2)">
      <p style="font-size:10px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:8px">Data Properti</p>
      ${namaPemilik ? `<div style="display:flex;align-items:center;gap:8px;margin-bottom:${alamat?'6px':'0'}"><i class="fa-solid fa-user" style="color:#D4A853;font-size:11px;width:14px"></i><span style="font-size:13px;font-weight:600;color:#fff">${namaPemilik}</span></div>` : ''}
      ${alamat ? `<div style="display:flex;align-items:flex-start;gap:8px"><i class="fa-solid fa-location-dot" style="color:rgba(212,168,83,0.6);font-size:11px;width:14px;margin-top:2px"></i><span style="font-size:12px;color:rgba(255,255,255,0.55);line-height:1.4">${alamat}</span></div>` : ''}
    </div>` : '';

  let html = '';
  if (transaksi === 'jual') {
    const biayaAgen = Math.round((feeAgen/100) * hargaWajarMax);
    const biayaPph  = Math.round(0.025 * hargaWajarMax);
    const biayaLain = Math.round(0.01  * hargaWajarMax);
    const totalBiaya = biayaAgen + biayaPph + biayaLain;
    const estimasiJual = Math.round(hargaWajarMax + totalBiaya);
    const nettPenjual  = Math.round(hargaWajarMax - totalBiaya);
    html = `
      <div style="background:linear-gradient(135deg,#1C2D52,#131F38);border-radius:18px;padding:20px;border:1px solid rgba(212,168,83,0.2);margin-bottom:12px">
        <p style="font-size:11px;color:rgba(255,255,255,0.45);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px">Estimasi Harga Jual</p>
        <p style="font-size:28px;font-weight:700;color:#D4A853;margin-bottom:8px">${fmtRp(estimasiJual)}</p>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          <span style="font-size:11px;color:rgba(255,255,255,0.4);background:rgba(255,255,255,0.07);padding:3px 10px;border-radius:20px">📍 Lokasi ${lokasiScore}/5 (×${koef})</span>
          ${usiaB!==null?`<span style="font-size:11px;color:rgba(255,255,255,0.4);background:rgba(255,255,255,0.07);padding:3px 10px;border-radius:20px">🏗️ Usia ${usiaB} tahun</span>`:''}
        </div>
      </div>
      <div class="card" style="margin-bottom:12px">
        <p style="font-size:11px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:10px">Rincian Penilaian</p>
        <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid rgba(255,255,255,0.05)"><span style="font-size:13px;color:rgba(255,255,255,0.55)">Harga Wajar Dasar</span><span style="font-weight:600;color:#fff">${fmtRp(hargaWajarDasar)}</span></div>
        <div style="display:flex;justify-content:space-between;padding:7px 0"><span style="font-size:13px;color:rgba(255,255,255,0.55)">Harga Wajar Max (×${koef})</span><span style="font-weight:600;color:#fff">${fmtRp(hargaWajarMax)}</span></div>
      </div>
      <div class="card" style="margin-bottom:12px">
        <p style="font-size:11px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:10px">Rincian Biaya</p>
        <div style="display:flex;justify-content:space-between;padding:5px 0"><span style="font-size:12px;color:rgba(255,255,255,0.5)">Fee Agen (${feeAgen}%)</span><span style="font-size:12px;font-weight:600;color:#D4A853">${fmtRp(biayaAgen)}</span></div>
        <div style="display:flex;justify-content:space-between;padding:5px 0"><span style="font-size:12px;color:rgba(255,255,255,0.5)">PPh (2.5%)</span><span style="font-size:12px;font-weight:600;color:rgba(255,255,255,0.7)">${fmtRp(biayaPph)}</span></div>
        <div style="display:flex;justify-content:space-between;padding:5px 0"><span style="font-size:12px;color:rgba(255,255,255,0.5)">Biaya Lain-lain (1%)</span><span style="font-size:12px;font-weight:600;color:rgba(255,255,255,0.7)">${fmtRp(biayaLain)}</span></div>
        <div style="display:flex;justify-content:space-between;padding-top:8px;margin-top:4px;border-top:1px solid rgba(255,255,255,0.07)"><span style="font-weight:700;color:#fff">Total Biaya</span><span style="font-weight:700;color:#f87171;font-size:15px">${fmtRp(totalBiaya)}</span></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <div style="background:rgba(74,222,128,0.08);border:1px solid rgba(74,222,128,0.2);border-radius:14px;padding:14px;text-align:center">
          <p style="font-size:11px;color:rgba(74,222,128,0.7);margin:0 0 6px">Nett Penjual</p>
          <p style="font-size:14px;font-weight:700;color:#4ade80;margin:0">${fmtRp(nettPenjual)}</p>
        </div>
        <div style="background:rgba(212,168,83,0.08);border:1px solid rgba(212,168,83,0.2);border-radius:14px;padding:14px;text-align:center">
          <p style="font-size:11px;color:rgba(212,168,83,0.7);margin:0 0 6px">Estimasi Jual</p>
          <p style="font-size:14px;font-weight:700;color:#D4A853;margin:0">${fmtRp(estimasiJual)}</p>
        </div>
      </div>`;
    window._aprLastResult = { tipe, transaksi, namaPemilik, alamat,
      sertifikat: document.getElementById('mapr-sertifikat')?.value || '',
      luasTanah, luasBangunan, hargaTanah, hargaBangunan, hargaPasarM2,
      lokasiScore, koef, feeAgen, usiaB, hargaWajarDasar, hargaWajarMax,
      biayaAgen, biayaPph, biayaLain, totalBiaya,
      estimasi: estimasiJual, nett: nettPenjual,
      tanggal: new Date().toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'}), fmtRp };
  } else {
    const sewaPctMap = {rumah:0.03, ruko:0.035, apartemen:0.07, gudang:0.05, tanah:0.02};
    const sewaPct = sewaPctMap[tipe] || 0.03;
    const nilaiSewa  = Math.round(hargaWajarMax * sewaPct);
    const biayaAgen  = Math.round((feeAgen/100) * nilaiSewa);
    const biayaPph   = Math.round(0.10 * nilaiSewa);
    const totalBiaya = biayaAgen + biayaPph;
    const estimasiSewa = Math.round(nilaiSewa + totalBiaya);
    const nettPenjual  = Math.round(nilaiSewa - totalBiaya);
    html = `
      <div style="background:linear-gradient(135deg,#1C2D52,#131F38);border-radius:18px;padding:20px;border:1px solid rgba(212,168,83,0.2);margin-bottom:12px">
        <p style="font-size:11px;color:rgba(255,255,255,0.45);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px">Estimasi Harga Sewa / Tahun</p>
        <p style="font-size:28px;font-weight:700;color:#D4A853;margin-bottom:8px">${fmtRp(estimasiSewa)}</p>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          <span style="font-size:11px;color:rgba(255,255,255,0.4);background:rgba(255,255,255,0.07);padding:3px 10px;border-radius:20px">📍 Lokasi ${lokasiScore}/5 (×${koef})</span>
          <span style="font-size:11px;color:rgba(255,255,255,0.4);background:rgba(255,255,255,0.07);padding:3px 10px;border-radius:20px">📊 Yield ${(sewaPct*100)}%/thn</span>
        </div>
      </div>
      <div class="card" style="margin-bottom:12px">
        <p style="font-size:11px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:10px">Rincian Penilaian</p>
        <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid rgba(255,255,255,0.05)"><span style="font-size:13px;color:rgba(255,255,255,0.55)">Harga Wajar Dasar</span><span style="font-weight:600;color:#fff">${fmtRp(hargaWajarDasar)}</span></div>
        <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid rgba(255,255,255,0.05)"><span style="font-size:13px;color:rgba(255,255,255,0.55)">Harga Wajar Max (×${koef})</span><span style="font-weight:600;color:#fff">${fmtRp(hargaWajarMax)}</span></div>
        <div style="display:flex;justify-content:space-between;padding:7px 0"><span style="font-size:13px;color:rgba(255,255,255,0.55)">Nilai Sewa (${(sewaPct*100)}%/thn)</span><span style="font-weight:600;color:#fff">${fmtRp(nilaiSewa)}</span></div>
      </div>
      <div class="card" style="margin-bottom:12px">
        <p style="font-size:11px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:10px">Rincian Biaya</p>
        <div style="display:flex;justify-content:space-between;padding:5px 0"><span style="font-size:12px;color:rgba(255,255,255,0.5)">Fee Agen (${feeAgen}%)</span><span style="font-size:12px;font-weight:600;color:#D4A853">${fmtRp(biayaAgen)}</span></div>
        <div style="display:flex;justify-content:space-between;padding:5px 0"><span style="font-size:12px;color:rgba(255,255,255,0.5)">PPh (10% dari nilai sewa)</span><span style="font-size:12px;font-weight:600;color:rgba(255,255,255,0.7)">${fmtRp(biayaPph)}</span></div>
        <div style="display:flex;justify-content:space-between;padding-top:8px;margin-top:4px;border-top:1px solid rgba(255,255,255,0.07)"><span style="font-weight:700;color:#fff">Total Biaya</span><span style="font-weight:700;color:#f87171;font-size:15px">${fmtRp(totalBiaya)}</span></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <div style="background:rgba(74,222,128,0.08);border:1px solid rgba(74,222,128,0.2);border-radius:14px;padding:14px;text-align:center">
          <p style="font-size:11px;color:rgba(74,222,128,0.7);margin:0 0 6px">Nett Pemilik</p>
          <p style="font-size:14px;font-weight:700;color:#4ade80;margin:0">${fmtRp(nettPenjual)}</p>
        </div>
        <div style="background:rgba(212,168,83,0.08);border:1px solid rgba(212,168,83,0.2);border-radius:14px;padding:14px;text-align:center">
          <p style="font-size:11px;color:rgba(212,168,83,0.7);margin:0 0 6px">Estimasi Sewa/Thn</p>
          <p style="font-size:14px;font-weight:700;color:#D4A853;margin:0">${fmtRp(estimasiSewa)}</p>
        </div>
      </div>`;
    window._aprLastResult = { tipe, transaksi, namaPemilik, alamat,
      sertifikat: document.getElementById('mapr-sertifikat')?.value || '',
      luasTanah, luasBangunan, hargaTanah, hargaBangunan, hargaPasarM2,
      lokasiScore, koef, feeAgen, usiaB, hargaWajarDasar, hargaWajarMax,
      sewaPct, nilaiSewa, biayaAgen, biayaPph, totalBiaya,
      estimasi: estimasiSewa, nett: nettPenjual,
      tanggal: new Date().toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'}), fmtRp };
  }

  const saveBar = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px">
      <button onclick="saveApraisalResult('pdf')" style="display:flex;align-items:center;justify-content:center;gap:8px;padding:13px;border-radius:12px;background:#D4A853;color:#0D1526;font-size:13px;font-weight:700;border:none;cursor:pointer">
        <i class="fa-solid fa-file-pdf"></i> Simpan PDF
      </button>
      <button onclick="saveApraisalResult('png')" style="display:flex;align-items:center;justify-content:center;gap:8px;padding:13px;border-radius:12px;background:#131F38;color:#fff;font-size:13px;font-weight:700;border:1px solid rgba(255,255,255,0.15);cursor:pointer">
        <i class="fa-solid fa-image"></i> Simpan PNG
      </button>
    </div>`;

  const resultEl = document.getElementById('mapr-result');
  resultEl.innerHTML = infoBlock + html + saveBar;
  resultEl.style.display = 'block';
  setTimeout(() => resultEl.scrollIntoView({behavior:'smooth', block:'start'}), 50);
}

// ─────────────────────────────────────────────────────────
// CAPTION SOSMED — Generate AIDA caption untuk akun kantor
// ─────────────────────────────────────────────────────────
let _scType           = 'listing';
let _scPage           = 1;
let _scSearch         = '';
let _scTotal          = 0;
const _scLimit        = 12;
let _scCaptions       = {};
let _scActivePlatform = 'ig';
let _scCurrentItem    = null;
let _scItemsData      = [];
let _scDebTimer       = null;
let _scCopied         = false;

async function loadSosmedCaptionPage() {
  _scType   = 'listing';
  _scPage   = 1;
  _scSearch = '';
  const searchEl = document.getElementById('sc-search');
  if (searchEl) searchEl.value = '';
  _scSwitchTab('listing');
}

function _scSwitchTab(type) {
  _scType = type;
  _scPage = 1;
  ['listing', 'aset', 'primary', 'news'].forEach(t => {
    const btn = document.getElementById('sc-tab-' + t);
    if (!btn) return;
    const active = t === type;
    btn.style.background  = active ? '#D4A853' : 'rgba(255,255,255,0.05)';
    btn.style.color       = active ? '#0D1B2E' : 'rgba(255,255,255,0.65)';
    btn.style.fontWeight  = active ? '700' : '400';
  });
  _scLoadItems();
}

async function _scLoadItems() {
  const listEl  = document.getElementById('sc-items-list');
  const paginEl = document.getElementById('sc-pagination');
  if (!listEl) return;

  listEl.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:rgba(255,255,255,0.4)"><i class="fa-solid fa-spinner fa-spin"></i> Memuat...</div>`;
  if (paginEl) paginEl.innerHTML = '';

  try {
    const params = new URLSearchParams({ type: _scType, search: _scSearch, page: _scPage, limit: _scLimit });
    const res = await API.get('/sosmed-caption?' + params.toString());
    if (!res.success) throw new Error(res.message || 'Gagal memuat data');

    _scItemsData = res.data || [];
    _scTotal     = res.pagination?.total || 0;

    if (!_scItemsData.length) {
      listEl.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:rgba(255,255,255,0.4)">Tidak ada konten ditemukan</div>`;
      return;
    }

    listEl.innerHTML = _scItemsData.map((item, i) => _scRenderCard(item, i)).join('');

    // Pagination
    if (paginEl && res.pagination?.total_pages > 1) {
      const { page, total_pages } = res.pagination;
      paginEl.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:center;gap:12px;margin-top:16px">
          <button onclick="_scPrevPage()" ${page <= 1 ? 'disabled style="opacity:.4;cursor:default"' : ''}
            style="background:#131F38;border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:9px 16px;color:#fff;font-size:13px;cursor:pointer">
            <i class="fa-solid fa-chevron-left"></i>
          </button>
          <span style="font-size:13px;color:rgba(255,255,255,0.6)">Hal ${page} / ${total_pages}</span>
          <button onclick="_scNextPage()" ${page >= total_pages ? 'disabled style="opacity:.4;cursor:default"' : ''}
            style="background:#131F38;border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:9px 16px;color:#fff;font-size:13px;cursor:pointer">
            <i class="fa-solid fa-chevron-right"></i>
          </button>
        </div>`;
    }

  } catch (e) {
    listEl.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:40px;color:#f87171"><i class="fa-solid fa-triangle-exclamation"></i> ${e.message}</div>`;
  }
}

function _scRenderCard(item, index) {
  const badge = { listing: '🏠', aset: '🏦', primary: '🏗️', news: '📰' }[_scType] || '🏠';
  const fotoHtml = item.foto
    ? `<img src="${item.foto}" style="width:100%;height:130px;object-fit:cover;display:block" loading="lazy" onerror="this.style.display='none'">`
    : `<div style="width:100%;height:130px;background:#131F38;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,0.15);font-size:30px">${badge}</div>`;

  return `
  <div style="background:#0D1526;border:1px solid rgba(255,255,255,0.08);border-radius:16px;overflow:hidden;cursor:pointer;transition:border-color .2s"
    onclick="_scOpenCaption(${index})"
    onmouseenter="this.style.borderColor='rgba(212,168,83,0.35)'"
    onmouseleave="this.style.borderColor='rgba(255,255,255,0.08)'">
    ${fotoHtml}
    <div style="padding:11px">
      <div style="font-size:11px;color:#D4A853;font-weight:600;margin-bottom:3px">${badge} ${item.lokasi || item.tipe || ''}</div>
      <div style="font-size:13px;color:#fff;font-weight:600;line-height:1.35;margin-bottom:4px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">${item.judul_display}</div>
      ${item.harga_format ? `<div style="font-size:12px;color:#22C55E;font-weight:700;margin-bottom:4px">${item.harga_format}</div>` : ''}
      ${item.spek_singkat ? `<div style="font-size:11px;color:rgba(255,255,255,0.35);margin-bottom:8px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${item.spek_singkat}</div>` : ''}
      <button style="width:100%;background:linear-gradient(135deg,#D4A853,#f0c678);border:none;border-radius:9px;padding:8px;color:#0D1B2E;font-size:12px;font-weight:700;cursor:pointer">
        ✨ Buat Caption AIDA
      </button>
    </div>
  </div>`;
}

function _scOpenCaption(index) {
  _scCurrentItem = _scItemsData[index];
  if (!_scCurrentItem) return;

  _scCaptions       = {};
  _scActivePlatform = 'ig';

  // Isi header modal
  const headerEl = document.getElementById('sc-modal-header');
  if (headerEl) {
    const item = _scCurrentItem;
    const fotoHtml = item.foto
      ? `<img src="${item.foto}" style="width:52px;height:52px;border-radius:10px;object-fit:cover;flex-shrink:0">`
      : `<div style="width:52px;height:52px;border-radius:10px;background:#0D1526;display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0">🏠</div>`;
    headerEl.innerHTML = `
      <div style="display:flex;gap:12px;align-items:flex-start">
        ${fotoHtml}
        <div style="flex:1;min-width:0">
          <div style="font-size:14px;color:#fff;font-weight:700;line-height:1.3;margin-bottom:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${item.judul_display}</div>
          ${item.harga_format ? `<div style="font-size:13px;color:#22C55E;font-weight:700">${item.harga_format}</div>` : ''}
          <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:2px">${item.lokasi || ''}</div>
        </div>
      </div>`;
  }

  // Show download button only if foto exists
  const dlBtn = document.getElementById('sc-download-foto-btn');
  if (dlBtn) dlBtn.style.display = _scCurrentItem.foto ? '' : 'none';

  // Reset flyer button — locked sampai user salin caption
  _scCopied = false;
  const flyerWrap = document.getElementById('sc-flyer-wrap');
  if (flyerWrap) flyerWrap.style.display = _scType === 'news' ? 'none' : '';
  const flyerBtn = document.getElementById('sc-flyer-btn');
  if (flyerBtn) {
    flyerBtn.disabled = true;
    flyerBtn.style.cssText = 'width:100%;background:rgba(212,168,83,0.05);border:1px solid rgba(212,168,83,0.15);color:rgba(212,168,83,0.35);border-radius:12px;padding:11px;font-size:12px;font-weight:700;cursor:not-allowed;opacity:0.55';
    flyerBtn.textContent = '🔒 Salin Caption dulu untuk membuka Buat Flyer';
  }

  // Reset platform tabs ke IG
  ['ig', 'fb', 'tiktok', 'threads'].forEach(p => {
    const btn = document.getElementById('sc-ptab-' + p);
    if (!btn) return;
    btn.style.background   = 'transparent';
    btn.style.color        = 'rgba(255,255,255,0.55)';
    btn.style.borderColor  = 'rgba(255,255,255,0.1)';
    btn.style.fontWeight   = '400';
  });
  const igBtn = document.getElementById('sc-ptab-ig');
  if (igBtn) {
    igBtn.style.background  = 'rgba(212,168,83,0.15)';
    igBtn.style.color       = '#D4A853';
    igBtn.style.borderColor = 'rgba(212,168,83,0.4)';
    igBtn.style.fontWeight  = '700';
  }

  // Loading state textarea
  const textarea = document.getElementById('sc-caption-output');
  if (textarea) {
    textarea.value = 'Generating caption AIDA...\nMohon tunggu sebentar ⏳';
    textarea.style.color = 'rgba(255,255,255,0.3)';
  }
  const counter = document.getElementById('sc-char-count');
  if (counter) counter.textContent = '0 karakter';

  openModal('modal-sosmed-caption');
  _scGenerateCaption();
}

async function _scGenerateCaption() {
  const item     = _scCurrentItem;
  if (!item) return;

  const textarea = document.getElementById('sc-caption-output');
  const regenBtn = document.getElementById('sc-regen-btn');

  if (regenBtn) { regenBtn.disabled = true; regenBtn.textContent = '⏳ Generating...'; }

  try {
    const res = await fetch('/api/v1/sosmed-caption/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + STATE.token },
      body: JSON.stringify({
        type: _scType,
        item_data: {
          judul:     item.judul_display,
          harga:     item.harga_format,
          lokasi:    item.lokasi,
          spek:      item.spek_singkat,
          deskripsi: item.deskripsi,
          cta_url:   item.cta_url,
          ringkasan: item.ringkasan || '',
          developer: item.developer || '',
        },
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message || 'Gagal generate');

    _scCaptions = data.data || {};
    if (textarea) textarea.style.color = '#fff';
    _scSwitchPlatform('ig');

  } catch (e) {
    if (textarea) {
      textarea.value = 'Gagal generate caption: ' + e.message + '\n\nCaption default:\n' + (item.existing_caption || '-');
      textarea.style.color = 'rgba(255,255,255,0.65)';
    }
    const counter = document.getElementById('sc-char-count');
    if (counter) counter.textContent = textarea?.value.length + ' karakter';
  } finally {
    if (regenBtn) { regenBtn.disabled = false; regenBtn.textContent = '🔄 Generate Ulang'; }
  }
}

function _scSwitchPlatform(platform) {
  _scActivePlatform = platform;

  ['ig', 'fb', 'tiktok', 'threads'].forEach(p => {
    const btn = document.getElementById('sc-ptab-' + p);
    if (!btn) return;
    const active = p === platform;
    btn.style.background  = active ? 'rgba(212,168,83,0.15)' : 'transparent';
    btn.style.color       = active ? '#D4A853' : 'rgba(255,255,255,0.55)';
    btn.style.borderColor = active ? 'rgba(212,168,83,0.4)' : 'rgba(255,255,255,0.1)';
    btn.style.fontWeight  = active ? '700' : '400';
  });

  const caption  = _scCaptions[platform] || '';
  const textarea = document.getElementById('sc-caption-output');
  const counter  = document.getElementById('sc-char-count');

  if (textarea) {
    textarea.value      = caption || 'Caption belum di-generate.';
    textarea.style.color = caption ? '#fff' : 'rgba(255,255,255,0.3)';
  }
  if (counter) counter.textContent = (caption.length || 0) + ' karakter';
}

async function _scCopyCaption() {
  const textarea = document.getElementById('sc-caption-output');
  const text = textarea?.value;
  if (!text || text === 'Caption belum di-generate.') return showToast('Belum ada caption', 'warning');
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    textarea.select();
    document.execCommand('copy');
  }
  showToast('Caption disalin!', 'success');
  _scUnlockFlyerBtn();
}


function _scPrevPage() {
  if (_scPage > 1) { _scPage--; _scLoadItems(); }
}

function _scNextPage() {
  const totalPages = Math.ceil(_scTotal / _scLimit);
  if (_scPage < totalPages) { _scPage++; _scLoadItems(); }
}

function _scOnSearch(val) {
  _scSearch = val;
  _scPage   = 1;
  clearTimeout(_scDebTimer);
  _scDebTimer = setTimeout(_scLoadItems, 400);
}

function _scUnlockFlyerBtn() {
  if (_scCopied) return;
  _scCopied = true;
  const btn = document.getElementById('sc-flyer-btn');
  if (!btn) return;
  btn.disabled = false;
  btn.style.cssText = 'width:100%;background:rgba(212,168,83,0.1);border:1px solid rgba(212,168,83,0.4);color:#D4A853;border-radius:12px;padding:11px;font-size:12px;font-weight:700;cursor:pointer;opacity:1';
  btn.textContent = '🎨 Buat Flyer';
}

function _scOpenBuatFlyer() {
  const item = _scCurrentItem;
  if (!item) return;
  if (_scType === 'news') { showToast('Buat Flyer tidak tersedia untuk News', 'info'); return; }

  const spek      = item.spek_singkat || '';
  const ltMatch   = spek.match(/LT\s*([\d.,]+)\s*m²/i);
  const lbMatch   = spek.match(/LB\s*([\d.,]+)\s*m²/i);
  const sertMatch = spek.split(/\s*·\s*/).find(s => s && !s.match(/^L[TB]/i)) || '';

  const tipeMap   = {Rumah:'🏡',Ruko:'🏪',Apartemen:'🏢',Gudang:'🏭',Tanah:'🌿',Kios:'🏬'};
  const tipeEmoji = tipeMap[item.tipe] || '🏠';
  const isAset    = _scType === 'aset';
  const isPrimary = _scType === 'primary';

  _flyerData = {
    foto_url:     item.foto || '',
    foto2_url:    '',
    status:       isAset ? 'LELANG' : 'JUAL',
    tipe:         tipeEmoji + ' ' + (item.tipe || '').toUpperCase(),
    harga:        item.harga_format || 'On Request',
    judul:        item.judul_display || '',
    lokasi:       item.lokasi || '—',
    lt:           ltMatch ? ltMatch[1] + ' m²' : '—',
    lb:           lbMatch ? lbMatch[1] + ' m²' : '—',
    kt:           (isAset || isPrimary) ? null : '—',
    km:           (isAset || isPrimary) ? null : '—',
    isAsset:      isAset,
    sertifikat:   sertMatch,
    deskripsi:    item.deskripsi || '',
    kode:         item.id || '',
    hideSpek:     isPrimary,
    noAgentInfo:  true,
  };
  _flyerKode = item.id || '';
  _flyerSize = 'post';

  closeModal('modal-sosmed-caption');
  openModal('modal-flyer');
  if (typeof _renderFlyerPreview === 'function') _renderFlyerPreview();
  if (typeof switchFlyerSize === 'function') switchFlyerSize('post');
}

async function _scDownloadFoto() {
  const item = _scCurrentItem;
  if (!item?.foto) return;
  const url = item.foto;
  const slug = (item.judul_display || 'foto').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const ext  = url.match(/\.(jpg|jpeg|png|webp)/i)?.[1] || 'jpg';
  const filename = slug.slice(0, 60) + '.' + ext;
  try {
    const res  = await fetch(url);
    const blob = await res.blob();
    const a    = document.createElement('a');
    a.href     = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(a.href); }, 1200);
  } catch {
    window.open(url, '_blank');
  }
}

// ═══════════════════════════════════════════════════════════
// CMA — Comparative Market Analysis (LSP Portofolio Dokumen 2)
// ═══════════════════════════════════════════════════════════

let _cmaListingId = null;
let _cmaLastData  = null;

function openCmaModal(listingId) {
  _cmaListingId = listingId || null;
  _cmaLastData  = null;

  const form   = document.getElementById('cma-form');
  const result = document.getElementById('cma-result');
  const label  = document.getElementById('cma-listing-label');
  const btn    = document.getElementById('cma-btn');

  if (listingId) {
    const listing = _allListings.find(l => l.ID === listingId);
    if (label) label.textContent = listing
      ? (listing.Judul || listing.Kode_Listing || '') + ' — ' + (listing.Tipe_Properti || '') + ' ' + (listing.Status_Transaksi || '')
      : listingId;
    if (form) form.style.display = 'none';
  } else {
    if (label) label.textContent = 'Input manual';
    if (form)  form.style.display = 'block';
  }

  if (result)  { result.style.display = 'none'; result.innerHTML = ''; }
  const loading = document.getElementById('cma-loading');
  if (loading) loading.style.display = 'none';
  if (btn)     { btn.style.display = 'block'; btn.disabled = false; btn.style.opacity = '1'; }

  closeModal('modal-listing-detail');
  setTimeout(() => openModal('modal-cma'), 200);
}

async function generateCma() {
  const btn     = document.getElementById('cma-btn');
  const loading = document.getElementById('cma-loading');
  const result  = document.getElementById('cma-result');
  const radius  = document.getElementById('cma-radius')?.value || '1';

  let url = '/cma?radius=' + encodeURIComponent(radius);

  if (_cmaListingId) {
    url += '&listing_id=' + encodeURIComponent(_cmaListingId);
  } else {
    const tipe   = document.getElementById('cma-tipe')?.value   || '';
    const status = document.getElementById('cma-status')?.value || '';
    const kec    = (document.getElementById('cma-kecamatan')?.value || '').trim();
    const kota   = (document.getElementById('cma-kota')?.value   || '').trim();
    const lt     = document.getElementById('cma-lt')?.value    || '';
    const lb     = document.getElementById('cma-lb')?.value    || '';
    const harga  = document.getElementById('cma-harga')?.value || '';

    if (!tipe || !status || !kec) {
      showToast('Tipe, status transaksi, dan kecamatan wajib diisi', 'error');
      return;
    }
    url += `&tipe=${encodeURIComponent(tipe)}&status_transaksi=${encodeURIComponent(status)}&kecamatan=${encodeURIComponent(kec)}`;
    if (kota)  url += '&kota='          + encodeURIComponent(kota);
    if (lt)    url += '&luas_tanah='    + lt;
    if (lb)    url += '&luas_bangunan=' + lb;
    if (harga) url += '&harga='         + harga;
  }

  if (btn)     { btn.disabled = true; btn.style.opacity = '0.6'; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Mengambil data...'; }
  if (loading) loading.style.display = 'block';
  if (result)  { result.style.display = 'none'; result.innerHTML = ''; }

  try {
    const res = await API.get(url);
    _cmaLastData = res.data;
    renderCmaResult(res.data);
  } catch (err) {
    showToast('Gagal generate CMA: ' + (err.message || 'Error'), 'error');
  } finally {
    if (loading) loading.style.display = 'none';
    if (btn)     { btn.disabled = false; btn.style.opacity = '1'; btn.innerHTML = '<i class="fa-solid fa-rotate-right" style="margin-right:8px"></i>Generate Ulang'; }
  }
}

function _cmaFmtRp(n) {
  if (!n) return '-';
  return 'Rp ' + Number(n).toLocaleString('id-ID');
}

function renderCmaResult(data) {
  const el = document.getElementById('cma-result');
  if (!el || !data) return;

  const s  = data.subyek;
  const st = data.statistik;
  const rk = data.rekomendasi;
  const jml = data.jumlah_pembanding;

  const statRow = (label, st) => {
    if (!st) return '';
    return `
      <tr>
        <td style="padding:8px 10px;font-size:12px;color:rgba(255,255,255,0.6)">${label}</td>
        <td style="padding:8px 10px;font-size:12px;font-weight:600;color:#fff;text-align:right">${st.format?.mean || '-'}</td>
        <td style="padding:8px 10px;font-size:12px;font-weight:600;color:#a78bfa;text-align:right">${st.format?.median || '-'}</td>
        <td style="padding:8px 10px;font-size:12px;color:rgba(255,255,255,0.5);text-align:right">${st.format?.min || '-'}</td>
        <td style="padding:8px 10px;font-size:12px;color:rgba(255,255,255,0.5);text-align:right">${st.format?.max || '-'}</td>
      </tr>`;
  };

  const _sumberColor = { CRM: '#a78bfa', Rumah123: '#f97316', OLX: '#22c55e', Lamudi: '#06b6d4', PinHome: '#ec4899', '99.co': '#eab308' };
  const tableRows = (data.pembanding || []).map((p, i) => {
    const sc = _sumberColor[p.sumber] || '#94a3b8';
    const sumberChip = `<span style="display:inline-block;padding:1px 5px;border-radius:4px;background:${sc}22;color:${sc};font-size:9px;font-weight:700;margin-top:2px">${escapeHtml(p.sumber)}</span>`;
    const jarakBadge = p.jarak_km !== null ? `<span style="font-size:9px;color:#60a5fa;margin-left:4px">${p.jarak_km} km</span>` : '';
    return `
    <tr style="border-bottom:1px solid rgba(255,255,255,0.05)">
      <td style="padding:8px 10px;font-size:11px;font-weight:600;color:rgba(255,255,255,0.8)">${i + 1}</td>
      <td style="padding:8px 10px;font-size:11px;color:rgba(255,255,255,0.7);max-width:140px;overflow:hidden;text-overflow:ellipsis" title="${escapeHtml(p.judul)}">
        <div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(p.judul)}</div>
        <div>${sumberChip}</div>
      </td>
      <td style="padding:8px 10px;font-size:11px;color:rgba(255,255,255,0.5)">
        <div>${escapeHtml(p.kecamatan)}${!p.sama_kecamatan ? ' <span style="color:#f97316;font-size:9px">(kota)</span>' : ''}</div>
        <div>${jarakBadge}</div>
      </td>
      <td style="padding:8px 10px;font-size:11px;text-align:right;color:rgba(255,255,255,0.5)">${p.luas_tanah || '-'}</td>
      <td style="padding:8px 10px;font-size:11px;text-align:right;color:rgba(255,255,255,0.5)">${p.luas_bangunan || '-'}</td>
      <td style="padding:8px 10px;font-size:11px;text-align:right;font-weight:600;color:#D4A853">${escapeHtml(p.harga_format || '-')}</td>
      <td style="padding:8px 10px;font-size:11px;text-align:right;color:rgba(255,255,255,0.5)">${p.hpm_tanah_format || '-'}</td>
    </tr>`;
  }).join('');

  el.innerHTML = `
    <!-- Alert jika sedikit pembanding -->
    ${jml < 2 ? `<div style="background:rgba(249,115,22,0.1);border:1px solid rgba(249,115,22,0.3);border-radius:10px;padding:12px 14px;margin-bottom:12px;font-size:12px;color:#fb923c">
      <i class="fa-solid fa-triangle-exclamation" style="margin-right:6px"></i>Hanya ditemukan <strong>${jml}</strong> pembanding. Untuk CMA LSP yang valid, minimal diperlukan 2 data pembanding.
    </div>` : ''}

    <!-- Info Subyek -->
    <div style="background:rgba(167,139,250,0.08);border:1px solid rgba(167,139,250,0.2);border-radius:12px;padding:14px;margin-bottom:12px">
      <div style="font-size:10px;color:#a78bfa;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-bottom:10px">Properti Subyek</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:12px">
        <div><span style="color:rgba(255,255,255,0.4)">Tipe:</span> <span style="font-weight:600;color:#fff">${escapeHtml(s.tipe_properti || '-')}</span></div>
        <div><span style="color:rgba(255,255,255,0.4)">Status:</span> <span style="font-weight:600;color:#fff">${escapeHtml(s.status_transaksi || '-')}</span></div>
        <div><span style="color:rgba(255,255,255,0.4)">Kecamatan:</span> <span style="font-weight:600;color:#fff">${escapeHtml(s.kecamatan || '-')}</span></div>
        <div><span style="color:rgba(255,255,255,0.4)">Kota:</span> <span style="font-weight:600;color:#fff">${escapeHtml(s.kota || '-')}</span></div>
        ${s.luas_tanah    ? `<div><span style="color:rgba(255,255,255,0.4)">LT:</span> <span style="font-weight:600;color:#fff">${s.luas_tanah} m²</span></div>` : ''}
        ${s.luas_bangunan ? `<div><span style="color:rgba(255,255,255,0.4)">LB:</span> <span style="font-weight:600;color:#fff">${s.luas_bangunan} m²</span></div>` : ''}
        ${s.harga         ? `<div><span style="color:rgba(255,255,255,0.4)">Harga:</span> <span style="font-weight:600;color:#D4A853">${s.harga_format || _cmaFmtRp(s.harga)}</span></div>` : ''}
        ${s.sertifikat    ? `<div><span style="color:rgba(255,255,255,0.4)">Sertifikat:</span> <span style="font-weight:600;color:#fff">${escapeHtml(s.sertifikat)}</span></div>` : ''}
      </div>
    </div>

    <!-- Statistik -->
    <div class="card" style="margin-bottom:12px;padding:14px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
        <div style="font-size:10px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:.06em">Statistik Harga (${jml} pembanding)</div>
        ${data.has_coords ? `<span style="font-size:10px;color:#60a5fa;background:rgba(96,165,250,0.1);border:1px solid rgba(96,165,250,0.2);border-radius:20px;padding:2px 8px"><i class="fa-solid fa-location-dot" style="margin-right:4px"></i>Radius ${data.radius_km} km</span>` : `<span style="font-size:10px;color:rgba(255,255,255,0.3)">By kecamatan</span>`}
      </div>
      <div style="overflow-x:auto">
        <table style="width:100%;border-collapse:collapse;min-width:380px">
          <thead><tr style="border-bottom:1px solid rgba(255,255,255,0.1)">
            <th style="padding:6px 10px;text-align:left;font-size:10px;color:rgba(255,255,255,0.4);font-weight:600">Indikator</th>
            <th style="padding:6px 10px;text-align:right;font-size:10px;color:rgba(255,255,255,0.4);font-weight:600">Rata-rata</th>
            <th style="padding:6px 10px;text-align:right;font-size:10px;color:#a78bfa;font-weight:600">Median ★</th>
            <th style="padding:6px 10px;text-align:right;font-size:10px;color:rgba(255,255,255,0.4);font-weight:600">Min</th>
            <th style="padding:6px 10px;text-align:right;font-size:10px;color:rgba(255,255,255,0.4);font-weight:600">Max</th>
          </tr></thead>
          <tbody>
            ${statRow('Harga Properti', st.harga)}
            ${statRow('Harga/m² Tanah', st.hpm_tanah)}
            ${statRow('Harga/m² Bgn', st.hpm_bgn)}
          </tbody>
        </table>
      </div>
    </div>

    <!-- Rekomendasi -->
    ${rk?.harga_min ? `
    <div style="background:linear-gradient(135deg,rgba(74,222,128,0.1),rgba(34,197,94,0.05));border:1px solid rgba(74,222,128,0.25);border-radius:12px;padding:16px;margin-bottom:12px">
      <div style="font-size:10px;color:#4ade80;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-bottom:10px">Rekomendasi Harga</div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
        <span style="font-size:12px;color:rgba(255,255,255,0.6)">Kisaran Harga (median ±10%)</span>
        <span style="font-size:15px;font-weight:700;color:#4ade80">${escapeHtml(rk.harga_min_format)} — ${escapeHtml(rk.harga_max_format)}</span>
      </div>
      ${rk.per_m2_min ? `
      <div style="display:flex;align-items:center;justify-content:space-between">
        <span style="font-size:12px;color:rgba(255,255,255,0.6)">Kisaran HPM × LT Subyek</span>
        <span style="font-size:14px;font-weight:600;color:#a78bfa">${escapeHtml(rk.per_m2_min_format)} — ${escapeHtml(rk.per_m2_max_format)}</span>
      </div>` : ''}
      <p style="margin:10px 0 0;font-size:10px;color:rgba(255,255,255,0.3)">${escapeHtml(rk.catatan || '')}</p>
    </div>` : ''}

    <!-- Tabel Pembanding -->
    <div class="card" style="margin-bottom:12px;padding:14px">
      <div style="font-size:10px;color:rgba(255,255,255,0.4);text-transform:uppercase;letter-spacing:.06em;margin-bottom:10px">Data Pembanding (${jml} listing)</div>
      <div style="overflow-x:auto">
        <table style="width:100%;border-collapse:collapse;min-width:520px">
          <thead><tr style="border-bottom:1px solid rgba(255,255,255,0.1)">
            <th style="padding:6px 10px;text-align:left;font-size:10px;color:rgba(255,255,255,0.4);font-weight:600">#</th>
            <th style="padding:6px 10px;text-align:left;font-size:10px;color:rgba(255,255,255,0.4);font-weight:600">Properti</th>
            <th style="padding:6px 10px;text-align:left;font-size:10px;color:rgba(255,255,255,0.4);font-weight:600">Area</th>
            <th style="padding:6px 10px;text-align:right;font-size:10px;color:rgba(255,255,255,0.4);font-weight:600">LT</th>
            <th style="padding:6px 10px;text-align:right;font-size:10px;color:rgba(255,255,255,0.4);font-weight:600">LB</th>
            <th style="padding:6px 10px;text-align:right;font-size:10px;color:rgba(255,255,255,0.4);font-weight:600">Harga</th>
            <th style="padding:6px 10px;text-align:right;font-size:10px;color:rgba(255,255,255,0.4);font-weight:600">HPM/m²</th>
          </tr></thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
    </div>

    <!-- Cari di Portal -->
    <div style="background:rgba(14,165,233,0.06);border:1px solid rgba(14,165,233,0.2);border-radius:12px;padding:14px;margin-bottom:12px">
      <div style="font-size:10px;color:#38bdf8;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-bottom:10px">
        <i class="fa-solid fa-magnifying-glass" style="margin-right:6px"></i>Cari Pembanding di Portal Properti
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">
        ${[
          { name:'Rumah123', color:'#f97316', url:`https://www.rumah123.com/jual/${encodeURIComponent((s.kota||s.kecamatan||'').toLowerCase().replace(/\s+/g,'-'))}/` },
          { name:'OLX',      color:'#22c55e', url:`https://www.olx.co.id/properti_c1725?q=${encodeURIComponent((s.kecamatan||s.kota||'')+' '+(s.tipe_properti||''))}` },
          { name:'Lamudi',   color:'#06b6d4', url:`https://www.lamudi.co.id/east-java/${encodeURIComponent((s.tipe_properti||'rumah').toLowerCase())}/buy/` },
          { name:'99.co',    color:'#eab308', url:`https://www.99.co/id/sewa-beli/${encodeURIComponent((s.tipe_properti||'properti').toLowerCase())}?search_area=${encodeURIComponent(s.kecamatan||s.kota||'')}` },
          { name:'PinHome',  color:'#ec4899', url:`https://www.pinhome.id/beli-rumah/${encodeURIComponent((s.kota||'').toLowerCase().replace(/\s+/g,'-'))}/` },
          { name:'Dot Property', color:'#a78bfa', url:`https://www.dotproperty.id/properti-dijual/${encodeURIComponent((s.kota||'').toLowerCase().replace(/\s+/g,'-'))}` },
        ].map(p => `
          <a href="${p.url}" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;gap:5px;padding:7px 4px;border-radius:8px;background:${p.color}18;border:1px solid ${p.color}33;color:${p.color};font-size:10px;font-weight:700;text-decoration:none">
            <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:9px"></i>${p.name}
          </a>`).join('')}
      </div>
      <p style="margin:8px 0 0;font-size:10px;color:rgba(255,255,255,0.3)">Tambah data portal ke CRM via tombol "Tambah Data Pasar" agar masuk ke perhitungan CMA berikutnya.</p>
    </div>

    <!-- Download PDF -->
    <button onclick="downloadCmaPdf()"
      style="width:100%;padding:12px;border-radius:10px;background:rgba(248,113,113,0.12);border:1px solid rgba(248,113,113,0.3);color:#f87171;font-size:14px;font-weight:600;cursor:pointer;margin-bottom:6px">
      <i class="fa-solid fa-file-pdf" style="margin-right:8px"></i>Download PDF CMA
    </button>
  `;

  el.style.display = 'block';
}

async function downloadCmaPdf() {
  const data = _cmaLastData;
  if (!data) return;

  const u    = STATE.user || {};
  const s    = data.subyek;
  const st   = data.statistik;
  const rk   = data.rekomendasi;
  const jml  = data.jumlah_pembanding;
  const tgl  = new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  const tblRows = (data.pembanding || []).map((p, i) => `
    <tr style="background:${i % 2 === 0 ? '#f9fafb' : '#fff'}">
      <td style="padding:8px;font-size:11px;text-align:center;border:1px solid #e5e7eb">${i + 1}</td>
      <td style="padding:8px;font-size:11px;border:1px solid #e5e7eb;max-width:180px">${p.judul}${!p.sama_kecamatan ? ' <span style="color:#f97316;font-size:9px">(kota)</span>' : ''}</td>
      <td style="padding:8px;font-size:11px;border:1px solid #e5e7eb">${p.kecamatan}${p.jarak_km !== null ? `<br><span style="color:#2563eb;font-size:9px">${p.jarak_km} km</span>` : ''}</td>
      <td style="padding:8px;font-size:11px;border:1px solid #e5e7eb;color:${p.sumber==='CRM'?'#7c3aed':'#059669'};font-weight:600">${p.sumber}</td>
      <td style="padding:8px;font-size:11px;text-align:right;border:1px solid #e5e7eb">${p.luas_tanah || '-'}</td>
      <td style="padding:8px;font-size:11px;text-align:right;border:1px solid #e5e7eb">${p.luas_bangunan || '-'}</td>
      <td style="padding:8px;font-size:11px;text-align:right;font-weight:700;border:1px solid #e5e7eb">${p.harga_format || '-'}</td>
      <td style="padding:8px;font-size:11px;text-align:right;border:1px solid #e5e7eb">${p.hpm_tanah_format || '-'}</td>
    </tr>`).join('');

  const statBox = (label, st) => {
    if (!st) return '';
    return `<tr>
      <td style="padding:7px 10px;font-size:12px;color:#374151;border:1px solid #e5e7eb">${label}</td>
      <td style="padding:7px 10px;font-size:12px;font-weight:700;text-align:right;border:1px solid #e5e7eb">${st.format?.mean || '-'}</td>
      <td style="padding:7px 10px;font-size:12px;font-weight:700;color:#7c3aed;text-align:right;border:1px solid #e5e7eb">${st.format?.median || '-'}</td>
      <td style="padding:7px 10px;font-size:12px;text-align:right;color:#6b7280;border:1px solid #e5e7eb">${st.format?.min || '-'}</td>
      <td style="padding:7px 10px;font-size:12px;text-align:right;color:#6b7280;border:1px solid #e5e7eb">${st.format?.max || '-'}</td>
    </tr>`;
  };

  const printHtml = `
  <div id="cma-print-card" style="width:700px;background:#fff;padding:24px 28px;font-family:'DM Sans',Arial,sans-serif;color:#111;box-sizing:border-box">

    <!-- Header -->
    <div style="background:#0D1526;border-radius:12px;padding:20px 24px;margin-bottom:20px;display:flex;align-items:flex-start;justify-content:space-between">
      <div>
        <p style="font-size:9px;color:#a78bfa;letter-spacing:.1em;font-weight:700;margin:0 0 4px;text-transform:uppercase">Laporan CMA — Comparative Market Analysis</p>
        <p style="font-size:20px;font-weight:700;color:#fff;margin:0 0 4px">Analisis Kondisi Pasar ${s.status_transaksi === 'Sewa' ? 'Sewa' : 'Jual Beli'}</p>
        <p style="font-size:12px;color:rgba(255,255,255,0.4);margin:0">${s.tipe_properti} · ${s.kecamatan}${s.kota ? ', ' + s.kota : ''}</p>
      </div>
      <div style="text-align:right;flex-shrink:0;margin-left:20px">
        <p style="font-size:16px;font-weight:700;color:#D4A853;margin:0">Mansion Realty</p>
        <p style="font-size:9px;color:rgba(255,255,255,0.4);margin:4px 0 0">${tgl}</p>
      </div>
    </div>

    <!-- Properti Subyek -->
    <div style="background:#eef1ff;border-left:4px solid #7c3aed;border-radius:0 8px 8px 0;padding:12px 16px;margin-bottom:16px">
      <p style="font-size:9px;color:#7c3aed;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin:0 0 8px">Properti Subyek</p>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
        <div><p style="font-size:9px;color:#6b7280;margin:0 0 2px">Tipe</p><p style="font-size:13px;font-weight:700;color:#111;margin:0">${s.tipe_properti || '-'}</p></div>
        <div><p style="font-size:9px;color:#6b7280;margin:0 0 2px">Status</p><p style="font-size:13px;font-weight:700;color:#111;margin:0">${s.status_transaksi || '-'}</p></div>
        <div><p style="font-size:9px;color:#6b7280;margin:0 0 2px">Kecamatan</p><p style="font-size:13px;font-weight:700;color:#111;margin:0">${s.kecamatan || '-'}</p></div>
        ${s.luas_tanah    ? `<div><p style="font-size:9px;color:#6b7280;margin:0 0 2px">Luas Tanah</p><p style="font-size:13px;font-weight:700;color:#111;margin:0">${s.luas_tanah} m²</p></div>` : ''}
        ${s.luas_bangunan ? `<div><p style="font-size:9px;color:#6b7280;margin:0 0 2px">Luas Bgn</p><p style="font-size:13px;font-weight:700;color:#111;margin:0">${s.luas_bangunan} m²</p></div>` : ''}
        ${s.harga         ? `<div><p style="font-size:9px;color:#6b7280;margin:0 0 2px">Harga Subyek</p><p style="font-size:13px;font-weight:700;color:#7c3aed;margin:0">${s.harga_format || _cmaFmtRp(s.harga)}</p></div>` : ''}
        ${s.sertifikat    ? `<div><p style="font-size:9px;color:#6b7280;margin:0 0 2px">Sertifikat</p><p style="font-size:13px;font-weight:700;color:#111;margin:0">${s.sertifikat}</p></div>` : ''}
      </div>
    </div>

    <!-- Statistik Pasar -->
    <p style="font-size:11px;font-weight:700;color:#374151;text-transform:uppercase;letter-spacing:.06em;margin:0 0 8px">Statistik Pasar (${jml} Pembanding)</p>
    <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
      <thead><tr style="background:#f3f4f6">
        <th style="padding:8px 10px;text-align:left;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">Indikator</th>
        <th style="padding:8px 10px;text-align:right;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">Rata-rata</th>
        <th style="padding:8px 10px;text-align:right;font-size:10px;color:#7c3aed;border:1px solid #e5e7eb">Median ★</th>
        <th style="padding:8px 10px;text-align:right;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">Min</th>
        <th style="padding:8px 10px;text-align:right;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">Max</th>
      </tr></thead>
      <tbody>
        ${statBox('Harga Properti', st.harga)}
        ${statBox('Harga/m² Tanah', st.hpm_tanah)}
        ${statBox('Harga/m² Bangunan', st.hpm_bgn)}
      </tbody>
    </table>

    <!-- Rekomendasi Harga -->
    ${rk?.harga_min ? `
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:16px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center">
      <div>
        <p style="font-size:9px;color:#166534;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin:0 0 4px">Rekomendasi Kisaran Harga (Median ±10%)</p>
        <p style="font-size:9px;color:#6b7280;margin:0">${rk.catatan || ''}</p>
      </div>
      <div style="text-align:right">
        <p style="font-size:18px;font-weight:800;color:#15803d;margin:0">${rk.harga_min_format}</p>
        <p style="font-size:14px;color:#15803d;font-weight:600;margin:4px 0 0">s/d ${rk.harga_max_format}</p>
        ${rk.per_m2_min ? `<p style="font-size:11px;color:#7c3aed;margin:6px 0 0">HPM: ${rk.per_m2_min_format} — ${rk.per_m2_max_format}</p>` : ''}
      </div>
    </div>` : ''}

    <!-- Tabel Pembanding -->
    <p style="font-size:11px;font-weight:700;color:#374151;text-transform:uppercase;letter-spacing:.06em;margin:0 0 8px">Data Pembanding</p>
    <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
      <thead><tr style="background:#f3f4f6">
        <th style="padding:7px 8px;text-align:center;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">#</th>
        <th style="padding:7px 8px;text-align:left;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">Properti</th>
        <th style="padding:7px 8px;text-align:left;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">Area</th>
        <th style="padding:7px 8px;text-align:left;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">Sumber</th>
        <th style="padding:7px 8px;text-align:right;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">LT(m²)</th>
        <th style="padding:7px 8px;text-align:right;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">LB(m²)</th>
        <th style="padding:7px 8px;text-align:right;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">Harga</th>
        <th style="padding:7px 8px;text-align:right;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">HPM/m²</th>
      </tr></thead>
      <tbody>${tblRows}</tbody>
    </table>

    <!-- Info Agen -->
    <div style="background:#faf7ee;border-left:4px solid #D4A853;border-radius:0 8px 8px 0;padding:12px 16px;margin-bottom:16px">
      <p style="font-size:9px;color:#9a7a20;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin:0 0 6px">Dibuat oleh</p>
      ${u.nama        ? `<p style="font-size:14px;font-weight:700;color:#1a1a2e;margin:0 0 2px">${u.nama}</p>` : ''}
      ${u.no_wa_biz || u.no_wa ? `<p style="font-size:12px;color:#555;margin:0 0 2px">WA: ${u.no_wa_biz || u.no_wa}</p>` : ''}
      ${u.nama_kantor  ? `<p style="font-size:12px;color:#555;margin:0 0 2px">${u.nama_kantor}</p>` : ''}
      ${u.nomer_lsp    ? `<p style="font-size:11px;color:#9a7a20;margin:0">No. LSP: ${u.nomer_lsp}</p>` : ''}
    </div>

    <!-- Footer -->
    <div style="border-top:1px solid #e5e7eb;padding-top:10px;display:flex;justify-content:space-between;align-items:center">
      <p style="font-size:9px;color:#9ca3af;margin:0">Data bersumber dari database listing internal. Harga bersifat indikatif sesuai kondisi pasar pada tanggal laporan.</p>
      <p style="font-size:10px;color:#D4A853;font-weight:700;margin:0;flex-shrink:0;margin-left:16px">Mansion Realty &copy; ${new Date().getFullYear()}</p>
    </div>
  </div>`;

  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'position:fixed;top:-9999px;left:-9999px;z-index:-1;';
  wrapper.innerHTML = printHtml;
  document.body.appendChild(wrapper);

  try {
    const canvas = await html2canvas(wrapper.firstElementChild, { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false });
    const { jsPDF } = window.jspdf;
    const pdf   = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const scale = Math.min(pageW / canvas.width, pageH / canvas.height);
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, canvas.width * scale, canvas.height * scale);
    const lokasi  = (s.kecamatan || 'CMA').replace(/\s+/g, '_');
    const _now    = new Date();
    const _dd     = String(_now.getDate()).padStart(2, '0');
    const _mm     = String(_now.getMonth() + 1).padStart(2, '0');
    const _yy     = String(_now.getFullYear()).slice(-2);
    pdf.save(`CMA_${s.tipe_properti || 'Properti'}_${lokasi}_${_dd}${_mm}${_yy}.pdf`);
    showToast('PDF CMA berhasil diunduh!', 'success');
  } catch (e) {
    showToast('Gagal membuat PDF: ' + e.message, 'error');
  } finally {
    document.body.removeChild(wrapper);
  }
}

// ═══════════════════════════════════════════════════════════
// MARKET COMPS — Data Pasar Manual dari Portal Properti
// ═══════════════════════════════════════════════════════════

function openMarketComps() {
  closeModal('modal-cma');
  setTimeout(() => {
    openModal('modal-market-comps');
    _loadMarketComps();
  }, 200);
}

async function _loadMarketComps() {
  const listEl = document.getElementById('mc-list');
  const cntEl  = document.getElementById('mc-count');
  if (!listEl) return;
  listEl.innerHTML = '<div style="text-align:center;padding:20px;font-size:12px;color:rgba(255,255,255,0.3)">Memuat…</div>';
  try {
    const res = await API.get('/market-comps');
    const data = res.data || [];
    if (cntEl) cntEl.textContent = `(${data.length})`;
    if (!data.length) {
      listEl.innerHTML = '<div style="text-align:center;padding:20px;font-size:12px;color:rgba(255,255,255,0.3)">Belum ada data. Tambahkan dari portal di atas.</div>';
      return;
    }
    const _scColor = { CRM:'#a78bfa', Rumah123:'#f97316', OLX:'#22c55e', Lamudi:'#06b6d4', PinHome:'#ec4899', '99.co':'#eab308' };
    listEl.innerHTML = data.map(d => {
      const sc = _scColor[d.sumber] || '#94a3b8';
      return `
      <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:12px;display:flex;align-items:flex-start;gap:10px">
        <span style="flex-shrink:0;padding:3px 8px;border-radius:5px;background:${sc}22;color:${sc};font-size:10px;font-weight:700;margin-top:2px">${escapeHtml(d.sumber)}</span>
        <div style="flex:1;min-width:0">
          <div style="font-size:12px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(d.judul || d.tipe_properti + ' ' + d.kecamatan)}</div>
          <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:2px">${escapeHtml(d.kecamatan)}${d.kota ? ', ' + escapeHtml(d.kota) : ''} · ${escapeHtml(d.tipe_properti)} ${escapeHtml(d.status_transaksi)}</div>
          <div style="font-size:12px;color:#D4A853;font-weight:600;margin-top:4px">${escapeHtml(d.harga_format)}</div>
          <div style="font-size:11px;color:rgba(255,255,255,0.3);margin-top:2px">${d.luas_tanah ? 'LT '+d.luas_tanah+'m²' : ''}${d.luas_bangunan ? ' · LB '+d.luas_bangunan+'m²' : ''}${d.tanggal_input ? ' · '+escapeHtml(d.tanggal_input) : ''}</div>
        </div>
        <button onclick="_deleteMC('${escapeHtml(d.id)}')" style="flex-shrink:0;width:28px;height:28px;border-radius:6px;background:rgba(248,113,113,0.1);border:1px solid rgba(248,113,113,0.2);color:#f87171;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>`;
    }).join('');
  } catch (err) {
    if (listEl) listEl.innerHTML = '<div style="text-align:center;padding:20px;font-size:12px;color:#f87171">Gagal memuat data.</div>';
  }
}

async function saveMarketComp() {
  const btn = document.getElementById('mc-save-btn');
  const harga    = document.getElementById('mc-harga')?.value?.trim();
  const kecamatan = document.getElementById('mc-kecamatan')?.value?.trim();
  const tipe     = document.getElementById('mc-tipe')?.value;
  const status   = document.getElementById('mc-status')?.value;

  if (!harga || !kecamatan || !tipe || !status) {
    showToast('Harga, kecamatan, tipe, dan status wajib diisi', 'error');
    return;
  }

  if (btn) { btn.disabled = true; btn.style.opacity = '0.6'; }
  try {
    await API.post('/market-comps', {
      sumber:           document.getElementById('mc-sumber')?.value,
      tipe_properti:    tipe,
      status_transaksi: status,
      harga:            Number(harga),
      luas_tanah:       document.getElementById('mc-lt')?.value    || null,
      luas_bangunan:    document.getElementById('mc-lb')?.value    || null,
      kamar_tidur:      document.getElementById('mc-kt')?.value    || null,
      kamar_mandi:      document.getElementById('mc-km')?.value    || null,
      kecamatan,
      kota:             document.getElementById('mc-kota')?.value?.trim()    || '',
      judul:            document.getElementById('mc-judul')?.value?.trim()   || '',
      koordinat_lat:    document.getElementById('mc-lat')?.value             || null,
      koordinat_lng:    document.getElementById('mc-lng')?.value             || null,
      url_sumber:       document.getElementById('mc-url')?.value?.trim()     || '',
      catatan:          document.getElementById('mc-catatan')?.value?.trim() || '',
    });
    showToast('Data pasar disimpan!', 'success');
    // Reset form
    ['mc-harga','mc-lt','mc-lb','mc-kt','mc-km','mc-kecamatan','mc-kota','mc-judul','mc-lat','mc-lng','mc-url','mc-catatan']
      .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    _loadMarketComps();
  } catch (err) {
    showToast('Gagal simpan: ' + (err.message || 'Error'), 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.style.opacity = '1'; }
  }
}

async function _deleteMC(id) {
  if (!confirm('Hapus data ini?')) return;
  try {
    const r = await fetch('/api/v1/market-comps/' + encodeURIComponent(id), {
      method: 'DELETE',
      headers: { 'Authorization': 'Bearer ' + STATE.token },
    });
    const json = await r.json();
    if (json.success) { showToast('Data dihapus', 'success'); _loadMarketComps(); }
    else showToast(json.message || 'Gagal hapus', 'error');
  } catch (err) {
    showToast('Gagal hapus: ' + err.message, 'error');
  }
}

// ═══════════════════════════════════════════════════════════
// PERJANJIAN JASA PEMASARAN + LEMBAR INSPEKSI (LSP Dok 1)
// ═══════════════════════════════════════════════════════════

let _perjListingId   = null;
let _perjListingData = null;

function switchPerjTab(tab) {
  document.getElementById('perj-tab-1').style.display = tab === 1 ? 'block' : 'none';
  document.getElementById('perj-tab-2').style.display = tab === 2 ? 'block' : 'none';
  const btn1 = document.getElementById('perj-tab-btn-1');
  const btn2 = document.getElementById('perj-tab-btn-2');
  if (btn1) {
    btn1.style.background = tab === 1 ? 'rgba(74,222,128,0.12)' : '#131F38';
    btn1.style.border      = tab === 1 ? '1px solid rgba(74,222,128,0.3)' : '1px solid rgba(255,255,255,0.1)';
    btn1.style.color       = tab === 1 ? '#4ade80' : 'rgba(255,255,255,0.4)';
  }
  if (btn2) {
    btn2.style.background = tab === 2 ? 'rgba(74,222,128,0.12)' : '#131F38';
    btn2.style.border      = tab === 2 ? '1px solid rgba(74,222,128,0.3)' : '1px solid rgba(255,255,255,0.1)';
    btn2.style.color       = tab === 2 ? '#4ade80' : 'rgba(255,255,255,0.4)';
  }
}

function openPerjanjianModal(listingId) {
  _perjListingId   = listingId || null;
  _perjListingData = null;

  const label = document.getElementById('perj-listing-label');
  const success = document.getElementById('perj-success');
  if (success) success.style.display = 'none';

  if (listingId) {
    const listing = _allListings.find(l => l.ID === listingId);
    _perjListingData = listing || null;
    if (label) label.textContent = listing ? (listing.Judul || listing.Kode_Listing || '') : listingId;

    // Pre-fill from listing data
    if (listing) {
      const namaEl = document.getElementById('perj-nama-pemilik');
      const hargaEl = document.getElementById('perj-harga-listing');
      if (namaEl && listing.Nama_Pemilik) namaEl.value = listing.Nama_Pemilik;
    }
  } else {
    if (label) label.textContent = 'Tanpa listing terkait';
  }

  // Set default tanggal mulai = hari ini, berakhir = 3 bulan
  const today = new Date();
  const tglMulai = today.toISOString().split('T')[0];
  const tglAkhir = new Date(today.setMonth(today.getMonth() + 3)).toISOString().split('T')[0];
  const mulaiEl = document.getElementById('perj-tgl-mulai');
  const akhirEl = document.getElementById('perj-tgl-akhir');
  if (mulaiEl && !mulaiEl.value) mulaiEl.value = tglMulai;
  if (akhirEl && !akhirEl.value) akhirEl.value = tglAkhir;

  switchPerjTab(1);
  closeModal('modal-listing-detail');
  setTimeout(() => openModal('modal-perjanjian'), 200);
}

function _getPerjData() {
  const listing = _perjListingData;
  return {
    listing_id:     _perjListingId || '',
    jenis:          document.getElementById('perj-jenis')?.value           || 'Eksklusif',
    tanggal_mulai:  document.getElementById('perj-tgl-mulai')?.value       || '',
    tanggal_berakhir: document.getElementById('perj-tgl-akhir')?.value     || '',
    komisi_persen:  document.getElementById('perj-komisi')?.value          || '',
    nama_pemilik:   document.getElementById('perj-nama-pemilik')?.value    || listing?.Nama_Pemilik || '',
    no_wa_pemilik:  document.getElementById('perj-wa-pemilik')?.value      || '',
    alamat_properti: listing ? [listing.Alamat, listing.Kecamatan, listing.Kota].filter(Boolean).join(', ') : '',
    harga_listing:   listing?.Harga || '',
    kondisi_atap:    document.getElementById('perj-kondisi-atap')?.value    || 'Tidak_Dicek',
    kondisi_dinding: document.getElementById('perj-kondisi-dinding')?.value || 'Tidak_Dicek',
    kondisi_lantai:  document.getElementById('perj-kondisi-lantai')?.value  || 'Tidak_Dicek',
    kondisi_listrik: document.getElementById('perj-kondisi-listrik')?.value || 'Tidak_Dicek',
    kondisi_air:     document.getElementById('perj-kondisi-air')?.value     || 'Tidak_Dicek',
    sertifikat_ada:  document.getElementById('perj-sertifikat')?.value      || 'FALSE',
    imb_pbg_ada:     document.getElementById('perj-imb')?.value             || 'FALSE',
    catatan_inspeksi: document.getElementById('perj-catatan-inspeksi')?.value || '',
    catatan:         document.getElementById('perj-catatan')?.value         || '',
    foto_urls: [
      document.getElementById('perj-foto-1')?.value || '',
      document.getElementById('perj-foto-2')?.value || '',
      document.getElementById('perj-foto-3')?.value || '',
      document.getElementById('perj-foto-4')?.value || '',
    ].filter(Boolean),
  };
}

// ── Generate HTML for Perjanjian PDF ─────────────────────────
function _buildPerjanjianHtml(d, agen) {
  const tgl = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const fmtTgl = (s) => s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-';
  const listing = _perjListingData;
  const tipeProperti = listing?.Tipe_Properti || 'Properti';
  const hargaFmt = listing?.Harga_Format || (d.harga_listing ? 'Rp ' + Number(d.harga_listing).toLocaleString('id-ID') : '-');

  return `
  <div id="perj-print-card" style="width:680px;background:#fff;padding:28px 32px;font-family:'DM Sans',Arial,sans-serif;color:#111;box-sizing:border-box;line-height:1.6">

    <div style="background:#0D1526;border-radius:12px;padding:20px 24px;margin-bottom:24px;display:flex;align-items:flex-start;justify-content:space-between">
      <div>
        <p style="font-size:9px;color:#4ade80;letter-spacing:.1em;font-weight:700;margin:0 0 4px;text-transform:uppercase">Dokumen LSP Broker Properti Indonesia — Dokumen 1</p>
        <p style="font-size:20px;font-weight:800;color:#fff;margin:0 0 2px">PERJANJIAN JASA PEMASARAN PROPERTI</p>
        <p style="font-size:12px;color:rgba(255,255,255,0.4);margin:0">Jenis: ${d.jenis}</p>
      </div>
      <div style="text-align:right">
        <p style="font-size:16px;font-weight:700;color:#D4A853;margin:0">Mansion Realty</p>
        <p style="font-size:9px;color:rgba(255,255,255,0.4);margin:4px 0 0">${tgl}</p>
      </div>
    </div>

    <p style="font-size:12px;color:#374151;margin:0 0 20px">Pada hari ini, ${tgl}, telah disepakati Perjanjian Jasa Pemasaran Properti antara pihak-pihak berikut:</p>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px">
      <div style="background:#fef9ee;border:1px solid #fde68a;border-radius:10px;padding:16px">
        <p style="font-size:9px;color:#92400e;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin:0 0 8px">Pihak I — Pemilik Properti</p>
        <p style="font-size:16px;font-weight:700;color:#1a1a2e;margin:0 0 4px">${d.nama_pemilik || '-'}</p>
        <p style="font-size:12px;color:#555;margin:0">${d.no_wa_pemilik ? 'WA: ' + d.no_wa_pemilik : ''}</p>
      </div>
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:16px">
        <p style="font-size:9px;color:#1e40af;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin:0 0 8px">Pihak II — Agen Pemasaran</p>
        <p style="font-size:16px;font-weight:700;color:#1a1a2e;margin:0 0 4px">${agen.nama || '-'}</p>
        <p style="font-size:12px;color:#555;margin:0 0 2px">${agen.nama_kantor || 'Mansion Realty'}</p>
        <p style="font-size:11px;color:#555;margin:0">${agen.no_wa_biz || agen.no_wa || ''}</p>
        ${agen.nomer_lsp ? `<p style="font-size:10px;color:#1e40af;margin:4px 0 0">LSP No: ${agen.nomer_lsp}</p>` : ''}
      </div>
    </div>

    <div style="background:#f9fafb;border-radius:10px;padding:16px;margin-bottom:20px">
      <p style="font-size:9px;color:#6b7280;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin:0 0 10px">Objek Perjanjian</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px">
        <div><span style="color:#9ca3af">Tipe Properti:</span> <strong>${tipeProperti}</strong></div>
        <div><span style="color:#9ca3af">Harga Listing:</span> <strong style="color:#059669">${hargaFmt}</strong></div>
        <div style="grid-column:1/-1"><span style="color:#9ca3af">Alamat:</span> <strong>${d.alamat_properti || '-'}</strong></div>
        <div><span style="color:#9ca3af">Masa Berlaku:</span> <strong>${fmtTgl(d.tanggal_mulai)} s/d ${fmtTgl(d.tanggal_berakhir)}</strong></div>
        <div><span style="color:#9ca3af">Jenis Pemasaran:</span> <strong>${d.jenis}</strong></div>
      </div>
    </div>

    <div style="margin-bottom:20px">
      <p style="font-size:14px;font-weight:700;color:#111;margin:0 0 12px;border-bottom:2px solid #e5e7eb;padding-bottom:8px">Pasal-Pasal Perjanjian</p>

      <p style="font-size:12px;font-weight:700;color:#374151;margin:0 0 4px">Pasal 1 — Lingkup Jasa</p>
      <p style="font-size:12px;color:#555;margin:0 0 12px">Pihak II selaku agen properti berjanji untuk memasarkan properti milik Pihak I secara profesional melalui berbagai media pemasaran termasuk namun tidak terbatas pada portal properti online, media sosial, dan jaringan agen.</p>

      <p style="font-size:12px;font-weight:700;color:#374151;margin:0 0 4px">Pasal 2 — Masa Berlaku</p>
      <p style="font-size:12px;color:#555;margin:0 0 12px">Perjanjian ini berlaku selama periode <strong>${fmtTgl(d.tanggal_mulai)} s/d ${fmtTgl(d.tanggal_berakhir)}</strong> dan dapat diperpanjang atas kesepakatan tertulis kedua belah pihak.${d.jenis === 'Eksklusif' ? ' Selama masa eksklusif, Pihak I tidak diperkenankan menunjuk agen lain.' : ''}</p>

      <p style="font-size:12px;font-weight:700;color:#374151;margin:0 0 4px">Pasal 3 — Komisi</p>
      <p style="font-size:12px;color:#555;margin:0 0 12px">Pihak I setuju membayar komisi sebesar <strong>${d.komisi_persen || '—'}%</strong> dari harga transaksi yang disepakati kepada Pihak II, dibayarkan pada saat penandatanganan akta atau perjanjian sewa.</p>

      <p style="font-size:12px;font-weight:700;color:#374151;margin:0 0 4px">Pasal 4 — Kewajiban Pihak I</p>
      <p style="font-size:12px;color:#555;margin:0 0 12px">Pihak I wajib memberikan informasi yang benar dan akurat mengenai properti, mengizinkan pihak II membawa calon pembeli/penyewa untuk survei, dan segera menginformasikan jika ada perubahan status properti.</p>

      <p style="font-size:12px;font-weight:700;color:#374151;margin:0 0 4px">Pasal 5 — Kewajiban Pihak II</p>
      <p style="font-size:12px;color:#555;margin:0 0 12px">Pihak II wajib memasarkan properti secara aktif dan profesional, melaporkan perkembangan pemasaran secara berkala kepada Pihak I, dan menjaga kerahasiaan informasi sensitif properti.</p>

      ${d.catatan ? `<p style="font-size:12px;font-weight:700;color:#374151;margin:0 0 4px">Pasal 6 — Ketentuan Khusus</p><p style="font-size:12px;color:#555;margin:0 0 12px">${d.catatan}</p>` : ''}
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:30px;padding-top:20px;border-top:1px solid #e5e7eb">
      <div style="text-align:center">
        <p style="font-size:11px;color:#6b7280;margin:0 0 60px">Pihak I — Pemilik</p>
        <div style="border-top:1px solid #374151;padding-top:8px">
          <p style="font-size:12px;font-weight:700;color:#111;margin:0">${d.nama_pemilik || '...........................'}</p>
        </div>
      </div>
      <div style="text-align:center">
        <p style="font-size:11px;color:#6b7280;margin:0 0 60px">Pihak II — Agen</p>
        <div style="border-top:1px solid #374151;padding-top:8px">
          <p style="font-size:12px;font-weight:700;color:#111;margin:0">${agen.nama || '...........................'}</p>
        </div>
      </div>
    </div>

    <div style="border-top:1px solid #e5e7eb;margin-top:20px;padding-top:10px;display:flex;justify-content:space-between;align-items:center">
      <p style="font-size:9px;color:#9ca3af;margin:0">Dokumen ini dibuat secara digital melalui CRM Mansion Realty. Sah secara hukum setelah ditandatangani kedua pihak.</p>
      <p style="font-size:10px;color:#D4A853;font-weight:700;margin:0">Mansion Realty &copy; ${new Date().getFullYear()}</p>
    </div>
  </div>`;
}

// ── Generate HTML for Inspeksi PDF ───────────────────────────
function _buildInspeksiHtml(d, agen) {
  const tgl = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const listing = _perjListingData;

  const kondisiColor = (k) => k === 'Baik' ? '#16a34a' : k === 'Cukup' ? '#d97706' : k === 'Kurang' ? '#dc2626' : '#6b7280';
  const kondisiBg = (k) => k === 'Baik' ? '#f0fdf4' : k === 'Cukup' ? '#fffbeb' : k === 'Kurang' ? '#fef2f2' : '#f9fafb';

  const kondisiRow = (label, val) => `
    <tr>
      <td style="padding:8px 12px;font-size:12px;color:#374151;border:1px solid #e5e7eb">${label}</td>
      <td style="padding:8px 12px;font-size:12px;font-weight:700;text-align:center;border:1px solid #e5e7eb;background:${kondisiBg(val)};color:${kondisiColor(val)}">${val === 'Tidak_Dicek' ? 'Tidak Dicek' : val}</td>
      <td style="padding:8px 12px;font-size:12px;border:1px solid #e5e7eb;color:#9ca3af;font-style:italic">—</td>
    </tr>`;

  const fotoGrid = d.foto_urls.length > 0 ? `
    <div style="margin-bottom:20px">
      <p style="font-size:11px;font-weight:700;color:#374151;text-transform:uppercase;letter-spacing:.06em;margin:0 0 10px">Dokumentasi Foto Inspeksi</p>
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px">
        ${d.foto_urls.slice(0, 4).map((url, i) => `
        <div style="border-radius:8px;overflow:hidden;border:1px solid #e5e7eb">
          <img src="${url}" style="width:100%;height:160px;object-fit:cover;display:block" crossorigin="anonymous"/>
          <p style="font-size:9px;color:#9ca3af;text-align:center;padding:4px;margin:0">Foto ${i + 1}</p>
        </div>`).join('')}
      </div>
    </div>` : '';

  return `
  <div id="inspeksi-print-card" style="width:680px;background:#fff;padding:28px 32px;font-family:'DM Sans',Arial,sans-serif;color:#111;box-sizing:border-box;line-height:1.6">

    <div style="background:#0D1526;border-radius:12px;padding:20px 24px;margin-bottom:24px;display:flex;align-items:flex-start;justify-content:space-between">
      <div>
        <p style="font-size:9px;color:#60a5fa;letter-spacing:.1em;font-weight:700;margin:0 0 4px;text-transform:uppercase">Dokumen LSP Broker Properti Indonesia — Lampiran Dok. 1</p>
        <p style="font-size:20px;font-weight:800;color:#fff;margin:0 0 2px">LEMBAR INSPEKSI PROPERTI</p>
        <p style="font-size:12px;color:rgba(255,255,255,0.4);margin:0">Tanggal Inspeksi: ${tgl}</p>
      </div>
      <div style="text-align:right">
        <p style="font-size:16px;font-weight:700;color:#D4A853;margin:0">Mansion Realty</p>
      </div>
    </div>

    <div style="background:#f9fafb;border-radius:10px;padding:16px;margin-bottom:20px">
      <p style="font-size:9px;color:#6b7280;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin:0 0 10px">Identitas Properti</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px">
        <div><span style="color:#9ca3af">Tipe:</span> <strong>${listing?.Tipe_Properti || '-'}</strong></div>
        <div><span style="color:#9ca3af">Pemilik:</span> <strong>${d.nama_pemilik || '-'}</strong></div>
        <div style="grid-column:1/-1"><span style="color:#9ca3af">Alamat:</span> <strong>${d.alamat_properti || '-'}</strong></div>
        ${listing?.Luas_Tanah ? `<div><span style="color:#9ca3af">LT:</span> <strong>${listing.Luas_Tanah} m²</strong></div>` : ''}
        ${listing?.Luas_Bangunan ? `<div><span style="color:#9ca3af">LB:</span> <strong>${listing.Luas_Bangunan} m²</strong></div>` : ''}
        ${listing?.Sertifikat ? `<div><span style="color:#9ca3af">Sertifikat:</span> <strong>${listing.Sertifikat}</strong></div>` : ''}
        <div><span style="color:#9ca3af">Disperiksa oleh:</span> <strong>${agen.nama || '-'}</strong></div>
      </div>
    </div>

    <p style="font-size:11px;font-weight:700;color:#374151;text-transform:uppercase;letter-spacing:.06em;margin:0 0 10px">Pemeriksaan Kondisi Fisik</p>
    <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
      <thead><tr style="background:#f3f4f6">
        <th style="padding:8px 12px;text-align:left;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">Komponen</th>
        <th style="padding:8px 12px;text-align:center;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">Kondisi</th>
        <th style="padding:8px 12px;text-align:left;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">Catatan</th>
      </tr></thead>
      <tbody>
        ${kondisiRow('Atap', d.kondisi_atap)}
        ${kondisiRow('Dinding', d.kondisi_dinding)}
        ${kondisiRow('Lantai', d.kondisi_lantai)}
        ${kondisiRow('Instalasi Listrik', d.kondisi_listrik)}
        ${kondisiRow('Plumbing / Air', d.kondisi_air)}
      </tbody>
    </table>

    <p style="font-size:11px;font-weight:700;color:#374151;text-transform:uppercase;letter-spacing:.06em;margin:0 0 10px">Kelengkapan Dokumen Legal</p>
    <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
      <thead><tr style="background:#f3f4f6">
        <th style="padding:8px 12px;text-align:left;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">Dokumen</th>
        <th style="padding:8px 12px;text-align:center;font-size:10px;color:#6b7280;border:1px solid #e5e7eb">Tersedia</th>
      </tr></thead>
      <tbody>
        <tr>
          <td style="padding:8px 12px;font-size:12px;color:#374151;border:1px solid #e5e7eb">Sertifikat (SHM/HGB)</td>
          <td style="padding:8px 12px;font-size:12px;font-weight:700;text-align:center;border:1px solid #e5e7eb;color:${d.sertifikat_ada === 'TRUE' ? '#16a34a' : '#dc2626'}">${d.sertifikat_ada === 'TRUE' ? 'Ada ✓' : 'Tidak Ada'}</td>
        </tr>
        <tr>
          <td style="padding:8px 12px;font-size:12px;color:#374151;border:1px solid #e5e7eb">IMB / PBG</td>
          <td style="padding:8px 12px;font-size:12px;font-weight:700;text-align:center;border:1px solid #e5e7eb;color:${d.imb_pbg_ada === 'TRUE' ? '#16a34a' : '#dc2626'}">${d.imb_pbg_ada === 'TRUE' ? 'Ada ✓' : 'Tidak Ada'}</td>
        </tr>
      </tbody>
    </table>

    ${d.catatan_inspeksi ? `
    <div style="background:#fef9ee;border-left:4px solid #d97706;border-radius:0 8px 8px 0;padding:12px 16px;margin-bottom:16px">
      <p style="font-size:9px;color:#92400e;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin:0 0 6px">Catatan Inspeksi</p>
      <p style="font-size:12px;color:#374151;margin:0;white-space:pre-wrap">${d.catatan_inspeksi}</p>
    </div>` : ''}

    ${fotoGrid}

    <div style="text-align:center;margin-top:30px;padding-top:20px;border-top:1px solid #e5e7eb">
      <p style="font-size:11px;color:#6b7280;margin:0 0 60px">Diperiksa oleh Agen:</p>
      <div style="border-top:1px solid #374151;padding-top:8px;display:inline-block;min-width:200px">
        <p style="font-size:12px;font-weight:700;color:#111;margin:0">${agen.nama || '...........................'}</p>
        ${agen.nomer_lsp ? `<p style="font-size:10px;color:#6b7280;margin:2px 0 0">LSP No: ${agen.nomer_lsp}</p>` : ''}
      </div>
    </div>

    <div style="border-top:1px solid #e5e7eb;margin-top:20px;padding-top:10px;display:flex;justify-content:space-between">
      <p style="font-size:9px;color:#9ca3af;margin:0">Lembar inspeksi ini merupakan lampiran dari Perjanjian Jasa Pemasaran Properti.</p>
      <p style="font-size:10px;color:#D4A853;font-weight:700;margin:0">Mansion Realty &copy; ${new Date().getFullYear()}</p>
    </div>
  </div>`;
}

// ── Shared PDF render helper ──────────────────────────────────
async function _renderHtmlToPdf(htmlContent, elementId) {
  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'position:fixed;top:-9999px;left:-9999px;z-index:-1;';
  wrapper.innerHTML = htmlContent;
  document.body.appendChild(wrapper);
  try {
    const el = wrapper.querySelector('#' + elementId);
    const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false });
    const { jsPDF } = window.jspdf;
    const pdf    = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW  = pdf.internal.pageSize.getWidth();
    const pageH  = pdf.internal.pageSize.getHeight();
    const ratio  = canvas.width / pageW;
    const imgH   = canvas.height / ratio;
    const imgData = canvas.toDataURL('image/jpeg', 0.92);
    let yOffset = 0;
    while (yOffset < imgH) {
      if (yOffset > 0) pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, -yOffset, pageW, imgH);
      yOffset += pageH;
    }
    return pdf;
  } finally {
    document.body.removeChild(wrapper);
  }
}

async function downloadPerjanjianPdf() {
  const d    = _getPerjData();
  const agen = STATE.user || {};
  try {
    const pdf  = await _renderHtmlToPdf(_buildPerjanjianHtml(d, agen), 'perj-print-card');
    const slug = (d.nama_pemilik || 'Pemilik').replace(/\s+/g, '_');
    const _now = new Date();
    const dd   = String(_now.getDate()).padStart(2, '0');
    const mm   = String(_now.getMonth() + 1).padStart(2, '0');
    const yy   = String(_now.getFullYear()).slice(-2);
    pdf.save(`Perjanjian_Pemasaran_${slug}_${dd}${mm}${yy}.pdf`);
    showToast('PDF Perjanjian berhasil diunduh!', 'success');
  } catch (e) {
    showToast('Gagal: ' + e.message, 'error');
  }
}

async function downloadInspeksiPdf() {
  const d    = _getPerjData();
  const agen = STATE.user || {};
  try {
    const pdf  = await _renderHtmlToPdf(_buildInspeksiHtml(d, agen), 'inspeksi-print-card');
    const slug = (d.nama_pemilik || 'Properti').replace(/\s+/g, '_');
    const _now = new Date();
    const dd   = String(_now.getDate()).padStart(2, '0');
    const mm   = String(_now.getMonth() + 1).padStart(2, '0');
    const yy   = String(_now.getFullYear()).slice(-2);
    pdf.save(`Inspeksi_${slug}_${dd}${mm}${yy}.pdf`);
    showToast('PDF Inspeksi berhasil diunduh!', 'success');
  } catch (e) {
    showToast('Gagal: ' + e.message, 'error');
  }
}

// Upload PDF blob ke /api/v1/legal/upload
async function _uploadPdfBlob(blob, filename, kategori, namaKlien, alamatUnit) {
  const fd = new FormData();
  fd.append('file', blob, filename);
  fd.append('kategori', kategori);
  fd.append('nama_klien', namaKlien);
  fd.append('alamat_unit', alamatUnit);
  fd.append('nama_pemilik', namaKlien);
  const res = await API.post('/legal/upload', fd, true);
  return res.data;
}

async function savePerjanjianToCRM() {
  const d    = _getPerjData();
  const agen = STATE.user || {};

  if (!d.tanggal_mulai || !d.tanggal_berakhir) {
    showToast('Tanggal mulai dan berakhir wajib diisi', 'error');
    return;
  }
  if (!d.nama_pemilik) {
    showToast('Nama pemilik wajib diisi', 'error');
    return;
  }

  const btn = document.getElementById('perj-btn-save');
  if (btn) { btn.disabled = true; btn.style.opacity = '0.6'; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menyimpan...'; }

  try {
    // 1. Generate PDFs
    const [pdfPerj, pdfInspeksi] = await Promise.all([
      _renderHtmlToPdf(_buildPerjanjianHtml(d, agen), 'perj-print-card'),
      _renderHtmlToPdf(_buildInspeksiHtml(d, agen), 'inspeksi-print-card'),
    ]);

    const slug = (d.nama_pemilik || 'Pemilik').replace(/\s+/g, '_').substring(0, 30);
    const _now = new Date();
    const dd   = String(_now.getDate()).padStart(2, '0');
    const mm   = String(_now.getMonth() + 1).padStart(2, '0');
    const yy   = String(_now.getFullYear()).slice(-2);
    const sfx  = `${slug}_${dd}${mm}${yy}`;

    // 2. Upload ke Google Drive via /api/v1/legal/upload
    const alamat = d.alamat_properti || d.listing_id || 'Properti';
    const [docPerj, docInspeksi] = await Promise.all([
      _uploadPdfBlob(pdfPerj.output('blob'), `Perjanjian_Pemasaran_${sfx}.pdf`, 'Perjanjian_Pemasaran', d.nama_pemilik, alamat),
      _uploadPdfBlob(pdfInspeksi.output('blob'), `Inspeksi_${sfx}.pdf`, 'Inspeksi', d.nama_pemilik, alamat),
    ]);

    // 3. Simpan record ke LISTING_AGREEMENT
    const payload = {
      listing_id:       d.listing_id,
      jenis:            d.jenis,
      tanggal_mulai:    d.tanggal_mulai,
      tanggal_berakhir: d.tanggal_berakhir,
      komisi_persen:    d.komisi_persen,
      nama_pemilik:     d.nama_pemilik,
      no_wa_pemilik:    d.no_wa_pemilik,
      alamat_properti:  d.alamat_properti,
      harga_listing:    d.harga_listing,
      kondisi_atap:     d.kondisi_atap,
      kondisi_dinding:  d.kondisi_dinding,
      kondisi_lantai:   d.kondisi_lantai,
      kondisi_listrik:  d.kondisi_listrik,
      kondisi_air:      d.kondisi_air,
      sertifikat_ada:   d.sertifikat_ada,
      imb_pbg_ada:      d.imb_pbg_ada,
      catatan_inspeksi: d.catatan_inspeksi,
      foto_inspeksi_urls: JSON.stringify(d.foto_urls),
      perjanjian_doc_id: docPerj?.ID || '',
      perjanjian_url:    docPerj?.Drive_URL || '',
      inspeksi_doc_id:   docInspeksi?.ID || '',
      inspeksi_url:      docInspeksi?.Drive_URL || '',
      catatan:           d.catatan,
    };

    await API.post('/listing-agreement', payload);

    // 4. Show success
    const successEl = document.getElementById('perj-success');
    const linksEl   = document.getElementById('perj-success-links');
    if (successEl) successEl.style.display = 'block';
    if (linksEl) {
      linksEl.innerHTML = `
        ${docPerj?.Drive_URL ? `<a href="${docPerj.Drive_URL}" target="_blank" rel="noopener" style="display:block;color:#60a5fa;margin-bottom:4px"><i class="fa-solid fa-file-pdf" style="margin-right:5px"></i>Lihat PDF Perjanjian</a>` : ''}
        ${docInspeksi?.Drive_URL ? `<a href="${docInspeksi.Drive_URL}" target="_blank" rel="noopener" style="display:block;color:#60a5fa"><i class="fa-solid fa-file-pdf" style="margin-right:5px"></i>Lihat PDF Inspeksi</a>` : ''}
        <p style="color:rgba(255,255,255,0.4);margin:8px 0 0;font-size:11px">Tersimpan di Legal Docs & LISTING_AGREEMENT</p>`;
    }
    showToast('Perjanjian & inspeksi berhasil disimpan!', 'success');

  } catch (err) {
    showToast('Gagal: ' + (err.message || 'Error'), 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.style.opacity = '1'; btn.innerHTML = '<i class="fa-solid fa-floppy-disk" style="margin-right:8px"></i>Simpan & Upload ke CRM'; }
  }
}

// ════════════════════════════════════════════════════════════════
// OPEN HOUSE / SHOWING — LSP Portofolio Dokumen 3
// ════════════════════════════════════════════════════════════════

let _ohListingId   = '';
let _ohListingData = null;
let _ohCurrentEvent = null; // event yang sedang dilihat di detail screen

function openOhModal(listingId) {
  _ohListingId   = listingId;
  _ohCurrentEvent = null;

  // Set tanggal default = hari ini
  const today = new Date().toISOString().substring(0, 10);
  const tanggalEl = document.getElementById('oh-tanggal');
  if (tanggalEl && !tanggalEl.value) tanggalEl.value = today;

  // Reset form
  document.getElementById('oh-form-err').style.display = 'none';

  // Ambil listing data untuk tampilkan di modal
  const listings = STATE?.listings || [];
  _ohListingData = listings.find(l => l.ID === listingId) || null;
  const judul = _ohListingData?.Judul || _ohListingData?.Kode_Listing || listingId;
  document.getElementById('oh-modal-title').textContent = judul.length > 28 ? judul.substring(0, 28) + '…' : judul;

  showOhScreen('list');
  _loadOhEvents();

  closeModal('modal-listing-detail');
  setTimeout(() => openModal('modal-openhouse'), 200);
}

function showOhScreen(screen) {
  document.getElementById('oh-screen-list').style.display   = screen === 'list'   ? '' : 'none';
  document.getElementById('oh-screen-detail').style.display = screen === 'detail' ? '' : 'none';
}

async function _loadOhEvents() {
  const listEl = document.getElementById('oh-event-list');
  listEl.innerHTML = '<div style="text-align:center;padding:16px;font-size:13px;color:rgba(255,255,255,0.3)">Memuat…</div>';
  try {
    const res = await API.get(`/open-house?listing_id=${_ohListingId}`);
    if (!res.success || !res.data.length) {
      listEl.innerHTML = '<div style="text-align:center;padding:16px;font-size:13px;color:rgba(255,255,255,0.3)">Belum ada event untuk listing ini.</div>';
      return;
    }
    const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agt','Sep','Okt','Nov','Des'];
    function fmtTgl(s) {
      if (!s) return '-';
      const [y,m,d] = s.split('-');
      return `${parseInt(d)} ${months[parseInt(m)-1]} ${y}`;
    }
    listEl.innerHTML = res.data.map(ev => {
      const statusColor = ev.Status === 'Aktif' ? '#4ade80' : ev.Status === 'Selesai' ? '#94a3b8' : '#f87171';
      return `<div onclick="openOhDetail('${ev.ID}')" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:12px;margin-bottom:8px;cursor:pointer">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
          <div style="font-size:13px;font-weight:600;color:#fff">${ev.Tipe === 'Showing' ? 'Showing' : 'Open House'}</div>
          <div style="font-size:11px;color:${statusColor};font-weight:600">${ev.Status}</div>
        </div>
        <div style="font-size:12px;color:rgba(255,255,255,0.5)">${fmtTgl(ev.Tanggal)}${ev.Jam_Mulai ? ' · ' + ev.Jam_Mulai : ''}</div>
        <div style="font-size:12px;color:rgba(255,255,255,0.4);margin-top:2px">${ev.Jumlah_Tamu} tamu terdaftar</div>
      </div>`;
    }).join('');
  } catch (err) {
    listEl.innerHTML = `<div style="text-align:center;padding:16px;font-size:13px;color:#f87171">${err.message}</div>`;
  }
}

async function createOhEvent() {
  const btn    = document.getElementById('btn-oh-create');
  const errEl  = document.getElementById('oh-form-err');
  const tipe   = document.getElementById('oh-tipe').value;
  const tanggal = document.getElementById('oh-tanggal').value;
  if (!tanggal) {
    errEl.textContent = 'Tanggal wajib diisi.';
    errEl.style.display = '';
    return;
  }
  errEl.style.display = 'none';
  btn.disabled = true;
  btn.textContent = 'Membuat…';
  try {
    const res = await API.post('/open-house', {
      listing_id:  _ohListingId,
      tipe,
      tanggal,
      jam_mulai:   document.getElementById('oh-jam-mulai').value,
      jam_selesai: document.getElementById('oh-jam-selesai').value,
      lokasi:      document.getElementById('oh-lokasi').value.trim(),
      catatan:     document.getElementById('oh-catatan').value.trim(),
    });
    if (!res.success) throw new Error(res.message);
    showToast('Event berhasil dibuat!', 'success');
    // Reset form
    document.getElementById('oh-tipe').value        = 'Open_House';
    document.getElementById('oh-jam-mulai').value   = '';
    document.getElementById('oh-jam-selesai').value = '';
    document.getElementById('oh-lokasi').value      = '';
    document.getElementById('oh-catatan').value     = '';
    // Langsung buka detail event baru
    _loadOhEvents();
    openOhDetail(res.data.ID);
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = '';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Buat Event';
  }
}

async function openOhDetail(eventId) {
  showOhScreen('detail');
  const contentEl  = document.getElementById('oh-detail-content');
  const guestEl    = document.getElementById('oh-guest-list');
  contentEl.innerHTML = '<div style="text-align:center;padding:16px;color:rgba(255,255,255,0.3)">Memuat…</div>';
  guestEl.innerHTML   = '<div style="text-align:center;padding:12px;font-size:13px;color:rgba(255,255,255,0.3)">Memuat…</div>';

  try {
    const [evRes, gbRes] = await Promise.all([
      API.get(`/open-house/${eventId}`),
      API.get(`/guest-book/list/${eventId}`),
    ]);
    if (!evRes.success) throw new Error(evRes.message);

    const ev = evRes.data;
    _ohCurrentEvent = ev;

    const appUrl    = window.location.origin;
    const guestUrl  = `${appUrl}/guest-book?token=${ev.Token}`;
    const qrUrl     = `https://chart.googleapis.com/chart?chs=180x180&cht=qr&chl=${encodeURIComponent(guestUrl)}&chco=FFFFFF|0d1b2e&chf=bg,s,0d1b2e`;
    const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agt','Sep','Okt','Nov','Des'];
    function fmtTgl(s) {
      if (!s) return '-';
      const [y,m,d] = s.split('-');
      return `${parseInt(d)} ${months[parseInt(m)-1]} ${y}`;
    }

    contentEl.innerHTML = `
      <div style="background:rgba(251,191,36,0.07);border:1px solid rgba(251,191,36,0.2);border-radius:12px;padding:14px;margin-bottom:14px">
        <div style="font-size:15px;font-weight:700;color:#fbbf24;margin-bottom:4px">${ev.Tipe === 'Showing' ? 'Showing Properti' : 'Open House'}</div>
        <div style="font-size:13px;color:rgba(255,255,255,0.6)">${fmtTgl(ev.Tanggal)}${ev.Jam_Mulai ? ' · ' + ev.Jam_Mulai + (ev.Jam_Selesai ? '–' + ev.Jam_Selesai : '') : ''}</div>
        ${ev.Lokasi ? `<div style="font-size:12px;color:rgba(255,255,255,0.4);margin-top:2px">${ev.Lokasi}</div>` : ''}
        <div style="margin-top:8px;display:flex;align-items:center;gap:10px">
          <span style="font-size:11px;color:${ev.Status === 'Aktif' ? '#4ade80' : '#94a3b8'};font-weight:600">${ev.Status}</span>
          <span style="font-size:12px;color:rgba(255,255,255,0.5)">${ev.Jumlah_Tamu} tamu</span>
          ${ev.Status === 'Aktif' ? `<button onclick="_markOhSelesai('${ev.ID}')" style="margin-left:auto;padding:4px 10px;border-radius:6px;background:rgba(255,255,255,0.08);border:none;color:rgba(255,255,255,0.5);font-size:11px;cursor:pointer">Tandai Selesai</button>` : ''}
        </div>
      </div>

      <!-- QR Code -->
      <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:14px;text-align:center;margin-bottom:4px">
        <div style="font-size:11px;font-weight:600;color:rgba(255,255,255,0.4);letter-spacing:1px;text-transform:uppercase;margin-bottom:10px">QR Code Buku Tamu</div>
        <div style="display:inline-block;padding:10px;background:#0d1b2e;border-radius:10px">
          <img src="${qrUrl}" alt="QR Code" style="width:140px;height:140px;display:block" onerror="this.style.display='none';this.nextElementSibling.style.display='block'">
          <div style="display:none;width:140px;height:140px;background:#1a2a4a;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:11px;color:rgba(255,255,255,0.4)">QR tidak tersedia</div>
        </div>
        <div style="font-size:11px;color:rgba(255,255,255,0.3);margin-top:8px">Scan untuk daftar sebagai tamu</div>
        <div style="display:flex;gap:8px;margin-top:10px">
          <button onclick="navigator.clipboard.writeText('${guestUrl}').then(()=>showToast('Link disalin!','success'))" style="flex:1;padding:9px;border-radius:8px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);color:rgba(255,255,255,0.6);font-size:12px;cursor:pointer">
            <i class="fa-solid fa-copy" style="margin-right:5px"></i>Salin Link
          </button>
          <a href="${guestUrl}" target="_blank" style="flex:1;padding:9px;border-radius:8px;background:rgba(37,99,235,0.15);border:1px solid rgba(37,99,235,0.3);color:#60a5fa;font-size:12px;text-align:center;text-decoration:none;cursor:pointer">
            <i class="fa-solid fa-external-link-alt" style="margin-right:5px"></i>Buka Form
          </a>
        </div>
      </div>
    `;

    // Render guest list via shared helper
    _renderOhGuestItems(gbRes.success ? gbRes.data : []);
  } catch (err) {
    contentEl.innerHTML = `<div style="text-align:center;padding:20px;font-size:13px;color:#f87171">${err.message}</div>`;
  }
}

function toggleOhManualForm() {
  const form    = document.getElementById('oh-manual-form');
  const chevron = document.getElementById('oh-manual-chevron');
  const open    = form.style.display === 'none';
  form.style.display    = open ? '' : 'none';
  chevron.style.transform = open ? 'rotate(180deg)' : '';
}

async function addOhGuestManual() {
  const btn    = document.getElementById('btn-ohm-submit');
  const errEl  = document.getElementById('ohm-err');
  const nama   = document.getElementById('ohm-nama').value.trim();
  const wa     = document.getElementById('ohm-wa').value.trim();
  if (!nama || !wa) {
    errEl.textContent = 'Nama dan nomor WA wajib diisi.';
    errEl.style.display = '';
    return;
  }
  errEl.style.display = 'none';
  if (!_ohCurrentEvent?.Token) { showToast('Token event tidak ditemukan', 'error'); return; }

  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="margin-right:5px"></i>Menyimpan…';

  try {
    const res = await fetch('/api/v1/guest-book/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token:     _ohCurrentEvent.Token,
        nama_tamu: nama,
        no_wa:     wa,
        asal_kota: document.getElementById('ohm-kota').value.trim(),
        minat:     document.getElementById('ohm-minat').value,
        catatan:   document.getElementById('ohm-catatan').value.trim(),
      }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);

    showToast(`${nama} berhasil ditambahkan`, 'success');
    // Reset form fields
    document.getElementById('ohm-nama').value    = '';
    document.getElementById('ohm-wa').value      = '';
    document.getElementById('ohm-kota').value    = '';
    document.getElementById('ohm-catatan').value = '';
    document.getElementById('ohm-minat').value   = 'Lihat';
    // Refresh guest list
    _refreshOhGuestList(_ohCurrentEvent.ID);
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = '';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-plus" style="margin-right:5px"></i>Tambah ke Buku Tamu';
  }
}

function _renderOhGuestItems(guests) {
  const guestEl = document.getElementById('oh-guest-list');
  if (!guests || !guests.length) {
    guestEl.innerHTML = '<div style="text-align:center;padding:12px;font-size:13px;color:rgba(255,255,255,0.3)">Belum ada tamu terdaftar.</div>';
    return;
  }
  if (_ohCurrentEvent) _ohCurrentEvent.Jumlah_Tamu = String(guests.length);
  guestEl.innerHTML = guests.map((g, i) => `
    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:8px;padding:10px 12px;margin-bottom:6px;display:flex;align-items:center;gap:10px">
      <div style="width:28px;height:28px;border-radius:50%;background:rgba(37,99,235,0.2);display:flex;align-items:center;justify-content:center;font-size:11px;color:#60a5fa;font-weight:700;flex-shrink:0">${i+1}</div>
      <div style="flex:1;min-width:0">
        <div style="font-size:13px;font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(g.Nama_Tamu)}</div>
        <div style="font-size:11px;color:rgba(255,255,255,0.4)">${g.No_WA}${g.Asal_Kota ? ' · ' + g.Asal_Kota : ''}</div>
      </div>
      <div style="font-size:11px;color:rgba(255,255,255,0.4);text-align:right;flex-shrink:0">${g.Minat}</div>
    </div>
  `).join('');
}

async function _refreshOhGuestList(eventId) {
  const guestEl = document.getElementById('oh-guest-list');
  guestEl.innerHTML = '<div style="text-align:center;padding:12px;font-size:13px;color:rgba(255,255,255,0.3)">Memuat…</div>';
  try {
    const gbRes = await API.get(`/guest-book/list/${eventId}`);
    _renderOhGuestItems(gbRes.success ? gbRes.data : []);
  } catch (err) {
    guestEl.innerHTML = `<div style="text-align:center;padding:12px;font-size:13px;color:#f87171">${err.message}</div>`;
  }
}

async function _markOhSelesai(eventId) {
  try {
    await API.post(`/open-house/${eventId}`, null); // PATCH via API.post won't work — use fetch
    const res = await fetch(`/api/v1/open-house/${eventId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (STATE?.token || localStorage.getItem('crm_token') || '') },
      body: JSON.stringify({ status: 'Selesai' }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);
    showToast('Event ditandai Selesai', 'success');
    openOhDetail(eventId); // refresh
  } catch (err) {
    showToast('Gagal: ' + err.message, 'error');
  }
}

async function downloadBukuTamuPdf() {
  if (!_ohCurrentEvent) return;
  const ev = _ohCurrentEvent;
  const btn = document.querySelector('#oh-screen-detail button[onclick="downloadBukuTamuPdf()"]');

  try {
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Membuat PDF…'; }

    const gbRes = await API.get(`/guest-book/list/${ev.ID}`);
    const guests = (gbRes.success ? gbRes.data : []);

    const months = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    function fmtTgl(s) {
      if (!s) return '-';
      const [y,m,d] = s.split('-');
      return `${parseInt(d)} ${months[parseInt(m)-1]} ${y}`;
    }

    const judul    = _ohListingData?.Judul || _ohListingData?.Kode_Listing || ev.Listing_ID;
    const alamat   = _ohListingData?.Alamat || '';
    const agen     = STATE?.user || {};
    const agenNama = agen.nama || ev.Agen_Nama || '';

    const rows = guests.map((g, i) => `
      <tr style="background:${i%2===0?'#fff':'#f8fafc'}">
        <td style="padding:7px 10px;border:1px solid #d4dde8;text-align:center;font-size:12px">${i+1}</td>
        <td style="padding:7px 10px;border:1px solid #d4dde8;font-size:12px">${g.Nama_Tamu}</td>
        <td style="padding:7px 10px;border:1px solid #d4dde8;font-size:12px">${g.No_WA}</td>
        <td style="padding:7px 10px;border:1px solid #d4dde8;font-size:12px">${g.Asal_Kota || '-'}</td>
        <td style="padding:7px 10px;border:1px solid #d4dde8;font-size:12px">${g.Minat}</td>
        <td style="padding:7px 10px;border:1px solid #d4dde8;font-size:12px">${g.Catatan || '-'}</td>
        <td style="padding:7px 10px;border:1px solid #d4dde8;font-size:12px;text-align:center"></td>
      </tr>`).join('');

    const emptyRows = Math.max(0, 10 - guests.length);
    const blankRows = Array.from({length: emptyRows}, (_, i) => `
      <tr style="background:${(guests.length+i)%2===0?'#fff':'#f8fafc'}">
        <td style="padding:12px 10px;border:1px solid #d4dde8;text-align:center;font-size:12px">${guests.length+i+1}</td>
        <td style="border:1px solid #d4dde8"></td>
        <td style="border:1px solid #d4dde8"></td>
        <td style="border:1px solid #d4dde8"></td>
        <td style="border:1px solid #d4dde8"></td>
        <td style="border:1px solid #d4dde8"></td>
        <td style="padding:12px;border:1px solid #d4dde8"></td>
      </tr>`).join('');

    const htmlContent = `
      <div style="font-family:Arial,sans-serif;padding:30px;background:#fff;max-width:800px;margin:0 auto">
        <div style="text-align:center;border-bottom:3px solid #0f4c81;padding-bottom:16px;margin-bottom:20px">
          <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#0f4c81;margin-bottom:4px">MANSION PROPERTI INDONESIA</div>
          <div style="font-size:22px;font-weight:800;color:#1a2a4a;margin-bottom:4px">BUKU TAMU</div>
          <div style="font-size:13px;color:#5a7190">${ev.Tipe === 'Showing' ? 'Showing Properti' : 'Open House'} · ${fmtTgl(ev.Tanggal)}</div>
        </div>
        <table style="width:100%;margin-bottom:20px;border-collapse:collapse">
          <tr>
            <td style="padding:5px 0;font-size:12px;color:#5a7190;width:140px">Properti</td>
            <td style="padding:5px 0;font-size:13px;font-weight:600;color:#1a2a4a">: ${judul}</td>
          </tr>
          <tr>
            <td style="padding:5px 0;font-size:12px;color:#5a7190">Alamat</td>
            <td style="padding:5px 0;font-size:12px;color:#1a2a4a">: ${alamat || ev.Lokasi || '-'}</td>
          </tr>
          <tr>
            <td style="padding:5px 0;font-size:12px;color:#5a7190">Tipe Event</td>
            <td style="padding:5px 0;font-size:12px;color:#1a2a4a">: ${ev.Tipe === 'Showing' ? 'Showing Properti' : 'Open House'}</td>
          </tr>
          <tr>
            <td style="padding:5px 0;font-size:12px;color:#5a7190">Tanggal</td>
            <td style="padding:5px 0;font-size:12px;color:#1a2a4a">: ${fmtTgl(ev.Tanggal)}</td>
          </tr>
          <tr>
            <td style="padding:5px 0;font-size:12px;color:#5a7190">Waktu</td>
            <td style="padding:5px 0;font-size:12px;color:#1a2a4a">: ${ev.Jam_Mulai || '-'}${ev.Jam_Selesai ? ' – ' + ev.Jam_Selesai : ''}</td>
          </tr>
          <tr>
            <td style="padding:5px 0;font-size:12px;color:#5a7190">Agen Pemasaran</td>
            <td style="padding:5px 0;font-size:12px;color:#1a2a4a">: ${agenNama}</td>
          </tr>
        </table>

        <table style="width:100%;border-collapse:collapse;margin-bottom:24px">
          <thead>
            <tr style="background:#0f4c81;color:#fff">
              <th style="padding:9px 10px;border:1px solid #0f4c81;font-size:12px;font-weight:700;text-align:center;width:36px">No</th>
              <th style="padding:9px 10px;border:1px solid #0f4c81;font-size:12px;font-weight:700;text-align:left">Nama</th>
              <th style="padding:9px 10px;border:1px solid #0f4c81;font-size:12px;font-weight:700;text-align:left">No. WA</th>
              <th style="padding:9px 10px;border:1px solid #0f4c81;font-size:12px;font-weight:700;text-align:left">Kota Asal</th>
              <th style="padding:9px 10px;border:1px solid #0f4c81;font-size:12px;font-weight:700;text-align:left">Tujuan</th>
              <th style="padding:9px 10px;border:1px solid #0f4c81;font-size:12px;font-weight:700;text-align:left">Catatan</th>
              <th style="padding:9px 10px;border:1px solid #0f4c81;font-size:12px;font-weight:700;text-align:center;width:60px">TTD</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
            ${blankRows}
          </tbody>
        </table>

        <div style="display:flex;justify-content:flex-end">
          <div style="text-align:center;min-width:180px">
            <div style="font-size:12px;color:#5a7190">Surabaya, ${fmtTgl(ev.Tanggal)}</div>
            <div style="font-size:12px;color:#5a7190;margin-bottom:50px">Agen Pemasaran,</div>
            <div style="border-top:1px solid #1a2a4a;padding-top:4px;font-size:12px;font-weight:600;color:#1a2a4a">${agenNama}</div>
            ${agen.nama_kantor ? `<div style="font-size:11px;color:#5a7190">${agen.nama_kantor}</div>` : ''}
          </div>
        </div>

        <div style="margin-top:24px;padding-top:14px;border-top:1px solid #e8edf3;text-align:center;font-size:10px;color:#8a9baf">
          Dokumen ini merupakan bukti pelaksanaan ${ev.Tipe === 'Showing' ? 'Showing' : 'Open House'} sebagai bagian dari Portofolio LSP Broker Properti Indonesia
        </div>
      </div>`;

    const filename = `BukuTamu_${ev.Tipe}_${ev.Tanggal || 'tgl'}.pdf`;
    await _ohDownloadPdf(htmlContent, filename);
  } catch (err) {
    showToast('Gagal buat PDF: ' + err.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-file-pdf" style="margin-right:5px"></i>PDF Buku Tamu'; }
  }
}

// Wrapper download — gunakan _renderHtmlToPdf dari FASE 2 lalu simpan
async function _ohDownloadPdf(htmlContent, filename) {
  const tmpId = 'oh-pdf-render-tmp';
  const existing = document.getElementById(tmpId);
  if (existing) existing.remove();

  const div = document.createElement('div');
  div.id = tmpId;
  div.style.cssText = 'position:fixed;top:0;left:-9999px;width:800px;background:#fff;z-index:-1';
  div.innerHTML = htmlContent;
  document.body.appendChild(div);

  try {
    const canvas = await html2canvas(div, { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff' });
    const imgData = canvas.toDataURL('image/jpeg', 0.9);
    const { jsPDF } = window.jspdf;
    const pdf    = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
    const pageW  = pdf.internal.pageSize.getWidth();
    const pageH  = pdf.internal.pageSize.getHeight();
    const imgW   = pageW;
    const imgH   = (canvas.height * imgW) / canvas.width;
    let yOffset  = 0;

    while (yOffset < imgH) {
      if (yOffset > 0) pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, -yOffset, imgW, imgH);
      yOffset += pageH;
    }

    pdf.save(filename);
  } finally {
    div.remove();
  }
}

// ════════════════════════════════════════════════════════════════
// LAPORAN AKTIVITAS PEMASARAN — LSP Portofolio Dokumen 4
// ════════════════════════════════════════════════════════════════

let _mrListingId = '';
let _mrData      = null; // last loaded report data

const _mrPlatformLabel = {
  wa:          'WhatsApp',
  wa_business: 'WA Business',
  instagram:   'Instagram',
  facebook:    'Facebook',
  tiktok:      'TikTok',
  threads:     'Threads',
};

function openMarketingReport(listingId) {
  _mrListingId = listingId;
  _mrData      = null;

  document.getElementById('mr-loading').style.display  = '';
  document.getElementById('mr-content').style.display  = 'none';
  document.getElementById('mr-modal-title').textContent = 'Laporan Aktivitas Pemasaran';

  closeModal('modal-listing-detail');
  setTimeout(() => openModal('modal-marketing-report'), 200);

  _loadMarketingReport();
}

async function _loadMarketingReport() {
  try {
    const res = await API.get(`/marketing-report/${_mrListingId}`);
    if (!res.success) throw new Error(res.message);

    _mrData = res.data;
    _renderMarketingReport(res.data);
  } catch (err) {
    document.getElementById('mr-loading').innerHTML =
      `<div style="text-align:center;padding:30px;font-size:13px;color:#f87171">${err.message}</div>`;
  }
}

function _mrFmtTgl(s) {
  if (!s) return '-';
  const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agt','Sep','Okt','Nov','Des'];
  const d = new Date(s);
  if (isNaN(d)) {
    const parts = s.substring(0,10).split('-');
    if (parts.length === 3) return `${parseInt(parts[2])} ${months[parseInt(parts[1])-1]} ${parts[0]}`;
    return s;
  }
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}
function _mrFmtRp(n) {
  const v = parseFloat(n);
  if (!v) return '-';
  if (v >= 1e9)  return 'Rp ' + (v/1e9).toFixed(v%1e9===0?0:2).replace('.00','') + ' M';
  if (v >= 1e6)  return 'Rp ' + (v/1e6).toFixed(0) + ' jt';
  return 'Rp ' + v.toLocaleString('id-ID');
}

function _renderMarketingReport(d) {
  const { listing, summary, agreement, shares, wag_posts, emails, videos, open_houses, guests } = d;

  // Update title
  const judul = listing.Judul || listing.Kode_Listing || '';
  document.getElementById('mr-modal-title').textContent =
    judul.length > 30 ? judul.substring(0,30) + '…' : judul;

  // ── Agreement banner ──────────────────────────────────────
  const agBox = document.getElementById('mr-agreement-box');
  if (agreement) {
    const expDate = _mrFmtTgl(agreement.Tanggal_Berakhir);
    const isActive = agreement.Status === 'Aktif';
    agBox.innerHTML = `
      <div style="background:${isActive?'rgba(34,197,94,0.07)':'rgba(148,163,184,0.07)'};border:1px solid ${isActive?'rgba(34,197,94,0.2)':'rgba(148,163,184,0.15)'};border-radius:10px;padding:10px 14px;display:flex;align-items:center;gap:10px">
        <i class="fa-solid fa-file-contract" style="color:${isActive?'#4ade80':'#94a3b8'};font-size:16px"></i>
        <div style="flex:1">
          <div style="font-size:12px;font-weight:600;color:${isActive?'#4ade80':'#94a3b8'}">Perjanjian ${agreement.Jenis || ''}</div>
          <div style="font-size:11px;color:rgba(255,255,255,0.4)">Berlaku s/d ${expDate} · Komisi ${agreement.Komisi_Persen || '-'}%</div>
        </div>
        <div style="font-size:11px;font-weight:600;color:${isActive?'#4ade80':'#94a3b8'};padding:3px 8px;border-radius:6px;border:1px solid ${isActive?'rgba(34,197,94,0.3)':'rgba(148,163,184,0.3)'}">${agreement.Status}</div>
      </div>`;
  } else {
    agBox.innerHTML = `
      <div style="background:rgba(245,158,11,0.07);border:1px solid rgba(245,158,11,0.2);border-radius:10px;padding:10px 14px;font-size:12px;color:#f59e0b">
        <i class="fa-solid fa-triangle-exclamation" style="margin-right:6px"></i>Belum ada Perjanjian Jasa Pemasaran untuk listing ini.
      </div>`;
  }

  // ── Summary stats ─────────────────────────────────────────
  const stats = [
    { label: 'Share',  value: summary.total_share,  icon: 'fa-share-nodes',  color: '#60a5fa' },
    { label: 'WAG',    value: summary.total_wag_post, icon: 'fa-users',       color: '#34d399' },
    { label: 'Email',  value: summary.total_email_sent, icon: 'fa-envelope',  color: '#f472b6' },
    { label: 'Video',  value: summary.total_video_done, icon: 'fa-film',      color: '#a78bfa' },
    { label: 'Tamu',   value: summary.total_tamu,    icon: 'fa-person',       color: '#fbbf24' },
  ];
  document.getElementById('mr-stats').innerHTML = stats.map(s => `
    <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:10px 6px;text-align:center">
      <i class="fa-solid ${s.icon}" style="color:${s.color};font-size:16px;margin-bottom:4px;display:block"></i>
      <div style="font-size:18px;font-weight:700;color:#fff;line-height:1">${s.value}</div>
      <div style="font-size:10px;color:rgba(255,255,255,0.4);margin-top:2px">${s.label}</div>
    </div>`).join('');

  // ── Activity sections ─────────────────────────────────────
  const sectEl = document.getElementById('mr-sections');
  let html = '';

  // Share Digital
  const platformHtml = Object.entries(summary.share_by_platform)
    .map(([p, c]) => `<span style="display:inline-flex;align-items:center;gap:5px;background:rgba(96,165,250,0.1);border:1px solid rgba(96,165,250,0.2);border-radius:20px;padding:3px 10px;font-size:11px;color:#93c5fd;margin:2px">${_mrPlatformLabel[p]||p} <strong>${c}×</strong></span>`)
    .join('');

  html += `
    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:12px 14px;margin-bottom:10px">
      <div style="font-size:12px;font-weight:600;color:rgba(255,255,255,0.5);letter-spacing:0.5px;text-transform:uppercase;margin-bottom:8px">
        <i class="fa-solid fa-share-nodes" style="margin-right:5px;color:#60a5fa"></i>Aktivitas Share Digital (${summary.total_share})
      </div>
      ${shares.length ? `<div style="display:flex;flex-wrap:wrap;gap:4px">${platformHtml}</div>` : '<div style="font-size:12px;color:rgba(255,255,255,0.3)">Belum ada aktivitas share.</div>'}
    </div>`;

  // WAG Blast
  html += `
    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:12px 14px;margin-bottom:10px">
      <div style="font-size:12px;font-weight:600;color:rgba(255,255,255,0.5);letter-spacing:0.5px;text-transform:uppercase;margin-bottom:8px">
        <i class="fa-solid fa-users" style="margin-right:5px;color:#34d399"></i>WAG Blast (${summary.total_wag_post} posting · ${summary.total_wag_sent} grup)
      </div>
      ${wag_posts.length ? wag_posts.slice(0,5).map(w => `
        <div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.05);font-size:12px">
          <span style="color:rgba(255,255,255,0.6)">${_mrFmtTgl(w.Timestamp)}</span>
          <span style="color:#34d399">${w.Sent} grup berhasil</span>
        </div>`).join('') : '<div style="font-size:12px;color:rgba(255,255,255,0.3)">Belum ada WAG blast.</div>'}
    </div>`;

  // Email
  html += `
    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:12px 14px;margin-bottom:10px">
      <div style="font-size:12px;font-weight:600;color:rgba(255,255,255,0.5);letter-spacing:0.5px;text-transform:uppercase;margin-bottom:8px">
        <i class="fa-solid fa-envelope" style="margin-right:5px;color:#f472b6"></i>Email Penawaran (${summary.total_email_sent} terkirim)
      </div>
      ${emails.length ? emails.slice(0,5).map(e => `
        <div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.05);font-size:12px">
          <span style="color:rgba(255,255,255,0.6)">${_mrFmtTgl(e.Timestamp)}</span>
          <span style="color:${e.Status==='Terkirim'?'#4ade80':'#f87171'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:200px">${e.Email_To}</span>
        </div>`).join('') : '<div style="font-size:12px;color:rgba(255,255,255,0.3)">Belum ada email penawaran.</div>'}
    </div>`;

  // Video
  html += `
    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:12px 14px;margin-bottom:10px">
      <div style="font-size:12px;font-weight:600;color:rgba(255,255,255,0.5);letter-spacing:0.5px;text-transform:uppercase;margin-bottom:8px">
        <i class="fa-solid fa-film" style="margin-right:5px;color:#a78bfa"></i>Video Marketing (${summary.total_video_done}/${summary.total_video} selesai)
      </div>
      ${videos.length ? videos.map(v => `
        <div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.05);font-size:12px">
          <span style="color:rgba(255,255,255,0.6)">${_mrFmtTgl(v.Created_At)}</span>
          <span style="color:${v.Status==='done'?'#4ade80':v.Status==='failed'?'#f87171':'#f59e0b'}">${v.Status}</span>
        </div>`).join('') : '<div style="font-size:12px;color:rgba(255,255,255,0.3)">Belum ada video dibuat.</div>'}
    </div>`;

  // Open House / Showing
  html += `
    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.07);border-radius:12px;padding:12px 14px;margin-bottom:10px">
      <div style="font-size:12px;font-weight:600;color:rgba(255,255,255,0.5);letter-spacing:0.5px;text-transform:uppercase;margin-bottom:8px">
        <i class="fa-solid fa-house-flag" style="margin-right:5px;color:#fbbf24"></i>Open House / Showing (${summary.total_oh} event · ${summary.total_tamu} tamu)
      </div>
      ${open_houses.length ? open_houses.map(oh => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.05)">
          <div>
            <div style="font-size:12px;color:#fff;font-weight:600">${oh.Tipe==='Showing'?'Showing':'Open House'} · ${_mrFmtTgl(oh.Tanggal)}</div>
            <div style="font-size:11px;color:rgba(255,255,255,0.4)">${oh.Jam_Mulai||''}${oh.Jam_Selesai?' – '+oh.Jam_Selesai:''}</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:13px;font-weight:700;color:#fbbf24">${oh.Jumlah_Tamu}</div>
            <div style="font-size:10px;color:rgba(255,255,255,0.4)">tamu</div>
          </div>
        </div>`).join('') : '<div style="font-size:12px;color:rgba(255,255,255,0.3)">Belum ada event Open House / Showing.</div>'}
    </div>`;

  sectEl.innerHTML = html;

  // ── Upload Penawaran Minat — load existing docs ───────────
  _loadPmDocs();

  document.getElementById('mr-loading').style.display = 'none';
  document.getElementById('mr-content').style.display = '';
}

async function _loadPmDocs() {
  try {
    const res = await API.get('/legal/docs');
    if (!res.success) return;
    const pmDocs = res.data.filter(d => d.Kategori === 'Penawaran_Minat');
    const listEl = document.getElementById('mr-pm-list');
    if (!pmDocs.length) { listEl.innerHTML = ''; return; }
    listEl.innerHTML = pmDocs.map(doc => `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-top:1px solid rgba(255,255,255,0.05)">
        <div style="font-size:11px;color:rgba(255,255,255,0.5);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:70%">${doc.Nama_File}</div>
        <a href="${doc.Drive_URL}" target="_blank" style="font-size:11px;color:#60a5fa;text-decoration:none">Lihat</a>
      </div>`).join('');
  } catch {}
}

async function uploadPenawaranMinat() {
  const fileInput = document.getElementById('mr-pm-file');
  const statusEl  = document.getElementById('mr-pm-status');
  const file = fileInput.files[0];
  if (!file) return;

  statusEl.textContent = 'Mengupload…';
  try {
    const fd = new FormData();
    fd.append('file', file, file.name);
    fd.append('kategori',    'Penawaran_Minat');
    fd.append('agent_id',    STATE?.user?.id || '');
    fd.append('nama_klien',  'Calon Pembeli');
    fd.append('alamat_unit', _mrData?.listing?.Judul || _mrData?.listing?.Kode_Listing || 'Properti');
    const res = await API.post('/legal/upload', fd, true);
    if (!res.success) throw new Error(res.message);
    statusEl.textContent = '✅ Upload berhasil';
    _loadPmDocs();
    fileInput.value = '';
  } catch (err) {
    statusEl.textContent = '❌ ' + err.message;
  }
}

async function sendMarketingWA() {
  if (!_mrData) return;
  const { listing, summary, agreement } = _mrData;

  let noWa = agreement?.No_WA_Pemilik || '';

  if (!noWa) {
    noWa = prompt('Masukkan nomor WA pemilik properti (cth: 08123456789):');
    if (!noWa) return;
  }

  // Format nomor: hapus 0 depan, tambah 62
  noWa = noWa.replace(/\D/g, '');
  if (noWa.startsWith('0')) noWa = '62' + noWa.substring(1);

  const judul  = listing.Judul || listing.Kode_Listing || 'Properti';
  const alamat = listing.Alamat || '';
  const agen   = STATE?.user?.nama || listing.Agen_Nama || '';

  const platformRingkas = Object.entries(summary.share_by_platform)
    .map(([p, c]) => `${_mrPlatformLabel[p]||p} (${c}×)`)
    .join(', ') || '-';

  const tanggalLaporan = new Date().toLocaleDateString('id-ID', { day:'numeric', month:'long', year:'numeric' });

  const pesan = [
    `📊 *LAPORAN AKTIVITAS PEMASARAN*`,
    `Tanggal: ${tanggalLaporan}`,
    ``,
    `🏠 *${judul}*`,
    alamat ? `📍 ${alamat}` : '',
    ``,
    `✅ *Aktivitas yang telah dilakukan:*`,
    `• Share digital: ${summary.total_share}× (${platformRingkas})`,
    `• WAG blast ke grup: ${summary.total_wag_sent} grup (${summary.total_wag_post} sesi)`,
    `• Email penawaran: ${summary.total_email_sent} email terkirim`,
    `• Video marketing: ${summary.total_video_done} video`,
    `• Open House/Showing: ${summary.total_oh} event (${summary.total_tamu} tamu terdaftar)`,
    ``,
    `Untuk detail lengkap beserta dokumen bukti, silakan hubungi agen Anda.`,
    ``,
    `Terima kasih atas kepercayaan Anda kepada *${agen}* — Mansion Properti Indonesia 🏡`,
  ].filter(Boolean).join('\n');

  const url = `https://wa.me/${noWa}?text=${encodeURIComponent(pesan)}`;
  window.open(url, '_blank');
}

async function downloadMarketingPdf() {
  if (!_mrData) return;
  const btn = document.querySelector('#modal-marketing-report button[onclick="downloadMarketingPdf()"]');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="margin-right:6px"></i>Membuat PDF…'; }

  try {
    const { listing, summary, agreement, shares, wag_posts, emails, videos, open_houses, guests } = _mrData;

    const judul    = listing.Judul || listing.Kode_Listing || '';
    const alamat   = listing.Alamat || '';
    const kota     = listing.Kota   || '';
    const harga    = _mrFmtRp(listing.Harga);
    const agen     = STATE?.user?.nama || listing.Agen_Nama || '';
    const namaKantor = STATE?.user?.nama_kantor || '';

    const today    = new Date().toLocaleDateString('id-ID', { day:'numeric', month:'long', year:'numeric' });
    const months   = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
    function fmtTglLong(s) {
      if (!s) return '-';
      const parts = (s+'').substring(0,10).split('-');
      if (parts.length===3) return `${parseInt(parts[2])} ${months[parseInt(parts[1])-1]} ${parts[0]}`;
      return s;
    }

    const platformRows = Object.entries(summary.share_by_platform)
      .map(([p, c]) => `<tr><td style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px">${_mrPlatformLabel[p]||p}</td><td style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px;text-align:center">${c}×</td></tr>`)
      .join('') || `<tr><td colspan="2" style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px;color:#8a9baf;text-align:center">Belum ada aktivitas</td></tr>`;

    const wagRows = wag_posts.length ? wag_posts.slice(0,10).map((w,i) => `
      <tr style="background:${i%2===0?'#fff':'#f8fafc'}">
        <td style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px;text-align:center">${i+1}</td>
        <td style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px">${fmtTglLong(w.Timestamp)}</td>
        <td style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px;text-align:center">${w.Sent} grup</td>
      </tr>`).join('') : `<tr><td colspan="3" style="padding:8px 10px;border:1px solid #d4dde8;font-size:11px;color:#8a9baf;text-align:center">Belum ada</td></tr>`;

    const ohRows = open_houses.length ? open_houses.map((oh, i) => `
      <tr style="background:${i%2===0?'#fff':'#f8fafc'}">
        <td style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px;text-align:center">${i+1}</td>
        <td style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px">${oh.Tipe==='Showing'?'Showing':'Open House'}</td>
        <td style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px">${fmtTglLong(oh.Tanggal)}</td>
        <td style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px">${oh.Jam_Mulai||'-'}${oh.Jam_Selesai?' – '+oh.Jam_Selesai:''}</td>
        <td style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px;text-align:center;font-weight:700">${oh.Jumlah_Tamu}</td>
      </tr>`).join('') : `<tr><td colspan="5" style="padding:8px 10px;border:1px solid #d4dde8;font-size:11px;color:#8a9baf;text-align:center">Belum ada event</td></tr>`;

    // Daftar prospek tamu Open House (maks 20 untuk PDF)
    const guestRows = guests.length ? guests.slice(0,20).map((g,i) => `
      <tr style="background:${i%2===0?'#fff':'#f8fafc'}">
        <td style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px;text-align:center">${i+1}</td>
        <td style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px">${g.Nama_Tamu}</td>
        <td style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px">${g.No_WA}</td>
        <td style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px">${g.Asal_Kota||'-'}</td>
        <td style="padding:5px 10px;border:1px solid #d4dde8;font-size:11px">${g.Minat}</td>
      </tr>`).join('') : `<tr><td colspan="5" style="padding:8px 10px;border:1px solid #d4dde8;font-size:11px;color:#8a9baf;text-align:center">Belum ada tamu</td></tr>`;

    const agreementInfo = agreement
      ? `${agreement.Jenis||''} · s/d ${fmtTglLong(agreement.Tanggal_Berakhir)} · Komisi ${agreement.Komisi_Persen||'-'}%`
      : 'Belum ada perjanjian';

    const htmlContent = `
      <div style="font-family:Arial,sans-serif;padding:30px;background:#fff;max-width:800px;margin:0 auto">
        <!-- Header -->
        <div style="text-align:center;border-bottom:3px solid #0f4c81;padding-bottom:16px;margin-bottom:20px">
          <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#0f4c81;margin-bottom:4px">MANSION PROPERTI INDONESIA</div>
          <div style="font-size:22px;font-weight:800;color:#1a2a4a;margin-bottom:4px">LAPORAN AKTIVITAS PEMASARAN PROPERTI</div>
          <div style="font-size:12px;color:#5a7190">Periode pelaporan s/d ${today}</div>
        </div>

        <!-- Properti info -->
        <div style="display:flex;gap:20px;margin-bottom:20px">
          <table style="flex:1;border-collapse:collapse">
            <tr><td style="padding:4px 0;font-size:11px;color:#5a7190;width:140px">Properti</td><td style="padding:4px 0;font-size:12px;font-weight:700;color:#1a2a4a">: ${judul}</td></tr>
            <tr><td style="padding:4px 0;font-size:11px;color:#5a7190">Alamat</td><td style="padding:4px 0;font-size:11px;color:#1a2a4a">: ${alamat}${kota?' · '+kota:''}</td></tr>
            <tr><td style="padding:4px 0;font-size:11px;color:#5a7190">Harga Listing</td><td style="padding:4px 0;font-size:12px;font-weight:700;color:#0f4c81">: ${harga}</td></tr>
            <tr><td style="padding:4px 0;font-size:11px;color:#5a7190">Agen Pemasaran</td><td style="padding:4px 0;font-size:11px;color:#1a2a4a">: ${agen}${namaKantor?' · '+namaKantor:''}</td></tr>
            <tr><td style="padding:4px 0;font-size:11px;color:#5a7190">Perjanjian</td><td style="padding:4px 0;font-size:11px;color:#1a2a4a">: ${agreementInfo}</td></tr>
          </table>
        </div>

        <!-- Summary cards -->
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:22px">
          ${[
            {label:'Total Share',  val:summary.total_share,       sub:'digital'},
            {label:'WAG Blast',    val:summary.total_wag_post,    sub:`${summary.total_wag_sent} grup`},
            {label:'Email',        val:summary.total_email_sent,  sub:'terkirim'},
            {label:'Video',        val:summary.total_video_done,  sub:'selesai'},
            {label:'Tamu OH',      val:summary.total_tamu,        sub:`${summary.total_oh} event`},
          ].map(c => `
            <div style="background:#f0f4f8;border-radius:8px;padding:10px;text-align:center">
              <div style="font-size:22px;font-weight:800;color:#0f4c81">${c.val}</div>
              <div style="font-size:10px;font-weight:600;color:#1a2a4a;margin-top:1px">${c.label}</div>
              <div style="font-size:9px;color:#8a9baf">${c.sub}</div>
            </div>`).join('')}
        </div>

        <!-- Share by platform -->
        <div style="margin-bottom:18px">
          <div style="font-size:12px;font-weight:700;color:#1a2a4a;border-left:3px solid #0f4c81;padding-left:8px;margin-bottom:8px">1. Aktivitas Share & Distribusi Digital</div>
          <table style="width:100%;border-collapse:collapse">
            <thead><tr style="background:#0f4c81;color:#fff">
              <th style="padding:7px 10px;border:1px solid #0f4c81;font-size:11px;text-align:left">Platform</th>
              <th style="padding:7px 10px;border:1px solid #0f4c81;font-size:11px;text-align:center;width:80px">Jumlah Share</th>
            </tr></thead>
            <tbody>${platformRows}</tbody>
          </table>
        </div>

        <!-- WAG -->
        <div style="margin-bottom:18px">
          <div style="font-size:12px;font-weight:700;color:#1a2a4a;border-left:3px solid #0f4c81;padding-left:8px;margin-bottom:8px">2. WhatsApp Group Blast</div>
          <table style="width:100%;border-collapse:collapse">
            <thead><tr style="background:#0f4c81;color:#fff">
              <th style="padding:7px 10px;border:1px solid #0f4c81;font-size:11px;text-align:center;width:36px">No</th>
              <th style="padding:7px 10px;border:1px solid #0f4c81;font-size:11px;text-align:left">Tanggal</th>
              <th style="padding:7px 10px;border:1px solid #0f4c81;font-size:11px;text-align:center">Jangkauan Grup</th>
            </tr></thead>
            <tbody>${wagRows}</tbody>
          </table>
        </div>

        <!-- Open House -->
        <div style="margin-bottom:18px">
          <div style="font-size:12px;font-weight:700;color:#1a2a4a;border-left:3px solid #0f4c81;padding-left:8px;margin-bottom:8px">3. Event Open House / Showing</div>
          <table style="width:100%;border-collapse:collapse">
            <thead><tr style="background:#0f4c81;color:#fff">
              <th style="padding:7px 10px;border:1px solid #0f4c81;font-size:11px;text-align:center;width:36px">No</th>
              <th style="padding:7px 10px;border:1px solid #0f4c81;font-size:11px;text-align:left">Tipe</th>
              <th style="padding:7px 10px;border:1px solid #0f4c81;font-size:11px;text-align:left">Tanggal</th>
              <th style="padding:7px 10px;border:1px solid #0f4c81;font-size:11px;text-align:left">Waktu</th>
              <th style="padding:7px 10px;border:1px solid #0f4c81;font-size:11px;text-align:center">Tamu</th>
            </tr></thead>
            <tbody>${ohRows}</tbody>
          </table>
        </div>

        <!-- Daftar Prospek Tamu -->
        <div style="margin-bottom:24px">
          <div style="font-size:12px;font-weight:700;color:#1a2a4a;border-left:3px solid #0f4c81;padding-left:8px;margin-bottom:8px">4. Daftar Prospek dari Open House / Showing</div>
          <table style="width:100%;border-collapse:collapse">
            <thead><tr style="background:#0f4c81;color:#fff">
              <th style="padding:7px 10px;border:1px solid #0f4c81;font-size:11px;text-align:center;width:36px">No</th>
              <th style="padding:7px 10px;border:1px solid #0f4c81;font-size:11px;text-align:left">Nama</th>
              <th style="padding:7px 10px;border:1px solid #0f4c81;font-size:11px;text-align:left">No. WA</th>
              <th style="padding:7px 10px;border:1px solid #0f4c81;font-size:11px;text-align:left">Kota Asal</th>
              <th style="padding:7px 10px;border:1px solid #0f4c81;font-size:11px;text-align:left">Tujuan</th>
            </tr></thead>
            <tbody>${guestRows}</tbody>
          </table>
          ${guests.length > 20 ? `<div style="font-size:10px;color:#8a9baf;margin-top:4px">* Menampilkan 20 dari ${guests.length} tamu</div>` : ''}
        </div>

        <!-- TTD -->
        <div style="display:flex;justify-content:flex-end">
          <div style="text-align:center;min-width:180px">
            <div style="font-size:11px;color:#5a7190">${kota||'Surabaya'}, ${today}</div>
            <div style="font-size:11px;color:#5a7190;margin-bottom:50px">Agen Pemasaran,</div>
            <div style="border-top:1px solid #1a2a4a;padding-top:4px;font-size:12px;font-weight:700;color:#1a2a4a">${agen}</div>
            ${namaKantor ? `<div style="font-size:10px;color:#5a7190">${namaKantor}</div>` : ''}
          </div>
        </div>

        <div style="margin-top:20px;padding-top:12px;border-top:1px solid #e8edf3;text-align:center;font-size:9px;color:#8a9baf">
          Laporan ini dibuat secara otomatis oleh sistem CRM Mansion Properti Indonesia sebagai bagian dari Portofolio LSP Broker Properti Indonesia · Dok. 4
        </div>
      </div>`;

    const filename = `LaporanAktivitas_${listing.Kode_Listing || listingId.substring(0,8)}_${new Date().toISOString().substring(0,10)}.pdf`;
    await _ohDownloadPdf(htmlContent, filename);
  } catch (err) {
    showToast('Gagal buat PDF: ' + err.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-file-pdf" style="margin-right:6px"></i>Export PDF'; }
  }
}

// ════════════════════════════════════════════════════════════════
// LSP PORTFOLIO — Checklist 6 Dokumen (FASE 5)
// ════════════════════════════════════════════════════════════════

let _lspListingId = '';
let _lspData      = null; // last check result
let _lspDok6Data  = null; // crm-leads result

const _lspStatusCfg = {
  complete: { label: 'Lengkap',   color: '#4ade80', bg: 'rgba(74,222,128,0.1)',   border: 'rgba(74,222,128,0.25)',  icon: 'fa-circle-check' },
  partial:  { label: 'Sebagian',  color: '#fbbf24', bg: 'rgba(251,191,36,0.1)',   border: 'rgba(251,191,36,0.25)',  icon: 'fa-circle-half-stroke' },
  missing:  { label: 'Belum Ada', color: '#f87171', bg: 'rgba(248,113,113,0.08)', border: 'rgba(248,113,113,0.2)',  icon: 'fa-circle-xmark' },
};

function openLspPortfolio(listingId) {
  _lspListingId = listingId;
  _lspData      = null;

  document.getElementById('lsp-loading').style.display = '';
  document.getElementById('lsp-content').style.display = 'none';

  closeModal('modal-listing-detail');
  setTimeout(() => openModal('modal-lsp-portfolio'), 200);

  _loadLspCheck();
}

async function _loadLspCheck() {
  try {
    const res = await API.get(`/lsp-portfolio/check/${_lspListingId}`);
    if (!res.success) throw new Error(res.message);
    _lspData = res.data;
    _renderLspPortfolio(res.data);
  } catch (err) {
    document.getElementById('lsp-loading').innerHTML =
      `<div style="text-align:center;padding:30px;font-size:13px;color:#f87171">${err.message}</div>`;
  }
}

function _renderLspPortfolio(d) {
  const { listing, docs, summary } = d;

  // Update title
  const judul = listing.Judul || listing.Kode_Listing || '';
  document.getElementById('lsp-modal-title').textContent =
    judul.length > 30 ? judul.substring(0,30) + '…' : judul;

  // ── Progress summary ───────────────────────────────────────
  const pct = Math.round((summary.complete / 6) * 100);
  const barColor = pct === 100 ? '#4ade80' : pct >= 50 ? '#fbbf24' : '#f87171';
  document.getElementById('lsp-summary').innerHTML = `
    <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:12px 14px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
        <div style="font-size:13px;font-weight:700;color:#fff">${summary.complete}/6 Dokumen Siap</div>
        <div style="font-size:12px;color:${barColor};font-weight:600">${pct}%</div>
      </div>
      <div style="height:6px;background:rgba(255,255,255,0.08);border-radius:3px;overflow:hidden">
        <div style="height:100%;width:${pct}%;background:${barColor};border-radius:3px;transition:width 0.5s"></div>
      </div>
      <div style="display:flex;gap:12px;margin-top:8px">
        <span style="font-size:11px;color:#4ade80">✅ ${summary.complete} lengkap</span>
        <span style="font-size:11px;color:#fbbf24">⚠️ ${summary.partial} sebagian</span>
        <span style="font-size:11px;color:#f87171">❌ ${summary.missing} belum ada</span>
      </div>
    </div>`;

  // ── 6 Dokumen cards ───────────────────────────────────────
  const docsEl = document.getElementById('lsp-docs');
  docsEl.innerHTML = docs.map(dok => {
    const cfg = _lspStatusCfg[dok.status];
    const itemsHtml = dok.items.map(item => `
      <div style="display:flex;align-items:flex-start;gap:7px;padding:4px 0">
        <i class="fa-solid ${item.done ? 'fa-check' : 'fa-xmark'}" style="font-size:11px;color:${item.done?'#4ade80':'#f87171'};margin-top:2px;flex-shrink:0"></i>
        <div style="flex:1">
          <span style="font-size:12px;color:${item.done?'rgba(255,255,255,0.8)':'rgba(255,255,255,0.4)'}">${item.label}</span>
          ${item.note ? `<span style="font-size:10px;color:rgba(255,255,255,0.3);margin-left:6px">${item.note}</span>` : ''}
          ${item.url  ? `<a href="${item.url}" target="_blank" style="font-size:10px;color:#60a5fa;margin-left:6px;text-decoration:none">Lihat</a>` : ''}
        </div>
      </div>`).join('');

    const needsAction = dok.status !== 'complete';
    const actionHtml  = needsAction ? `
      <button onclick="${dok.action}('${_lspListingId}')" style="margin-top:8px;width:100%;padding:7px;border-radius:7px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);color:rgba(255,255,255,0.5);font-size:11px;cursor:pointer">
        <i class="fa-solid fa-arrow-right" style="margin-right:4px;font-size:10px"></i>${dok.action_label}
      </button>` : '';

    return `
      <div style="background:${cfg.bg};border:1px solid ${cfg.border};border-radius:12px;padding:12px 14px;margin-bottom:8px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
          <div style="display:flex;align-items:center;gap:8px">
            <div style="width:24px;height:24px;border-radius:50%;background:${cfg.bg};border:1.5px solid ${cfg.border};display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:${cfg.color};flex-shrink:0">${dok.no}</div>
            <div style="font-size:12px;font-weight:600;color:#fff">${dok.judul}</div>
          </div>
          <div style="display:flex;align-items:center;gap:5px;flex-shrink:0">
            <i class="fa-solid ${cfg.icon}" style="color:${cfg.color};font-size:12px"></i>
            <span style="font-size:10px;font-weight:600;color:${cfg.color}">${cfg.label}</span>
          </div>
        </div>
        ${itemsHtml}
        ${actionHtml}
      </div>`;
  }).join('');

  document.getElementById('lsp-loading').style.display = 'none';
  document.getElementById('lsp-content').style.display = '';
}

function openLspDok5Upload(listingId) {
  // Reuse marketing report modal's upload section
  openMarketingReport(listingId);
  showToast('Gunakan tombol "Upload Bukti" lalu pilih kategori Dok_Akad atau PJB/Sewa', 'info');
}

async function openLspDok6() {
  _lspDok6Data = null;
  document.getElementById('lsp-dok6-loading').style.display = '';
  document.getElementById('lsp-dok6-content').style.display = 'none';

  closeModal('modal-lsp-portfolio');
  setTimeout(() => openModal('modal-lsp-dok6'), 200);

  try {
    const res = await API.get('/lsp-portfolio/crm-leads');
    if (!res.success) throw new Error(res.message);
    _lspDok6Data = res.data;
    _renderLspDok6(res.data);
  } catch (err) {
    document.getElementById('lsp-dok6-loading').innerHTML =
      `<div style="text-align:center;padding:20px;font-size:13px;color:#f87171">${err.message}</div>`;
  }
}

function _renderLspDok6(d) {
  const { summary, leads, canvasing, kategorized } = d;

  // Stats
  document.getElementById('lsp-dok6-stats').innerHTML = [
    { label: 'Total Leads',  val: summary.total_leads,     color: '#60a5fa' },
    { label: 'Closing',      val: summary.total_closing,   color: '#4ade80' },
    { label: 'Canvasing',    val: summary.total_canvasing, color: '#fbbf24' },
  ].map(s => `
    <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:10px;text-align:center">
      <div style="font-size:22px;font-weight:800;color:${s.color}">${s.val}</div>
      <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-top:2px">${s.label}</div>
    </div>`).join('');

  // Sections
  const sectEl = document.getElementById('lsp-dok6-sections');

  function leadsTable(title, list, color) {
    if (!list.length) return `
      <div style="margin-bottom:14px">
        <div style="font-size:11px;font-weight:600;color:${color};letter-spacing:0.5px;text-transform:uppercase;margin-bottom:6px">${title} (0)</div>
        <div style="font-size:12px;color:rgba(255,255,255,0.3)">Belum ada data.</div>
      </div>`;
    return `
      <div style="margin-bottom:14px">
        <div style="font-size:11px;font-weight:600;color:${color};letter-spacing:0.5px;text-transform:uppercase;margin-bottom:6px">${title} (${list.length})</div>
        ${list.slice(0,8).map((l,i) => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.05)">
            <div>
              <div style="font-size:12px;color:#fff;font-weight:600">${escapeHtml(l.Nama)}</div>
              <div style="font-size:10px;color:rgba(255,255,255,0.4)">${l.No_WA}${l.Sumber?' · '+l.Sumber:''}</div>
            </div>
            <div style="font-size:10px;color:${color};font-weight:600">${l.Status_Lead||l.Closing_Tipe||''}</div>
          </div>`).join('')}
        ${list.length > 8 ? `<div style="font-size:10px;color:rgba(255,255,255,0.3);margin-top:4px">+${list.length-8} lainnya</div>` : ''}
      </div>`;
  }

  sectEl.innerHTML =
    leadsTable('Buyer Aktif', kategorized.aktif, '#60a5fa') +
    leadsTable('Closing / Customer', kategorized.closing, '#4ade80') +
    leadsTable('Leads Lainnya', kategorized.lainnya, '#94a3b8') +
    (canvasing.length ? `
      <div style="margin-bottom:14px">
        <div style="font-size:11px;font-weight:600;color:#fbbf24;letter-spacing:0.5px;text-transform:uppercase;margin-bottom:6px">Calon Vendor / Canvasing (${canvasing.length})</div>
        ${canvasing.slice(0,8).map(c => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.05)">
            <div>
              <div style="font-size:12px;color:#fff">${escapeHtml(c.Nama_Pemilik||'—')}</div>
              <div style="font-size:10px;color:rgba(255,255,255,0.4)">${c.Alamat||''}</div>
            </div>
            <div style="font-size:10px;color:#fbbf24">${c.Status||''}</div>
          </div>`).join('')}
        ${canvasing.length > 8 ? `<div style="font-size:10px;color:rgba(255,255,255,0.3);margin-top:4px">+${canvasing.length-8} lainnya</div>` : ''}
      </div>` : '');

  document.getElementById('lsp-dok6-loading').style.display = 'none';
  document.getElementById('lsp-dok6-content').style.display = '';
}

async function downloadLspChecklist() {
  if (!_lspData) return;
  const btn = document.querySelector('#modal-lsp-portfolio button[onclick="downloadLspChecklist()"]');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="margin-right:5px"></i>Membuat…'; }

  try {
    const { listing, docs, summary } = _lspData;
    const agen   = STATE?.user?.nama || listing.Agen_Nama || '';
    const namaK  = STATE?.user?.nama_kantor || '';
    const today  = new Date().toLocaleDateString('id-ID', { day:'numeric', month:'long', year:'numeric' });
    const pct    = Math.round((summary.complete/6)*100);

    const rows = docs.map(dok => {
      const cfg = { complete: '#2e7d32', partial: '#e65100', missing: '#c62828' };
      const color = cfg[dok.status];
      const statusText = dok.status === 'complete' ? '✅ Lengkap' : dok.status === 'partial' ? '⚠️ Sebagian' : '❌ Belum Ada';
      const itemsText = dok.items.map(i => `${i.done ? '✓' : '✗'} ${i.label}${i.note?' ('+i.note+')':''}`).join(' · ');
      return `
        <tr style="background:${dok.status==='complete'?'#f1f8e9':dok.status==='partial'?'#fff8e1':'#fff5f5'}">
          <td style="padding:8px 10px;border:1px solid #d4dde8;font-size:12px;font-weight:700;text-align:center;color:${color};width:36px">${dok.no}</td>
          <td style="padding:8px 10px;border:1px solid #d4dde8;font-size:12px;font-weight:600;color:#1a2a4a">${dok.judul}</td>
          <td style="padding:8px 10px;border:1px solid #d4dde8;font-size:11px;color:${color};font-weight:700;text-align:center;white-space:nowrap">${statusText}</td>
          <td style="padding:8px 10px;border:1px solid #d4dde8;font-size:10px;color:#5a7190">${itemsText}</td>
        </tr>`;
    }).join('');

    const html = `
      <div style="font-family:Arial,sans-serif;padding:30px;background:#fff;max-width:800px;margin:0 auto">
        <div style="text-align:center;border-bottom:3px solid #0f4c81;padding-bottom:16px;margin-bottom:20px">
          <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#0f4c81;margin-bottom:4px">MANSION PROPERTI INDONESIA</div>
          <div style="font-size:22px;font-weight:800;color:#1a2a4a;margin-bottom:4px">CHECKLIST PORTOFOLIO LSP</div>
          <div style="font-size:12px;color:#5a7190">Lembaga Sertifikasi Profesi Broker Properti Indonesia</div>
        </div>

        <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
          <tr><td style="padding:4px 0;font-size:11px;color:#5a7190;width:140px">Properti Referensi</td><td style="padding:4px 0;font-size:12px;font-weight:700;color:#1a2a4a">: ${listing.Judul||listing.Kode_Listing||'-'}</td></tr>
          <tr><td style="padding:4px 0;font-size:11px;color:#5a7190">Alamat</td><td style="padding:4px 0;font-size:11px;color:#1a2a4a">: ${listing.Alamat||'-'}</td></tr>
          <tr><td style="padding:4px 0;font-size:11px;color:#5a7190">Agen</td><td style="padding:4px 0;font-size:11px;color:#1a2a4a">: ${agen}${namaK?' · '+namaK:''}</td></tr>
          <tr><td style="padding:4px 0;font-size:11px;color:#5a7190">Tanggal Cetak</td><td style="padding:4px 0;font-size:11px;color:#1a2a4a">: ${today}</td></tr>
        </table>

        <div style="background:${pct===100?'#e8f5e9':pct>=50?'#fff8e1':'#ffebee'};border-radius:8px;padding:12px 16px;margin-bottom:20px;text-align:center">
          <div style="font-size:28px;font-weight:800;color:${pct===100?'#2e7d32':pct>=50?'#e65100':'#c62828'}">${summary.complete} / 6 Dokumen Siap</div>
          <div style="font-size:13px;color:#5a7190;margin-top:4px">Kelengkapan Portofolio: ${pct}%</div>
        </div>

        <table style="width:100%;border-collapse:collapse;margin-bottom:24px">
          <thead>
            <tr style="background:#0f4c81;color:#fff">
              <th style="padding:9px 10px;border:1px solid #0f4c81;font-size:12px;text-align:center;width:36px">No</th>
              <th style="padding:9px 10px;border:1px solid #0f4c81;font-size:12px;text-align:left">Dokumen LSP</th>
              <th style="padding:9px 10px;border:1px solid #0f4c81;font-size:12px;text-align:center;width:90px">Status</th>
              <th style="padding:9px 10px;border:1px solid #0f4c81;font-size:12px;text-align:left">Keterangan</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>

        <div style="display:flex;justify-content:flex-end">
          <div style="text-align:center;min-width:180px">
            <div style="font-size:11px;color:#5a7190">${listing.Kota||'Surabaya'}, ${today}</div>
            <div style="font-size:11px;color:#5a7190;margin-bottom:50px">Agen Pemasaran,</div>
            <div style="border-top:1px solid #1a2a4a;padding-top:4px;font-size:12px;font-weight:700;color:#1a2a4a">${agen}</div>
            ${namaK?`<div style="font-size:10px;color:#5a7190">${namaK}</div>`:''}
          </div>
        </div>

        <div style="margin-top:16px;padding-top:12px;border-top:1px solid #e8edf3;text-align:center;font-size:9px;color:#8a9baf">
          Checklist ini dicetak dari sistem CRM Mansion Properti Indonesia untuk keperluan sertifikasi LSP Broker Properti Indonesia
        </div>
      </div>`;

    const filename = `ChecklistLSP_${listing.Kode_Listing||_lspListingId.substring(0,8)}_${new Date().toISOString().substring(0,10)}.pdf`;
    await _ohDownloadPdf(html, filename);
  } catch (err) {
    showToast('Gagal PDF: ' + err.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-file-pdf" style="margin-right:5px"></i>Checklist PDF'; }
  }
}

async function downloadLspCrmPdf() {
  if (!_lspDok6Data) return;
  const btn = document.querySelector('#modal-lsp-dok6 button[onclick="downloadLspCrmPdf()"]');
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="margin-right:6px"></i>Membuat…'; }

  try {
    const { leads, canvasing, summary, kategorized } = _lspDok6Data;
    const agen   = STATE?.user?.nama || '';
    const namaK  = STATE?.user?.nama_kantor || '';
    const today  = new Date().toLocaleDateString('id-ID', { day:'numeric', month:'long', year:'numeric' });

    function leadsRows(list) {
      if (!list.length) return `<tr><td colspan="5" style="padding:8px;border:1px solid #d4dde8;text-align:center;font-size:11px;color:#8a9baf">Belum ada data</td></tr>`;
      return list.map((l,i) => `
        <tr style="background:${i%2===0?'#fff':'#f8fafc'}">
          <td style="padding:5px 8px;border:1px solid #d4dde8;font-size:11px;text-align:center">${i+1}</td>
          <td style="padding:5px 8px;border:1px solid #d4dde8;font-size:11px">${l.Nama}</td>
          <td style="padding:5px 8px;border:1px solid #d4dde8;font-size:11px">${l.No_WA}</td>
          <td style="padding:5px 8px;border:1px solid #d4dde8;font-size:11px">${l.Sumber||'-'}</td>
          <td style="padding:5px 8px;border:1px solid #d4dde8;font-size:11px">${l.Status_Lead||l.Closing_Tipe||'-'}</td>
        </tr>`).join('');
    }

    function leadsSection(title, list) {
      return `
        <div style="margin-bottom:20px">
          <div style="font-size:12px;font-weight:700;color:#1a2a4a;border-left:3px solid #0f4c81;padding-left:8px;margin-bottom:8px">${title} (${list.length})</div>
          <table style="width:100%;border-collapse:collapse">
            <thead><tr style="background:#0f4c81;color:#fff">
              <th style="padding:6px 8px;border:1px solid #0f4c81;font-size:11px;text-align:center;width:30px">No</th>
              <th style="padding:6px 8px;border:1px solid #0f4c81;font-size:11px;text-align:left">Nama</th>
              <th style="padding:6px 8px;border:1px solid #0f4c81;font-size:11px;text-align:left">No. WA</th>
              <th style="padding:6px 8px;border:1px solid #0f4c81;font-size:11px;text-align:left">Sumber</th>
              <th style="padding:6px 8px;border:1px solid #0f4c81;font-size:11px;text-align:left">Status</th>
            </tr></thead>
            <tbody>${leadsRows(list)}</tbody>
          </table>
        </div>`;
    }

    const canvasRowsHtml = !canvasing.length ? `<tr><td colspan="5" style="padding:8px;border:1px solid #d4dde8;text-align:center;font-size:11px;color:#8a9baf">Belum ada data canvasing</td></tr>`
      : canvasing.map((c,i) => `
        <tr style="background:${i%2===0?'#fff':'#f8fafc'}">
          <td style="padding:5px 8px;border:1px solid #d4dde8;font-size:11px;text-align:center">${i+1}</td>
          <td style="padding:5px 8px;border:1px solid #d4dde8;font-size:11px">${c.Nama_Pemilik||'-'}</td>
          <td style="padding:5px 8px;border:1px solid #d4dde8;font-size:11px">${c.Alamat||'-'}</td>
          <td style="padding:5px 8px;border:1px solid #d4dde8;font-size:11px">${c.Tipe_Properti||'-'}</td>
          <td style="padding:5px 8px;border:1px solid #d4dde8;font-size:11px">${c.Status||'-'}</td>
        </tr>`).join('');

    const html = `
      <div style="font-family:Arial,sans-serif;padding:30px;background:#fff;max-width:800px;margin:0 auto">
        <div style="text-align:center;border-bottom:3px solid #0f4c81;padding-bottom:16px;margin-bottom:20px">
          <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#0f4c81;margin-bottom:4px">MANSION PROPERTI INDONESIA</div>
          <div style="font-size:22px;font-weight:800;color:#1a2a4a;margin-bottom:4px">LAPORAN CRM — DATABASE CUSTOMER & LEADS</div>
          <div style="font-size:12px;color:#5a7190">Dokumen 6 · Portofolio LSP Broker Properti Indonesia</div>
        </div>

        <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
          <tr><td style="padding:4px 0;font-size:11px;color:#5a7190;width:120px">Agen</td><td style="padding:4px 0;font-size:12px;font-weight:700;color:#1a2a4a">: ${agen}${namaK?' · '+namaK:''}</td></tr>
          <tr><td style="padding:4px 0;font-size:11px;color:#5a7190">Tanggal Cetak</td><td style="padding:4px 0;font-size:11px;color:#1a2a4a">: ${today}</td></tr>
        </table>

        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:22px">
          ${[
            {label:'Total Leads',   val:summary.total_leads},
            {label:'Buyer Aktif',   val:summary.total_aktif},
            {label:'Closing',       val:summary.total_closing},
            {label:'Lainnya',       val:summary.total_lainnya},
            {label:'Canvasing',     val:summary.total_canvasing},
          ].map(c=>`
            <div style="background:#f0f4f8;border-radius:8px;padding:10px;text-align:center">
              <div style="font-size:22px;font-weight:800;color:#0f4c81">${c.val}</div>
              <div style="font-size:10px;font-weight:600;color:#1a2a4a;margin-top:1px">${c.label}</div>
            </div>`).join('')}
        </div>

        ${leadsSection('1. Buyer Aktif / Prospek', kategorized.aktif)}
        ${leadsSection('2. Customer / Closing', kategorized.closing)}
        ${leadsSection('3. Leads Lainnya', kategorized.lainnya)}

        <div style="margin-bottom:20px">
          <div style="font-size:12px;font-weight:700;color:#1a2a4a;border-left:3px solid #0f4c81;padding-left:8px;margin-bottom:8px">4. Calon Vendor / Data Canvasing (${canvasing.length})</div>
          <table style="width:100%;border-collapse:collapse">
            <thead><tr style="background:#0f4c81;color:#fff">
              <th style="padding:6px 8px;border:1px solid #0f4c81;font-size:11px;text-align:center;width:30px">No</th>
              <th style="padding:6px 8px;border:1px solid #0f4c81;font-size:11px;text-align:left">Nama Pemilik</th>
              <th style="padding:6px 8px;border:1px solid #0f4c81;font-size:11px;text-align:left">Alamat</th>
              <th style="padding:6px 8px;border:1px solid #0f4c81;font-size:11px;text-align:left">Tipe</th>
              <th style="padding:6px 8px;border:1px solid #0f4c81;font-size:11px;text-align:left">Status</th>
            </tr></thead>
            <tbody>${canvasRowsHtml}</tbody>
          </table>
        </div>

        <div style="display:flex;justify-content:flex-end">
          <div style="text-align:center;min-width:180px">
            <div style="font-size:11px;color:#5a7190">Surabaya, ${today}</div>
            <div style="font-size:11px;color:#5a7190;margin-bottom:50px">Agen Pemasaran,</div>
            <div style="border-top:1px solid #1a2a4a;padding-top:4px;font-size:12px;font-weight:700;color:#1a2a4a">${agen}</div>
            ${namaK?`<div style="font-size:10px;color:#5a7190">${namaK}</div>`:''}
          </div>
        </div>

        <div style="margin-top:16px;padding-top:12px;border-top:1px solid #e8edf3;text-align:center;font-size:9px;color:#8a9baf">
          Laporan CRM ini merupakan Dokumen 6 Portofolio LSP Broker Properti Indonesia — dicetak dari sistem CRM Mansion Properti Indonesia
        </div>
      </div>`;

    const filename = `LaporanCRM_LSP_${new Date().toISOString().substring(0,10)}.pdf`;
    await _ohDownloadPdf(html, filename);
  } catch (err) {
    showToast('Gagal PDF: ' + err.message, 'error');
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-file-pdf" style="margin-right:6px"></i>Export PDF Laporan CRM'; }
  }
}

