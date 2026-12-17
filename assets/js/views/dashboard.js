/* SMART EXAM MASTER — Dashboard va test sozlash sahifalari */
(function (root) {
  'use strict';
  const SEM = root.SEM;
  const App = SEM.app, U = SEM.util, I = SEM.ui.icon, esc = U.escapeHtml;
  const MODE = {
    quiz: { label: 'Test (4 variant)', short: 'Test', icon: 'quiz', desc: '4 ta variantdan to‘g‘risini tanlang' },
    written: { label: 'Yozma javob', short: 'Yozma', icon: 'pen', desc: 'Javobni o‘zingiz yozing — lokal baholanadi' },
    mixed: { label: 'Aralash rejim', short: 'Aralash', icon: 'mixed', desc: 'Test va yozma savollar bitta testda' },
  };
  SEM.MODE = MODE;

  function modeCards() {
    return `<div class="mode-cards">${Object.entries(MODE).map(([k, m]) => `
      <a class="mode-card ${k}" href="#/test?mode=${k}">
        <span class="mc-ico">${I(m.icon)}</span>
        <span><b>${m.label}</b><small>${m.desc}</small></span>
        <span class="chev">${I('chevR')}</span></a>`).join('')}</div>`;
  }

  function resumeCard() {
    const s = App.active;
    if (!s) return '';
    const answered = s.items.filter((i) => (i.mode === 'quiz' ? i.choice != null : (i.text || '').trim())).length;
    const pct = Math.round((answered / s.items.length) * 100);
    return `<div class="card resume-card">
      <div class="row between wrap"><div><span class="chip primary">${s.status === 'paused' ? 'Pauza' : 'Davom etmoqda'}</span>
        <h3 style="margin:8px 0 2px">${esc(MODE[s.mode].label)} · ${s.items.length} savol</h3>
        <small class="muted">${esc(s.config.sourceLabel)} · ${answered} ta javob berilgan · ${U.formatDuration(s.elapsedMs)}</small></div>
        <a class="btn btn-primary" href="#/run">${I('play')} Davom ettirish</a></div>
      <div class="progress thin" style="margin-top:12px"><span style="width:${pct}%"></span></div></div>`;
  }

  function backupBanner() {
    if (!App.backupDue()) return '';
    const last = App.settings.lastBackupAt;
    return `<div class="alert warn backup-banner">${I('archive')}<div style="flex:1"><b>Zaxira nusxa olish vaqti keldi</b>
      <p class="small">Brauzer ma’lumotlarni tozalashi mumkin (ayniqsa iPhone Safari). Oxirgi zaxira: ${last ? U.relativeTime(last) : 'hali olinmagan'}.</p></div>
      <a class="btn btn-sm" href="#/backup">Zaxiralash</a></div>`;
  }

  App.views.dashboard = function (view) {
    const finished = App.sessions.filter((s) => s.status === 'finished' && s.summary);
    const d = SEM.stats.dashboard(App.questions, App.sessions, [...App.progress.values()]);
    const cat = SEM.review.categorize(App.questions, [...App.progress.values()], App.settings.thresholds);
    const recent = finished.slice().sort((a, b) => b.finishedAt - a.finishedAt).slice(0, 4);
    const tone = (v) => SEM.ui.toneOf(v, App.settings.thresholds);
    view.innerHTML = `
      ${backupBanner()}
      <section class="hero" style="margin-top:${App.backupDue() ? '14px' : '0'}">
        <h1>Salom! Bilimingizni sinab ko‘ring</h1>
        <p>Internet va serversiz ishlaydigan imtihon tizimi.</p>
        <div class="hero-stats">
          <div><b>${d.mastery}%</b><span>umumiy o‘zlashtirish</span></div>
          <div><b>${d.practiced}/${d.totalQuestions}</b><span>ishlangan savollar</span></div>
          <div><b>${d.totalTests}</b><span>yakunlangan test</span></div>
        </div>
        <div class="progress" aria-label="Ishlangan savollar ulushi"><span style="width:${d.totalQuestions ? (d.practiced / d.totalQuestions) * 100 : 0}%"></span></div>
      </section>

      ${App.active ? `<div class="section">${resumeCard()}</div>` : ''}

      <div class="section"><h2 class="section-title">Rejimni tanlang</h2>${modeCards()}</div>

      ${!App.questions.length ? `<div class="alert warn section">${I('alert')}<div><b>Savollar bazasi bo‘sh</b><p>Savollarni import qiling yoki standart 180 savolni tiklang.</p><div class="btn-row"><a class="btn btn-sm btn-primary" href="#/import">Import</a><button class="btn btn-sm" data-action="restore-defaults">Standart savollar</button></div></div></div>` : ''}

      <div class="section"><h2 class="section-title">Ko‘rsatkichlar</h2>
        <div class="tiles">
          <div class="tile"><span class="t-label">Jami savollar</span><span class="t-value">${d.totalQuestions}</span><span class="t-sub">${SEM.quiz.makeSets(App.questions).length} ta to‘plam</span></div>
          <div class="tile"><span class="t-label">Eng yuqori natija</span><span class="t-value">${d.best == null ? '—' : d.best + '%'}</span><span class="t-sub">o‘rtacha: ${d.average == null ? '—' : d.average + '%'}</span></div>
          <div class="tile"><span class="t-label">Test rejimi</span><span class="t-value">${d.quiz.percent == null ? '—' : d.quiz.percent + '%'}</span><span class="t-sub">${d.quiz.answered} ta javob</span></div>
          <div class="tile"><span class="t-label">Yozma (o‘rtacha moslik)</span><span class="t-value">${d.written.avg == null ? '—' : d.written.avg + '%'}</span><span class="t-sub">${d.written.answered} ta javob</span></div>
        </div>
        <p class="small faint" style="margin:8px 4px 0">Oxirgi faoliyat: ${U.relativeTime(d.lastActivity)}</p>
      </div>

      <div class="section"><h2 class="section-title">Smart Review</h2>
        <div class="grid grid-2">
          <a class="mode-card" href="#/review?tab=wrong" style="flex-direction:row;align-items:center"><span class="mc-ico" style="background:var(--bad-soft);color:var(--bad)">${I('xCircle')}</span><span><b>${cat.wrong.length} ta</b><small>xato javoblar</small></span></a>
          <a class="mode-card" href="#/review?tab=lowWritten" style="flex-direction:row;align-items:center"><span class="mc-ico" style="background:var(--warn-soft);color:var(--warn)">${I('pen')}</span><span><b>${cat.lowWritten.length} ta</b><small>75% dan past yozma</small></span></a>
          <a class="mode-card" href="#/review?tab=never" style="flex-direction:row;align-items:center"><span class="mc-ico" style="background:var(--surface-2);color:var(--text-2)">${I('eye')}</span><span><b>${cat.never.length} ta</b><small>hali ishlanmagan</small></span></a>
          <a class="mode-card" href="#/review?tab=mastered" style="flex-direction:row;align-items:center"><span class="mc-ico" style="background:var(--good-soft);color:var(--good)">${I('trophy')}</span><span><b>${cat.mastered.length} ta</b><small>o‘zlashtirilgan</small></span></a>
        </div>
      </div>

      <div class="section"><div class="card">
        <div class="card-head"><h3>Oxirgi testlar</h3><a class="btn btn-ghost btn-sm" href="#/stats">Hammasi ${I('chevR')}</a></div>
        ${recent.length ? recent.map((s) => `
          <a class="history-item" href="#/results/${s.id}" style="color:inherit;text-decoration:none">
            <span class="score-pill ${tone(s.summary.percent)}">${s.summary.percent}%</span>
            <span style="flex:1;min-width:0"><b>${esc(MODE[s.mode].label)}</b> · ${s.summary.total} savol<br><small class="muted">${esc(s.config.sourceLabel)} · ${U.formatDate(s.finishedAt)}</small></span>
            ${I('chevR')}</a>`).join('') : `<div class="empty small">${I('quiz')}<p>Hali test topshirilmagan. Yuqoridan rejim tanlang.</p></div>`}
      </div></div>`;
  };

  App.actions['restore-defaults'] = async () => {
    const n = await App.restoreDefaults();
    SEM.ui.toast(n ? `${n} ta standart savol qo‘shildi` : 'Standart savollarning barchasi bazada mavjud', 'good');
    App.render();
  };

  /* ================= Test sozlash ================= */
  const setupState = { mode: 'quiz', source: 'all', set: 1, topic: '', review: 'wrong', count: null, shuffle: null, feedback: null };

  function poolFor(st) {
    const Q = App.questions.filter((q) => (q.answer || '').trim());
    if (st.source === 'set') {
      const set = SEM.quiz.makeSets(Q)[st.set - 1];
      return set ? set.ids.map((id) => App.qmap.get(id)) : [];
    }
    if (st.source === 'topic') return Q.filter((q) => q.topic === st.topic);
    if (st.source === 'review') {
      const cat = SEM.review.categorize(Q, [...App.progress.values()], App.settings.thresholds);
      return (cat[st.review] || []).map((x) => x.q);
    }
    if (st.source === 'ids') return (st.ids || []).map((id) => App.qmap.get(id)).filter(Boolean);
    return Q;
  }

  function sourceLabel(st) {
    if (st.source === 'set') { const s = SEM.quiz.makeSets(App.questions)[st.set - 1]; return s ? `${s.label} (${s.range})` : 'To‘plam'; }
    if (st.source === 'topic') return 'Mavzu: ' + st.topic;
    if (st.source === 'review') return 'Takrorlash: ' + REVIEW_LABELS[st.review];
    if (st.source === 'ids') return st.label || 'Tanlangan savollar';
    return 'Barcha savollar';
  }
  const REVIEW_LABELS = { wrong: 'xato javoblar', lowWritten: '75% dan past yozma', never: 'ishlanmagan', frequentWrong: 'ko‘p xato qilinganlar', all: 'o‘zlashtirish bo‘yicha' };
  SEM.REVIEW_LABELS = REVIEW_LABELS;

  App.views.setup = function (view, r) {
    const st = setupState;
    if (r.query.mode && MODE[r.query.mode]) st.mode = r.query.mode;
    if (r.query.source) st.source = r.query.source;
    else if (r.query.mode && st.source === 'ids') st.source = 'all';
    if (r.query.review) st.review = r.query.review;
    if (r.query.set) st.set = Number(r.query.set);
    if (r.query.topic) st.topic = r.query.topic;
    if (st.count == null) st.count = App.settings.defaultCount;
    if (st.shuffle == null) st.shuffle = App.settings.shuffle;
    if (st.feedback == null) st.feedback = App.settings.feedback;
    const topics = [...new Set(App.questions.map((q) => q.topic).filter(Boolean))];
    if (!st.topic && topics.length) st.topic = topics[0];
    const sets = SEM.quiz.makeSets(App.questions.filter((q) => (q.answer || '').trim()));
    const cat = SEM.review.categorize(App.questions, [...App.progress.values()], App.settings.thresholds);

    const draw = () => {
      const pool = poolFor(st);
      const n = st.count === 'all' ? pool.length : Math.min(st.count, pool.length);
      const pressed = (a, b) => `aria-pressed="${a === b}"`;
      view.innerHTML = `
        <div class="card"><h3>1. Javob berish rejimi</h3>
          <div class="choice-grid">${Object.entries(MODE).map(([k, m]) => `<button type="button" data-set-mode="${k}" ${pressed(st.mode, k)}>${I(m.icon)}<br>${m.short}<small>${m.desc}</small></button>`).join('')}</div>
        </div>
        <div class="card"><h3>2. Savollar manbasi</h3>
          <div class="segmented" role="group" aria-label="Manba">
            <button type="button" data-src="all" ${pressed(st.source, 'all')}>Barchasi</button>
            <button type="button" data-src="set" ${pressed(st.source, 'set')}>To‘plamlar</button>
            ${topics.length ? `<button type="button" data-src="topic" ${pressed(st.source, 'topic')}>Mavzu</button>` : ''}
            <button type="button" data-src="review" ${pressed(st.source, 'review')}>Takrorlash</button>
          </div>
          <div style="margin-top:12px">
          ${st.source === 'set' ? `<div class="choice-grid">${sets.map((s) => `<button type="button" data-pick-set="${s.index}" ${pressed(st.set, s.index)}>${s.label}<small>${s.range}</small></button>`).join('')}</div>` : ''}
          ${st.source === 'topic' ? `<select id="topic-sel" aria-label="Mavzu">${topics.map((t) => `<option ${t === st.topic ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>` : ''}
          ${st.source === 'review' ? `<div class="choice-grid">${['wrong', 'lowWritten', 'frequentWrong', 'never'].map((k) => `<button type="button" data-pick-review="${k}" ${pressed(st.review, k)}>${cat[k].length} ta<small>${REVIEW_LABELS[k]}</small></button>`).join('')}</div>` : ''}
          ${st.source === 'ids' ? `<div class="chip primary">${esc(sourceLabel(st))} · ${pool.length} ta</div>` : ''}
          ${st.source === 'all' ? `<p class="muted small" style="margin:0">Bazadagi barcha ${pool.length} ta savoldan tanlanadi.</p>` : ''}
          </div>
        </div>
        <div class="card"><h3>3. Savollar soni</h3>
          <div class="choice-grid">${[10, 20, 30, 'all'].map((c) => `<button type="button" data-count="${c}" ${pressed(st.count, c)}>${c === 'all' ? 'Hammasi' : c}<small>${c === 'all' ? pool.length + ' ta' : 'ta savol'}</small></button>`).join('')}</div>
          <div class="setting-row" style="margin-top:8px"><div class="txt"><b>Savollarni aralashtirish</b><small>O‘chirilsa, savollar tartib raqami bo‘yicha beriladi</small></div>
            <label class="switch"><input type="checkbox" id="opt-shuffle" ${st.shuffle ? 'checked' : ''} aria-label="Aralashtirish"><span></span></label></div>
          <div class="setting-row"><div class="txt"><b>Natijani darhol ko‘rsatish</b><small>${st.feedback === 'instant' ? 'O‘rganish rejimi: har savoldan keyin to‘g‘ri javob va izoh' : 'Imtihon rejimi: natijalar faqat oxirida, javoblarni o‘zgartirish mumkin'}</small></div>
            <label class="switch"><input type="checkbox" id="opt-feedback" ${st.feedback === 'instant' ? 'checked' : ''} aria-label="Darhol ko‘rsatish"><span></span></label></div>
        </div>
        ${st.mode !== 'quiz' ? `<div class="alert info section">${I('info')}<div><b>Yozma javoblar lokal algoritm bilan baholanadi</b><p class="small">Ball — <b>taxminiy matniy moslik</b> (kalit so‘zlar, sinonimlar, TF‑IDF, Levenshtein va h.k.). Bu haqiqiy semantik tushunish emas: noaniq hollarda bahoni qo‘lda o‘zgartirishingiz mumkin.</p></div></div>` : ''}
        <div class="section"><button class="btn btn-primary btn-lg btn-block" id="start-btn" ${n ? '' : 'disabled'}>${I('play')} Testni boshlash · ${n} ta savol</button>
        ${!n ? '<p class="small muted" style="text-align:center;margin-top:8px">Tanlangan ro‘yxatda savol yo‘q.</p>' : ''}</div>`;
    };
    draw();
    view.onclick = async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.setMode) st.mode = b.dataset.setMode;
      else if (b.dataset.src) st.source = b.dataset.src;
      else if (b.dataset.pickSet) st.set = Number(b.dataset.pickSet);
      else if (b.dataset.pickReview) st.review = b.dataset.pickReview;
      else if (b.dataset.count) st.count = b.dataset.count === 'all' ? 'all' : Number(b.dataset.count);
      else if (b.id === 'start-btn') {
        const pool = poolFor(st);
        await App.startSession(pool, {
          mode: st.mode, count: st.count, shuffle: st.shuffle, feedback: st.feedback,
          display: App.settings.display, distractorSource: App.settings.distractorSource, sourceLabel: sourceLabel(st),
        });
        return;
      } else return;
      draw();
    };
    view.onchange = (e) => {
      if (e.target.id === 'topic-sel') st.topic = e.target.value;
      if (e.target.id === 'opt-shuffle') st.shuffle = e.target.checked;
      if (e.target.id === 'opt-feedback') st.feedback = e.target.checked ? 'instant' : 'exam';
      draw();
    };
  };

  /** Boshqa sahifalardan ma’lum savollar ro‘yxati bilan test boshlash */
  App.setupWithIds = function (ids, label, mode) {
    Object.assign(setupState, { source: 'ids', ids, label, mode: mode || setupState.mode });
    App.navigate('#/test');
  };
})(window);
