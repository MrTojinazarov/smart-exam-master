/* SMART EXAM MASTER — umumiy yordamchi funksiyalar.
 * Barcha modullar klassik <script> sifatida yuklanadi (file:// rejimida ham ishlashi uchun),
 * shuning uchun global `SEM` nom maydonidan foydalaniladi. */
(function (root) {
  'use strict';
  const SEM = (root.SEM = root.SEM || {});

  /** Kriptografik jihatdan kuchli tasodifiy butun son [0, max) */
  function randInt(max) {
    if (max <= 0) return 0;
    const c = root.crypto;
    if (c && c.getRandomValues) {
      // rejection sampling — bir tekis taqsimot uchun
      const limit = Math.floor(0x100000000 / max) * max;
      const buf = new Uint32Array(1);
      do { c.getRandomValues(buf); } while (buf[0] >= limit);
      return buf[0] % max;
    }
    return Math.floor(Math.random() * max);
  }

  /** Fisher–Yates (Durstenfeld) aralashtirish. Yangi massiv qaytaradi. */
  function shuffle(arr, rnd = randInt) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = rnd(i + 1);
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function uid(prefix = 'id') {
    const c = root.crypto;
    if (c && c.randomUUID) return prefix + '_' + c.randomUUID().replace(/-/g, '').slice(0, 16);
    let s = '';
    for (let i = 0; i < 16; i++) s += randInt(16).toString(16);
    return prefix + '_' + s;
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /** Matnni xavfsiz HTML'ga aylantiradi, qator ko'chishlarini saqlaydi */
  function textToHtml(s) {
    return escapeHtml(s).replace(/\n/g, '<br>');
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function round(v, d = 0) { const p = Math.pow(10, d); return Math.round(v * p) / p; }

  function formatDuration(ms) {
    const s = Math.max(0, Math.round(ms / 1000));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
  }

  const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'];
  function formatDate(ts, withTime = true) {
    if (!ts) return '—';
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    const base = `${d.getDate()}-${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    return withTime ? `${base}, ${pad(d.getHours())}:${pad(d.getMinutes())}` : base;
  }

  function relativeTime(ts) {
    if (!ts) return 'hali yo‘q';
    const diff = Date.now() - ts;
    const min = Math.round(diff / 60000);
    if (min < 1) return 'hozirgina';
    if (min < 60) return `${min} daqiqa oldin`;
    const h = Math.round(min / 60);
    if (h < 24) return `${h} soat oldin`;
    const d = Math.round(h / 24);
    if (d < 30) return `${d} kun oldin`;
    return formatDate(ts, false);
  }

  function debounce(fn, ms) {
    let t;
    return function (...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), ms); };
  }

  function chunk(arr, size) {
    const out = [];
    for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
    return out;
  }

  function deepClone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }

  function dateStamp() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}`;
  }

  /** SheetJS kutubxonasini faqat kerak bo‘lganda yuklash (ilova tezroq ochiladi).
   *  Klassik <script> tegi — file:// rejimida ham ishlaydi. */
  let xlsxPromise = null;
  function ensureXLSX() {
    if (root.XLSX) return Promise.resolve(root.XLSX);
    if (xlsxPromise) return xlsxPromise;
    xlsxPromise = new Promise((resolve, reject) => {
      const sc = document.createElement('script');
      sc.src = 'assets/vendor/xlsx.full.min.js';
      sc.onload = () => (root.XLSX ? resolve(root.XLSX) : reject(new Error('SheetJS yuklanmadi')));
      sc.onerror = () => { xlsxPromise = null; reject(new Error('Excel kutubxonasi (assets/vendor/xlsx.full.min.js) topilmadi')); };
      document.head.appendChild(sc);
    });
    return xlsxPromise;
  }

  SEM.util = {
    ensureXLSX,
    randInt, shuffle, uid, escapeHtml, textToHtml, clamp, round, formatDuration,
    formatDate, relativeTime, debounce, chunk, deepClone, downloadBlob, dateStamp,
  };
})(typeof window !== 'undefined' ? window : globalThis);
