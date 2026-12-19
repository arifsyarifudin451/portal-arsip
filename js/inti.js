/* =====================================================================
 * inti.js — Mesin aplikasi: utilitas, ikon SVG, klien API (POST text/plain, ulang otomatis),
 * lapisan data SWR (cache 30 dtk, dedupe, batch per tik, epoch tulis, prefetch, sessionStorage),
 * sesi + boot 1 panggilan, router instan, shell publik/internal, komponen UI, grafik SVG, kwitansi PDF.
 * Standar performa: gas-scale-turbo2.
 * ===================================================================== */
'use strict';
var CFG = window.APP_CONFIG || {};
var VERSI = '1.0.0';

/* ====================== UTILITAS ====================== */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const debounce = (fn, ms) => { let t; return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), ms); }; };
const jeda = (ms) => new Promise((ok) => setTimeout(ok, ms));
function hashData(d) { const s = JSON.stringify(d) || ''; let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BULAN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
function tgl(s, jam) { if (!s) return '-'; const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/); if (!m) return esc(s); return +m[3] + ' ' + BULAN[+m[2] - 1] + ' ' + m[1] + (jam && m[4] ? ', ' + m[4] + ':' + m[5] : ''); }
function bulanLbl(p, panjang) { const m = String(p).match(/^(\d{4})-(\d{2})/); return m ? (panjang ? BULAN_P : BULAN)[+m[2] - 1] + (panjang ? ' ' + m[1] : '') : p; }
function relatif(s) {
  const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); if (!m) return tgl(s);
  const d = (Date.now() - new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]).getTime()) / 60000;
  if (d < 1) return 'baru saja'; if (d < 60) return Math.floor(d) + ' mnt lalu'; if (d < 1440) return Math.floor(d / 60) + ' jam lalu'; if (d < 10080) return Math.floor(d / 1440) + ' hari lalu'; return tgl(s);
}
const rupiah = (n) => 'Rp ' + Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const inisial = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const hariIni = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const waLink = (hp, teks) => { let d = String(hp || '').replace(/\D/g, ''); if (d[0] === '0') d = '62' + d.slice(1); return 'https://wa.me/' + d + (teks ? '?text=' + encodeURIComponent(teks) : ''); };
function salin(teks, label) {
  const ok = () => UI.toast((label || 'Teks') + ' tersalin', 'ok');
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(teks).then(ok, () => salinCadangan(teks, ok));
  salinCadangan(teks, ok);
}
function salinCadangan(teks, ok) { const t = document.createElement('textarea'); t.value = teks; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); ok(); } catch (e) { UI.toast('Salin manual: tekan Ctrl+C', 'galat'); } t.remove(); }
function unduhB64(b64, nama, mime) {
  const bin = atob(b64), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([arr], { type: mime })), a = document.createElement('a'); a.href = url; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
/* Baca berkas → data URL. Gambar besar dikompres (maks 1600 px, JPEG 0,82) agar unggah cepat. Batas 5 MB. */
function bacaBerkas(file) {
  return new Promise((ok, gagal) => {
    if (!file) return ok('');
    if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(file.type)) return gagal(new Error('Format harus JPG, PNG, atau PDF.'));
    const r = new FileReader();
    r.onerror = () => gagal(new Error('Berkas tidak terbaca.'));
    r.onload = () => {
      if (file.type === 'application/pdf' || file.size < 700 * 1024) { if (file.size > 5 * 1024 * 1024) return gagal(new Error('Ukuran berkas maksimal 5 MB.')); return ok(r.result); }
      const img = new Image(); img.onload = () => {
        const s = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', .82);
        if (d.length * .75 > 5 * 1024 * 1024) return gagal(new Error('Ukuran berkas maksimal 5 MB.')); ok(d);
      }; img.onerror = () => gagal(new Error('Gambar tidak terbaca.')); img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}
function muatSkrip(src) { return new Promise((ok, gagal) => { if ($('script[src="' + src + '"]')) return ok(); const s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = () => gagal(new Error('Gagal memuat ' + src)); document.head.appendChild(s); }); }

/* ====================== IKON (SVG garis, gaya Lucide) ====================== */
const IKON = {
  grid: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  shapes: '<path d="M8.3 10a.7.7 0 0 1-.6-1L11.4 3a.7.7 0 0 1 1.2 0L16.3 9a.7.7 0 0 1-.6 1z"/><rect x="3" y="14" width="7" height="7" rx="1"/><circle cx="17.5" cy="17.5" r="3.5"/>',
  sparkles: '<path d="M9.9 15.5A2 2 0 0 0 8.5 14l-6.1-1.6a.5.5 0 0 1 0-1L8.5 10a2 2 0 0 0 1.4-1.4l1.6-6.1a.5.5 0 0 1 1 0l1.6 6.1A2 2 0 0 0 15.5 10l6.1 1.6a.5.5 0 0 1 0 1L15.5 14a2 2 0 0 0-1.4 1.4l-1.6 6.1a.5.5 0 0 1-1 0z"/><path d="M20 3v4M22 5h-4"/>',
  brain: '<path d="M12 5a3 3 0 1 0-6 .1 4 4 0 0 0-2.5 5.8 4 4 0 0 0 .6 6.6A4 4 0 1 0 12 18z"/><path d="M12 5a3 3 0 1 1 6 .1 4 4 0 0 1 2.5 5.8 4 4 0 0 1-.6 6.6A4 4 0 1 1 12 18z"/><path d="M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4"/>',
  apps: '<circle cx="5" cy="5" r="1.6"/><circle cx="12" cy="5" r="1.6"/><circle cx="19" cy="5" r="1.6"/><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/><circle cx="5" cy="19" r="1.6"/><circle cx="12" cy="19" r="1.6"/><circle cx="19" cy="19" r="1.6"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 12h6M9 16h6"/>',
  headset: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
  receipt: '<path d="M4 2v20l3-2 3 2 2-2 2 2 3-2 3 2V2l-3 2-3-2-2 2-2-2-3 2z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  'user-cog': '<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h5"/><circle cx="18" cy="18" r="3"/><path d="M18 13.5v1.5M18 21v1.5M22.5 18H21M15 18h-1.5M21.2 14.8l-1 1M15.8 20.2l-1 1M21.2 21.2l-1-1M15.8 15.8l-1-1"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>', plus: '<path d="M12 5v14M5 12h14"/>', bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', 'chev-r': '<path d="m9 18 6-6-6-6"/>', 'chev-l': '<path d="m15 18-6-6 6-6"/>', 'chev-d': '<path d="m6 9 6 6 6-6"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  'eye-off': '<path d="M10.7 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a13 13 0 0 1-1.7 2.7M6.6 6.6A13.5 13.5 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M2 2l20 20M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>', upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>', copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  check: '<path d="M20 6 9 17l-5-5"/>', edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
  ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>', link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>', chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>', file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>', sidebar: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/>',
  note: '<path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5z"/><path d="M15 3v6h6M7 13h10M7 17h6"/>', 'check-circle': '<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>',
  folder: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9l-.8-1.2A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z"/>', refresh: '<path d="M21 12a9 9 0 0 1-15 6.7L3 16M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M3 21v-5h5"/>',
  'arrow-r': '<path d="M5 12h14M12 5l7 7-7 7"/>', 'arrow-l': '<path d="M19 12H5M12 19l-7-7 7-7"/>', star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  wallet: '<path d="M20 12V8H6a2 2 0 0 1 0-4h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>', pencil: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
  graduation: '<path d="M22 10 12 5 2 10l10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>', building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>',
  'clipboard-check': '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  alert: '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3zM12 9v4M12 17h.01"/>', info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  phone: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>', tag: '<path d="M12 2H2v10l9.3 9.3a1 1 0 0 0 1.4 0l8.6-8.6a1 1 0 0 0 0-1.4z"/><path d="M7 7h.01"/>',
  merge: '<path d="m8 6 4-4 4 4M12 2v10.3a4 4 0 0 1-1.2 2.8L4 22M20 22l-5-5"/>', play: '<path d="m6 3 14 9-14 9z"/>', key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
  server: '<rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><path d="M6 6h.01M6 18h.01"/>', database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0"/>',
  code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>', zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>', archive: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>', shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  trend: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>', image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  video: '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="m16 10 6-4v12l-6-4"/>', smartphone: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>', help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>'
};
function ik(nama, kelas) { return '<svg class="ik ' + (kelas || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (IKON[nama] || IKON.file) + '</svg>'; }
const GOOGLE_G = '<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';

/* ====================== BILAH MUAT ====================== */
const Muat = { n: 0, el: null,
  mulai() { this.el = this.el || $('#muat'); if (!this.el) return; if (this.n++ === 0) { this.el.className = ''; void this.el.offsetWidth; this.el.className = 'jalan'; } },
  selesai() { if (!this.el) return; if (--this.n <= 0) { this.n = 0; this.el.className = 'selesai'; } } };

/* ====================== KLIEN API ====================== */
const BACA = {};
function aksiBaca(d) { d.split(/\s+/).forEach((a) => { if (a) BACA[a] = 1; }); }
aksiBaca('auth.config auth.boot notif.ringkas koleksi.list publik.katalog pesanan.cek pesanan.mine pesanan.list tiket.list user.list log.list dash.data laporan.tabel ' +
  'pengaturan.get antrian.list blast.list blast.pratinjau crm.list crm.interaksi tagihan.list bayar.pending bayar.riwayat kwitansi.data kwitansi.publik kwitansi.verify reminder.pratinjau migrasi.pindai berkas.ambil');
class ApiError extends Error { constructor(code, message, fields) { super(message || 'Terjadi kesalahan.'); this.code = code || 'SERVER'; this.fields = fields || null; } }

const API = {
  putus: false, lastMs: 0, versiServer: '',
  panggil(action, payload, o) {
    o = o || {};
    if (!CFG.GAS_API_URL || /XXXX|GANTI/.test(CFG.GAS_API_URL)) return Promise.reject(new ApiError('SETUP', 'Konfigurasi belum lengkap: isi GAS_API_URL di js/config.js.'));
    const req = { action, token: Sesi.token || '', payload: Object.assign({}, payload || {}) };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then((res) => {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) Sesi.simpanToken(res.tokenBaru);
      if (res.ms != null) this.lastMs = res.ms; if (res.v) this.versiServer = res.v;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        const er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && !/^auth\.(login|google)$/.test(action)) Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch' && action !== 'notif.kuras' && action !== 'laporan.ekspor') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, (err) => { if (!o.diam) Muat.selesai(); throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.'); });
  },
  _kirim(req, o, coba) {
    const ctrl = window.AbortController ? new AbortController() : null;
    const batas = setTimeout(() => ctrl && ctrl.abort(), o.batasMs || 45000);
    const bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
      .then((r) => { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then((t) => { try { return JSON.parse(t); } catch (e) { throw new Error('Respons server bukan JSON. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then((res) => {
        this.putus = false; Shell.statusJaringan(true);
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(() => this._kirim(req, o, coba + 1));
        return res;
      }, (err) => {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(() => this._kirim(req, o, coba + 1));
        this.putus = true; Shell.statusJaringan(false);                     // TULIS tidak pernah diulang otomatis
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : (err && /JSON/.test(err.message) ? err.message : 'Tidak dapat terhubung ke server. Periksa internet Anda.'));
      });
  },
  hangatkan(lingkup) {
    try { const k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000 || !CFG.GAS_API_URL) return;
      sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(() => { }); } catch (e) { }
  }
};
const kurasNotif = debounce(() => { API.panggil('notif.kuras', {}, { diam: true }).catch(() => { }); }, 600);

/* ====================== LAPISAN DATA (SWR) ====================== */
const Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: (a, p) => a + '|' + JSON.stringify(p || {}),
  ambil(a, p, o) {
    o = o || {}; const k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
    return this._jaringan(a, p, k, false, o.paksa);
  },
  intip(a, p) { const e = this.c[this.kunci(a, p)]; return e ? e.d : undefined; },
  _jaringan(a, p, k, latar, segar) {
    const ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    const pr = this._antre(a, segar ? Object.assign({ _fresh: true }, p) : p, latar).then((d) => {
      delete this.inflight[k];
      if (ep !== this.epoch && latar) return d;
      const lama = this.c[k], h = hashData(d);
      this.c[k] = { d, t: Date.now(), h }; this.simpanSesi();
      if (latar && lama && lama.h !== h && this.dipakai[k]) Router.segarkanDiam();
      return d;
    }, (er) => { delete this.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre(a, p, diam) {
    return new Promise((ok, gagal) => {
      if (!this.antre) { this.antre = []; setTimeout(() => this._kirimAntre(), 0); }
      this.antre.push({ a, p, ok, gagal, diam });
    });
  },
  _kirimAntre() {
    const q = this.antre; this.antre = null;
    while (q && q.length) {
      const paket = q.splice(0, 10);
      if (paket.length === 1) { const j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      API.panggil('batch', { calls: paket.map((j) => ({ action: j.a, payload: j.p })) }, { diam: paket.every((j) => j.diam) }).then((hasil) => {
        paket.forEach((j, i) => {
          const r = hasil[i] || {};
          if (r.tokenBaru) Sesi.simpanToken(r.tokenBaru);
          if (r.ok) j.ok(r.data);
          else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
        });
      }, (er) => paket.forEach((j) => j.gagal(er)));
    }
  },
  setelahTulis(minta, hasil) {
    this.epoch++;
    Object.keys(this.c).forEach((k) => { this.c[k].basi = true; this.c[k].tulis = true; });
    (hasil || []).forEach((r, i) => { const q = minta && minta[i]; if (r && r.ok && q) this.c[this.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    this.simpanSesi();
  },
  /* Optimistic UI: ubah cache lokal seketika sebelum server menjawab */
  ubahLokal(a, p, fn) { const k = this.kunci(a, p), e = this.c[k]; if (e) { e.d = fn(e.d); e.h = hashData(e.d); } },
  hapusSemua() { this.c = {}; this.inflight = {}; this.epoch++; try { Object.keys(sessionStorage).forEach((k) => { if (/^swr_/.test(k)) sessionStorage.removeItem(k); }); } catch (e) { } },
  prefetch(daftar, segera) {
    const f = () => daftar.forEach((x) => { const k = this.kunci(x[0], x[1] || {}); if (!this.c[k] && !this.inflight[k]) this._jaringan(x[0], x[1] || {}, k, true); });
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () {
    try { const o = {}; Object.keys(Data.c).sort((a, b) => Data.c[b].t - Data.c[a].t).slice(0, 30).forEach((k) => { if (!/kwitansi|berkas\.ambil|laporan\.ekspor/.test(k)) o[k] = Data.c[k]; });
      sessionStorage.setItem('swr_' + Sesi.uid(), JSON.stringify(o)); } catch (e) { }
  }, 1200),
  pulihkanSesi() { try { const o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid()) || '{}'); Object.keys(o).forEach((k) => { o[k].basi = true; o[k].tulis = false; this.c[k] = o[k]; }); } catch (e) { } }
};
const Q = (a, p, o) => Data.ambil(a, p, o);
const T = (a, p, o) => API.panggil(a, p, o);

/* ====================== SESI ====================== */
const Sesi = {
  token: '', me: null, boot: null,
  uid() { return this.me ? this.me.id : 'publik'; },
  muat() { try { this.token = localStorage.getItem('pad_token') || ''; this.me = JSON.parse(localStorage.getItem('pad_me') || 'null'); } catch (e) { } },
  simpanToken(t) { this.token = t; try { localStorage.setItem('pad_token', t); } catch (e) { } },
  simpan(token, me) { this.simpanToken(token); this.me = me; try { localStorage.setItem('pad_me', JSON.stringify(me)); } catch (e) { } },
  terapkanBoot(b) { this.boot = b; if (b && b.me) { this.me = Object.assign({}, this.me, b.me); try { localStorage.setItem('pad_me', JSON.stringify(this.me)); sessionStorage.setItem('boot_' + this.me.id, JSON.stringify(b)); } catch (e) { } } },
  bootTersimpan() { try { return this.me && JSON.parse(sessionStorage.getItem('boot_' + this.me.id) || 'null'); } catch (e) { return null; } },
  muatBoot() { return API.panggil('auth.boot', {}).then((b) => { this.terapkanBoot(b); return b; }); },
  login(aksi, payload) {
    Data.hapusSemua(); HST.bersih();
    const awal = 'dashboard', muat = (Halaman[awal] && Halaman[awal].muat) ? Halaman[awal].muat({}) : [];
    return API.panggil(aksi, payload, { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat) }).then((res) => {
      this.simpan(res.data.token, res.data.me);
      const boot = res.sesudah && res.sesudah[0];
      if (!boot || !boot.ok) return this.muatBoot();
      this.terapkanBoot(boot.data);
      (res.sesudah || []).slice(1).forEach((r, i) => { if (r.ok && muat[i]) Data.c[Data.kunci(muat[i][0], muat[i][1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
      return boot.data;
    });
  },
  staf() { return this.me && (this.me.role === 'superadmin' || this.me.role === 'admin'); },
  sa() { return this.me && this.me.role === 'superadmin'; },
  hapus() { try { localStorage.removeItem('pad_token'); localStorage.removeItem('pad_me'); if (this.me) sessionStorage.removeItem('boot_' + this.me.id); } catch (e) { } Data.hapusSemua(); HST.bersih(); this.token = ''; this.me = null; this.boot = null; },
  keluar() { this.hapus(); Shell.tata = ''; location.hash = '#/'; Router.tampilkan(); UI.toast('Anda telah keluar', 'ok'); },
  berakhir(pesan) { if (!this.token) return; this.hapus(); Shell.tata = ''; UI.toast(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'galat'); location.hash = '#/masuk'; }
};

/* State per halaman (filter, tab, halaman) — dipertahankan saat berpindah menu */
const HST = { _s: {}, get(id) { return this._s[id] = this._s[id] || {}; }, bersih() { this._s = {}; } };

/* ====================== ROUTER INSTAN ====================== */
const Halaman = {};
const Router = {
  seq: 0, kini: null, el: null,
  daftar(id, def) { Halaman[id] = def; },
  urai() {
    const h = location.hash.replace(/^#\/?/, ''), [jalur, qs] = h.split('?'), bagian = (jalur || '').split('/');
    const q = {}; new URLSearchParams(qs || '').forEach((v, k) => { q[k] = v; });
    return { id: bagian[0] || '', param: decodeURIComponent(bagian.slice(1).join('/')), q };
  },
  awal() { return !Sesi.me ? 'beranda' : Sesi.staf() ? 'dashboard' : 'beranda-tamu'; },
  pergi(hash) { if (location.hash === hash) this.tampilkan(); else location.hash = hash; },
  tampilkan(opsi) {
    opsi = opsi || {};
    const r = this.urai(); let id = r.id || this.awal(), def = Halaman[id];
    if (!def) { id = this.awal(); def = Halaman[id]; }
    if (id === 'masuk' && Sesi.me) { location.replace('#/' + this.awal()); return; }
    const perluMasuk = def.akses !== 'publik';
    if (perluMasuk && !Sesi.me) { def = Halaman.terkunci; r.kunci = id; }
    else if (perluMasuk && def.peran && def.peran.indexOf(Sesi.me.role) < 0) { def = Halaman.dilarang; }
    const tata = def.tata || (perluMasuk ? 'internal' : 'publik');
    Shell.pasang(tata, id);
    const seq = ++this.seq, wadah = $('#isi'); if (!wadah) return;
    const st = HST.get(id), ctx = { id, q: r.q, param: r.param, kunci: r.kunci, st, seq, el: document.createElement('div'), basi: () => seq !== this.seq,
      on: (ev, sel, fn) => ctx.el.addEventListener(ev, (e) => { const t = e.target.closest(sel); if (t && ctx.el.contains(t)) fn(e, t); }),
      nanti: (fn) => ctx._nanti.push(fn), _nanti: [], segarkan: () => this.segarkanDiam(), muatUlang: () => this.muatUlang() };
    ctx.el.className = 'isi-hal';
    this.kini = { id, def, ctx };
    document.title = (def.judul ? (typeof def.judul === 'function' ? def.judul(ctx) : def.judul) + ' · ' : '') + 'Portal Arsip Digital';
    Shell.tandaiMenu(id);
    let kerangkaTimer = opsi.diam ? null : setTimeout(() => { if (!ctx.basi() && !ctx.selesai) { wadah.innerHTML = UI.kerangka(def.kerangka); } }, 90);
    const scrollY = window.scrollY;
    Promise.resolve().then(() => def.render(ctx)).then(() => {
      clearTimeout(kerangkaTimer); if (ctx.basi()) return; ctx.selesai = true;
      wadah.replaceChildren(ctx.el); ctx._nanti.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
      if (opsi.diam) window.scrollTo(0, scrollY); else if (!opsi.pertahankan) window.scrollTo(0, 0);
    }).catch((er) => {
      clearTimeout(kerangkaTimer); if (ctx.basi()) return; ctx.selesai = true;
      if (opsi.diam) return;                                           // gagal segar di latar: biarkan isi lama
      wadah.innerHTML = UI.galatHal(er);
      const b = $('[data-ulang]', wadah); if (b) b.onclick = () => this.tampilkan();
    });
  },
  segarkanDiam: debounce(function () { if (Router.kini && !$('.lapis, .laci')) Router.tampilkan({ diam: true }); }, 120),
  muatUlang() { const w = $('#isi > .isi-hal'); if (w) w.classList.add('redup'); this.tampilkan({ diam: true }); }
};
window.addEventListener('hashchange', () => { UI.tutupSemua(); Router.tampilkan(); });

/* ====================== KOMPONEN UI ====================== */
const UI = {
  toast(pesan, jenis) {
    let w = $('#toast'); if (!w) { w = document.createElement('div'); w.id = 'toast'; w.setAttribute('role', 'status'); document.body.appendChild(w); }
    const t = document.createElement('div'); t.className = 'toast ' + (jenis || '');
    t.innerHTML = ik(jenis === 'galat' ? 'alert' : jenis === 'ok' ? 'check-circle' : 'info') + '<span>' + esc(pesan) + '</span>';
    w.appendChild(t); setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, jenis === 'galat' ? 5200 : 2600);
  },
  galat(er) { UI.toast((er && er.message) || 'Terjadi kesalahan.', 'galat'); },
  kerangka(jenis) {
    if (jenis === 'tabel') return '<div class="tumpuk-l"><div class="skel" style="height:44px;width:40%"></div>' + '<div class="skel" style="height:52px"></div>'.repeat(7) + '</div>';
    if (jenis === 'kanban') return '<div class="tumpuk-l"><div class="skel" style="height:44px;width:35%"></div><div class="grid g4">' + '<div class="skel" style="height:360px"></div>'.repeat(4) + '</div></div>';
    return '<div class="tumpuk-l"><div class="skel" style="height:44px;width:40%"></div><div class="grid-kartu">' + '<div class="skel" style="height:220px"></div>'.repeat(8) + '</div></div>';
  },
  galatHal(er) {
    const setup = er && er.code === 'SETUP';
    return '<div class="kartu kosong-box"><div class="ikon-kotak ' + (setup ? '' : 'abu') + '">' + ik(setup ? 'settings' : 'alert', 'l') + '</div><h3>' + (setup ? 'Aplikasi belum siap' : 'Gagal memuat') + '</h3><p>' + esc((er && er.message) || 'Terjadi kesalahan.') +
      '</p><button class="btn primer" data-ulang>' + ik('refresh') + 'Coba lagi</button></div>';
  },
  kosong(teks, ikon, aksi) { return '<div class="kosong-box"><div class="ikon-kotak abu">' + ik(ikon || 'archive', 'l') + '</div><p>' + esc(teks) + '</p>' + (aksi || '') + '</div>'; },
  badgeStatus(s) {
    const m = { Aktif: 'ok', Solved: 'ok', Selesai: 'ok', Lunas: 'ok', Terverifikasi: 'ok', Terkirim: 'ok', Valid: 'ok', Terdaftar: 'ok', Publik: 'info', Gratis: 'ok',
      Nonaktif: 'bahaya', Ditolak: 'bahaya', Gagal: 'bahaya', Dibatalkan: 'bahaya', Terlambat: 'bahaya', 'Tidak Terdaftar': 'bahaya', Dihentikan: 'bahaya',
      'Menunggu Review': 'waspada', Menunggu: 'waspada', 'Menunggu Verifikasi': 'waspada', Open: 'waspada', Antri: 'waspada', Pending: 'waspada', 'Belum Bayar': 'waspada', Proses: 'info', Berjalan: 'info',
      Diproses: 'info', Beta: 'info', Testing: 'kuning', Privat: '', Arsip: '' };
    return s ? '<span class="badge ' + (m[s] || '') + '">' + esc(s) + '</span>' : '';
  },
  tutupSemua() { $$('.lapis, .laci, .laci-lapis, .menu-pop').forEach((x) => x.remove()); document.body.style.overflow = ''; },
  modal(o) {
    const lp = document.createElement('div'); lp.className = 'lapis';
    lp.innerHTML = '<div class="modal ' + (o.ukuran || '') + '" role="dialog" aria-modal="true"><div class="modal-h"><h2 style="font-size:18px">' + esc(o.judul) + '</h2><button class="btn polos ikon kecil" data-tutup aria-label="Tutup">' + ik('x') + '</button></div>' +
      '<div class="modal-b">' + (o.isi || '') + '</div>' + (o.kaki !== false ? '<div class="modal-f">' + (o.kaki || '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-ok>' + esc(o.tombol || 'Simpan') + '</button>') + '</div>' : '') + '</div>';
    document.body.appendChild(lp); document.body.style.overflow = 'hidden';
    const m = { el: lp, b: $('.modal-b', lp), tutup: () => { lp.remove(); if (!$('.lapis, .laci')) document.body.style.overflow = ''; if (o.saatTutup) o.saatTutup(); } };
    lp.addEventListener('click', (e) => { if (e.target === lp || e.target.closest('[data-tutup]')) m.tutup(); });
    const esc_ = (e) => { if (e.key === 'Escape' && document.body.contains(lp)) { m.tutup(); document.removeEventListener('keydown', esc_); } }; document.addEventListener('keydown', esc_);
    const okBtn = $('[data-ok]', lp);
    if (okBtn && o.ok) okBtn.addEventListener('click', () => {
      if (okBtn.classList.contains('sibuk')) return; okBtn.classList.add('sibuk');
      Promise.resolve().then(() => o.ok(m)).then((hasil) => { okBtn.classList.remove('sibuk'); if (hasil !== false) m.tutup(); }, (er) => { okBtn.classList.remove('sibuk'); Form.galat(m.b, er); });
    });
    const f = $('input:not([type=hidden]):not([type=checkbox]), textarea, select', m.b); if (f && window.innerWidth > 767) setTimeout(() => f.focus(), 50);
    if (o.siap) o.siap(m);
    return m;
  },
  konfirmasi(judul, teks, tombol, bahaya) {
    return new Promise((ok) => { let jawab = false; UI.modal({ judul, ukuran: 'sempit', isi: '<p>' + teks + '</p>', kaki: '<button class="btn" data-tutup>Batal</button><button class="btn ' + (bahaya ? 'gelap' : 'primer') + '" data-ok>' + esc(tombol || 'Ya, lanjutkan') + '</button>',
      ok: () => { jawab = true; }, saatTutup: () => ok(jawab) }); });
  },
  laci(o) {
    UI.tutupLaci();
    const lp = document.createElement('div'); lp.className = 'laci-lapis'; const l = document.createElement('aside'); l.className = 'laci'; l.setAttribute('role', 'dialog');
    l.innerHTML = '<div class="laci-h">' + (o.kepala || '<h2 style="font-size:19px">' + esc(o.judul || '') + '</h2>') + '<button class="btn polos ikon kanan" data-tutup-laci aria-label="Tutup">' + ik('x') + '</button></div><div class="laci-b">' + (o.isi || '') + '</div>';
    document.body.append(lp, l);
    const tutup = () => { lp.remove(); l.remove(); if (o.saatTutup) o.saatTutup(); };
    lp.onclick = tutup; $('[data-tutup-laci]', l).onclick = tutup;
    return { el: l, b: $('.laci-b', l), tutup };
  },
  tutupLaci() { $$('.laci, .laci-lapis').forEach((x) => x.remove()); },
  menu(anchor, items) {
    $$('.menu-pop').forEach((x) => x.remove());
    const m = document.createElement('div'); m.className = 'menu-pop';
    m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : it.href ? '<a href="' + esc(it.href) + '" target="' + (it.baru ? '_blank' : '_self') + '" rel="noopener" data-i="' + i + '">' + ik(it.ikon || 'chev-r', 's') + esc(it.label) + '</a>'
      : '<button data-i="' + i + '" class="' + (it.bahaya ? 'bahaya' : '') + '">' + ik(it.ikon || 'chev-r', 's') + esc(it.label) + '</button>').join('');
    document.body.appendChild(m);
    const r = anchor.getBoundingClientRect(); m.style.top = (r.bottom + window.scrollY + 6) + 'px';
    m.style.left = Math.max(8, Math.min(window.innerWidth - m.offsetWidth - 8, r.right - m.offsetWidth)) + 'px';
    m.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const it = items[+b.dataset.i]; m.remove(); if (it.fn) it.fn(); });
    setTimeout(() => document.addEventListener('click', function tutup(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', tutup); } }), 0);
  },
  lihatBerkas(fileId) {
    const lp = document.createElement('div'); lp.className = 'lapis bukti-pop'; lp.innerHTML = '<div class="skel" style="width:min(80vw,600px);height:60vh"></div>';
    document.body.appendChild(lp); lp.onclick = (e) => { if (e.target === lp || e.target.closest('[data-tutup]')) lp.remove(); };
    Q('berkas.ambil', { id: fileId }, { ttl: 600000 }).then((f) => {
      if (f.url) { lp.remove(); window.open(f.url, '_blank', 'noopener'); return; }
      lp.innerHTML = '<div style="display:grid;gap:10px;justify-items:end">' + '<button class="btn kecil" data-tutup>' + ik('x', 's') + 'Tutup</button>' + (/pdf/.test(f.mime) ? '<iframe src="' + f.data + '" title="Bukti"></iframe>' : '<img src="' + f.data + '" alt="Lampiran">') + '</div>';
    }, (er) => { lp.remove(); UI.galat(er); });
  },
  pager(total, hal, per, nama) {
    const jml = Math.max(1, Math.ceil(total / per)); hal = Math.min(hal, jml);
    let nomor = []; for (let i = 1; i <= jml; i++) if (i === 1 || i === jml || Math.abs(i - hal) <= 1) nomor.push(i); else if (nomor[nomor.length - 1] !== '…') nomor.push('…');
    return '<div class="pager" data-pager="' + (nama || '') + '"><div class="baris">Tampilkan <select data-per>' + [10, 25, 50, 100].map((n) => '<option' + (n === per ? ' selected' : '') + '>' + n + '</option>').join('') + '</select> per halaman · ' + total + ' data</div>' +
      '<div class="hal"><button data-hal="' + (hal - 1) + '"' + (hal <= 1 ? ' disabled' : '') + '>' + ik('chev-l', 's') + '</button>' + nomor.map((n) => n === '…' ? '<span>…</span>' : '<button data-hal="' + n + '" class="' + (n === hal ? 'aktif' : '') + '">' + n + '</button>').join('') +
      '<button data-hal="' + (hal + 1) + '"' + (hal >= jml ? ' disabled' : '') + '>' + ik('chev-r', 's') + '</button></div></div>';
  }
};

/* ---------- Form: definisi kolom → HTML, baca nilai, tampilkan galat ---------- */
const Form = {
  medan(d, v) {
    const id = 'f_' + d.k + '_' + Math.random().toString(36).slice(2, 6), nilai = v == null ? (d.awal != null ? d.awal : '') : v, wajib = d.wajib ? ' wajib' : '';
    let inp;
    if (d.jenis === 'textarea') inp = '<textarea id="' + id + '" name="' + d.k + '" rows="' + (d.baris || 4) + '" placeholder="' + esc(d.ph || '') + '"' + (d.mono ? ' style="font-family:var(--f-mono);font-size:13px"' : '') + '>' + esc(nilai) + '</textarea>';
    else if (d.jenis === 'select') inp = '<select id="' + id + '" name="' + d.k + '">' + (d.kosong ? '<option value="">' + esc(d.kosong) + '</option>' : '') + (d.opsi || []).map((o) => { const ov = Array.isArray(o) ? o[0] : o, ol = Array.isArray(o) ? o[1] : o; return '<option value="' + esc(ov) + '"' + (String(ov) === String(nilai) ? ' selected' : '') + '>' + esc(ol) + '</option>'; }).join('') + '</select>';
    else if (d.jenis === 'berkas') inp = '<label class="unggah">' + ik('upload') + '<span><b>Pilih berkas</b><br><small class="muted">' + esc(d.ph || 'JPG, PNG, atau PDF · maks. 5 MB') + '</small></span><input type="file" name="' + d.k + '" accept="' + (d.terima || 'image/jpeg,image/png,application/pdf') + '"></label>';
    else if (d.jenis === 'saklar') inp = '<label class="baris"><span class="saklar"><input type="checkbox" name="' + d.k + '"' + (String(nilai) === 'ya' || nilai === true ? ' checked' : '') + '><span></span></span><span>' + esc(d.teksSaklar || '') + '</span></label>';
    else if (d.jenis === 'sandi') inp = '<div class="sandi-wrap"><input id="' + id + '" type="password" name="' + d.k + '" autocomplete="' + (d.ac || 'new-password') + '" placeholder="' + esc(d.ph || '') + '"><button type="button" class="btn polos ikon kecil" data-intip aria-label="Tampilkan sandi">' + ik('eye', 's') + '</button></div>';
    else inp = '<input id="' + id + '" type="' + (d.jenis || 'text') + '" name="' + d.k + '" value="' + esc(nilai) + '" placeholder="' + esc(d.ph || '') + '"' + (d.ac ? ' autocomplete="' + d.ac + '"' : '') + (d.inputmode ? ' inputmode="' + d.inputmode + '"' : '') + '>';
    return '<div class="medan' + (d.lebar ? ' lebar' : '') + '" data-m="' + d.k + '"><label for="' + id + '" class="' + wajib + '">' + esc(d.label) + '</label>' + inp + (d.bantu ? '<span class="bantu">' + d.bantu + '</span>' : '') + '<span class="galat" hidden></span></div>';
  },
  render(defs, nilai) { nilai = nilai || {}; return '<div class="form-grid">' + defs.map((d) => this.medan(d, nilai[d.k])).join('') + '</div>'; },
  baca(el) {
    const o = {};
    $$('input[name], select[name], textarea[name]', el).forEach((i) => { if (i.type === 'file') return; o[i.name] = i.type === 'checkbox' ? (i.checked ? 'ya' : 'tidak') : i.value.trim(); });
    return o;
  },
  galat(el, er) {
    $$('.medan.salah', el).forEach((m) => { m.classList.remove('salah'); $('.galat', m).hidden = true; });
    let lain = (er && er.message) || 'Terjadi kesalahan.';
    if (er && er.fields) Object.keys(er.fields).forEach((k) => { const m = $('[data-m="' + k + '"]', el); if (m) { m.classList.add('salah'); const g = $('.galat', m); g.textContent = er.fields[k]; g.hidden = false; } });
    UI.toast(lain, 'galat');
    const pertama = $('.medan.salah input, .medan.salah textarea, .medan.salah select', el); if (pertama) pertama.focus();
  }
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-intip]'); if (!b) return; const i = b.parentNode.querySelector('input'); const lihat = i.type === 'password'; i.type = lihat ? 'text' : 'password'; b.innerHTML = ik(lihat ? 'eye-off' : 'eye', 's');
});
document.addEventListener('change', (e) => {
  const i = e.target; if (i.type !== 'file' || !i.closest('.unggah')) return;
  const span = i.closest('.unggah').querySelector('span'); const f = i.files[0]; if (f) span.innerHTML = '<b>' + esc(f.name) + '</b><br><small class="muted">' + (f.size / 1024 / 1024).toFixed(2) + ' MB</small>';
});

/* ---------- Tabel: cari, saring, urut, paginasi — semua di klien ---------- */
const Tabel = {
  /* o: {id, kolom:[{k,label,render(r),urut,kelas}], data, st (state), saring(r), pilih:bool, klik:(r)=>, kosong, kunci} */
  render(o) {
    const st = o.st, q = String(st.q || '').toLowerCase(), per = st.per || 10;
    let rows = o.data.filter((r) => (!o.saring || o.saring(r)) && (!q || JSON.stringify(r).toLowerCase().indexOf(q) >= 0));
    if (st.urut) { const k = st.urut, arah = st.arah === 'turun' ? -1 : 1; rows = rows.slice().sort((a, b) => { const x = a[k], y = b[k]; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x || '').localeCompare(String(y || ''), 'id', { numeric: true })) * arah; }); }
    const total = rows.length, jml = Math.max(1, Math.ceil(total / per)); st.hal = Math.min(st.hal || 1, jml);
    const potong = rows.slice((st.hal - 1) * per, st.hal * per), kunci = o.kunci || 'id';
    st._terlihat = rows;
    const pilih = st.pilih = st.pilih || {};
    const head = (o.pilih ? '<th style="width:36px"><input type="checkbox" class="cek" data-pilih-semua' + (potong.length && potong.every((r) => pilih[r[kunci]]) ? ' checked' : '') + ' aria-label="Pilih semua"></th>' : '') +
      o.kolom.map((c) => '<th class="' + (c.urut !== false ? 'urut ' : '') + (c.kelas || '') + '" data-urut="' + c.k + '">' + esc(c.label) + (st.urut === c.k ? '<span class="panah">' + (st.arah === 'turun' ? '▼' : '▲') + '</span>' : '') + '</th>').join('');
    const badan = potong.length ? potong.map((r) => '<tr class="' + (o.klik ? 'klik' : '') + '" data-id="' + esc(r[kunci]) + '">' + (o.pilih ? '<td><input type="checkbox" class="cek" data-pilih="' + esc(r[kunci]) + '"' + (pilih[r[kunci]] ? ' checked' : '') + '></td>' : '') +
      o.kolom.map((c) => '<td class="' + (c.kelas || '') + '">' + (c.render ? c.render(r) : esc(r[c.k])) + '</td>').join('') + '</tr>').join('')
      : '<tr class="kosong"><td colspan="' + (o.kolom.length + (o.pilih ? 1 : 0)) + '">' + esc(o.kosong || 'Belum ada data.') + '</td></tr>';
    return '<div class="tabel-wrap"><table class="tabel"><thead><tr>' + head + '</tr></thead><tbody>' + badan + '</tbody></table></div>' + (total > 10 ? UI.pager(total, st.hal, per, o.id) : '<div class="pager"><span>' + total + ' data</span></div>');
  },
  /* Pasang perilaku (delegasi) — panggil sekali per render halaman */
  ikat(ctx, o, gambarUlang) {
    const st = o.st, kunci = o.kunci || 'id';
    ctx.on('click', 'th[data-urut]', (e, th) => { const k = th.dataset.urut; if (st.urut === k) st.arah = st.arah === 'turun' ? 'naik' : 'turun'; else { st.urut = k; st.arah = 'naik'; } gambarUlang(); });
    ctx.on('click', '[data-hal]', (e, b) => { if (b.disabled) return; st.hal = +b.dataset.hal; gambarUlang(); });
    ctx.on('change', '[data-per]', (e, s) => { st.per = +s.value; st.hal = 1; gambarUlang(); });
    ctx.on('change', '[data-pilih]', (e, c) => { st.pilih[c.dataset.pilih] = c.checked; if (!c.checked) delete st.pilih[c.dataset.pilih]; gambarUlang(); });
    ctx.on('change', '[data-pilih-semua]', (e, c) => { const per = st.per || 10; st._terlihat.slice((st.hal - 1) * per, st.hal * per).forEach((r) => { if (c.checked) st.pilih[r[kunci]] = true; else delete st.pilih[r[kunci]]; }); gambarUlang(); });
    if (o.klik) ctx.on('click', 'tr.klik', (e, tr) => { if (e.target.closest('input, button, a')) return; const r = o.data.find((x) => String(x[kunci]) === tr.dataset.id); if (r) o.klik(r); });
  },
  terpilih(st) { return Object.keys(st.pilih || {}).filter((k) => st.pilih[k]); }
};

/* ====================== GRAFIK SVG (tanpa pustaka) ====================== */
const WARNA = ['#FFC929', '#2563EB', '#16A34A', '#1E2227', '#D97706', '#DC2626', '#8B5CF6', '#0891B2'];
const Grafik = {
  batang(data, o) {
    o = o || {}; const W = o.W || 360, H = o.H || 220, L = 34, B = 26, Tp = 8, maks = Math.max(1, ...data.map((d) => d.n)), langkah = Grafik._langkah(maks), atas = Math.ceil(maks / langkah) * langkah;
    const lebar = (W - L - 8) / data.length, bw = Math.min(34, lebar * .58);
    let s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Grafik batang') + '">';
    for (let v = 0; v <= atas; v += langkah) { const y = H - B - (v / atas) * (H - B - Tp); s += '<line x1="' + L + '" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="#EEF0F3"/><text x="' + (L - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + (o.rp ? Grafik._ringkas(v) : v) + '</text>'; }
    data.forEach((d, i) => { const h = (d.n / atas) * (H - B - Tp), x = L + i * lebar + (lebar - bw) / 2, y = H - B - h;
      s += '<rect class="batang-bar" x="' + x + '" y="' + y + '" width="' + bw + '" height="' + Math.max(0, h) + '" rx="5" fill="' + (o.warna || '#FFC929') + '"><title>' + esc(d.label) + ': ' + (o.rp ? rupiah(d.n) : d.n) + '</title></rect>' +
        '<text x="' + (x + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(d.label) + '</text>'; });
    return s + '</svg>';
  },
  donat(data, o) {
    o = o || {}; const total = data.reduce((s, d) => s + d.n, 0), R = 70, r = 46, C = 90; let a = -Math.PI / 2, s = '<svg class="grafik" viewBox="0 0 180 180" style="max-width:220px;margin:auto" role="img" aria-label="' + esc(o.label || 'Diagram donat') + '">';
    if (!total) s += '<circle cx="' + C + '" cy="' + C + '" r="' + (R + r) / 2 + '" fill="none" stroke="#EEF0F3" stroke-width="' + (R - r) + '"/>';
    data.forEach((d, i) => { if (!d.n) return; const sudut = d.n / total * Math.PI * 2, b = a + sudut, besar = sudut > Math.PI ? 1 : 0;
      const p = (rad, ang) => (C + rad * Math.cos(ang)).toFixed(2) + ' ' + (C + rad * Math.sin(ang)).toFixed(2);
      s += sudut >= Math.PI * 2 - .001 ? '<circle cx="' + C + '" cy="' + C + '" r="' + (R + r) / 2 + '" fill="none" stroke="' + (d.w || WARNA[i]) + '" stroke-width="' + (R - r) + '"><title>' + esc(d.label) + ': ' + d.n + '</title></circle>'
        : '<path d="M' + p(R, a) + ' A' + R + ' ' + R + ' 0 ' + besar + ' 1 ' + p(R, b) + ' L' + p(r, b) + ' A' + r + ' ' + r + ' 0 ' + besar + ' 0 ' + p(r, a) + 'Z" fill="' + (d.w || WARNA[i]) + '"><title>' + esc(d.label) + ': ' + d.n + '</title></path>'; a = b; });
    s += '<text x="' + C + '" y="' + (C - 2) + '" text-anchor="middle" style="font-size:24px;font-weight:700;fill:#1E2227;font-family:var(--f-judul)">' + total + '</text><text x="' + C + '" y="' + (C + 16) + '" text-anchor="middle">' + esc(o.tengah || 'total') + '</text></svg>';
    return s + '<div class="legenda">' + data.map((d, i) => '<span><i style="background:' + (d.w || WARNA[i]) + '"></i>' + esc(d.label) + ' (' + d.n + ')</span>').join('') + '</div>';
  },
  hbatang(data, o) {
    o = o || {}; data = data.slice(0, 7); const W = 360, baris = 34, L = 118, H = Math.max(80, data.length * baris + 24), maks = Math.max(1, ...data.map((d) => d.n));
    let s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Grafik batang horizontal') + '">';
    data.forEach((d, i) => { const y = 8 + i * baris, w = (d.n / maks) * (W - L - 36);
      s += '<text x="' + (L - 8) + '" y="' + (y + 16) + '" text-anchor="end">' + esc(String(d.nama).length > 18 ? String(d.nama).slice(0, 17) + '…' : d.nama) + '</text>' +
        '<rect x="' + L + '" y="' + (y + 4) + '" width="' + Math.max(4, w) + '" height="18" rx="6" fill="' + WARNA[i % WARNA.length] + '"><title>' + esc(d.nama) + ': ' + d.n + '</title></rect>' +
        '<text x="' + (L + Math.max(4, w) + 6) + '" y="' + (y + 17) + '" style="font-weight:600;fill:#1E2227">' + d.n + '</text>'; });
    return s + '</svg>';
  },
  _langkah(m) { const kasar = m / 5, p = Math.pow(10, Math.floor(Math.log10(kasar || 1))), n = kasar / p; return Math.max(1, (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p); },
  _ringkas(v) { return v >= 1e6 ? (v / 1e6).toFixed(v % 1e6 ? 1 : 0) + 'jt' : v >= 1e3 ? Math.round(v / 1e3) + 'rb' : v; }
};

/* ====================== KWITANSI PDF (dibuat di browser, 0 kuota Drive) ====================== */
const Kwitansi = {
  async cetak(g) {
    try {
      Muat.mulai();
      await Promise.all([muatSkrip('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'), muatSkrip('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js')]);
      const { jsPDF } = window.jspdf, d = new jsPDF({ unit: 'mm', format: 'a5', orientation: 'landscape' }), W = 210;
      d.setFillColor(30, 34, 39); d.rect(0, 0, W, 24, 'F'); d.setFillColor(255, 201, 41); d.rect(0, 24, W, 1.5, 'F');
      d.setTextColor(255, 255, 255); d.setFont('helvetica', 'bold'); d.setFontSize(15); d.text('KWITANSI PEMBAYARAN', 12, 11);
      d.setFont('helvetica', 'normal'); d.setFontSize(9); d.text(String(g.portal || 'Portal Arsip Digital'), 12, 17);
      d.setFont('helvetica', 'bold'); d.setTextColor(255, 201, 41); d.setFontSize(11); d.text(g.no_kwitansi, W - 12, 11, { align: 'right' });
      d.setTextColor(200, 205, 210); d.setFont('helvetica', 'normal'); d.setFontSize(8.5); d.text('Tanggal verifikasi: ' + String(g.verified_at || '').slice(0, 10), W - 12, 17, { align: 'right' });
      d.setTextColor(30, 34, 39); let y = 36; const baris = (l, v) => { d.setFont('helvetica', 'normal'); d.setTextColor(107, 114, 128); d.text(l, 12, y); d.setTextColor(30, 34, 39); d.setFont('helvetica', 'bold'); d.text(String(v || '-'), 52, y); y += 6.5; };
      d.setFontSize(9.5); baris('Diterima dari', g.nama); baris('Instansi', g.instansi); baris('Kode pesanan', g.kode_pesanan); baris('Metode', (g.metode || '') + (g.no_referensi ? ' · ' + g.no_referensi : ''));
      y += 2; d.setFillColor(243, 244, 246); d.rect(12, y, 140, 7, 'F'); d.setFontSize(8.5); d.setTextColor(75, 85, 99); d.text('RINCIAN', 14, y + 4.8); d.text('JUMLAH', 150, y + 4.8, { align: 'right' }); y += 11;
      d.setTextColor(30, 34, 39); d.setFont('helvetica', 'normal'); d.setFontSize(9.5);
      g.item.slice(0, 9).forEach((it) => { d.text(String(it.nama).slice(0, 60), 14, y); d.text(rupiah(it.jumlah), 150, y, { align: 'right' }); y += 6; });
      if (g.item.length > 9) { d.text('… dan ' + (g.item.length - 9) + ' tagihan lain', 14, y); y += 6; }
      if (g.kelebihan) { d.text('Kelebihan bayar (dicatat)', 14, y); d.text(rupiah(g.kelebihan), 150, y, { align: 'right' }); y += 6; }
      d.setDrawColor(229, 231, 235); d.line(12, y - 2, 152, y - 2); d.setFont('helvetica', 'bold'); d.setFontSize(11); d.text('TOTAL', 14, y + 4); d.text(rupiah(g.total + (g.kelebihan || 0)), 150, y + 4, { align: 'right' });
      const qr = window.qrcode(0, 'M'); qr.addData(g.qr || g.kode_qr); qr.make(); const n = qr.getModuleCount(), ukuran = 40, sel = ukuran / n, x0 = W - 12 - ukuran, y0 = 34;
      d.setFillColor(30, 34, 39); for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d.rect(x0 + c * sel, y0 + r * sel, sel + .02, sel + .02, 'F');
      d.setFont('helvetica', 'normal'); d.setFontSize(7.5); d.setTextColor(107, 114, 128); d.text('Pindai untuk cek keaslian', x0 + ukuran / 2, y0 + ukuran + 4, { align: 'center' });
      d.setFontSize(9); d.setTextColor(30, 34, 39); d.text('Diverifikasi oleh', x0 + ukuran / 2, y0 + ukuran + 16, { align: 'center' }); d.setFont('helvetica', 'bold'); d.text(String(g.verified_by || '-'), x0 + ukuran / 2, y0 + ukuran + 22, { align: 'center' });
      d.setFont('helvetica', 'normal'); d.setFontSize(7.5); d.setTextColor(150, 150, 150); d.text('Dokumen elektronik sah tanpa tanda tangan basah. Kode: ' + (g.kode_qr || ''), 12, 142);
      d.save(g.no_kwitansi + '.pdf'); UI.toast('Kwitansi diunduh', 'ok');
    } catch (e) { UI.galat(e); } finally { Muat.selesai(); }
  }
};

/* ====================== SHELL (publik & internal) ====================== */
const Shell = {
  tata: '',
  pasang(tata, id) {
    if (this.tata === tata && $('#isi')) { if (tata === 'publik') this.tandaiPublik(id); return; }
    this.tata = tata; const app = $('#app');
    if (tata === 'polos') app.innerHTML = '<main id="isi"></main>';
    else if (tata === 'publik') app.innerHTML = this.htmlPublik() + '<main class="pub-main" id="isi"></main>' + this.htmlKaki();
    else { app.innerHTML = this.htmlInternal(); this.ikatInternal(); }
    if (tata === 'publik') this.ikatPublik();
  },
  setelan() { return (Sesi.boot && Sesi.boot.setelan) || (Data.intip('publik.katalog', {}) || {}).setelan || {}; },
  htmlPublik() {
    const kunci = (l) => Sesi.me ? '' : ik('lock', 's');
    return '<header class="pub-top"><div class="isi"><a class="pub-logo" href="#/"><span class="logo-kotak">' + ik('folder') + '</span>Arsip Digital</a>' +
      '<nav class="pub-nav" id="pubNav"><a href="#/beranda" data-p="beranda">Beranda</a><a href="#/produk" data-p="produk">Produk</a><a href="#/demo" data-p="demo">Demo</a>' +
      '<a href="#/karya" data-p="karya">Karya ' + kunci() + '</a><a href="#/panduan" data-p="panduan">Panduan ' + kunci() + '</a><a href="#/helpdesk" data-p="helpdesk">Helpdesk ' + kunci() + '</a></nav>' +
      '<div class="baris kanan" style="flex-wrap:nowrap"><a class="btn polos sembunyi-hp" href="#/lacak">' + ik('search', 's') + 'Lacak Pesanan</a>' +
      (Sesi.me ? '<a class="btn primer" href="#/' + Router.awal() + '">' + ik('grid', 's') + 'Dashboard</a>' : '<a class="btn primer" href="#/masuk">Masuk</a>') +
      '<button class="btn polos ikon hanya-hp" id="pubMenu" aria-label="Menu">' + ik('menu') + '</button></div></div></header>';
  },
  htmlKaki() {
    const s = this.setelan();
    return '<footer class="pub-foot"><div class="isi"><div class="tumpuk"><b>' + esc(s.NAMA_PORTAL || 'Portal Arsip Digital Achmad Syarifudin') + '</b>' +
      '<div class="baris kecil">' + (s.WA_ADMIN ? '<a href="' + waLink(s.WA_ADMIN) + '" target="_blank" rel="noopener">' + ik('chat', 's') + ' WhatsApp: ' + esc(s.WA_ADMIN) + '</a>' : '') +
      (s.EMAIL_ADMIN ? '<a href="mailto:' + esc(s.EMAIL_ADMIN) + '">' + ik('mail', 's') + ' ' + esc(s.EMAIL_ADMIN) + '</a>' : '') + '</div></div>' +
      '<nav class="baris" style="gap:18px"><a href="#/">Beranda</a><a href="#/produk">Produk</a><a href="#/demo">Demo</a><a href="#/lacak">Lacak Pesanan</a><a href="#/pesan">Pesan Aplikasi</a><button class="btn kecil" id="btnPasang" hidden>' + ik('smartphone', 's') + 'Pasang di HP</button></nav></div>' +
      '<div class="bawah"><div class="isi">© ' + new Date().getFullYear() + ' ' + esc(s.NAMA_PORTAL || 'Portal Arsip Digital Achmad Syarifudin') + '. Seluruh hak dilindungi.</div></div></footer>';
  },
  ikatPublik() {
    const m = $('#pubMenu'); if (m) m.onclick = () => $('#pubNav').classList.toggle('buka');
    $$('#pubNav a').forEach((a) => a.addEventListener('click', () => $('#pubNav').classList.remove('buka')));
    PWA.tombol();
  },
  tandaiPublik(id) { $$('#pubNav a').forEach((a) => a.classList.toggle('aktif', a.dataset.p === id || (id === 'beranda' && a.dataset.p === 'beranda'))); },
  htmlInternal() {
    const b = Sesi.boot || {}, me = Sesi.me || {}, menu = b.menu || [], st = this.setelan(); let grup = '', nav = '';
    menu.forEach((m) => { if (m.grup !== grup) { grup = m.grup; nav += '<div class="sb-grup">' + esc(grup) + '</div>'; }
      nav += '<a class="mn" href="#/' + m.id + '" data-mn="' + m.id + '" title="' + esc(m.label) + '">' + ik(m.ikon) + '<span class="lbl-mn">' + esc(m.label) + '</span>' + (m.badge ? '<span class="hitung" data-badge="' + m.badge + '" hidden></span>' : '') + '</a>'; });
    const bawah = (Sesi.staf() ? [['dashboard', 'grid', 'Beranda'], ['perpustakaan', 'apps', 'Aplikasi'], ['pesanan', 'clipboard', 'Pesanan', 'pesanan'], ['helpdesk', 'headset', 'Helpdesk', 'tiket']]
      : [['beranda-tamu', 'home', 'Beranda'], ['pesanan-saya', 'clipboard', 'Pesanan'], ['helpdesk', 'headset', 'Helpdesk', 'tiket'], ['panduan', 'book', 'Panduan']]);
    return '<div class="shell' + (localStorage.getItem('pad_ciut') === '1' ? ' ciut' : '') + '" id="shell">' +
      '<aside class="sb" id="sb"><a class="sb-logo" href="#/' + Router.awal() + '"><span class="logo-kotak">' + ik('folder') + '</span><span><b>Arsip Digital</b><small>Achmad Syarifudin</small></span></a>' + nav +
      '<div class="sb-bawah"><a class="sb-bantu" href="#/produk"><span class="ikon-kotak">' + ik('help') + '</span><div><b>Situs publik</b><br><small style="color:#9CA3AF">Produk, demo & lacak</small></div></a>' +
      '<a class="mn" href="javascript:void 0" id="btnKeluar">' + ik('logout') + '<span class="lbl-mn">Keluar</span></a></div></aside>' +
      '<div class="utama"><header class="hdr"><button class="btn polos ikon" id="btnSb" aria-label="Menu samping">' + ik('sidebar') + '</button>' +
      '<span class="ruang">' + esc(st.NAMA_INSTANSI || 'Portal Achmad Syarifudin') + '</span>' +
      '<label class="cari" id="cariWrap"><span class="sr">Cari</span>' + ik('search') + '<input class="inp" id="cariGlobal" placeholder="Cari di halaman ini…" autocomplete="off"></label>' +
      '<div class="baris kanan" style="flex-wrap:nowrap;gap:6px"><span id="statusNet" class="badge bahaya" hidden>Offline</span><button class="btn polos ikon hanya-hp" id="btnCariHp" aria-label="Cari">' + ik('search') + '</button>' +
      (Sesi.staf() ? '<button class="btn primer ikon" id="btnTambah" aria-label="Tambah cepat">' + ik('plus') + '</button>' : '') +
      '<button class="btn ikon lonceng" id="btnLonceng" aria-label="Notifikasi">' + ik('bell') + '<span class="titik-merah" id="titikLonceng" hidden></span></button>' +
      '<button class="profil" id="btnProfil"><span class="avatar">' + esc(inisial(me.nama)) + '</span><div><b>' + esc(me.nama || '') + '</b><small>' + esc(me.role || '') + '</small></div></button></div></header>' +
      '<main class="konten" id="isi"></main></div>' +
      '<aside class="rel"><button id="relTugas">' + '<span class="ikon-kotak">' + ik('check-circle') + '</span>Tugas</button><button id="relCatatan"><span class="ikon-kotak biru">' + ik('note') + '</span>Catatan</button>' +
      '<button id="relFolder"><span class="ikon-kotak hijau">' + ik('folder') + '</span>Folder</button></aside>' +
      '<nav class="navbawah">' + bawah.map((x) => '<a href="#/' + x[0] + '" data-mn="' + x[0] + '">' + ik(x[1]) + x[2] + (x[3] ? '<span class="hitung" data-badge="' + x[3] + '" hidden></span>' : '') + '</a>').join('') +
      '<button id="btnMenuHp">' + ik('menu') + 'Menu</button></nav></div>';
  },
  ikatInternal() {
    const sh = $('#shell'), hp = () => window.innerWidth < 1024;
    const tutupLaci = () => { sh.classList.remove('laci-buka'); const t = $('.sb-tutup'); if (t) t.remove(); };
    const bukaLaci = () => { sh.classList.add('laci-buka'); const t = document.createElement('div'); t.className = 'sb-tutup'; t.onclick = tutupLaci; sh.appendChild(t); };
    $('#btnSb').onclick = () => { if (hp()) bukaLaci(); else { sh.classList.toggle('ciut'); localStorage.setItem('pad_ciut', sh.classList.contains('ciut') ? '1' : '0'); } };
    $('#btnMenuHp').onclick = bukaLaci; $$('#sb a.mn').forEach((a) => a.addEventListener('click', () => { if (hp()) tutupLaci(); }));
    $('#btnKeluar').onclick = () => UI.konfirmasi('Keluar dari portal?', 'Anda perlu masuk kembali untuk membuka menu internal.', 'Keluar').then((y) => y && Sesi.keluar());
    const cari = $('#cariGlobal');
    cari.addEventListener('input', debounce(() => { if (!Router.kini) return; const st = HST.get(Router.kini.id); st.q = cari.value; st.hal = 1; Router.tampilkan({ diam: true, pertahankan: true }); }, 160));
    $('#btnCariHp').onclick = () => { const w = $('#cariWrap'); w.classList.toggle('buka'); if (w.classList.contains('buka')) cari.focus(); };
    cari.addEventListener('blur', () => { if (!cari.value) $('#cariWrap').classList.remove('buka'); });
    $('#btnProfil').onclick = (e) => UI.menu(e.currentTarget, [{ label: 'Profil & ganti sandi', ikon: 'user-cog', fn: () => Halaman.pengaturan && Akun.profil() }, { label: 'Situs publik', ikon: 'home', href: '#/beranda' }, '-',
      { label: 'Keluar', ikon: 'logout', bahaya: true, fn: () => Sesi.keluar() }]);
    $('#btnLonceng').onclick = (e) => {
      const b = (Sesi.boot && Sesi.boot.badge) || {}, it = [];
      if (Sesi.staf()) { it.push({ label: (b.pesanan || 0) + ' pesanan menunggu review', ikon: 'clipboard', href: '#/pesanan' }, { label: (b.tiket || 0) + ' tiket open', ikon: 'headset', href: '#/helpdesk' }, { label: (b.bayar || 0) + ' bukti bayar menunggu', ikon: 'receipt', href: '#/tagihan' }); }
      else it.push({ label: (b.tiket || 0) + ' tiket belum selesai', ikon: 'headset', href: '#/helpdesk' }, { label: (b.pesanan || 0) + ' pesanan berjalan', ikon: 'clipboard', href: '#/pesanan-saya' });
      UI.menu(e.currentTarget, it);
    };
    const tb = $('#btnTambah');
    if (tb) tb.onclick = (e) => UI.menu(e.currentTarget, [{ label: 'Tambah aplikasi', ikon: 'apps', fn: () => Koleksi.form('app') }, { label: 'Tambah Master Prompt', ikon: 'sparkles', fn: () => Koleksi.form('prompt') },
      { label: 'Tambah Skill Jenius', ikon: 'brain', fn: () => Koleksi.form('skill') }, { label: 'Tambah panduan', ikon: 'book', fn: () => Koleksi.form('panduan') }, { label: 'Catat pesanan', ikon: 'clipboard', href: '#/pesan' }]);
    $('#relTugas').onclick = $('#btnLonceng').onclick;
    $('#relCatatan').onclick = () => { const k = 'pad_catatan_' + Sesi.uid(); UI.modal({ judul: 'Catatan cepat', isi: '<textarea class="inp" id="catatanCepat" rows="10" placeholder="Tulis catatan pribadi. Tersimpan di perangkat ini.">' + esc(localStorage.getItem(k) || '') + '</textarea>', tombol: 'Simpan', ok: () => { localStorage.setItem(k, $('#catatanCepat').value); UI.toast('Catatan disimpan', 'ok'); } }); };
    $('#relFolder').onclick = (e) => { const f = (Sesi.boot && Sesi.boot.folder) || []; if (!f.length) return UI.toast('Folder Drive hanya untuk Superadmin.'); UI.menu(e.currentTarget, f.map((x) => ({ label: x.label, ikon: 'folder', href: x.url, baru: true }))); };
    this.badge(); Polling.mulai();
  },
  tandaiMenu(id) { $$('[data-mn]').forEach((a) => a.classList.toggle('aktif', a.dataset.mn === id)); const c = $('#cariGlobal'); if (c && Router.kini) c.value = HST.get(id).q || ''; },
  badge() {
    const b = (Sesi.boot && Sesi.boot.badge) || {}; let ada = 0;
    $$('[data-badge]').forEach((x) => { const n = b[x.dataset.badge] || 0; x.textContent = n > 99 ? '99+' : n; x.hidden = !n; ada += n; });
    const t = $('#titikLonceng'); if (t) t.hidden = !ada;
  },
  statusJaringan(on) { const s = $('#statusNet'); if (s) s.hidden = on; },
  gambarUlang() { const t = this.tata; this.tata = ''; this.pasang(t, Router.kini && Router.kini.id); }
};

/* Polling adaptif: hanya angka badge, hanya saat tab terlihat (60 dtk aktif / 180 dtk diam) */
const Polling = {
  terakhir: Date.now(), aktif: Date.now(), t: null,
  mulai() {
    if (this.t) return;
    ['mousemove', 'keydown', 'touchstart', 'scroll'].forEach((ev) => document.addEventListener(ev, () => { this.aktif = Date.now(); }, { passive: true }));
    this.t = setInterval(() => {
      if (document.hidden || !Sesi.me || !Sesi.boot) return;
      const jarak = Date.now() - this.aktif > 120000 ? 180000 : 60000; if (Date.now() - this.terakhir < jarak) return;
      this.terakhir = Date.now();
      API.panggil('notif.ringkas', {}, { diam: true }).then((b) => { if (Sesi.boot && hashData(b) !== hashData(Sesi.boot.badge)) { Sesi.boot.badge = b; Shell.badge(); } }).catch(() => { });
    }, 15000);
  }
};

/* ====================== PWA: service worker + tombol pasang ====================== */
const PWA = {
  prompt: null,
  init() {
    if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { }));
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.prompt = e; this.tombol(); });
  },
  tombol() { const b = $('#btnPasang'); if (!b) return; b.hidden = !this.prompt; b.onclick = async () => { if (!this.prompt) return; this.prompt.prompt(); await this.prompt.userChoice; this.prompt = null; b.hidden = true; }; }
};

/* Prefetch niat: kursor/jari mendekati tautan menu → muat data halaman itu lebih dulu */
const niatTerakhir = {};
['mouseover', 'touchstart', 'focusin'].forEach((ev) => document.addEventListener(ev, (e) => {
  const a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.me) return;
  const id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
  if (!d || !d.muat || Date.now() - (niatTerakhir[id] || 0) < 30000) return;
  if (d.peran && d.peran.indexOf(Sesi.me.role) < 0) return;
  niatTerakhir[id] = Date.now(); Data.prefetch(d.muat({}), true);
}, { passive: true }));

/* ====================== BOOT ====================== */
function mulaiApp() {
  PWA.init(); Sesi.muat();
  if (!CFG.GAS_API_URL || /XXXX|GANTI/.test(CFG.GAS_API_URL)) { $('#app').innerHTML = '<main id="isi" style="padding:24px"></main>'; $('#isi').innerHTML = UI.galatHal({ code: 'SETUP', message: 'Konfigurasi belum lengkap: isi GAS_API_URL di js/config.js dengan URL Web App (/exec), lalu push ulang ke GitHub.' }); return; }
  API.hangatkan(Sesi.me ? 'admin' : 'publik');
  const bootLama = Sesi.bootTersimpan();
  if (Sesi.token && bootLama) {                                       // F5 tanpa menunggu: gambar dari boot tersimpan, segarkan diam-diam
    Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); Router.tampilkan();
    Data._antre('auth.boot', {}, true).then((b) => {                   // bergabung 1 batch dengan revalidasi halaman
      if (b && b.tokenBaru) Sesi.simpanToken(b.tokenBaru); if (hashData(b) !== hashData(bootLama)) { const menuBeda = hashData(b.menu) !== hashData(bootLama.menu); Sesi.terapkanBoot(b); if (menuBeda) Shell.gambarUlang(); else Shell.badge(); } })
      .catch((er) => { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); });
    prefetchPeran();
  } else if (Sesi.token) {
    Data.pulihkanSesi();
    Sesi.muatBoot().then(() => { Shell.tata = ''; Router.tampilkan(); prefetchPeran(); }, (er) => { if (er.code === 'AUTH_REQUIRED') { Sesi.hapus(); } Router.tampilkan(); });
    const r = Router.urai(); if (Halaman[r.id] && Halaman[r.id].akses === 'publik') Router.tampilkan(); else { $('#app').innerHTML = '<main id="isi" style="padding:28px"></main>'; $('#isi').innerHTML = UI.kerangka(); }
  } else { Data.pulihkanSesi(); Router.tampilkan(); Data.prefetch([['publik.katalog', {}]]); }
}
function prefetchPeran() {
  const menu = (Sesi.boot && Sesi.boot.menu) || [];
  Data.prefetch(menu.slice(0, 6).reduce((a, m) => { const d = Halaman[m.id]; return d && d.muat ? a.concat(d.muat({})) : a; }, []));
}
document.addEventListener('DOMContentLoaded', mulaiApp);
