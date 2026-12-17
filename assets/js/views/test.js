/* SMART EXAM MASTER — test o‘tkazish ekrani: Quiz, Yozma va Aralash rejimlar */
(function (root) {
  'use strict';
  const SEM = root.SEM;
  const App = SEM.app, U = SEM.util, I = SEM.ui.icon, esc = U.escapeHtml;
  const L = SEM.quiz.LETTERS;

  function isAnswered(it) { return it.mode === 'quiz' ? it.choice != null : !!(it.text || '').trim(); }

  /* ---------- Yozma javob baholash kartasi (testda ham, natijalarda ham ishlatiladi) ---------- */
  function evalCard(item, opts = {}) {
    const ev = item.evaluation;
    if (!ev) return '';
    const th = App.settings.thresholds;
    const manual = item.manualScore;
    const score = manual != null ? manual : ev.score;
    const band = SEM.written.bandOf(score, th);
    const B = SEM.written.BANDS[band];
    const confTxt = { high: 'yuqori', medium: 'o‘rtacha', low: 'past' }[ev.confidence];
    const q = item.q;
    const kws = (list, cls) => list.map((k) => `<span class="kw ${cls}">${cls === 'hit' ? I('check') : I('x')}${esc(k)}</span>`).join('');
    const c = ev.components || {};
    const pct = (v) => (v == null ? '—' : Math.round(v * 100) + '%');
    return `<div class="eval" data-eval>
      <div class="eval-head ${band}">
        <div class="eval-score">${score}%</div>
        <div class="eh-txt"><b>${B.label}${manual != null ? ' · qo‘lda baholandi' : ''}</b>
          <small>Taxminiy matniy moslik${manual != null ? ` (avtomatik: ${ev.score}%)` : ''} · ishonchlilik: ${confTxt}</small></div>
      </div>
      <div class="eval-body">
        ${opts.showYours !== false ? `<div class="eval-section"><h4>Sizning javobingiz</h4><div class="yours">${esc(item.text)}</div></div>` : ''}
        <div class="eval-section"><h4>Etalon javob</h4><div class="ref">${esc(q.answer)}</div>
          ${(q.acceptedAnswers || []).length ? `<p class="small muted" style="margin:6px 0 0">Qabul qilinadigan javoblar: ${q.acceptedAnswers.map(esc).join(' · ')}</p>` : ''}</div>
        <div class="eval-section"><h4>Aniqlangan kalit so‘zlar (${ev.matchedKeywords.length})</h4>${ev.matchedKeywords.length ? kws(ev.matchedKeywords, 'hit') : '<span class="small muted">Topilmadi</span>'}</div>
        <div class="eval-section"><h4>Yetishmagan kalit so‘zlar (${ev.missingKeywords.length})</h4>${ev.missingKeywords.length ? kws(ev.missingKeywords, 'miss') : '<span class="small muted">Hammasi bor</span>'}
          ${ev.keywordsAuto ? '<p class="small faint" style="margin:4px 0 0">Ba’zi kalit so‘zlar etalon javobdan avtomatik ajratilgan.</p>' : ''}</div>
        ${q.explanation ? `<div class="eval-section"><h4>Izoh</h4><div class="ref">${esc(q.explanation)}</div></div>` : ''}
        ${ev.notes && ev.notes.length ? `<div class="eval-section"><h4>Kuzatuvlar</h4><ul class="small" style="margin:0;padding-left:18px">${ev.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}
        ${App.settings.showMetrics ? `<div class="eval-section"><h4>Texnik ko‘rsatkichlar</h4><div class="metrics">
          <div><span>Kalit so‘zlar</span><b>${pct(c.keywords)}</b></div><div><span>Qamrov (recall)</span><b>${pct(c.recall)}</b></div>
          <div><span>TF‑IDF kosinus</span><b>${pct(c.cosine)}</b></div><div><span>BM25</span><b>${pct(c.bm25)}</b></div>
          <div><span>Jaccard</span><b>${pct(c.jaccard)}</b></div><div><span>Token overlap</span><b>${pct(c.overlap)}</b></div>
          <div><span>Levenshtein</span><b>${pct(c.levenshtein)}</b></div><div><span>Aloqadorlik</span><b>${pct(c.relevance)}</b></div>
          <div><span>Uzunlik omili</span><b>${pct(c.lengthFactor)}</b></div></div></div>` : ''}
        ${opts.manual !== false ? `<div class="eval-section"><h4>Qo‘lda baholash ${ev.confidence === 'low' ? '<span class="chip warn" style="margin-left:6px">tavsiya etiladi</span>' : ''}</h4>
          <div class="manual" role="group" aria-label="Qo‘lda baholash">${[0, 25, 50, 75, 100].map((v) => `<button type="button" data-manual="${v}" aria-pressed="${manual === v}">${v}%</button>`).join('')}
          <button type="button" data-manual="auto" aria-pressed="${manual == null}">Avto</button></div></div>` : ''}
        <div class="approx-note">${I('info')}<span>Bu ball lokal algoritm hisoblagan <b>taxminiy matniy moslik</b>. U so‘zlar va tushunchalar o‘xshashligini o‘lchaydi, ma’noni to‘liq tushunmaydi. Shubhali bo‘lsa, bahoni qo‘lda belgilang.</span></div>
      </div></div>`;
  }
  SEM.evalCard = evalCard;

  App.views.run = function (view) {
    const s = App.active;
    const fb = s.config.feedback;
    const th = App.settings.thresholds;
    if (s.status !== 'in_progress') { s.status = 'in_progress'; App.saveActive(); }
    App.startClock();
    view.className = 'view';

    // Test sarlavhasi (sticky) va pastki panel — view'dan tashqarida
    if (App._runCleanup) App._runCleanup();
    document.querySelectorAll('.test-head, .test-foot').forEach((n) => n.remove());
    const head = document.createElement('div');
    head.className = 'test-head';
    const foot = document.createElement('div');
    foot.className = 'test-foot';
    view.parentNode.insertBefore(head, view);
    document.body.appendChild(foot);
    const cleanup = () => { App._runCleanup = null; head.remove(); foot.remove(); root.removeEventListener('hashchange', cleanup); document.removeEventListener('keydown', onKey); };
    root.addEventListener('hashchange', cleanup);
    App._runCleanup = cleanup;

    function drawHead() {
      const answered = s.items.filter(isAnswered).length;
      head.innerHTML = `<div class="th-row">
        <button class="btn btn-ghost btn-icon" data-t="pause" aria-label="Pauza va chiqish" title="Pauza">${I('pause')}</button>
        <span class="th-count">${s.current + 1} / ${s.items.length}</span>
        <span class="chip ${s.mode === 'written' ? 'accent' : s.mode === 'mixed' ? 'good' : 'primary'}">${SEM.MODE[s.mode].short}</span>
        <span class="spacer"></span>
        <span class="th-timer">${I('clock')}<span data-timer>${U.formatDuration(App.elapsedNow())}</span></span>
        <button class="btn btn-ghost btn-icon" data-t="grid" aria-label="Savollar ro‘yxati" title="Savollar">${I('grid')}</button>
      </div>
      <div class="progress" aria-label="Javob berilgan: ${answered} / ${s.items.length}"><span style="width:${(answered / s.items.length) * 100}%"></span></div>`;
    }

    function drawFoot() {
      const last = s.current === s.items.length - 1;
      foot.innerHTML = `<div class="tf-row">
        <button class="btn" data-t="prev" ${s.current === 0 ? 'disabled' : ''}>${I('chevL')} Oldingi</button>
        ${last ? `<button class="btn btn-primary" data-t="finish">${I('check')} Yakunlash</button>`
          : `<button class="btn btn-primary" data-t="next">Keyingi ${I('chevR')}</button>`}
      </div>`;
    }

    function quizBody(it) {
      const showFb = fb === 'instant' && it.choice != null;
      const opts = it.options.map((o, i) => {
        let cls = '';
        let mark = '';
        if (showFb) {
          if (o.correct) { cls = 'correct'; mark = I('checkCircle', 'omark'); }
          else if (i === it.choice) { cls = 'wrong'; mark = I('xCircle', 'omark'); }
        } else if (i === it.choice) cls = 'selected';
        return `<button type="button" class="option ${cls}" data-opt="${i}" ${showFb ? 'disabled' : ''} aria-pressed="${i === it.choice}">
          <span class="letter">${L[i]}</span><span class="otext">${esc(o.text)}</span>${mark}</button>`;
      }).join('');
      let feedback = '';
      if (showFb) {
        const ok = SEM.quiz.isCorrectChoice(it);
        feedback = `<div class="feedback ${ok ? 'good' : 'bad'}" role="status">
          <h3>${ok ? I('checkCircle') + ' To‘g‘ri!' : I('xCircle') + ' Noto‘g‘ri'}</h3>
          ${ok ? '' : `<p class="small" style="margin-bottom:6px">To‘g‘ri javob: <b>${L[it.correctIndex]}</b></p>`}
          ${it.q.explanation ? `<p class="small" style="margin:0 0 6px"><b>Izoh:</b> ${esc(it.q.explanation)}</p>` : ''}
          ${it.options[it.correctIndex].text !== it.q.answer ? `<details class="disclosure small"><summary>To‘liq javobni ko‘rish</summary><div class="answer-text">${esc(it.q.answer)}</div></details>` : ''}
        </div>`;
      } else if (fb === 'exam' && it.choice != null) {
        feedback = '<p class="small muted" style="margin-top:10px">Javob saqlandi. Test yakunlanguncha uni o‘zgartirishingiz mumkin.</p>';
      }
      return `<div class="options" role="group" aria-label="Javob variantlari">${opts}</div>${feedback}`;
    }

    function writtenBody(it) {
      const showEval = fb === 'instant' && it.evaluation;
      return `<div class="answer-box">
        <label class="sr-only" for="ans">Javobingiz</label>
        <textarea id="ans" rows="6" placeholder="Javobingizni shu yerga yozing…" autocomplete="off" autocapitalize="sentences" spellcheck="true" ${showEval ? 'readonly' : ''}>${esc(it.text || '')}</textarea>
        <div class="ab-meta"><span data-wc>${wc(it.text)} so‘z</span><span>${fb === 'instant' ? 'Javobni yozib, «Tekshirish»ni bosing' : 'Javob avtomatik saqlanadi'}</span></div>
        <div class="answer-actions">
          ${fb === 'instant'
            ? (showEval
              ? `<button type="button" class="btn" data-t="rewrite">${I('redo')} Qayta javob yozish</button>`
              : `<button type="button" class="btn btn-soft" data-t="check" ${it.text && it.text.trim() ? '' : 'disabled'}>${I('target')} Tekshirish</button>`)
            : ''}
          <button type="button" class="btn btn-ghost" data-t="show-ref" ${showEval ? 'hidden' : ''}>${I('eye')} Javobni ko‘rsatish</button>
        </div>
        ${it.attempts > 1 ? `<p class="small faint" style="margin:8px 0 0">Urinishlar: ${it.attempts}</p>` : ''}
      </div>${showEval ? evalCard(it) : ''}`;
    }

    function wc(t) { return (String(t || '').trim().match(/\S+/g) || []).length; }

    function drawBody() {
      const it = s.items[s.current];
      view.innerHTML = `<article class="q-card">
        <div class="q-meta">
          <span class="chip">#${it.qid}</span>
          <span class="chip ${it.mode === 'quiz' ? 'primary' : 'accent'}">${it.mode === 'quiz' ? I('quiz') + ' Test' : I('pen') + ' Yozma'}</span>
          ${it.q.topic ? `<span class="chip clamp-1" title="${esc(it.q.topic)}" style="max-width:100%;overflow:hidden;text-overflow:ellipsis">${esc(it.q.topic)}</span>` : ''}
          <button type="button" class="chip ${it.flagged ? 'warn' : ''}" data-t="flag" style="cursor:pointer" aria-pressed="${it.flagged}">${I('flag')} ${it.flagged ? 'Belgilangan' : 'Belgilash'}</button>
        </div>
        <h2 class="q-text">${esc(it.q.question)}</h2>
        ${it.warning ? `<div class="alert warn" style="margin-top:12px">${I('alert')}<div class="small">${esc(it.warning)}</div></div>` : ''}
        ${it.mode === 'quiz' ? quizBody(it) : writtenBody(it)}
      </article>`;
      drawHead();
      drawFoot();
    }

    function go(i) {
      if (i < 0 || i >= s.items.length) return;
      s.current = i;
      App.saveActiveDebounced();
      drawBody();
      root.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
    }

    function gridModal() {
      const cells = s.items.map((it, i) => {
        let cls = isAnswered(it) ? 'answered' : '';
        if (fb === 'instant' && isAnswered(it) && (it.mode === 'quiz' || it.evaluation)) {
          const r = SEM.stats.itemResult(it, th);
          cls = 'is-' + r.status;
        }
        if (i === s.current) cls += ' current';
        if (it.flagged) cls += ' flagged';
        return `<button type="button" class="${cls}" data-go="${i}" aria-label="${i + 1}-savol${isAnswered(it) ? ', javob berilgan' : ', javobsiz'}">${i + 1}${it.mode === 'written' && s.mode === 'mixed' ? '<span class="w-dot"></span>' : ''}</button>`;
      }).join('');
      const un = s.items.filter((it) => !isAnswered(it)).length;
      SEM.ui.modal({
        title: 'Savollar',
        body: `<p class="small muted">${s.items.length - un} ta javob berilgan · <b>${un} ta javobsiz</b>${s.items.some((x) => x.flagged) ? ' · sariq nuqta — belgilangan' : ''}${s.mode === 'mixed' ? ' · binafsha chiziq — yozma savol' : ''}</p><div class="qgrid">${cells}</div>`,
        actions: [{ label: 'Javobsizga o‘tish', value: 'unanswered' }, { label: 'Yakunlash', cls: 'btn-primary', value: 'finish' }],
        onMount: (ov, done) => ov.querySelector('.qgrid').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) done(+b.dataset.go); }),
      }).then((v) => {
        if (typeof v === 'number') go(v);
        else if (v === 'unanswered') { const i = s.items.findIndex((it, k) => !isAnswered(it) && k > s.current); const j = i >= 0 ? i : s.items.findIndex((it) => !isAnswered(it)); if (j >= 0) go(j); else SEM.ui.toast('Barcha savollarga javob berilgan', 'good'); }
        else if (v === 'finish') confirmFinish();
      });
    }

    async function confirmFinish() {
      const un = s.items.map((it, i) => (isAnswered(it) ? null : i)).filter((x) => x != null);
      const body = un.length
        ? `<div class="alert warn">${I('alert')}<div><b>${un.length} ta savolga javob berilmagan</b><p class="small">Javobsiz savollar 0% deb hisoblanadi.</p></div></div>
           <div class="qgrid" style="margin-top:12px">${un.map((i) => `<button type="button" data-go="${i}">${i + 1}</button>`).join('')}</div>`
        : `<p>Barcha ${s.items.length} ta savolga javob berildi. Testni yakunlaysizmi?</p>`;
      const v = await SEM.ui.modal({
        title: 'Testni yakunlash',
        body,
        actions: [{ label: 'Davom etish', value: null }, { label: 'Yakunlash', cls: 'btn-primary', value: 'finish' }],
        onMount: (ov, done) => { const g = ov.querySelector('.qgrid'); if (g) g.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) done(+b.dataset.go); }); },
      });
      if (typeof v === 'number') go(v);
      else if (v === 'finish') { cleanup(); await App.finishSession(); }
    }

    async function showReference() {
      const it = s.items[s.current];
      const ok = await SEM.ui.confirm('Etalon javobni ko‘rsatish', 'Javobni ko‘rsatsangiz, bu savolga yozgan javobingiz uchun 0% qo‘yiladi (o‘zingizni aldamaslik uchun). Davom etasizmi?', 'Ko‘rsatish');
      if (!ok) return;
      if (!(it.text || '').trim()) it.text = '—';
      App.evaluateItem(it);
      it.manualScore = 0;
      it.attempts = (it.attempts || 0) + 1;
      if (fb === 'exam') {
        await SEM.ui.modal({ title: 'Etalon javob', body: `<div class="ref answer-text" style="background:var(--surface-2);padding:12px;border-radius:12px">${esc(it.q.answer)}</div>${it.q.explanation ? `<p class="small" style="margin-top:10px"><b>Izoh:</b> ${esc(it.q.explanation)}</p>` : ''}` });
      }
      App.saveActive();
      drawBody();
    }

    // Hodisalar
    const onClick = async (e) => {
      const t = e.target.closest('[data-t], [data-opt], [data-manual]');
      if (!t) return;
      const it = s.items[s.current];
      if (t.dataset.opt != null) {
        if (it.mode !== 'quiz') return;
        if (fb === 'instant' && it.choice != null) return; // o‘rganish rejimida javob qulflanadi
        it.choice = Number(t.dataset.opt);
        it.answeredAt = Date.now();
        it.attempts = (it.attempts || 0) + 1;
        App.saveActive();
        drawBody();
        if (fb === 'instant' && navigator.vibrate) { try { navigator.vibrate(SEM.quiz.isCorrectChoice(it) ? 15 : [20, 40, 20]); } catch (er) { /* */ } }
        return;
      }
      if (t.dataset.manual != null) {
        it.manualScore = t.dataset.manual === 'auto' ? null : Number(t.dataset.manual);
        App.saveActive();
        drawBody();
        const ev = view.querySelector('[data-eval]'); if (ev) ev.scrollIntoView({ block: 'nearest' });
        return;
      }
      switch (t.dataset.t) {
        case 'prev': go(s.current - 1); break;
        case 'next': go(s.current + 1); break;
        case 'finish': confirmFinish(); break;
        case 'grid': gridModal(); break;
        case 'pause': cleanup(); App.pauseSession(true); break;
        case 'flag': it.flagged = !it.flagged; App.saveActiveDebounced(); drawBody(); break;
        case 'check': {
          const ta = view.querySelector('#ans');
          it.text = ta.value;
          if (!it.text.trim()) return;
          App.evaluateItem(it);
          it.manualScore = null;
          it.attempts = (it.attempts || 0) + 1;
          it.answeredAt = Date.now();
          App.saveActive();
          drawBody();
          const ev = view.querySelector('[data-eval]');
          if (ev) { if (document.activeElement) document.activeElement.blur(); setTimeout(() => ev.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }
          break;
        }
        case 'rewrite': {
          it.evaluation = null; it.manualScore = null;
          App.saveActive();
          drawBody();
          const ta = view.querySelector('#ans');
          if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
          break;
        }
        case 'show-ref': showReference(); break;
        default: break;
      }
    };
    view.onclick = onClick;
    head.onclick = onClick;
    foot.onclick = onClick;
    view.oninput = (e) => {
      if (e.target.id !== 'ans') return;
      const it = s.items[s.current];
      it.text = e.target.value;
      if (it.evaluation && fb === 'exam') { it.evaluation = null; it.manualScore = null; }
      const w = view.querySelector('[data-wc]'); if (w) w.textContent = wc(it.text) + ' so‘z';
      const cb = view.querySelector('[data-t="check"]'); if (cb) cb.disabled = !it.text.trim();
      if (!it.answeredAt && it.text.trim()) it.answeredAt = Date.now();
      App.saveActiveDebounced();
      drawHeadProgress();
    };
    function drawHeadProgress() {
      const answered = s.items.filter(isAnswered).length;
      const bar = head.querySelector('.progress > span');
      if (bar) bar.style.width = (answered / s.items.length) * 100 + '%';
    }
    // Klaviatura: ← → navigatsiya, 1–4 / A–D variant tanlash (kompyuterda)
    const onKey = (e) => {
      if (document.querySelector('.overlay')) return;
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (tag === 'TEXTAREA' || tag === 'INPUT') {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { const c = view.querySelector('[data-t="check"]'); if (c && !c.disabled) c.click(); }
        return;
      }
      const it = s.items[s.current];
      if (e.key === 'ArrowRight') go(s.current + 1);
      else if (e.key === 'ArrowLeft') go(s.current - 1);
      else if (it.mode === 'quiz') {
        const k = e.key.toUpperCase();
        let idx = '1234'.indexOf(k); if (idx < 0) idx = 'ABCD'.indexOf(k);
        if (idx >= 0 && idx < it.options.length) { const b = view.querySelector(`[data-opt="${idx}"]`); if (b && !b.disabled) b.click(); }
      }
    };
    document.addEventListener('keydown', onKey);
    drawBody();
  };
})(window);
