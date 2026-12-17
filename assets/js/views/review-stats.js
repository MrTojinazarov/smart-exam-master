/* SMART EXAM MASTER — Smart Review va Statistika sahifalari */
(function (root) {
  'use strict';
  const SEM = root.SEM;
  const App = SEM.app, U = SEM.util, I = SEM.ui.icon, esc = U.escapeHtml;

  const TABS = [
    ['wrong', 'Xato javoblar'], ['lowWritten', '75% dan past yozma'], ['frequentWrong', 'Ko‘p xato'],
    ['never', 'Ishlanmagan'], ['mastered', 'O‘zlashtirilgan'], ['all', 'Hammasi (o‘zlashtirish bo‘yicha)'],
  ];

  App.views.review = function (view, r) {
    let tab = r.query.tab && TABS.some((t) => t[0] === r.query.tab) ? r.query.tab : 'wrong';
    let sortDir = 'asc';
    const th = App.settings.thresholds;
    const draw = () => {
      const cat = SEM.review.categorize(App.questions, [...App.progress.values()], th);
      let list = cat[tab].slice();
      if (tab === 'all' && sortDir === 'desc') list.reverse();
      const goodLabel = th.good;
      view.innerHTML = `
        <p class="muted" style="margin-top:0">Qayta o‘rganish uchun savollar o‘zlashtirish darajasiga qarab saralangan. Ro‘yxat bo‘yicha alohida test boshlashingiz mumkin.</p>
        <div class="review-tabs" role="group" aria-label="Ro‘yxatlar">${TABS.map(([k, l]) => `<button type="button" data-tab="${k}" aria-pressed="${tab === k}">${k === 'lowWritten' ? `${goodLabel}% dan past yozma` : l}<span class="cnt">${cat[k].length}</span></button>`).join('')}</div>
        ${list.length && tab !== 'mastered' ? `<div class="card" style="margin-top:12px"><div class="row wrap between"><div><b>${list.length} ta savol</b><br><small class="muted">Faqat shu savollar bo‘yicha test</small></div>
          <div class="btn-row"><button class="btn btn-sm btn-primary" data-start="quiz">${I('quiz')} Test</button><button class="btn btn-sm" data-start="written">${I('pen')} Yozma</button><button class="btn btn-sm" data-start="mixed">${I('mixed')} Aralash</button></div></div></div>` : ''}
        ${tab === 'all' ? `<div class="row" style="margin-top:12px"><span class="small muted">Tartib:</span><div class="segmented"><button type="button" data-sort="asc" aria-pressed="${sortDir === 'asc'}">Eng zaifdan</button><button type="button" data-sort="desc" aria-pressed="${sortDir === 'desc'}">Eng kuchlidan</button></div></div>` : ''}
        <div class="card" style="margin-top:12px">
          ${list.length ? `<ul class="list">${list.slice(0, 400).map(({ q, p }) => {
            const m = SEM.review.masteryLabel(p);
            return `<li><a href="#" data-q="${q.id}" class="qline" style="color:inherit;text-decoration:none">
              <span class="qnum">#${q.id}</span>
              <span style="flex:1;min-width:0"><span class="clamp-2" style="font-weight:600">${esc(q.question)}</span>
                <span class="chips" style="margin-top:6px"><span class="chip ${m.tone}">${m.label}</span>
                ${p && p.attempts ? `<span class="chip">${p.attempts} urinish</span>${p.wrong ? `<span class="chip bad">${p.wrong} xato</span>` : ''}${p.lastWrittenScore != null ? `<span class="chip accent">yozma: ${p.lastWrittenScore}%</span>` : ''}` : ''}</span></span>
              <span class="mastery-bar">${p && p.attempts ? `<small class="faint">${p.mastery}%</small><div class="progress thin ${SEM.ui.toneOf(p.mastery, th)}"><span style="width:${p.mastery}%"></span></div>` : ''}</span></a></li>`;
          }).join('')}</ul>` : `<div class="empty">${I(tab === 'wrong' || tab === 'frequentWrong' ? 'trophy' : 'book')}<p>${tab === 'wrong' ? 'Xato javoblar yo‘q. Ajoyib!' : tab === 'never' ? 'Barcha savollar kamida bir marta ishlangan.' : 'Bu ro‘yxat hozircha bo‘sh.'}</p></div>`}
        </div>`;
    };
    draw();
    view.onclick = (e) => {
      const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; history.replaceState(null, '', '#/review?tab=' + tab); draw(); return; }
      const so = e.target.closest('[data-sort]'); if (so) { sortDir = so.dataset.sort; draw(); return; }
      const st = e.target.closest('[data-start]');
      if (st) {
        const cat = SEM.review.categorize(App.questions, [...App.progress.values()], th);
        App.setupWithIds(cat[tab].map((x) => x.q.id), 'Takrorlash: ' + TABS.find((x) => x[0] === tab)[1].toLowerCase(), st.dataset.start);
        return;
      }
      const q = e.target.closest('[data-q]');
      if (q) { e.preventDefault(); SEM.openQuestion(Number(q.dataset.q)); }
    };
  };

  App.views.stats = function (view) {
    const th = App.settings.thresholds;
    const d = SEM.stats.dashboard(App.questions, App.sessions, [...App.progress.values()]);
    const finished = App.sessions.filter((s) => s.status === 'finished' && s.summary).sort((a, b) => b.finishedAt - a.finishedAt);
    view.innerHTML = `
      <div class="tiles">
        <div class="tile"><span class="t-label">Umumiy testlar</span><span class="t-value">${d.totalTests}</span></div>
        <div class="tile"><span class="t-label">Eng yuqori natija</span><span class="t-value">${d.best == null ? '—' : d.best + '%'}</span></div>
        <div class="tile"><span class="t-label">O‘rtacha natija</span><span class="t-value">${d.average == null ? '—' : d.average + '%'}</span></div>
        <div class="tile"><span class="t-label">O‘zlashtirish</span><span class="t-value">${d.mastery}%</span><span class="t-sub">${d.practiced}/${d.totalQuestions} ishlangan</span></div>
      </div>

      <div class="card section">
        <div class="card-head"><h3>Vaqt bo‘yicha o‘zlashtirish</h3><button class="btn btn-ghost btn-sm" data-s="table">${I('list')} Jadval</button></div>
        <div class="chart" id="ch-line"></div>
        <div id="line-table" hidden></div>
      </div>

      <div class="grid grid-2 collapse section">
        <div class="card" style="margin:0"><h3>To‘g‘ri va noto‘g‘ri javoblar</h3>${SEM.charts.outcomeBar(d.totals)}</div>
        <div class="card" style="margin:0"><h3>Test va yozma rejim taqqoslanishi</h3><div class="chart" id="ch-cmp"></div>
          <p class="small faint" style="margin:6px 0 0">Test — to‘g‘ri javoblar ulushi; yozma — o‘rtacha taxminiy moslik.</p></div>
      </div>

      <div class="card section">
        <div class="card-head"><h3>Savollar bo‘yicha o‘zlashtirish</h3><span class="small muted">${App.questions.length} ta savol</span></div>
        ${App.questions.length ? SEM.charts.heatmap(App.questions, App.progress) : '<div class="empty small">Savollar yo‘q</div>'}
      </div>

      <div class="card section">
        <div class="card-head"><h3>Testlar tarixi</h3><span class="small muted">${finished.length} ta</span></div>
        ${finished.length ? finished.map((s) => `<div class="history-item" data-open="${s.id}">
            <span class="score-pill ${SEM.ui.toneOf(s.summary.percent, th)}">${s.summary.percent}%</span>
            <span style="flex:1;min-width:0"><b>${esc(SEM.MODE[s.mode].label)}</b> · ${s.summary.total} savol · ${U.formatDuration(s.summary.durationMs)}<br>
            <small class="muted">${esc(s.config.sourceLabel)} · ${U.formatDate(s.finishedAt)}</small></span>
            <button class="btn btn-ghost btn-icon" data-del="${s.id}" aria-label="O‘chirish" title="O‘chirish">${I('trash')}</button></div>`).join('')
          : `<div class="empty small">${I('chart')}<p>Hali yakunlangan test yo‘q.</p><a class="btn btn-primary" href="#/test">Test boshlash</a></div>`}
      </div>`;

    const timeline = d.timeline.map((t, i) => ({ value: t.percent, short: String(i + 1), tip: `${U.formatDate(t.ts)} · ${SEM.MODE[t.mode].short} · ${t.count} savol` }));
    SEM.charts.lineChart(view.querySelector('#ch-line'), timeline, { label: 'Test natijalari vaqt bo‘yicha', empty: 'Grafik birinchi testdan keyin paydo bo‘ladi' });
    SEM.charts.compareBars(view.querySelector('#ch-cmp'), [
      { label: 'Test (variantli)', value: d.quiz.percent, cls: 'bar-1' },
      { label: 'Yozma javob', value: d.written.avg, cls: 'bar-2' },
    ]);
    view.querySelector('#line-table').innerHTML = d.timeline.length ? `<div class="table-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>№</th><th>Sana</th><th>Rejim</th><th class="num">Savollar</th><th class="num">Natija</th></tr></thead>
      <tbody>${d.timeline.map((t, i) => `<tr><td>${i + 1}</td><td>${U.formatDate(t.ts)}</td><td>${SEM.MODE[t.mode].short}</td><td class="num">${t.count}</td><td class="num">${t.percent}%</td></tr>`).join('')}</tbody></table></div>` : '';

    view.onclick = async (e) => {
      const del = e.target.closest('[data-del]');
      if (del) {
        e.stopPropagation();
        if (await SEM.ui.confirm('Testni o‘chirish', 'Bu test natijasi va unga tegishli javoblar tarixi o‘chiriladi. O‘zlashtirish ko‘rsatkichlari qayta hisoblanadi.', 'O‘chirish', true)) {
          await App.deleteSession(del.dataset.del);
          SEM.ui.toast('Test o‘chirildi', 'good');
          App.render();
        }
        return;
      }
      const o = e.target.closest('[data-open]'); if (o) { App.navigate('#/results/' + o.dataset.open); return; }
      const t = e.target.closest('[data-s="table"]'); if (t) { const tb = view.querySelector('#line-table'); tb.hidden = !tb.hidden; return; }
    };
  };
  App.actions['open-question'] = (el) => SEM.openQuestion(Number(el.dataset.id));
})(window);
