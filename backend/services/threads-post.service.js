'use strict';

/**
 * ThreadsPostService — posting ke Threads via Threads API (resmi Meta)
 *
 * Flow:
 *   1. Container  → POST /{threads_user_id}/threads  (TEXT | IMAGE | VIDEO | CAROUSEL)
 *      Carousel: tiap item is_carousel_item=true → container CAROUSEL children=ids
 *   2. Tunggu status FINISHED → GET /{container_id}?fields=status,error_message
 *   3. Publish    → POST /{threads_user_id}/threads_publish  { creation_id }
 *
 * Credentials per-agen (PA_CREDENTIALS):
 *   threads_user_id — opsional; kalau kosong di-resolve via GET /me
 *   threads_token   — long-lived Threads access token (60 hari)
 *                     izin: threads_basic, threads_content_publish
 *
 * Batas: teks maks 500 karakter, carousel maks 20 item (kita batasi 10).
 */

const axios = require('axios');
const BASE  = 'https://graph.threads.net/v1.0';
const MAX_TEXT = 500;

class ThreadsPostService {

  async post({ userId, accessToken, mediaUrl, mediaUrls, caption }) {
    const me    = await this._resolveUser(userId, accessToken);
    const uid   = me.id;
    const text  = (caption || '').slice(0, MAX_TEXT);
    const urls  = (Array.isArray(mediaUrls) && mediaUrls.length ? mediaUrls : [mediaUrl]).filter(Boolean).slice(0, 10);

    let creationId;
    if (urls.length > 1) {
      const children = [];
      for (const u of urls) {
        const id = await this._createContainer(uid, accessToken, { ...this._mediaParams(u), is_carousel_item: true });
        children.push(id);
      }
      await Promise.all(children.map(id => this._waitFinished(id, accessToken)));
      creationId = await this._createContainer(uid, accessToken, {
        media_type: 'CAROUSEL', children: children.join(','), text,
      });
    } else if (urls.length === 1) {
      creationId = await this._createContainer(uid, accessToken, { ...this._mediaParams(urls[0]), text });
    } else {
      creationId = await this._createContainer(uid, accessToken, { media_type: 'TEXT', text });
    }

    await this._waitFinished(creationId, accessToken);

    const { data } = await axios.post(`${BASE}/${uid}/threads_publish`, null, {
      params: { creation_id: creationId, access_token: accessToken },
    });
    return { success: true, username: me.username || uid, post_id: data.id, count: urls.length };
  }

  async _resolveUser(userId, accessToken) {
    try {
      const { data } = await axios.get(`${BASE}/me`, { params: { fields: 'id,username', access_token: accessToken } });
      return { id: userId || data.id, username: data.username };
    } catch (e) {
      if (userId && e.response?.data?.error?.code !== 190) return { id: userId, username: null };
      throw e;
    }
  }

  _mediaParams(url) {
    return this._isVideo(url)
      ? { media_type: 'VIDEO', video_url: url }
      : { media_type: 'IMAGE', image_url: this._toSafeUrl(url) };
  }

  async _createContainer(uid, accessToken, params) {
    const { data } = await axios.post(`${BASE}/${uid}/threads`, null, {
      params: { ...params, access_token: accessToken },
      timeout: 60_000,
    });
    return data.id;
  }

  // Poll status container sampai FINISHED (maks 3 menit)
  async _waitFinished(containerId, accessToken, maxMs = 180_000) {
    const deadline = Date.now() + maxMs;
    let delay = 3000;
    while (Date.now() < deadline) {
      await new Promise(r => setTimeout(r, delay));
      delay = Math.min(delay + 2000, 10_000);
      const { data } = await axios.get(`${BASE}/${containerId}`, {
        params: { fields: 'status,error_message', access_token: accessToken },
      });
      if (data.status === 'FINISHED' || data.status === 'PUBLISHED') return;
      if (data.status === 'ERROR' || data.status === 'EXPIRED') {
        throw new Error(`Media ditolak Threads: ${data.error_message || data.status}`);
      }
    }
    throw new Error('Timeout: Threads memproses media > 3 menit.');
  }

  // Foto Cloudinary: batasi lebar 1440px & format JPG (Threads: JPEG/PNG, maks 8 MB)
  _toSafeUrl(url) {
    if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
    return url.replace('/upload/', '/upload/c_limit,w_1440,f_jpg,q_auto/');
  }

  _isVideo(url) {
    return /\.(mp4|mov|avi|webm)(\?|$)/i.test(url || '');
  }

  async refreshToken(accessToken) {
    const { data } = await axios.get(`${BASE}/refresh_access_token`, {
      params: { grant_type: 'th_refresh_token', access_token: accessToken },
    });
    // data: { access_token, token_type, expires_in }
    if (!data?.access_token) throw new Error('Threads refresh API tidak mengembalikan token baru');
    return data.access_token;
  }

  classifyError(e) {
    const apiErr  = e.response?.data?.error;
    const code    = apiErr?.code;
    const msg     = apiErr?.message || e.message || '';
    console.error(`[Threads] API error — code=${code} sub=${apiErr?.error_subcode} msg="${msg}"`);

    if (code === 190 || msg.includes('access token')) {
      return { code: 'token_expired', message: 'Threads Access Token expired atau tidak valid. Update di PA Settings → Threads.' };
    }
    if (code === 10 || code === 200 || msg.includes('permission')) {
      return { code: 'permission', message: 'Token Threads tidak punya izin threads_content_publish. Generate ulang token di Meta Developer.' };
    }
    return { code: 'unknown', message: msg || 'Terjadi kesalahan tidak diketahui.' };
  }
}

module.exports = new ThreadsPostService();
