/* SMART EXAM MASTER — test natijalari va tahlil */
(function (root) {
  'use strict';
  const SEM = root.SEM;
  const App = SEM.app, U = SEM.util, I = SEM.ui.icon, esc = U.escapeHtml;
  const L = SEM.quiz.LETTERS;
  const STATUS = { correct: ['To‘g‘ri', 'good', 'checkCircle'], partial: ['Qisman', 'warn', 'alert'], wrong: ['Noto‘g‘ri', 'bad', 'xCircle'], unanswered: ['Javobsiz', '', 'info'] };

  App.views.results = function (view, r) {
    const s = App.sessions.find((x) => x.id === r.params[0]);
    if (!s || !s.summary) {
      view.innerHTML = `<div class="empty">${I('alert')}<p>Natija topilmadi.</p><a class="btn" href="#/">Bosh sahifa</a></div>`;
      return;
    }
    const th = App.settings.thresholds;
    let filter = 'all';

    const draw = () => {
      const sum = s.summary;
      const tone = SEM.ui.toneOf(sum.percent, th);
      const items = s.items.map((it, i) => ({ it, i, r: SEM.stats.itemResult(it, th) }))
        .filter((x) => filter === 'all' || x.r.status === filter || (filter === 'notCorrect' && x.r.status !== 'correct'));
      const w = sum.written;
      view.innerHTML = `
        <div class="card" style="text-align:center">
          ${SEM.charts.ring(sum.percent, tone, 'o‘zlashtirish')}
          <h2 style="margin:12px 0 2px">${sum.percent >= th.excellent ? 'A’lo natija!' : sum.percent >= th.good ? 'Yaxshi natija!' : sum.percent >= th.partial ? 'Yomon emas — davom eting' : 'Takrorlash kerak'}</h2>
          <p class="muted small">${esc(SEM.MODE[s.mode].label)} · ${esc(s.config.sourceLabel)} · ${U.formatDate(s.finishedAt)}</p>
          <div class="tiles" style="text-align:left;margin-top:12px">
            <div class="tile"><span class="t-label">Jami savollar</span><span class="t-value">${sum.total}</span></div>
            <div class="tile"><span class="t-label">To‘g‘ri</span><span class="t-value" style="color:var(--good)">${sum.correct}</span></div>
            <div class="tile"><span class="t-label">Noto‘g‘ri</span><span class="t-value" style="color:var(--bad)">${sum.wrong}</span></div>
            <div class="tile"><span class="t-label">Qisman to‘g‘ri</span><span class="t-value" style="color:var(--warn)">${sum.partial}</span></div>
            <div class="tile"><span class="t-label">Javobsiz</span><span class="t-value">${sum.unanswered}</span></div>
            <div class="tile"><span class="t-label">Sarflangan vaqt</span><span class="t-value">${U.formatDuration(sum.durationMs)}</span></div>
            ${sum.quiz.total ? `<div class="tile"><span class="t-label">Test savollari</span><span class="t-value">${sum.quiz.percent}%</span><span class="t-sub">${sum.quiz.correct}/${sum.quiz.total} to‘g‘ri</span></div>` : ''}
            ${w.total ? `<div class="tile"><span class="t-label">Yozma — o‘rtacha moslik</span><span class="t-value">${w.avg == null ? '—' : w.avg + '%'}</span><span class="t-sub">${w.answered}/${w.total} javob · taxminiy</span></div>` : ''}
          </div>
          <div style="margin-top:14px;text-align:left">${SEM.charts.outcomeBar(sum)}</div>
        </div>

        ${w.answered ? `<div class="card">
          <h3>Yozma javoblar tahlili</h3>
          <div class="grid grid-2 collapse">
            <div><h4 class="section-title" style="margin-left:0">Eng yaxshi javoblar</h4>${w.best.map((x) => `<div class="qline" style="margin-bottom:8px"><span class="score-pill ${SEM.ui.toneOf(x.score, th)}">${x.score}%</span><a href="#" data-jump="${x.idx}" class="small clamp-2" style="color:inherit">${esc(x.question)}</a></div>`).join('')}</div>
            <div><h4 class="section-title" style="margin-left:0">Eng past moslik</h4>${w.worst.length ? w.worst.map((x) => `<div class="qline" style="margin-bottom:8px"><span class="score-pill ${SEM.ui.toneOf(x.score, th)}">${x.score}%</span><a href="#" data-jump="${x.idx}" class="small clamp-2" style="color:inherit">${esc(x.question)}</a></div>`).join('') : '<p class="small muted">—</p>'}</div>
          </div>
          ${w.missingConcepts.length ? `<h4 class="section-title" style="margin:12px 0 8px">Yetishmayotgan tushunchalar</h4><div>${w.missingConcepts.map((m) => `<span class="kw miss">${esc(m.keyword)}${m.count > 1 ? ' ×' + m.count : ''}</span>`).join('')}</div>` : ''}
          <div class="approx-note">${I('info')}<span>Yozma ballar — lokal algoritm hisoblagan taxminiy matniy moslik. Har bir javob ostida bahoni qo‘lda o‘zgartirishingiz mumkin; natija qayta hisoblanadi.</span></div>
        </div>` : ''}

        <div class="card no-print">
          <div class="btn-row stretch">
            ${sum.correct < sum.total ? `<button class="btn btn-primary" data-r="retry-wrong">${I('redo')} Xatolarni qayta ishlash</button>` : ''}
            <a class="btn" href="#/test">${I('play')} Yangi test</a>
          </div>
          <div class="btn-row stretch" style="margin-top:10px">
            <button class="btn btn-ghost btn-sm" data-r="export-xlsx">${I('download')} Excel</button>
            <button class="btn btn-ghost btn-sm" data-r="export-csv">${I('download')} CSV</button>
            <button class="btn btn-ghost btn-sm" data-r="export-json">${I('download')} JSON</button>
            <button class="btn btn-ghost btn-sm" data-r="print">${I('file')} Chop etish / PDF</button>
          </div>
        </div>

        <div class="section"><div class="row between wrap" style="margin-bottom:10px"><h2 style="margin:0">Har bir savol bo‘yicha</h2>
          <div class="segmented no-print" role="group" aria-label="Filtr">
            ${[['all', 'Hammasi'], ['notCorrect', 'Xato/qisman'], ['correct', 'To‘g‘ri'], ['unanswered', 'Javobsiz']].map(([k, l]) => `<button type="button" data-filter="${k}" aria-pressed="${filter === k}">${l}</button>`).join('')}
          </div></div>
          <div class="stack">${items.length ? items.map(({ it, i, r: res }) => itemCard(it, i, res)).join('') : '<div class="empty small">Bu filtr bo‘yicha savol yo‘q</div>'}</div>
        </div>`;
    };

    function itemCard(it, i, res) {
      const st = STATUS[res.status];
      let body = '';
      if (it.mode === 'quiz') {
        body = `<div class="options" style="margin-top:10px">${it.options.map((o, k) => {
          const cls = o.correct ? 'correct' : k === it.choice ? 'wrong' : '';
          return `<div class="option ${cls}" style="cursor:default"><span class="letter">${L[k]}</span><span class="otext">${esc(o.text)}</span>${o.correct ? I('checkCircle', 'omark') : k === it.choice ? I('xCircle', 'omark') : ''}</div>`;
        }).join('')}</div>
        ${it.choice == null ? '<p class="small muted" style="margin-top:8px">Javob berilmagan.</p>' : ''}
        ${it.q.explanation ? `<p class="small" style="margin:10px 0 0"><b>Izoh:</b> ${esc(it.q.explanation)}</p>` : ''}
        ${it.warning ? `<p class="small" style="color:var(--warn);margin:6px 0 0">${I('alert')} ${esc(it.warning)}</p>` : ''}`;
      } else if (res.status === 'unanswered') {
        body = `<div class="eval-section" style="margin-top:10px"><h4 class="section-title" style="margin-left:0">Etalon javob</h4><div class="ref answer-text" style="background:var(--surface-2);padding:12px;border-radius:12px">${esc(it.q.answer)}</div></div>`;
      } else {
        if (!it.evaluation) App.evaluateItem(it);
        body = SEM.evalCard(it, { manual: true });
      }
      return `<details class="card" data-item="${i}" ${res.status !== 'correct' && filter !== 'all' ? 'open' : ''}>
        <summary style="list-style:none;cursor:pointer"><div class="qline">
          <span class="qnum">${i + 1}</span>
          <div style="flex:1;min-width:0"><div class="clamp-3" style="font-weight:600">${esc(it.q.question)}</div>
            <div class="chips" style="margin-top:6px"><span class="chip ${st[1]}">${I(st[2])} ${st[0]}${it.mode === 'written' && res.status !== 'unanswered' ? ' · ' + res.score + '%' : ''}</span>
            <span class="chip">${it.mode === 'quiz' ? 'Test' : 'Yozma'}</span>${it.manualScore != null ? '<span class="chip accent">qo‘lda</span>' : ''}</div></div>
          ${I('chevR')}</div></summary>
        ${body}
        <div class="btn-row no-print" style="margin-top:12px"><button class="btn btn-sm btn-ghost" data-practice="${it.qid}">${I('redo')} Shu savolni qayta ishlash</button></div>
      </details>`;
    }

    draw();
    view.onclick = async (e) => {
      const f = e.target.closest('[data-filter]');
      if (f) { filter = f.dataset.filter; draw(); return; }
      const j = e.target.closest('[data-jump]');
      if (j) {
        e.preventDefault(); filter = 'all'; draw();
        const d = view.querySelector(`[data-item="${j.dataset.jump}"]`);
        if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        return;
      }
      const m = e.target.closest('[data-manual]');
      if (m) {
        const det = m.closest('[data-item]');
        const it = s.items[+det.dataset.item];
        it.manualScore = m.dataset.manual === 'auto' ? null : Number(m.dataset.manual);
        await App.recomputeFinished(s);
        const scrollY = root.scrollY;
        draw();
        const d2 = view.querySelector(`[data-item="${det.dataset.item}"]`); if (d2) d2.open = true;
        root.scrollTo(0, scrollY);
        SEM.ui.toast('Baho yangilandi, natija qayta hisoblandi', 'good');
        return;
      }
      const p = e.target.closest('[data-practice]');
      if (p) {
        const q = App.qmap.get(Number(p.dataset.practice));
        if (!q) { SEM.ui.toast('Savol bazada topilmadi', 'bad'); return; }
        App.setupWithIds([q.id], `#${q.id} savol`, s.mode);
        return;
      }
      const b = e.target.closest('[data-r]');
      if (!b) return;
      try {
        switch (b.dataset.r) {
          case 'retry-wrong': {
            const ids = s.items.filter((it) => SEM.stats.itemResult(it, th).status !== 'correct').map((it) => it.qid).filter((id) => App.qmap.has(id));
            App.setupWithIds(ids, 'Oxirgi testdagi xatolar', s.mode);
            break;
          }
          case 'export-xlsx': await SEM.backup.exportSession(s, 'xlsx', th); break;
          case 'export-csv': await SEM.backup.exportSession(s, 'csv', th); break;
          case 'export-json': await SEM.backup.exportSession(s, 'json', th); break;
          case 'print': view.querySelectorAll('details').forEach((d) => { d.open = true; }); setTimeout(() => root.print(), 100); break;
          default: break;
        }
      } catch (er) { SEM.ui.toast(er.message, 'bad'); }
    };
  };
})(window);
