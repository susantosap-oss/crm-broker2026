'use strict';

/**
 * FBPostService — posting ke Facebook Page via Graph API (resmi Meta)
 *
 * Flow:
 *   1. Resolve Page Access Token → GET /{page_id}?fields=access_token,name
 *      (kalau token yang tersimpan adalah User Token, ambil Page Token dari sini;
 *       kalau sudah Page Token, field access_token tidak ada → pakai token asli)
 *   2. Foto  → POST /{page_id}/photos  { url, message }
 *      Video → POST /{page_id}/videos  { file_url, description }
 *
 * Credentials per-agen:
 *   fb_page_id      — Facebook Page ID (angka)
 *   ig_graph_token  — token yang sama dengan IG (butuh izin pages_manage_posts,
 *                     pages_read_engagement)
 */

const axios     = require('axios');
const GRAPH_VER = 'v19.0';
const BASE      = `https://graph.facebook.com/${GRAPH_VER}`;

class FBPostService {

  /**
   * @param {object} opts
   * @param {string} opts.pageId
   * @param {string} opts.accessToken
   * @param {string} opts.mediaUrl
   * @param {string} opts.caption
   * @returns {{ success: true, page_name: string, post_id: string }}
   */
  async post({ pageId, accessToken, mediaUrl, mediaUrls, caption }) {
    const { token, name } = await this._resolvePageToken(pageId, accessToken);

    // Multi-foto (album dalam 1 post): upload unpublished → POST /feed attached_media
    const photos = (Array.isArray(mediaUrls) ? mediaUrls : []).filter(u => !this._isVideo(u)).slice(0, 10);
    if (photos.length > 1) {
      const params = { message: caption || '', access_token: token };
      for (let i = 0; i < photos.length; i++) {
        const { data } = await axios.post(`${BASE}/${pageId}/photos`, null, {
          params: { url: this._toFBSafeUrl(photos[i]), published: false, access_token: token },
          timeout: 60_000,
        });
        params[`attached_media[${i}]`] = JSON.stringify({ media_fbid: data.id });
      }
      const { data } = await axios.post(`${BASE}/${pageId}/feed`, null, { params, timeout: 60_000 });
      return { success: true, page_name: name, post_id: data.id, count: photos.length };
    }
    mediaUrl = mediaUrl || mediaUrls?.[0];

    if (this._isVideo(mediaUrl)) {
      const { data } = await axios.post(`${BASE}/${pageId}/videos`, null, {
        params: { file_url: mediaUrl, description: caption || '', access_token: token },
        timeout: 120_000,
      });
      return { success: true, page_name: name, post_id: data.id };
    }

    const { data } = await axios.post(`${BASE}/${pageId}/photos`, null, {
      params: { url: this._toFBSafeUrl(mediaUrl), message: caption || '', published: true, access_token: token },
      timeout: 60_000,
    });
    return { success: true, page_name: name, post_id: data.post_id || data.id };
  }

  async _resolvePageToken(pageId, accessToken) {
    try {
      const { data } = await axios.get(`${BASE}/${pageId}`, {
        params: { fields: 'access_token,name', access_token: accessToken },
      });
      return { token: data.access_token || accessToken, name: data.name || pageId };
    } catch (e) {
      // Kalau gagal ambil info page, coba langsung post pakai token asli
      const apiErr = e.response?.data?.error;
      if (apiErr?.code === 190) throw e; // token invalid — tidak ada gunanya lanjut
      return { token: accessToken, name: pageId };
    }
  }

  // Foto Cloudinary: batasi lebar 2048px (FB max upload 10 MB, rasio bebas)
  _toFBSafeUrl(url) {
    if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
    return url.replace('/upload/', '/upload/c_limit,w_2048,q_auto/');
  }

  _isVideo(url) {
    return /\.(mp4|mov|avi|webm)(\?|$)/i.test(url || '');
  }

  classifyError(e) {
    const apiErr  = e.response?.data?.error;
    const code    = apiErr?.code;
    const subcode = apiErr?.error_subcode;
    const msg     = apiErr?.message || e.message || '';

    console.error(`[FB] Meta API error — code=${code} subcode=${subcode} msg="${msg}" trace=${apiErr?.fbtrace_id || ''}`);

    if (code === 190 || msg.includes('access token')) {
      return { code: 'token_expired', message: 'Access Token expired atau tidak valid. Update token di PA Settings → Instagram (Graph API).' };
    }
    if (code === 10 || code === 200 || msg.includes('permission') || msg.includes('pages_manage_posts')) {
      return { code: 'permission', message: `Token tidak punya izin posting ke Page (butuh pages_manage_posts & pages_read_engagement). code=${code} sub=${subcode}` };
    }
    if (code === 100 && msg.toLowerCase().includes('page')) {
      return { code: 'page_invalid', message: 'Facebook Page ID tidak valid atau token tidak punya akses ke Page ini. Cek PA Settings → Facebook Page ID.' };
    }
    if (code === 324 || msg.includes('image') || msg.includes('photo')) {
      return { code: 'media_rejected', message: `Foto ditolak Facebook: ${msg}` };
    }
    return { code: 'unknown', message: msg || 'Terjadi kesalahan tidak diketahui.' };
  }
}

module.exports = new FBPostService();
