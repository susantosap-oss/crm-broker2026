'use strict';

/**
 * IGPostService — posting ke Instagram via Graph API (resmi Meta)
 *
 * Flow per job:
 *   1. Create media container  → POST /{ig_user_id}/media
 *   2. (Video/Reels) Poll status sampai FINISHED (max 3 menit)
 *   3. Publish container       → POST /{ig_user_id}/media_publish
 *
 * Credentials per-agen:
 *   ig_graph_user_id    — Instagram User ID (angka dari Meta Developer)
 *   ig_graph_token      — Long-lived Page Access Token (berlaku 60 hari)
 *
 * Anti-bot: delay antar post dikontrol oleh frontend (human-habit countdown).
 */

const axios     = require('axios');
const GRAPH_VER = 'v19.0';
const BASE      = `https://graph.facebook.com/${GRAPH_VER}`;

class IGPostService {

  /**
   * @param {object} opts
   * @param {string} opts.igUserId      — Instagram User ID
   * @param {string} opts.accessToken   — Page Access Token
   * @param {'ig_reels'|'ig_story'} opts.type
   * @param {string} opts.mediaUrl      — URL media (Cloudinary)
   * @param {string} opts.caption
   */
  async post({ igUserId, accessToken, type, mediaUrl, mediaUrls, caption, captionOverlay }) {
    if (type === 'ig_story') {
      return this._postStory(igUserId, accessToken, mediaUrl || mediaUrls?.[0], captionOverlay);
    }
    // ig_reels — >1 media → carousel (feed post geser-geser, maks 10)
    if (Array.isArray(mediaUrls) && mediaUrls.length > 1) {
      return this._postCarousel(igUserId, accessToken, mediaUrls.slice(0, 10), caption);
    }
    return this._postReels(igUserId, accessToken, mediaUrl || mediaUrls?.[0], caption);
  }

  // Carousel: 1 container per item (is_carousel_item) → container CAROUSEL → publish
  async _postCarousel(igUserId, accessToken, mediaUrls, caption) {
    const childIds = [];
    for (const url of mediaUrls) {
      const isVideo = this._isVideo(url);
      const params  = { access_token: accessToken, is_carousel_item: true };
      if (isVideo) { params.media_type = 'VIDEO'; params.video_url = url; }
      else         { params.image_url  = this._toIGSafeUrl(url); }

      const { data } = await axios.post(`${BASE}/${igUserId}/media`, params);
      if (isVideo) await this._pollUntilFinished(igUserId, accessToken, data.id);
      else         await this._waitAndCheckImage(igUserId, accessToken, data.id);
      childIds.push(data.id);
    }

    const { data: parent } = await axios.post(`${BASE}/${igUserId}/media`, {
      access_token: accessToken,
      media_type:   'CAROUSEL',
      children:     childIds.join(','),
      caption:      caption || '',
    });
    await this._waitAndCheckImage(igUserId, accessToken, parent.id);

    await axios.post(`${BASE}/${igUserId}/media_publish`, {
      creation_id:  parent.id,
      access_token: accessToken,
    });
    return { success: true, count: childIds.length };
  }

  // Normalkan URL Cloudinary untuk Instagram: crop ke 4:5 (portrait feed) 1080px
  // Non-Cloudinary URL (video dari ViGen dll) dikembalikan apa adanya
  _toIGSafeUrl(url) {
    if (!url || !url.includes('res.cloudinary.com')) return url;
    if (this._isVideo(url)) return url;
    return url.replace('/upload/', '/upload/c_fill,ar_4:5,w_1080/');
  }

  async _postReels(igUserId, accessToken, mediaUrl, caption) {
    const isVideo = this._isVideo(mediaUrl);
    const safeUrl = isVideo ? mediaUrl : this._toIGSafeUrl(mediaUrl);

    // Step 1: buat container
    const containerParams = {
      access_token:  accessToken,
      caption:       caption || '',
    };

    if (isVideo) {
      containerParams.media_type    = 'REELS';
      containerParams.video_url     = safeUrl;
      containerParams.share_to_feed = true;
    } else {
      // Foto → post ke feed biasa (4:5 crop via Cloudinary transform)
      containerParams.image_url = safeUrl;
    }

    const { data: container } = await axios.post(`${BASE}/${igUserId}/media`, containerParams);
    const creationId = container.id;

    // Step 2: tunggu processing (video → poll penuh; gambar → tunggu 3 dtk lalu cek status)
    if (isVideo) {
      await this._pollUntilFinished(igUserId, accessToken, creationId);
    } else {
      await this._waitAndCheckImage(igUserId, accessToken, creationId);
    }

    // Step 3: publish
    await axios.post(`${BASE}/${igUserId}/media_publish`, {
      creation_id:  creationId,
      access_token: accessToken,
    });

    return { success: true };
  }

  async _postStory(igUserId, accessToken, mediaUrl, captionOverlay) {
    const isVideo = this._isVideo(mediaUrl);
    const safeUrl = isVideo ? mediaUrl : this._toStoryUrl(mediaUrl, captionOverlay);

    const containerParams = {
      access_token: accessToken,
      media_type:   'STORIES',
    };
    if (isVideo) {
      containerParams.video_url = safeUrl;
    } else {
      containerParams.image_url = safeUrl;
    }

    const { data: container } = await axios.post(`${BASE}/${igUserId}/media`, containerParams);
    const creationId = container.id;

    if (isVideo) {
      await this._pollUntilFinished(igUserId, accessToken, creationId);
    } else {
      await this._waitAndCheckImage(igUserId, accessToken, creationId);
    }

    await axios.post(`${BASE}/${igUserId}/media_publish`, {
      creation_id:  creationId,
      access_token: accessToken,
    });

    return { success: true };
  }

  // Build Cloudinary Story URL: crop 9:16 + 4-baris overlay (tipe, lokasi, spek, harga)
  // overlayText: JSON string {line1,line2,line3,line4} atau plain text (fallback)
  _toStoryUrl(url, overlayText) {
    if (!url) return url;
    if (this._isVideo(url)) return url;
    const isCloudinary = url.includes('res.cloudinary.com');
    // f_jpg,q_90: Cloudinary serve WebP ke browser modern — Instagram Stories butuh JPEG/PNG
    const crop = 'c_fill,ar_9:16,w_1080,f_jpg,q_90';
    if (!isCloudinary) return url;
    if (overlayText === '__baked__') return url;

    if (!overlayText?.trim()) return url.replace('/upload/', `/upload/${crop}/`);

    let lines;
    try { lines = JSON.parse(overlayText); } catch { lines = null; }

    const enc = t => (t || '').trim().slice(0, 55)
      .replace(/[²³]/g, s => s === '²' ? '2' : '3')
      .replace(/&/g, 'dan').replace(/'/g, '').replace(/#/g, '').replace(/%/g, '')
      .replace(/,\s*/g, '_')   // koma → underscore (bukan %2C)
      .replace(/\//g, '-')     // slash → dash (bukan %2F)
      .replace(/:/g, '%3A').replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/ /g, '%20');

    if (lines?.line1) {
      const e1 = enc(lines.line1), e2 = enc(lines.line2);
      const e3 = lines.line3 ? enc(lines.line3) : '';
      const e4 = enc(lines.line4);
      const steps = [
        crop,
        ...(e1 ? [`l_text:Arial_52_bold:${e1},co_white,e_shadow:30,w_960`,      'fl_layer_apply,g_south,y_680'] : []),
        ...(e2 ? [`l_text:Arial_34:${e2},co_rgb:E8E8E8,e_shadow:25,w_960`,      'fl_layer_apply,g_south,y_490'] : []),
        ...(e3 ? [`l_text:Arial_15:${e3},co_rgb:AAFFAA,e_shadow:20,w_960`,      'fl_layer_apply,g_south,y_320'] : []),
        ...(e4 ? [`l_text:Arial_48_bold:${e4},co_rgb:FFD700,e_shadow:30,w_960`, 'fl_layer_apply,g_south,y_70']  : []),
      ];
      return url.replace('/upload/', `/upload/${steps.join('/')}/`);
    }

    // Fallback: plain text overlay (1 baris, tanpa background bar)
    const raw = overlayText.trim().replace(/[\r\n]+/g, ' · ').slice(0, 100);
    const encoded = enc(raw);
    const txtLayer = `l_text:Arial_38_bold:${encoded},co_white,e_shadow:50,g_south,y_90,w_1000`;
    return url.replace('/upload/', `/upload/${crop}/${txtLayer}/fl_layer_apply,g_south,y_90/`);
  }

  // Tunggu 3 detik lalu cek status container gambar — deteksi ERROR sebelum publish
  async _waitAndCheckImage(igUserId, accessToken, creationId) {
    await new Promise(r => setTimeout(r, 3000));
    try {
      const { data } = await axios.get(`${BASE}/${creationId}`, {
        params: { fields: 'status_code,status', access_token: accessToken },
      });
      if (data.status_code === 'ERROR') {
        throw new Error(`Gambar ditolak Instagram: ${data.status || 'cek rasio (maks 1.91:1) dan ukuran (maks 8 MB)'}`);
      }
    } catch (e) {
      if (e.message.includes('Gambar ditolak')) throw e;
      // Kalau GET status gagal (network/permission), lanjut saja ke publish
    }
  }

  // Poll status container video hingga FINISHED atau ERROR (max 3 menit)
  async _pollUntilFinished(igUserId, accessToken, creationId, maxMs = 180_000) {
    const deadline = Date.now() + maxMs;
    while (Date.now() < deadline) {
      await new Promise(r => setTimeout(r, 6000)); // tunggu 6 detik
      const { data } = await axios.get(`${BASE}/${creationId}`, {
        params: { fields: 'status_code,status', access_token: accessToken },
      });
      if (data.status_code === 'FINISHED') return;
      if (data.status_code === 'ERROR') {
        throw new Error(`Video processing gagal: ${data.status || 'unknown'}`);
      }
    }
    throw new Error('Timeout: video processing > 3 menit. Coba file yang lebih kecil.');
  }

  _isVideo(url) {
    return /\.(mp4|mov|avi|webm)(\?|$)/i.test(url);
  }

  classifyError(e) {
    const apiErr = e.response?.data?.error;
    const code   = apiErr?.code;
    const subcode = apiErr?.error_subcode;
    const msg    = apiErr?.message || e.message || '';
    const fbTrace = apiErr?.fbtrace_id || '';

    console.error(`[IG] Meta API error — code=${code} subcode=${subcode} msg="${msg}" trace=${fbTrace}`);
    console.error(`[IG] Full error:`, JSON.stringify(e.response?.data || e.message));

    if (code === 190 || msg.includes('access token') || msg.includes('OAuthException')) {
      return { code: 'token_expired', message: 'Access Token expired atau tidak valid. Update token di PA Settings → Instagram.' };
    }
    if (code === 10 || msg.includes('permission') || msg.includes('instagram_content_publish')) {
      return { code: 'permission', message: `Token tidak punya izin instagram_content_publish (code=${code} sub=${subcode}). Generate ulang token di Meta Developer.` };
    }
    if (msg.includes('not a business') || msg.includes('professional')) {
      return { code: 'not_professional', message: 'Akun IG harus Professional/Creator. Ubah di Instagram Settings → Account Type.' };
    }
    if (msg.includes('Media type') || msg.includes('format')) {
      return { code: 'media_format', message: 'Format media tidak didukung. Gunakan JPG/PNG untuk foto, MP4 untuk video.' };
    }
    if (msg.includes('Media ID is not available') || code === 9007) {
      return { code: 'media_rejected', message: 'Gambar ditolak Instagram. Pastikan rasio antara 4:5 sampai 1.91:1 dan ukuran < 8 MB. Coba crop/resize foto listing terlebih dahulu.' };
    }
    return { code: 'unknown', message: msg || 'Terjadi kesalahan tidak diketahui.' };
  }
}

module.exports = new IGPostService();
