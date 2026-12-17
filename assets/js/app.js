/* SMART EXAM MASTER — ilova yadrosi: holat, marshrutlash (hash router), yuklash,
 * test sessiyalari hayot sikli va barcha modullarni o‘zaro bog‘lash. */
(function (root) {
  'use strict';
  const SEM = (root.SEM = root.SEM || {});
  const U = SEM.util;
  const VERSION = '1.0.0';

  const DEFAULT_SETTINGS = {
    theme: 'auto',
    fontSize: 'normal',
    thresholds: Object.assign({}, SEM.written.DEFAULT_THRESHOLDS),
    defaultCount: 20,
    shuffle: true,
    feedback: 'instant',
    display: 'short',
    distractorSource: 'topic',
    backupReminderDays: 7,
    synonymText: SEM.keywords.DEFAULT_SYNONYMS,
    showMetrics: false,
    lastBackupAt: null,
  };

  const App = {
    VERSION,
    questions: [],
    qmap: new Map(),
    progress: new Map(),
    sessions: [],
    active: null,
    settings: Object.assign({}, DEFAULT_SETTINGS),
    evaluator: null,
    views: {},
    route: { name: 'dashboard', params: {}, query: {} },
    timer: null,
    runStartedAt: null,
    swStatus: 'yo‘q',
  };
  SEM.app = App;

  /* ================= Ma’lumotlar ================= */
  async function loadAll() {
    const [qs, sess, prog, settings] = await Promise.all([
      SEM.db.getAll('questions'), SEM.db.getAll('sessions'), SEM.db.getAll('progress'), SEM.db.getKV('settings', null),
    ]);
    App.settings = Object.assign({}, DEFAULT_SETTINGS, settings || {});
    App.settings.thresholds = Object.assign({}, SEM.written.DEFAULT_THRESHOLDS, (settings && settings.thresholds) || {});
    setQuestions(qs);
    App.progress = new Map(prog.map((p) => [p.qid, p]));
    App.sessions = sess.sort((a, b) => b.createdAt - a.createdAt);
    App.active = App.sessions.find((s) => s.status === 'in_progress' || s.status === 'paused') || null;
  }

  function setQuestions(qs) {
    App.questions = qs.slice().sort((a, b) => (a.order ?? a.id) - (b.order ?? b.id));
    App.qmap = new Map(App.questions.map((q) => [q.id, q]));
    rebuildEvaluator();
  }

  function rebuildEvaluator() {
    App.evaluator = new SEM.written.WrittenEvaluator({
      questions: App.questions, synonymText: App.settings.synonymText, thresholds: App.settings.thresholds,
    });
  }

  async function seedIfNeeded() {
    const seeded = await SEM.db.getKV('seeded', false);
    const count = await SEM.db.count('questions');
    if (!seeded && count === 0 && Array.isArray(root.SEM_DEFAULT_QUESTIONS)) {
      const now = Date.now();
      await SEM.db.bulkPut('questions', root.SEM_DEFAULT_QUESTIONS.map((q) => Object.assign({}, q, { order: q.id, createdAt: now, updatedAt: now, source: 'standart' })));
      await SEM.db.setKV('seeded', true);
      return true;
    }
    if (!seeded) await SEM.db.setKV('seeded', true);
    return false;
  }

  async function restoreDefaults() {
    const qs = root.SEM_DEFAULT_QUESTIONS || [];
    const existing = new Map(App.questions.map((q) => [SEM.text.normalize(q.question), q]));
    let maxId = App.questions.reduce((m, q) => Math.max(m, q.id), 0);
    const now = Date.now();
    const add = [];
    for (const q of qs) {
      if (existing.has(SEM.text.normalize(q.question))) continue;
      const id = App.qmap.has(q.id) ? ++maxId : q.id;
      maxId = Math.max(maxId, id);
      add.push(Object.assign({}, q, { id, order: id, createdAt: now, updatedAt: now, source: 'standart' }));
    }
    if (add.length) await SEM.db.bulkPut('questions', add);
    setQuestions(await SEM.db.getAll('questions'));
    return add.length;
  }

  async function saveSettings(patch) {
    Object.assign(App.settings, patch || {});
    await SEM.db.setKV('settings', App.settings);
    try { localStorage.setItem('sem-theme', App.settings.theme); localStorage.setItem('sem-font', App.settings.fontSize); } catch (e) { /* */ }
  }

  async function saveQuestion(q) {
    q.updatedAt = Date.now();
    await SEM.db.put('questions', q);
    App.qmap.set(q.id, q);
    const i = App.questions.findIndex((x) => x.id === q.id);
    if (i >= 0) App.questions[i] = q; else App.questions.push(q);
    setQuestions(App.questions);
  }

  async function deleteQuestion(id) {
    await SEM.db.delete('questions', id);
    await SEM.db.delete('progress', id);
    App.progress.delete(id);
    setQuestions(App.questions.filter((q) => q.id !== id));
  }

  /* ================= Test sessiyalari ================= */
  const saveActiveDebounced = U.debounce(() => saveActive(), 400);

  async function saveActive() {
    const s = App.active;
    if (!s) return;
    s.updatedAt = Date.now();
    try { await SEM.db.put('sessions', s); } catch (e) { console.error(e); SEM.ui.toast('Saqlashda xatolik: ' + e.message, 'bad'); }
  }

  function elapsedNow() {
    const s = App.active;
    if (!s) return 0;
    return s.elapsedMs + (App.runStartedAt ? Date.now() - App.runStartedAt : 0);
  }

  function startClock() {
    if (!App.active) return;
    if (!App.runStartedAt) App.runStartedAt = Date.now();
    clearInterval(App.timer);
    App.timer = setInterval(() => {
      const el = document.querySelector('[data-timer]');
      if (el) el.textContent = U.formatDuration(elapsedNow());
    }, 1000);
  }

  function stopClock() {
    clearInterval(App.timer);
    App.timer = null;
    if (App.active && App.runStartedAt) {
      App.active.elapsedMs += Date.now() - App.runStartedAt;
    }
    App.runStartedAt = null;
  }

  async function startSession(pool, cfg) {
    if (!pool.length) { SEM.ui.toast('Tanlangan ro‘yxatda savol yo‘q', 'bad'); return; }
    if (App.active) {
      const ok = await SEM.ui.confirm('Tugallanmagan test bor', 'Oldingi test hali yakunlanmagan. Uni bekor qilib, yangi test boshlaysizmi? (Oldingi testdagi javoblar saqlanmaydi.)', 'Yangi test boshlash', true);
      if (!ok) return;
      await SEM.db.delete('sessions', App.active.id);
      App.sessions = App.sessions.filter((s) => s.id !== App.active.id);
      App.active = null;
    }
    const s = SEM.quiz.createSession(pool, App.questions, cfg);
    App.active = s;
    App.sessions.unshift(s);
    await saveActive();
    const warn = s.items.filter((i) => i.warning).length;
    if (warn) SEM.ui.toast(`${warn} ta savolda variantlar yetarli emas — ogohlantirish ko‘rsatiladi`, '', 4000);
    navigate('#/run');
  }

  async function pauseSession(goHome = true) {
    if (!App.active) return;
    stopClock();
    App.active.status = 'paused';
    await saveActive();
    if (goHome) { SEM.ui.toast('Test pauza qilindi. Istalgan vaqtda davom ettirasiz.'); navigate('#/'); }
  }

  /** Yozma javobni baholash (sinonimlar va sozlamalardagi chegaralar bilan) */
  function evaluateItem(item) {
    const q = App.qmap.get(item.qid) || item.q;
    const ev = App.evaluator.evaluate(q, item.text || '');
    item.evaluation = ev;
    return ev;
  }

  async function finishSession() {
    const s = App.active;
    if (!s) return;
    stopClock();
    s.items.forEach((it) => {
      if (it.mode === 'written' && it.text && it.text.trim() && !it.evaluation) evaluateItem(it);
    });
    s.status = 'finished';
    s.finishedAt = Date.now();
    s.summary = SEM.stats.summarizeSession(s, App.settings.thresholds);
    const attempts = SEM.review.applySession(s, App.progress, App.settings.thresholds);
    try {
      await SEM.db.put('sessions', s);
      await SEM.db.bulkPut('attempts', attempts);
      const touched = [...new Set(s.items.map((i) => i.qid))].map((id) => App.progress.get(id)).filter(Boolean);
      await SEM.db.bulkPut('progress', touched);
    } catch (e) {
      SEM.ui.toast('Natijani saqlashda xatolik: ' + e.message, 'bad', 6000);
    }
    App.active = null;
    navigate('#/results/' + s.id);
  }

  /** Sessiya natijasini qayta hisoblash (qo‘lda baho o‘zgartirilganda) */
  async function recomputeFinished(s) {
    s.summary = SEM.stats.summarizeSession(s, App.settings.thresholds);
    await SEM.db.put('sessions', s);
    // progress va urinishlar barcha yakunlangan sessiyalardan qayta tuziladi
    await rebuildProgress();
  }

  async function rebuildProgress() {
    const finished = App.sessions.filter((x) => x.status === 'finished').sort((a, b) => a.finishedAt - b.finishedAt);
    const pm = new Map();
    let attempts = [];
    finished.forEach((x) => { attempts = attempts.concat(SEM.review.applySession(x, pm, App.settings.thresholds)); });
    await SEM.db.clear('progress');
    await SEM.db.clear('attempts');
    await SEM.db.bulkPut('progress', [...pm.values()]);
    await SEM.db.bulkPut('attempts', attempts);
    App.progress = pm;
  }

  async function deleteSession(id) {
    await SEM.db.delete('sessions', id);
    App.sessions = App.sessions.filter((s) => s.id !== id);
    if (App.active && App.active.id === id) App.active = null;
    await rebuildProgress();
  }

  /* ================= Zaxira eslatmasi ================= */
  function backupDue() {
    const days = Number(App.settings.backupReminderDays) || 0;
    if (!days) return false;
    const finished = App.sessions.filter((s) => s.status === 'finished');
    if (!finished.length) return false;
    const last = App.settings.lastBackupAt || 0;
    const lastActivity = Math.max(...finished.map((s) => s.finishedAt || 0));
    return lastActivity > last && Date.now() - last > days * 86400000;
  }

  /* ================= Marshrutlash ================= */
  const ROUTES = [
    ['dashboard', /^#?\/?$/],
    ['setup', /^#\/test$/],
    ['run', /^#\/run$/],
    ['results', /^#\/results\/([\w-]+)$/],
    ['review', /^#\/review$/],
    ['stats', /^#\/stats$/],
    ['questions', /^#\/questions$/],
    ['import', /^#\/import$/],
    ['settings', /^#\/settings$/],
    ['backup', /^#\/backup$/],
    ['help', /^#\/help$/],
  ];

  function parseHash() {
    const raw = location.hash || '#/';
    const [path, qs] = raw.split('?');
    const query = {};
    if (qs) qs.split('&').forEach((kv) => { const [k, v] = kv.split('='); query[decodeURIComponent(k)] = decodeURIComponent(v || ''); });
    for (const [name, re] of ROUTES) {
      const m = path.match(re);
      if (m) return { name, params: m.slice(1), query };
    }
    return { name: 'dashboard', params: [], query };
  }

  function navigate(hash) {
    if (location.hash === hash) render(); else location.hash = hash;
  }

  const TITLES = {
    dashboard: 'SMART EXAM MASTER', setup: 'Yangi test', run: 'Test', results: 'Natijalar', review: 'Smart Review',
    stats: 'Statistika', questions: 'Savollar bazasi', import: 'Savollarni import qilish', settings: 'Sozlamalar',
    backup: 'Zaxira va tiklash', help: 'Yordam va cheklovlar',
  };
  const TAB_OF = { dashboard: 'dashboard', setup: 'setup', run: 'setup', results: 'stats', review: 'review', stats: 'stats', questions: 'more', import: 'more', settings: 'more', backup: 'more', help: 'more' };

  function render() {
    const r = parseHash();
    App.route = r;
    if (r.name !== 'run' && App.timer) pauseSession(false);
    if (r.name === 'run' && !App.active) { navigate('#/'); return; }
    document.body.classList.toggle('focus-mode', r.name === 'run');
    const view = document.getElementById('view');
    const top = document.getElementById('topbar');
    top.hidden = r.name === 'run';
    document.getElementById('topbar-title').textContent = TITLES[r.name] || '';
    document.title = r.name === 'dashboard' ? 'SMART EXAM MASTER' : `${TITLES[r.name]} — SMART EXAM MASTER`;
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === r.name || (a.dataset.nav === 'more' && TAB_OF[r.name] === 'more') || (a.dataset.nav === 'setup' && r.name === 'run') || (a.dataset.nav === 'stats' && r.name === 'results')));
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === TAB_OF[r.name]));
    const fn = App.views[r.name];
    try {
      view.innerHTML = '';
      view.className = 'view';
      // Oldingi sahifaning hodisa ishlovchilari yangi sahifaga «oqib» o‘tmasligi uchun
      view.onclick = null; view.onchange = null; view.oninput = null;
      void view.offsetWidth; // animatsiyani qayta ishga tushirish
      fn(view, r);
    } catch (e) {
      console.error(e);
      view.innerHTML = `<div class="alert bad">${SEM.ui.icon('alert')}<div><b>Sahifani ko‘rsatishda xatolik</b><p>${U.escapeHtml(e.message)}</p></div></div>`;
    }
    if (r.name !== 'run') root.scrollTo(0, 0);
  }

  /* ================= Qobiq (sidebar, tabbar) ================= */
  function shell() {
    const I = SEM.ui.icon;
    const nav = [
      ['dashboard', '#/', 'home', 'Bosh sahifa'], ['setup', '#/test', 'quiz', 'Yangi test'], ['review', '#/review', 'review', 'Smart Review'],
      ['stats', '#/stats', 'chart', 'Statistika'], null,
      ['questions', '#/questions', 'list', 'Savollar bazasi'], ['import', '#/import', 'upload', 'Import'],
      ['backup', '#/backup', 'archive', 'Zaxira va tiklash'], ['settings', '#/settings', 'settings', 'Sozlamalar'], ['help', '#/help', 'info', 'Yordam'],
    ];
    document.getElementById('app').innerHTML = `
      <nav class="sidebar" aria-label="Asosiy menyu">
        <div class="brand"><img src="assets/icons/icon-192.png" alt=""><div>SMART EXAM MASTER<small>Oflayn imtihon tizimi</small></div></div>
        ${nav.map((n) => n ? `<a href="${n[1]}" data-nav="${n[0]}">${I(n[2])}${n[3]}</a>` : '<div class="nav-sep"></div>').join('')}
        <div class="sb-foot">v${VERSION} · 100% lokal · server yo‘q</div>
      </nav>
      <div class="main">
        <header class="topbar" id="topbar">
          <div class="title" id="topbar-title">SMART EXAM MASTER</div>
          <button class="btn btn-ghost btn-icon" data-action="toggle-theme" aria-label="Mavzuni almashtirish" title="Yorug‘/qorong‘i">${I('moon')}</button>
        </header>
        <main id="view" class="view" tabindex="-1"></main>
      </div>
      <nav class="tabbar" aria-label="Pastki menyu">
        <a class="tab" data-tab="dashboard" href="#/">${I('home')}<span>Bosh</span></a>
        <a class="tab" data-tab="setup" href="#/test">${I('quiz')}<span>Test</span></a>
        <a class="tab" data-tab="review" href="#/review">${I('review')}<span>Takrorlash</span></a>
        <a class="tab" data-tab="stats" href="#/stats">${I('chart')}<span>Statistika</span></a>
        <button class="tab" data-tab="more" data-action="more-menu" type="button">${I('more')}<span>Yana</span></button>
      </nav>`;
    root.addEventListener('scroll', () => {
      const t = document.getElementById('topbar');
      if (t) t.classList.toggle('scrolled', root.scrollY > 4);
    }, { passive: true });
  }

  /* ================= Global hodisalar ================= */
  const actions = {
    'toggle-theme': async () => {
      const cur = App.settings.theme;
      const dark = cur === 'dark' || (cur === 'auto' && root.matchMedia('(prefers-color-scheme: dark)').matches);
      await saveSettings({ theme: dark ? 'light' : 'dark' });
      SEM.ui.applyTheme(App.settings.theme);
    },
    'more-menu': () => {
      const I = SEM.ui.icon;
      const items = [['#/questions', 'list', 'Savollar bazasi', `${App.questions.length} ta savol, tahrirlash`], ['#/import', 'upload', 'Import', 'XLSX, CSV, JSON'],
        ['#/backup', 'archive', 'Zaxira va tiklash', 'JSON / Excel eksport'], ['#/settings', 'settings', 'Sozlamalar', 'Mavzu, baholash chegaralari'], ['#/help', 'info', 'Yordam va cheklovlar', 'O‘rnatish, oflayn rejim']];
      SEM.ui.modal({
        title: 'Bo‘limlar',
        body: `<div class="stack">${items.map((i) => `<a class="mode-card" href="${i[0]}" data-close><span class="mc-ico" style="background:var(--surface-2);color:var(--text-2)">${I(i[1])}</span><span><b>${i[2]}</b><small>${i[3]}</small></span><span class="chev">${I('chevR')}</span></a>`).join('')}</div>`,
        actions: [],
        onMount: (ov, done) => ov.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => done(null))),
      });
    },
  };
  App.actions = actions;

  function bindGlobal() {
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      const fn = actions[el.dataset.action];
      if (fn) { e.preventDefault(); fn(el, e); }
    });
    root.addEventListener('hashchange', render);
    // Sahifa yopilganda/yashirilganda test holati saqlanadi
    const persist = () => { if (App.active && App.route.name === 'run') { const run = !!App.runStartedAt; stopClock(); saveActive(); if (run && document.visibilityState === 'visible') startClock(); } };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') persist();
      else if (App.active && App.route.name === 'run' && !App.runStartedAt) startClock();
    });
    root.addEventListener('pagehide', persist);
    root.addEventListener('online', () => document.body.classList.remove('offline'));
    root.addEventListener('offline', () => document.body.classList.add('offline'));
    if (root.matchMedia) root.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => SEM.ui.applyTheme(App.settings.theme));
  }

  /* ================= Service Worker (faqat http/https) ================= */
  function registerSW() {
    const proto = location.protocol;
    if (!('serviceWorker' in navigator)) { App.swStatus = 'brauzer qo‘llab-quvvatlamaydi'; return; }
    if (proto !== 'https:' && !(proto === 'http:' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname))) {
      App.swStatus = proto === 'file:' ? 'file:// rejimida o‘chirilgan (brauzer cheklovi)' : 'faqat HTTPS yoki localhost’da ishlaydi';
      return;
    }
    navigator.serviceWorker.register('sw.js').then((reg) => {
      App.swStatus = 'faol — oflayn kesh tayyor';
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            SEM.ui.toast('Yangi versiya yuklandi — sahifani yangilang.', 'good', 6000);
          }
        });
      });
    }).catch((e) => { App.swStatus = 'xatolik: ' + e.message; });
  }

  /* ================= Ishga tushirish ================= */
  async function boot() {
    try { SEM.ui.applyTheme(localStorage.getItem('sem-theme') || 'auto'); SEM.ui.applyFont(localStorage.getItem('sem-font') || 'normal'); } catch (e) { SEM.ui.applyTheme('auto'); }
    SEM.ui.initViewport();
    shell();
    bindGlobal();
    try {
      await SEM.db.open();
      const seeded = await seedIfNeeded();
      await loadAll();
      SEM.ui.applyTheme(App.settings.theme);
      SEM.ui.applyFont(App.settings.fontSize);
      if (seeded) setTimeout(() => SEM.ui.toast(`${App.questions.length} ta standart savol yuklandi. Testni boshlashingiz mumkin!`, 'good', 4500), 400);
      if (SEM.db.kind !== 'indexeddb') {
        setTimeout(() => SEM.ui.toast(SEM.db.kind === 'memory'
          ? 'Diqqat: brauzer ma’lumot saqlashga ruxsat bermadi — natijalar sahifa yopilganda yo‘qoladi. Zaxira nusxa oling!'
          : 'IndexedDB mavjud emas — ma’lumotlar LocalStorage’da saqlanadi.', 'bad', 7000), 900);
      }
    } catch (e) {
      console.error(e);
      document.getElementById('view').innerHTML = `<div class="alert bad">${SEM.ui.icon('alert')}<div><b>Ma’lumotlar omborini ochib bo‘lmadi</b><p>${U.escapeHtml(e.message)}</p></div></div>`;
      return;
    }
    SEM.db.requestPersist();
    registerSW();
    if (!navigator.onLine) document.body.classList.add('offline');
    render();
  }

  Object.assign(App, {
    DEFAULT_SETTINGS, loadAll, setQuestions, rebuildEvaluator, saveSettings, saveQuestion, deleteQuestion, restoreDefaults,
    startSession, pauseSession, finishSession, saveActive, saveActiveDebounced, startClock, stopClock, elapsedNow, evaluateItem,
    recomputeFinished, rebuildProgress, deleteSession, backupDue, navigate, render,
  });

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
