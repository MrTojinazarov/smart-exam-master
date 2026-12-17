/* SMART EXAM MASTER — interfeys yordamchilari: ikonalar, modal oynalar, xabarlar,
 * mavzu (yorug‘/qorong‘i), virtual klaviatura va 100vh tuzatishlari. */
(function (root) {
  'use strict';
  const SEM = (root.SEM = root.SEM || {});
  const esc = (s) => SEM.util.escapeHtml(s);

  /* ---------- Ikonalar (inline SVG, tashqi fayl/CDN yo‘q) ---------- */
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
    quiz: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m7 9 1.5 1.5L11 8"/><path d="M13.5 9.5H17"/><path d="m7 15 1.5 1.5L11 14"/><path d="M13.5 15.5H17"/>',
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    mixed: '<path d="M16 3h5v5"/><path d="M4 20 21 3"/><path d="M21 16v5h-5"/><path d="m15 15 6 6"/><path d="M4 4l5 5"/>',
    review: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
    chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    archive: '<rect x="2" y="4" width="20" height="5" rx="1"/><path d="M4 9v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9"/><path d="M10 13h4"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    checkCircle: '<circle cx="12" cy="12" r="9.5"/><path d="m8 12.5 2.5 2.5L16 9.5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    xCircle: '<circle cx="12" cy="12" r="9.5"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7v5l3 2"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    play: '<path d="M6 4l14 8-14 8Z"/>',
    flag: '<path d="M4 22V4"/><path d="M4 4h12l-2 4 2 4H4"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>',
    chevL: '<path d="m15 18-6-6 6-6"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4Z"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m4.9 19.1 1.4-1.4"/><path d="m17.7 6.3 1.4-1.4"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
    target: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="1.5"/>',
    trophy: '<path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0Z"/><path d="M17 5h3v2a3 3 0 0 1-3 3"/><path d="M7 5H4v2a3 3 0 0 0 3 3"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',
    redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 15-6.7L21 13"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    wifiOff: '<path d="M2 2l20 20"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M5 12.9a10 10 0 0 1 5.2-2.8"/><path d="M19 12.9a10 10 0 0 0-2.3-1.6"/><path d="M2 8.8a15 15 0 0 1 4.2-2.7"/><path d="M22 8.8A15 15 0 0 0 11 5"/><path d="M12 20h.01"/>',
  };
  function icon(name, cls = 'ico') {
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${P[name] || ''}</svg>`;
  }

  /* ---------- Toast ---------- */
  function toast(msg, type = '', ms = 2800) {
    let box = document.querySelector('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const t = document.createElement('div');
    t.className = 'toast ' + type;
    t.innerHTML = (type === 'good' ? icon('checkCircle') : type === 'bad' ? icon('alert') : icon('info')) + `<span>${esc(msg)}</span>`;
    box.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms);
  }

  /* ---------- Modal ---------- */
  let modalStack = [];
  /**
   * @param {{title:string, body:string, actions?:Array<{label,cls?,value,close?}>, onMount?:Function, dismissible?:boolean}} o
   * @returns {Promise<any>} tanlangan action qiymati (yopilganda null)
   */
  function modal(o) {
    return new Promise((resolve) => {
      const prevFocus = document.activeElement;
      const ov = document.createElement('div');
      ov.className = 'overlay';
      const actions = (o.actions || [{ label: 'Yopish', value: null }]).map((a, i) =>
        `<button type="button" class="btn ${a.cls || ''}" data-mi="${i}">${a.label}</button>`).join('');
      ov.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="mdl-t">
        <div class="modal-head"><h2 id="mdl-t">${o.title || ''}</h2>
          <button type="button" class="btn btn-ghost btn-icon" data-close aria-label="Yopish">${icon('x')}</button></div>
        <div class="modal-body">${o.body || ''}</div>
        ${actions ? `<div class="modal-foot">${actions}</div>` : ''}</div>`;
      document.body.appendChild(ov);
      document.body.style.overflow = 'hidden';
      const done = (val) => {
        ov.remove();
        modalStack = modalStack.filter((m) => m !== ov);
        if (!modalStack.length) document.body.style.overflow = '';
        document.removeEventListener('keydown', onKey);
        if (prevFocus && prevFocus.focus) try { prevFocus.focus({ preventScroll: true }); } catch (e) { /* */ }
        resolve(val);
      };
      const onKey = (e) => { if (e.key === 'Escape' && modalStack[modalStack.length - 1] === ov && o.dismissible !== false) done(null); };
      document.addEventListener('keydown', onKey);
      modalStack.push(ov);
      ov.addEventListener('click', (e) => {
        if (e.target === ov && o.dismissible !== false) return done(null);
        if (e.target.closest('[data-close]')) return done(null);
        const b = e.target.closest('[data-mi]');
        if (b) {
          const a = o.actions[+b.dataset.mi];
          const v = typeof a.value === 'function' ? a.value(ov) : a.value;
          if (v === false) return; // tekshiruvdan o‘tmadi — oyna ochiq qoladi
          done(v);
        }
      });
      if (o.onMount) o.onMount(ov, done);
      const f = ov.querySelector('[autofocus]') || ov.querySelector('.modal-foot .btn-primary, .modal-foot .btn-danger');
      if (f) setTimeout(() => f.focus(), 30);
    });
  }

  function confirm(title, text, okLabel = 'Tasdiqlash', danger = false) {
    return modal({
      title, body: `<p>${text}</p>`,
      actions: [{ label: 'Bekor qilish', value: false }, { label: okLabel, cls: danger ? 'btn-danger' : 'btn-primary', value: true }],
    }).then((v) => v === true);
  }

  /* ---------- Mavzu ---------- */
  function applyTheme(theme) {
    const r = document.documentElement;
    if (theme === 'light' || theme === 'dark') r.setAttribute('data-theme', theme); else r.removeAttribute('data-theme');
    const dark = theme === 'dark' || (theme !== 'light' && root.matchMedia && root.matchMedia('(prefers-color-scheme: dark)').matches);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0b0d12' : '#f5f6fa');
  }
  function applyFont(size) {
    if (size === 'large') document.documentElement.setAttribute('data-font', 'large'); else document.documentElement.removeAttribute('data-font');
  }

  /* ---------- 100vh va virtual klaviatura ---------- */
  function initViewport() {
    const setVh = () => document.documentElement.style.setProperty('--vh', (root.innerHeight * 0.01) + 'px');
    setVh();
    root.addEventListener('resize', setVh);
    const vv = root.visualViewport;
    if (!vv) return;
    const baseline = { h: root.innerHeight };
    const check = () => {
      const active = document.activeElement;
      const typing = active && (active.tagName === 'TEXTAREA' || (active.tagName === 'INPUT' && /text|search|number/.test(active.type)));
      const kbOpen = typing && vv.height < baseline.h * 0.78;
      document.body.classList.toggle('kb-open', !!kbOpen);
      if (kbOpen && active.tagName === 'TEXTAREA') {
        // textarea va uning ostidagi tugmalar ko‘rinib turishi uchun
        const r = active.getBoundingClientRect();
        if (r.bottom > vv.height - 20 || r.top < 60) active.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    };
    vv.addEventListener('resize', check);
    root.addEventListener('orientationchange', () => setTimeout(() => { baseline.h = root.innerHeight; check(); }, 400));
    document.addEventListener('focusin', () => setTimeout(check, 350));
    document.addEventListener('focusout', () => setTimeout(check, 100));
  }

  /** Qiymatga qarab rang toni */
  function toneOf(score, th) {
    th = th || SEM.written.DEFAULT_THRESHOLDS;
    if (score == null) return '';
    if (score >= th.good) return 'good';
    if (score >= th.partial) return 'warn';
    return 'bad';
  }

  SEM.ui = { icon, toast, modal, confirm, applyTheme, applyFont, initViewport, toneOf, esc };
})(typeof window !== 'undefined' ? window : globalThis);
