/* SMART EXAM MASTER — Savollar bazasi, tahrirlash, import, sozlamalar, zaxira va yordam sahifalari */
(function (root) {
  'use strict';
  const SEM = root.SEM;
  const App = SEM.app, U = SEM.util, I = SEM.ui.icon, esc = U.escapeHtml;

  /* ================= Savol kartasi va tahrirlash ================= */
  SEM.openQuestion = function (id) {
    const q = App.qmap.get(id);
    if (!q) { SEM.ui.toast('Savol topilmadi', 'bad'); return; }
    const p = App.progress.get(id);
    const m = SEM.review.masteryLabel(p);
    SEM.ui.modal({
      title: `Savol #${q.id}`,
      body: `${q.topic ? `<p class="small muted" style="margin-top:0">${esc(q.topic)}</p>` : ''}
        <h3>${esc(q.question)}</h3>
        <div class="eval-section"><h4 class="section-title" style="margin-left:0">Javob</h4><div class="ref answer-text" style="background:var(--surface-2);padding:12px;border-radius:12px">${esc(q.answer || '— javob kiritilmagan —')}</div></div>
        ${q.explanation ? `<p class="small" style="margin-top:10px"><b>Izoh:</b> ${esc(q.explanation)}</p>` : ''}
        ${(q.keywords || []).length ? `<div style="margin-top:8px">${q.keywords.map((k) => `<span class="kw hit" style="background:var(--surface-2);color:var(--text-2)">${esc(k)}</span>`).join('')}</div>` : ''}
        <div class="divider"></div>
        <div class="row wrap"><span class="chip ${m.tone}">${m.label}</span>${p && p.attempts ? `<span class="chip">${p.attempts} urinish</span><span class="chip">o‘zlashtirish: ${p.mastery}%</span><span class="chip">oxirgi: ${U.relativeTime(p.lastSeen)}</span>` : ''}</div>`,
      actions: [{ label: `${I('edit')} Tahrirlash`, value: 'edit' }, { label: `${I('play')} Mashq qilish`, cls: 'btn-primary', value: 'practice' }],
    }).then((v) => {
      if (v === 'edit') editQuestion(q);
      if (v === 'practice') App.setupWithIds([q.id], `#${q.id} savol`);
    });
  };

  function synToText(obj) {
    return Object.entries(obj || {}).map(([k, v]) => `${k} = ${[].concat(v).join(', ')}`).join('\n');
  }

  async function editQuestion(q) {
    const isNew = !q;
    q = q ? U.deepClone(q) : { id: App.questions.reduce((m, x) => Math.max(m, x.id), 0) + 1, topic: '', question: '', answer: '', shortAnswer: '', acceptedAnswers: [], keywords: [], synonyms: {}, explanation: '' };
    const topics = [...new Set(App.questions.map((x) => x.topic).filter(Boolean))];
    const v = await SEM.ui.modal({
      title: isNew ? 'Yangi savol' : `Savol #${q.id} — tahrirlash`,
      body: `<div class="stack" id="qform">
        <label class="field"><span class="field-label">Mavzu</span><input type="text" name="topic" list="topics" value="${esc(q.topic)}"><datalist id="topics">${topics.map((t) => `<option value="${esc(t)}">`).join('')}</datalist></label>
        <label class="field"><span class="field-label">Savol *</span><textarea name="question" rows="3" required>${esc(q.question)}</textarea></label>
        <label class="field"><span class="field-label">Etalon javob *</span><textarea name="answer" rows="6" required>${esc(q.answer)}</textarea></label>
        <label class="field"><span class="field-label">Qisqa javob (Quiz variantlari uchun)</span><textarea name="shortAnswer" rows="2">${esc(q.shortAnswer || '')}</textarea><span class="field-hint">Bo‘sh qolsa, Quiz’da to‘liq javob ko‘rsatiladi.</span></label>
        <label class="field"><span class="field-label">Qo‘shimcha to‘g‘ri javoblar</span><textarea name="acceptedAnswers" rows="2" placeholder="Har qatorda bitta javob">${esc((q.acceptedAnswers || []).join('\n'))}</textarea></label>
        <label class="field"><span class="field-label">Kalit so‘zlar</span><input type="text" name="keywords" value="${esc((q.keywords || []).join(', '))}" placeholder="vergul bilan ajrating"></label>
        <label class="field"><span class="field-label">Sinonimlar</span><textarea name="synonyms" rows="2" placeholder="so‘z = sinonim1, sinonim2">${esc(synToText(q.synonyms))}</textarea></label>
        <label class="field"><span class="field-label">Izoh</span><textarea name="explanation" rows="2">${esc(q.explanation || '')}</textarea></label>
      </div>`,
      actions: [
        ...(isNew ? [] : [{ label: I('trash'), cls: 'btn-danger-soft', value: 'delete' }]),
        { label: 'Bekor qilish', value: null },
        { label: 'Saqlash', cls: 'btn-primary', value: (ov) => {
          const f = ov.querySelector('#qform');
          const val = (n) => f.querySelector(`[name="${n}"]`).value.trim();
          if (!val('question') || !val('answer')) { SEM.ui.toast('Savol va javob majburiy', 'bad'); return false; }
          return {
            topic: val('topic'), question: val('question'), answer: val('answer'), shortAnswer: val('shortAnswer'),
            acceptedAnswers: val('acceptedAnswers').split('\n').map((x) => x.trim()).filter(Boolean),
            keywords: SEM.importer.splitList(val('keywords')),
            synonyms: SEM.importer.parseSynonyms(val('synonyms')),
            explanation: val('explanation'),
          };
        } },
      ],
    });
    if (v === 'delete') {
      if (await SEM.ui.confirm('Savolni o‘chirish', `#${q.id} savol bazadan o‘chiriladi. O‘tgan test natijalari saqlanib qoladi.`, 'O‘chirish', true)) {
        await App.deleteQuestion(q.id);
        SEM.ui.toast('Savol o‘chirildi', 'good');
        App.render();
      }
      return;
    }
    if (!v || typeof v !== 'object') return;
    const dup = App.questions.find((x) => x.id !== q.id && SEM.text.normalize(x.question) === SEM.text.normalize(v.question));
    if (dup && !(await SEM.ui.confirm('Takroriy savol', `Bazada xuddi shunday savol bor (#${dup.id}). Baribir saqlaysizmi?`, 'Saqlash'))) return;
    const saved = Object.assign(q, v);
    if (isNew) { saved.order = saved.id; saved.createdAt = Date.now(); saved.source = 'qo‘lda'; }
    await App.saveQuestion(saved);
    SEM.ui.toast(isNew ? 'Savol qo‘shildi' : 'Savol saqlandi', 'good');
    App.render();
  }
  SEM.editQuestion = editQuestion;

  /* ================= Savollar bazasi ================= */
  const qState = { search: '', topic: '', problems: false, limit: 60 };
  App.views.questions = function (view) {
    const topics = [...new Set(App.questions.map((q) => q.topic).filter(Boolean))];
    view.innerHTML = `
      <div class="btn-row" style="margin-bottom:12px">
        <button class="btn btn-primary" data-qa="new">${I('plus')} Yangi savol</button>
        <a class="btn" href="#/import">${I('upload')} Import</a>
        <button class="btn btn-ghost" data-qa="export">${I('download')} Eksport</button>
      </div>
      <div class="card">
        <div class="grid grid-2 collapse">
          <label class="field"><span class="sr-only">Qidirish</span><input type="search" id="q-search" placeholder="Savol, javob yoki ID bo‘yicha qidirish…" value="${esc(qState.search)}"></label>
          <label class="field"><span class="sr-only">Mavzu</span><select id="q-topic"><option value="">Barcha mavzular</option>${topics.map((t) => `<option ${t === qState.topic ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        </div>
        <label class="check small" style="margin-top:6px"><input type="checkbox" id="q-problems" ${qState.problems ? 'checked' : ''}> Faqat muammoli savollar (javobsiz, kalit so‘zsiz)</label>
      </div>
      <div class="card" id="q-list"></div>`;
    const listEl = view.querySelector('#q-list');
    const drawList = () => {
      const s = SEM.text.normalize(qState.search);
      let list = App.questions.filter((q) => (!qState.topic || q.topic === qState.topic));
      if (s) list = list.filter((q) => String(q.id) === s || SEM.text.normalize(q.question + ' ' + q.answer).includes(s));
      if (qState.problems) list = list.filter((q) => !(q.answer || '').trim() || !(q.keywords || []).length);
      const shown = list.slice(0, qState.limit);
      listEl.innerHTML = `<p class="small muted" style="margin-top:0">${list.length} ta savol topildi</p>
        ${shown.length ? `<ul class="list">${shown.map((q) => `<li><a href="#" class="qline" data-edit="${q.id}" style="color:inherit;text-decoration:none">
          <span class="qnum">#${q.id}</span><span style="flex:1;min-width:0"><span class="clamp-2" style="font-weight:600">${esc(q.question)}</span>
          <span class="small muted clamp-2">${esc((q.shortAnswer || q.answer || '').slice(0, 220))}</span>
          <span class="chips" style="margin-top:4px">${!(q.answer || '').trim() ? '<span class="chip bad">javob yo‘q</span>' : ''}${(q.keywords || []).length ? `<span class="chip">${q.keywords.length} kalit so‘z</span>` : '<span class="chip warn">kalit so‘z yo‘q</span>'}${(q.acceptedAnswers || []).length ? `<span class="chip">${q.acceptedAnswers.length} muqobil javob</span>` : ''}</span></span>
          ${I('chevR')}</a></li>`).join('')}</ul>` : `<div class="empty">${I('search')}<p>Hech narsa topilmadi</p></div>`}
        ${list.length > shown.length ? `<button class="btn btn-block" data-qa="more">Yana ko‘rsatish (${list.length - shown.length})</button>` : ''}`;
    };
    drawList();
    view.querySelector('#q-search').addEventListener('input', U.debounce((e) => { qState.search = e.target.value; qState.limit = 60; drawList(); }, 200));
    view.onchange = (e) => {
      if (e.target.id === 'q-topic') { qState.topic = e.target.value; drawList(); }
      if (e.target.id === 'q-problems') { qState.problems = e.target.checked; drawList(); }
    };
    view.onclick = async (e) => {
      const ed = e.target.closest('[data-edit]'); if (ed) { e.preventDefault(); SEM.openQuestion(Number(ed.dataset.edit)); return; }
      const a = e.target.closest('[data-qa]'); if (!a) return;
      if (a.dataset.qa === 'new') editQuestion(null);
      if (a.dataset.qa === 'more') { qState.limit += 100; drawList(); }
      if (a.dataset.qa === 'export') {
        const f = await SEM.ui.modal({ title: 'Savollarni eksport qilish', body: '<p>Formatni tanlang:</p>', actions: [{ label: 'Excel (.xlsx)', cls: 'btn-primary', value: 'xlsx' }, { label: 'CSV', value: 'csv' }, { label: 'JSON', value: 'json' }] });
        if (f) try { await SEM.backup.exportQuestions(App.questions, f); } catch (er) { SEM.ui.toast(er.message, 'bad'); }
      }
    };
  };

  /* ================= Import ================= */
  let importState = null;
  App.views.import = function (view) {
    const st = importState;
    const issueChips = (it) => it.issues.map((k) => `<span class="chip ${k === 'noQuestion' || k === 'invalid' ? 'bad' : k === 'dupInFile' ? 'serious' : 'warn'}">${SEM.importer.ISSUE_LABELS[k]}</span>`).join(' ');
    if (!st) {
      view.innerHTML = `
        <div class="card">
          <h3>Fayl tanlang</h3>
          <p class="muted small">XLSX, CSV yoki JSON. Majburiy ustunlar: <b>Question</b> (Savol) va <b>Answer</b> (Javob). Ixtiyoriy: ID, Explanation (Izoh), Keywords (Kalit so‘zlar), Topic (Mavzu), ShortAnswer, AcceptedAnswers, Synonyms.</p>
          <label class="mode-card" style="border-style:dashed;cursor:pointer" id="drop">
            <span class="mc-ico" style="background:var(--primary-soft);color:var(--primary)">${I('upload')}</span>
            <span><b>Faylni tanlash</b><small>yoki shu yerga sudrab tashlang</small></span>
            <input type="file" id="file" accept=".xlsx,.xls,.ods,.csv,.json,.txt,application/json,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" class="sr-only">
          </label>
          <div class="alert info" style="margin-top:12px">${I('shield')}<div class="small">Import qilishdan oldin <b>preview</b> ko‘rsatiladi. Mavjud savollar sizning tasdig‘ingizsiz o‘chirilmaydi.</div></div>
        </div>
        <div class="card">
          <h3>Namunaviy fayllar</h3>
          <div class="btn-row">
            <a class="btn btn-sm" href="samples/template-questions.xlsx" download>${I('download')} Shablon (XLSX)</a>
            <a class="btn btn-sm" href="samples/sample-questions.xlsx" download>${I('download')} 180 savol (XLSX)</a>
            <a class="btn btn-sm" href="samples/sample-questions.json" download>${I('download')} 180 savol (JSON)</a>
            <a class="btn btn-sm" href="samples/sample-questions.csv" download>${I('download')} 180 savol (CSV)</a>
          </div>
          <div class="table-wrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>ID</th><th>Question</th><th>Answer</th><th>Explanation</th><th>Keywords</th></tr></thead>
          <tbody><tr><td>1</td><td>HTML nima?</td><td>Belgilash tili</td><td>HTML veb sahifa tuzilishini belgilaydi</td><td>HTML, markup</td></tr>
          <tr><td>2</td><td>PHP nima?</td><td>Server tomonidagi dasturlash tili</td><td>PHP backend dasturlash tilidir</td><td>PHP, backend</td></tr></tbody></table></div>
        </div>`;
      const inp = view.querySelector('#file');
      const handle = async (file) => {
        if (!file) return;
        view.innerHTML = '<div class="boot"><div class="spinner"></div><p>Fayl o‘qilmoqda…</p></div>';
        const res = await SEM.importer.readFile(file);
        if (res.error) {
          importState = null;
          App.views.import(view);
          view.insertAdjacentHTML('afterbegin', `<div class="alert bad" style="margin-bottom:12px">${I('alert')}<div><b>Import qilib bo‘lmadi</b><p>${esc(res.error)}</p>${res.isBackup ? '<a class="btn btn-sm" href="#/backup">Zaxira va tiklash</a>' : ''}</div></div>`);
          return;
        }
        const analysis = SEM.importer.analyze(res.records, App.questions);
        importState = { file: file.name, res, analysis, mode: 'append', includeNoAnswer: false, onlyProblems: false };
        App.views.import(view);
      };
      inp.addEventListener('change', () => handle(inp.files[0]));
      const drop = view.querySelector('#drop');
      ['dragover', 'dragenter'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.style.borderColor = 'var(--primary)'; }));
      drop.addEventListener('dragleave', () => { drop.style.borderColor = ''; });
      drop.addEventListener('drop', (e) => { e.preventDefault(); handle(e.dataTransfer.files[0]); });
      return;
    }

    const a = st.analysis, s = a.stats;
    const plan = SEM.importer.plan(a, App.questions, st.mode, { includeNoAnswer: st.includeNoAnswer, sourceName: st.file });
    const rows = st.onlyProblems ? a.items.filter((x) => x.issues.length) : a.items;
    view.innerHTML = `
      <div class="card">
        <div class="card-head"><div><h3>Preview: ${esc(st.file)}</h3><small class="muted">${st.res.format}${st.res.sheet ? ' · varaq: ' + esc(st.res.sheet) : ''}</small></div>
          <button class="btn btn-ghost btn-sm" data-im="cancel">${I('x')} Boshqa fayl</button></div>
        <div class="tiles">
          <div class="tile"><span class="t-label">Savollar soni</span><span class="t-value">${s.total}</span></div>
          <div class="tile"><span class="t-label">Yaroqli</span><span class="t-value" style="color:var(--good)">${s.valid}</span></div>
          <div class="tile"><span class="t-label">Javobsiz</span><span class="t-value" style="color:${s.noAnswer ? 'var(--warn)' : 'inherit'}">${s.noAnswer}</span></div>
          <div class="tile"><span class="t-label">Takroriy (faylda)</span><span class="t-value">${s.dupInFile}</span></div>
          <div class="tile"><span class="t-label">Bazada mavjud</span><span class="t-value">${s.dupInDb}</span></div>
          <div class="tile"><span class="t-label">Savolsiz / xato</span><span class="t-value" style="color:${s.noQuestion + s.invalid ? 'var(--bad)' : 'inherit'}">${s.noQuestion + s.invalid}</span></div>
          <div class="tile"><span class="t-label">Bo‘sh qatorlar</span><span class="t-value">${s.empty}</span></div>
        </div>
        ${st.res.unknown && st.res.unknown.length ? `<div class="alert warn" style="margin-top:12px">${I('info')}<div class="small">Tanilmagan ustunlar e’tiborsiz qoldiriladi: ${st.res.unknown.map(esc).join(', ')}</div></div>` : ''}
        ${st.res.missingAnswerColumn ? `<div class="alert bad" style="margin-top:12px">${I('alert')}<div class="small"><b>Answer (Javob) ustuni topilmadi.</b> Savollar javobsiz import qilinadi va keyin tahrirlash kerak bo‘ladi.</div></div>` : ''}
      </div>

      <div class="card">
        <h3>Import usuli</h3>
        <div class="stack">
          <label class="check"><input type="radio" name="mode" value="append" ${st.mode === 'append' ? 'checked' : ''}><span><b>Qo‘shish</b><br><small class="muted">Yangi savollar qo‘shiladi. Bazadagi savollar va natijalar o‘zgarmaydi; bazada bor savollar o‘tkazib yuboriladi.</small></span></label>
          <label class="check"><input type="radio" name="mode" value="update" ${st.mode === 'update' ? 'checked' : ''}><span><b>Qo‘shish va yangilash</b><br><small class="muted">Bazadagi bir xil savollarning javobi/izohi fayldagisi bilan yangilanadi.</small></span></label>
          <label class="check"><input type="radio" name="mode" value="replace" ${st.mode === 'replace' ? 'checked' : ''}><span><b style="color:var(--bad)">Almashtirish</b><br><small class="muted">Barcha eski savollar o‘chiriladi (natijalar tarixi saqlanadi). Oldin zaxira nusxa olish tavsiya etiladi.</small></span></label>
          <label class="check"><input type="checkbox" id="inc-noans" ${st.includeNoAnswer ? 'checked' : ''}><span>Javobsiz savollarni ham qo‘shish <small class="muted">(keyin tahrirlab javob kiritasiz; javobsiz savollar testga tushmaydi)</small></span></label>
        </div>
        <div class="alert ${plan.toAdd.length + plan.toUpdate.length ? 'info' : 'warn'}" style="margin-top:12px">${I('info')}<div><b>${plan.toAdd.length} ta qo‘shiladi${plan.toUpdate.length ? `, ${plan.toUpdate.length} ta yangilanadi` : ''}, ${plan.skipped.length} ta o‘tkazib yuboriladi.</b>
          ${st.mode === 'replace' ? `<br><small>${App.questions.length} ta mavjud savol o‘chiriladi.</small>` : ''}</div></div>
        <div class="btn-row stretch" style="margin-top:12px">
          <button class="btn btn-primary btn-lg" data-im="go" ${plan.toAdd.length + plan.toUpdate.length ? '' : 'disabled'}>${I('check')} Import qilish</button>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h3>Qatorlar</h3><label class="check small"><input type="checkbox" id="only-prob" ${st.onlyProblems ? 'checked' : ''}> Faqat muammolilar</label></div>
        <div class="table-wrap" style="max-height:60vh"><table class="tbl"><thead><tr><th>Qator</th><th>Savol</th><th>Javob</th><th>Kalit so‘zlar</th><th>Holat</th></tr></thead><tbody>
          ${rows.slice(0, 300).map((it) => `<tr class="row-${it.status === 'ok' ? '' : it.status}"><td class="num">${it.row}</td><td style="min-width:200px">${esc(it.question.slice(0, 160)) || '<i class="faint">bo‘sh</i>'}</td>
            <td style="min-width:200px">${esc((it.answer || '').slice(0, 160)) || '<i class="faint">bo‘sh</i>'}</td><td>${esc(it.keywords.join(', ').slice(0, 80))}</td>
            <td>${it.issues.length ? issueChips(it) : '<span class="chip good">OK</span>'}</td></tr>`).join('')}
        </tbody></table></div>
        ${rows.length > 300 ? `<p class="small muted">Birinchi 300 ta qator ko‘rsatildi (jami ${rows.length}).</p>` : ''}
      </div>`;

    view.onchange = (e) => {
      if (e.target.name === 'mode') st.mode = e.target.value;
      if (e.target.id === 'inc-noans') st.includeNoAnswer = e.target.checked;
      if (e.target.id === 'only-prob') st.onlyProblems = e.target.checked;
      App.views.import(view);
    };
    view.onclick = async (e) => {
      const b = e.target.closest('[data-im]'); if (!b) return;
      if (b.dataset.im === 'cancel') { importState = null; view.onchange = null; App.views.import(view); return; }
      if (b.dataset.im === 'go') {
        if (st.mode === 'replace') {
          const v = await SEM.ui.modal({
            title: 'Barcha savollarni almashtirish',
            body: `<div class="alert bad">${I('alert')}<div><b>${App.questions.length} ta mavjud savol o‘chiriladi.</b><p class="small">Test natijalari tarixi saqlanadi. Davom etishdan oldin zaxira nusxa olishni tavsiya qilamiz.</p></div></div>`,
            actions: [{ label: 'Bekor qilish', value: null }, { label: 'Avval zaxira olish', value: 'backup' }, { label: 'Almashtirish', cls: 'btn-danger', value: 'go' }],
          });
          if (v === 'backup') { await doBackup(); return; }
          if (v !== 'go') return;
        }
        try {
          const now = Date.now();
          if (st.mode === 'replace') await SEM.db.clear('questions');
          if (plan.toAdd.length) await SEM.db.bulkPut('questions', plan.toAdd);
          if (plan.toUpdate.length) await SEM.db.bulkPut('questions', plan.toUpdate.map((u) => Object.assign({}, App.qmap.get(u.id), u, { updatedAt: now })));
          App.setQuestions(await SEM.db.getAll('questions'));
          SEM.ui.toast(`Import yakunlandi: ${plan.toAdd.length} ta qo‘shildi${plan.toUpdate.length ? ', ' + plan.toUpdate.length + ' ta yangilandi' : ''}`, 'good', 4000);
          importState = null;
          view.onchange = null;
          App.navigate('#/questions');
        } catch (er) {
          SEM.ui.toast('Import xatosi: ' + er.message, 'bad', 6000);
        }
      }
    };
  };

  /* ================= Sozlamalar ================= */
  App.views.settings = function (view) {
    const S = App.settings, th = S.thresholds;
    const seg = (name, cur, opts) => `<div class="segmented" role="group">${opts.map(([v, l]) => `<button type="button" data-seg="${name}" data-val="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;
    view.innerHTML = `
      <div class="card"><h3>Ko‘rinish</h3>
        <div class="setting-row"><div class="txt"><b>Mavzu</b><small>Yorug‘, qorong‘i yoki tizimga mos</small></div>${seg('theme', S.theme, [['auto', 'Avto'], ['light', 'Yorug‘'], ['dark', 'Qorong‘i']])}</div>
        <div class="setting-row"><div class="txt"><b>Shrift o‘lchami</b></div>${seg('fontSize', S.fontSize, [['normal', 'Oddiy'], ['large', 'Katta']])}</div>
      </div>

      <div class="card"><h3>Test</h3>
        <div class="setting-row"><div class="txt"><b>Standart savollar soni</b></div>${seg('defaultCount', S.defaultCount, [[10, '10'], [20, '20'], [30, '30']])}</div>
        <div class="setting-row"><div class="txt"><b>Savollarni aralashtirish</b><small>Yangi testlar uchun standart qiymat</small></div><label class="switch"><input type="checkbox" data-bool="shuffle" ${S.shuffle ? 'checked' : ''} aria-label="Aralashtirish"><span></span></label></div>
        <div class="setting-row"><div class="txt"><b>Natijani darhol ko‘rsatish</b><small>O‘chirilsa — imtihon rejimi</small></div><label class="switch"><input type="checkbox" data-bool="feedback" ${S.feedback === 'instant' ? 'checked' : ''} aria-label="Darhol ko‘rsatish"><span></span></label></div>
        <div class="setting-row"><div class="txt"><b>Quiz variantlari</b><small>Qisqa — javobning birinchi jumlalari; to‘liq — butun javob</small></div>${seg('display', S.display, [['short', 'Qisqa'], ['full', 'To‘liq']])}</div>
        <div class="setting-row"><div class="txt"><b>Noto‘g‘ri variantlar manbasi</b><small>Shu mavzudan — ishonarliroq chalg‘ituvchilar</small></div>${seg('distractorSource', S.distractorSource, [['topic', 'Shu mavzudan'], ['random', 'Tasodifiy']])}</div>
      </div>

      <div class="card"><h3>Yozma javobni baholash chegaralari</h3>
        <p class="small muted">Ball ≥ chegara bo‘lsa, shu daraja beriladi. «Yaxshi» chegarasi to‘g‘ri javob, «Qisman» chegarasi qisman to‘g‘ri deb hisoblanadi.</p>
        <div class="grid grid-2">
          ${[['excellent', 'A’lo moslik'], ['good', 'Yaxshi moslik (to‘g‘ri)'], ['partial', 'Qisman to‘g‘ri'], ['low', 'Past moslik']].map(([k, l]) => `<label class="field"><span class="field-label">${l}</span><input type="number" min="1" max="100" data-th="${k}" value="${th[k]}" inputmode="numeric"></label>`).join('')}
        </div>
        <p class="small faint" style="margin:8px 0 0">${th.low} dan past — «Deyarli noto‘g‘ri».</p>
        <div class="btn-row" style="margin-top:10px"><button class="btn btn-sm btn-primary" data-st="save-th">Saqlash</button><button class="btn btn-sm btn-ghost" data-st="reset-th">Standart (90/75/50/25)</button></div>
        <div class="setting-row" style="margin-top:8px"><div class="txt"><b>Texnik ko‘rsatkichlarni ko‘rsatish</b><small>Levenshtein, Jaccard, TF‑IDF, BM25 va boshqalar</small></div><label class="switch"><input type="checkbox" data-bool="showMetrics" ${S.showMetrics ? 'checked' : ''} aria-label="Texnik ko‘rsatkichlar"><span></span></label></div>
      </div>

      <div class="card"><h3>Sinonimlar lug‘ati</h3>
        <p class="small muted">Har qatorda bitta guruh, vergul bilan: <span class="kbd">o‘quvchi, talaba, bola</span>. Bir guruhdagi so‘zlar baholashda teng hisoblanadi. Savolga xos sinonimlarni savol tahririda kiritish mumkin.</p>
        <textarea id="syn" rows="8" spellcheck="false">${esc(S.synonymText)}</textarea>
        <div class="btn-row" style="margin-top:10px"><button class="btn btn-sm btn-primary" data-st="save-syn">Saqlash</button><button class="btn btn-sm btn-ghost" data-st="reset-syn">Standart lug‘at</button></div>
      </div>

      <div class="card"><h3>Zaxira eslatmasi</h3>
        <div class="setting-row"><div class="txt"><b>Eslatish oralig‘i</b><small>Yangi natijalar bo‘lsa, shuncha kundan keyin eslatiladi</small></div>${seg('backupReminderDays', S.backupReminderDays, [[3, '3 kun'], [7, '7 kun'], [14, '14 kun'], [0, 'O‘chiq']])}</div>
      </div>

      <div class="card"><h3>Ma’lumotlar</h3>
        <div class="btn-row"><button class="btn btn-sm" data-st="defaults">${I('book')} Standart 180 savolni tiklash</button><a class="btn btn-sm" href="#/backup">${I('archive')} Zaxira va tiklash</a><a class="btn btn-sm" href="#/help">${I('info')} Yordam</a></div>
        <div class="divider"></div>
        <div class="small muted" id="sys-info">Yuklanmoqda…</div>
      </div>`;

    (async () => {
      const est = await SEM.db.estimate();
      let persisted = null;
      try { persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null; } catch (e) { /* */ }
      const mb = (b) => (b / 1048576).toFixed(1) + ' MB';
      const el = view.querySelector('#sys-info');
      if (el) el.innerHTML = `Versiya: <b>${App.VERSION}</b><br>Ma’lumotlar ombori: <b>${{ indexeddb: 'IndexedDB', localstorage: 'LocalStorage (zaxira rejim)', memory: 'Vaqtinchalik xotira' }[SEM.db.kind]}</b><br>
        ${est ? `Ishlatilgan joy: <b>${mb(est.usage || 0)}</b> / ${mb(est.quota || 0)}<br>` : ''}
        Doimiy saqlash (persist): <b>${persisted == null ? 'noma’lum' : persisted ? 'ruxsat berilgan' : 'berilmagan — muntazam zaxira oling'}</b><br>
        Service Worker: <b>${esc(App.swStatus)}</b><br>Manzil: <b>${esc(location.protocol)}</b>`;
    })();

    view.onclick = async (e) => {
      const sg = e.target.closest('[data-seg]');
      if (sg) {
        let val = sg.dataset.val;
        if (['defaultCount', 'backupReminderDays'].includes(sg.dataset.seg)) val = Number(val);
        await App.saveSettings({ [sg.dataset.seg]: val });
        if (sg.dataset.seg === 'theme') SEM.ui.applyTheme(val);
        if (sg.dataset.seg === 'fontSize') SEM.ui.applyFont(val);
        App.render();
        return;
      }
      const b = e.target.closest('[data-st]'); if (!b) return;
      switch (b.dataset.st) {
        case 'save-th': {
          const v = {};
          view.querySelectorAll('[data-th]').forEach((i) => { v[i.dataset.th] = Math.round(Number(i.value)); });
          if (![v.excellent, v.good, v.partial, v.low].every((x) => x >= 1 && x <= 100) || !(v.excellent > v.good && v.good > v.partial && v.partial > v.low)) {
            SEM.ui.toast('Chegaralar 1–100 oralig‘ida va kamayish tartibida bo‘lishi kerak (a’lo > yaxshi > qisman > past)', 'bad', 5000); return;
          }
          await App.saveSettings({ thresholds: v }); App.rebuildEvaluator(); SEM.ui.toast('Chegaralar saqlandi', 'good'); App.render(); break;
        }
        case 'reset-th': await App.saveSettings({ thresholds: Object.assign({}, SEM.written.DEFAULT_THRESHOLDS) }); App.rebuildEvaluator(); App.render(); break;
        case 'save-syn': await App.saveSettings({ synonymText: view.querySelector('#syn').value }); App.rebuildEvaluator(); SEM.ui.toast(`Sinonimlar saqlandi (${SEM.keywords.parseSynonymText(App.settings.synonymText).length} guruh)`, 'good'); break;
        case 'reset-syn': await App.saveSettings({ synonymText: SEM.keywords.DEFAULT_SYNONYMS }); App.rebuildEvaluator(); App.render(); break;
        case 'defaults': await App.actions['restore-defaults'](); break;
        default: break;
      }
    };
    view.onchange = async (e) => {
      const t = e.target.closest('[data-bool]'); if (!t) return;
      const k = t.dataset.bool;
      await App.saveSettings({ [k]: k === 'feedback' ? (t.checked ? 'instant' : 'exam') : t.checked });
    };
  };

  /* ================= Zaxira va tiklash ================= */
  async function doBackup() {
    try {
      const b = await SEM.backup.createBackup();
      U.downloadBlob(new Blob([JSON.stringify(b)], { type: 'application/json' }), `smart-exam-master_backup_${U.dateStamp()}.json`);
      await App.saveSettings({ lastBackupAt: Date.now() });
      SEM.ui.toast('Zaxira nusxa yuklab olindi', 'good');
      return true;
    } catch (e) { SEM.ui.toast('Zaxira xatosi: ' + e.message, 'bad'); return false; }
  }

  App.views.backup = function (view) {
    const last = App.settings.lastBackupAt;
    const counts = { q: App.questions.length, s: App.sessions.filter((x) => x.status === 'finished').length };
    view.innerHTML = `
      <div class="alert ${App.backupDue() ? 'warn' : 'info'}">${I('shield')}<div><b>Ma’lumotlar faqat shu qurilmada saqlanadi</b>
        <p class="small">Brauzer ma’lumotlari tozalansa (masalan, iPhone Safari 7 kun ochilmagan sayt ma’lumotlarini o‘chirishi mumkin) natijalar yo‘qoladi. Muntazam zaxira nusxa oling va faylni xavfsiz joyda saqlang.</p>
        <p class="small" style="margin:0">Oxirgi zaxira: <b>${last ? U.formatDate(last) + ' (' + U.relativeTime(last) + ')' : 'hali olinmagan'}</b></p></div></div>

      <div class="card section"><h3>To‘liq zaxira (JSON)</h3>
        <p class="small muted">Savollar (${counts.q}), testlar tarixi (${counts.s}), javoblar, o‘zlashtirish va sozlamalar. Fayl SHA‑256 nazorat summasi bilan himoyalangan.</p>
        <button class="btn btn-primary" data-b="backup">${I('download')} Zaxira nusxani yuklab olish</button>
      </div>

      <div class="card"><h3>Zaxiradan tiklash</h3>
        <p class="small muted">Avval yaratilgan JSON zaxira faylini tanlang. Tiklashdan oldin fayl tekshiriladi va tasdiq so‘raladi.</p>
        <label class="btn">${I('upload')} JSON faylni tanlash<input type="file" id="restore-file" accept=".json,application/json" class="sr-only"></label>
        <div id="restore-box"></div>
      </div>

      <div class="card"><h3>Excel eksport</h3>
        <p class="small muted">Savollar, testlar, javoblar tarixi va o‘zlashtirish — alohida varaqlarda.</p>
        <div class="btn-row"><button class="btn" data-b="excel">${I('download')} To‘liq Excel hisobot</button><button class="btn btn-ghost" data-b="q-xlsx">${I('download')} Faqat savollar</button></div>
      </div>

      <div class="card"><h3 style="color:var(--bad)">Xavfli zona</h3>
        <div class="btn-row"><button class="btn btn-danger-soft" data-b="clear-results">${I('trash')} Natijalarni tozalash</button><button class="btn btn-danger" data-b="clear-all">${I('trash')} Barcha ma’lumotlarni o‘chirish</button></div>
        <p class="small faint" style="margin:8px 0 0">«Natijalarni tozalash» savollarni saqlab, testlar tarixi va o‘zlashtirishni o‘chiradi.</p>
      </div>`;

    const box = view.querySelector('#restore-box');
    view.querySelector('#restore-file').addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      let obj;
      try { obj = JSON.parse(await f.text()); } catch (er) { box.innerHTML = `<div class="alert bad" style="margin-top:12px">${I('alert')}<div>Fayl JSON formatida emas.</div></div>`; return; }
      const v = await SEM.backup.verifyBackup(obj);
      if (!v.ok) { box.innerHTML = `<div class="alert bad" style="margin-top:12px">${I('alert')}<div>${esc(v.reason)}</div></div>`; return; }
      const c = v.counts;
      box.innerHTML = `<div class="alert ${v.checksumOk === false ? 'bad' : 'good'}" style="margin-top:12px">${I(v.checksumOk === false ? 'alert' : 'shield')}<div>
          <b>${v.checksumOk === true ? 'Fayl yaxlitligi tasdiqlandi (SHA‑256)' : v.checksumOk === false ? 'Diqqat: nazorat summasi mos kelmadi — fayl o‘zgartirilgan yoki shikastlangan' : 'Nazorat summasi yo‘q'}</b>
          <p class="small" style="margin:4px 0 0">Yaratilgan: ${esc(obj.exportedAt ? U.formatDate(Date.parse(obj.exportedAt)) : '—')} · savollar: ${c.questions ?? obj.data.questions.length} · testlar: ${c.sessions ?? (obj.data.sessions || []).length} · javoblar: ${c.attempts ?? (obj.data.attempts || []).length}</p></div></div>
        <div class="btn-row" style="margin-top:12px"><button class="btn btn-danger" data-rs="replace">To‘liq almashtirish</button><button class="btn" data-rs="merge">Birlashtirish</button></div>
        <p class="small faint" style="margin-top:6px">Almashtirish — joriy ma’lumotlar o‘chirilib, zaxiradagisi yoziladi. Birlashtirish — zaxiradagi yozuvlar qo‘shiladi (bir xil ID bo‘lsa, zaxiradagisi ustun).</p>`;
      box.onclick = async (ev) => {
        const b = ev.target.closest('[data-rs]'); if (!b) return;
        const mode = b.dataset.rs;
        if (!(await SEM.ui.confirm(mode === 'replace' ? 'To‘liq tiklash' : 'Birlashtirish', mode === 'replace' ? 'Joriy barcha ma’lumotlar zaxiradagi ma’lumotlar bilan almashtiriladi. Davom etasizmi?' : 'Zaxiradagi ma’lumotlar joriy ma’lumotlarga qo‘shiladi. Davom etasizmi?', 'Tiklash', mode === 'replace'))) return;
        try {
          if (App.timer) App.stopClock();
          await SEM.backup.restore(obj, mode);
          await App.loadAll();
          SEM.ui.applyTheme(App.settings.theme);
          SEM.ui.toast('Ma’lumotlar tiklandi', 'good');
          App.navigate('#/');
        } catch (er) { SEM.ui.toast('Tiklash xatosi: ' + er.message, 'bad', 6000); }
      };
    });

    view.onclick = async (e) => {
      const b = e.target.closest('[data-b]'); if (!b) return;
      try {
        switch (b.dataset.b) {
          case 'backup': await doBackup(); App.render(); break;
          case 'excel': await SEM.backup.exportFullExcel(App.settings.thresholds); break;
          case 'q-xlsx': await SEM.backup.exportQuestions(App.questions, 'xlsx'); break;
          case 'clear-results':
            if (await SEM.ui.confirm('Natijalarni tozalash', 'Barcha testlar tarixi, javoblar va o‘zlashtirish ko‘rsatkichlari o‘chiriladi. Savollar saqlanadi. Bu amalni ortga qaytarib bo‘lmaydi.', 'Tozalash', true)) {
              await Promise.all(['sessions', 'attempts', 'progress'].map((s) => SEM.db.clear(s)));
              await App.loadAll(); SEM.ui.toast('Natijalar tozalandi', 'good'); App.render();
            }
            break;
          case 'clear-all': {
            const v = await SEM.ui.modal({
              title: 'Barcha ma’lumotlarni o‘chirish',
              body: `<div class="alert bad">${I('alert')}<div><b>Savollar, natijalar va sozlamalar butunlay o‘chiriladi.</b><p class="small">Davom etish uchun quyidagi maydonga <b>O‘CHIRISH</b> deb yozing.</p></div></div>
                <input type="text" id="confirm-del" autocomplete="off" style="margin-top:12px" aria-label="Tasdiqlash so‘zi">`,
              actions: [{ label: 'Bekor qilish', value: null }, { label: 'Avval zaxira olish', value: 'backup' },
                { label: 'O‘chirish', cls: 'btn-danger', value: (ov) => { const t = ov.querySelector('#confirm-del').value.trim().toUpperCase().replace(/[‘’ʻ`']/g, '‘'); if (t !== 'O‘CHIRISH') { SEM.ui.toast('Tasdiqlash so‘zi noto‘g‘ri', 'bad'); return false; } return 'go'; } }],
            });
            if (v === 'backup') { await doBackup(); return; }
            if (v !== 'go') return;
            if (App.timer) App.stopClock();
            await Promise.all(SEM.db.STORE_NAMES.map((s) => SEM.db.clear(s)));
            await SEM.db.setKV('seeded', true); // standart savollar avtomatik qayta yuklanmaydi
            await App.loadAll();
            SEM.ui.toast('Barcha ma’lumotlar o‘chirildi', 'good');
            App.navigate('#/');
            break;
          }
          default: break;
        }
      } catch (er) { SEM.ui.toast(er.message, 'bad'); }
    };
  };

  /* ================= Yordam va cheklovlar ================= */
  App.views.help = function (view) {
    view.innerHTML = `
      <div class="card"><h3>${I('target')} Yozma javob qanday baholanadi?</h3>
        <p>Baholash butunlay qurilmangizda, internet va sun’iy intellekt xizmatlarisiz bajariladi. Algoritm quyidagilarni birlashtiradi:</p>
        <ul class="small">
          <li><b>Matnni normallashtirish</b> — Unicode (NFKC), katta-kichik harf, o‘zbekcha apostroflar (o‘, g‘, ’), tinish belgilari, ortiqcha bo‘shliqlar; kirill yozuvi lotinga o‘giriladi.</li>
          <li><b>Tokenizatsiya va o‘zak ajratish</b> — «o‘quvchilarning» va «o‘quvchi» bitta tushuncha sifatida ko‘riladi.</li>
          <li><b>Kalit so‘zlar qamrovi</b> — savolning muhim tushunchalari (IDF og‘irligi bilan).</li>
          <li><b>Sinonimlar lug‘ati</b> — «o‘quvchi = talaba», «baholash = nazorat» kabi.</li>
          <li><b>TF‑IDF kosinus, BM25, Jaccard, token overlap</b> — etalon va qabul qilinadigan javoblar bilan o‘xshashlik.</li>
          <li><b>Levenshtein masofasi va belgi trigramlari</b> — imlo xatolariga chidamlilik.</li>
          <li><b>Aloqadorlik va uzunlik omillari</b> — aloqasiz matn va juda qisqa javoblar yuqori ball olmaydi; savolni takrorlash hisoblanmaydi.</li>
        </ul>
        <div class="alert warn">${I('alert')}<div><b>Muhim cheklov</b><p class="small">Bu usul <b>haqiqiy semantik tushunish emas</b>. U so‘z va tushunchalarning o‘xshashligini o‘lchaydi. Shuning uchun:
          to‘g‘ri fikrni butunlay boshqa so‘zlar bilan yozsangiz, ball past chiqishi mumkin; kalit so‘zlarni noto‘g‘ri mantiq bilan qo‘llasangiz, ball keragidan yuqori bo‘lishi mumkin.
          Har bir ball yonida «taxminiy matniy moslik» yozuvi va ishonchlilik darajasi ko‘rsatiladi; shubhali hollarda bahoni qo‘lda belgilang.</p></div></div>
      </div>

      <div class="card"><h3>${I('download')} Telefonga o‘rnatish (PWA)</h3>
        <p class="small"><b>iPhone (Safari):</b> saytni HTTPS orqali oching → «Ulashish» tugmasi → <b>«Add to Home Screen» / «Ekranga qo‘shish»</b>.</p>
        <p class="small"><b>Android (Chrome):</b> menyu (⋮) → <b>«Install app» / «Ilovani o‘rnatish»</b> yoki «Bosh ekranga qo‘shish».</p>
        <p class="small"><b>Kompyuter (Chrome/Edge):</b> manzil satridagi o‘rnatish belgisi yoki menyu → «Install».</p>
        <p class="small muted">PWA va to‘liq oflayn kesh (Service Worker) faqat <b>HTTPS</b> yoki <b>localhost</b> orqali ishlaydi. README.md faylida ishga tushirish yo‘riqnomasi bor.</p>
      </div>

      <div class="card"><h3>${I('wifiOff')} Oflayn ishlash</h3>
        <ul class="small">
          <li><b>index.html ni to‘g‘ridan-to‘g‘ri ochish (file://)</b> — barcha asosiy funksiyalar ishlaydi (test, baholash, statistika, import/eksport). Service Worker va «o‘rnatish» bu rejimda brauzer tomonidan o‘chirilgan.</li>
          <li><b>localhost yoki HTTPS</b> — bir marta ochilgach, barcha fayllar keshlanadi va ilova internetsiz ham ochiladi.</li>
          <li>Barcha kutubxonalar (SheetJS) loyiha ichida — CDN ishlatilmaydi.</li>
        </ul>
      </div>

      <div class="card"><h3>${I('quiz')} Klaviatura (kompyuter)</h3>
        <p class="small"><span class="kbd">1</span>–<span class="kbd">4</span> yoki <span class="kbd">A</span>–<span class="kbd">D</span> — variant tanlash · <span class="kbd">←</span> <span class="kbd">→</span> — savollar orasida · <span class="kbd">Ctrl</span>+<span class="kbd">Enter</span> — yozma javobni tekshirish</p>
      </div>
      <p class="small faint" style="text-align:center">SMART EXAM MASTER v${App.VERSION} · 100% client-side · ma’lumotlar faqat qurilmangizda</p>`;
  };
})(window);
