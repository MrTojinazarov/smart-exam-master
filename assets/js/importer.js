/* SMART EXAM MASTER — savollarni import qilish (XLSX, CSV, JSON).
 * Fayl o‘qiladi → ustunlar aniqlanadi → har bir qator tekshiriladi → Preview hisoboti.
 * Ma’lumotlar bazasiga yozish alohida bosqichda (foydalanuvchi tasdiqlagandan keyin). */
(function (root) {
  'use strict';
  const SEM = (root.SEM = root.SEM || {});

  const HEADER_ALIASES = {
    id: ['id', 'no', 'n', 'raqam', 'tartibraqam', '№', '#', 'nomer'],
    question: ['question', 'savol', 'savollar', 'q', 'вопрос', 'савол'],
    answer: ['answer', 'javob', 'togrijavob', 'correctanswer', 'correct', 'etalonjavob', 'ответ', 'жавоб'],
    explanation: ['explanation', 'izoh', 'tushuntirish', 'sharh', 'eslabqoling', 'пояснение', 'изоҳ'],
    keywords: ['keywords', 'keyword', 'kalitsozlar', 'kalitsoz', 'tags', 'teglar', 'ключевыеслова'],
    acceptedAnswers: ['acceptedanswers', 'accepted', 'qabulqilinadiganjavoblar', 'muqobiljavoblar', 'alternatives', 'boshqajavoblar'],
    shortAnswer: ['shortanswer', 'qisqajavob', 'short'],
    topic: ['topic', 'mavzu', 'category', 'kategoriya', 'bolim', 'тема'],
    synonyms: ['synonyms', 'sinonimlar', 'sinonim'],
  };

  function headerKey(h) {
    const n = String(h || '').toLowerCase().normalize('NFKC')
      .replace(/[\u2018\u2019\u02BB\u02BC'`´]/g, '').replace(/[\s_\-.:]+/g, '');
    for (const [key, aliases] of Object.entries(HEADER_ALIASES)) {
      if (aliases.includes(n)) return key;
    }
    return null;
  }

  function splitList(v, seps = /[,;|\n]+/) {
    if (v == null) return [];
    if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
    return String(v).split(seps).map((x) => x.trim()).filter(Boolean);
  }

  /** "a = b, c; d = e" yoki {"a":["b","c"]} → {a:[b,c], d:[e]} */
  function parseSynonyms(v) {
    if (!v) return {};
    if (typeof v === 'object' && !Array.isArray(v)) {
      const o = {};
      for (const k of Object.keys(v)) o[k] = splitList(v[k]);
      return o;
    }
    const out = {};
    String(v).split(/[;\n]+/).forEach((part) => {
      const [k, rest] = part.split(/[=:]/);
      if (k && rest) out[k.trim()] = splitList(rest, /[,|]+/);
    });
    return out;
  }

  /** Uzun javobdan Quiz variantlari uchun qisqa ko‘rinish (birinchi jumlalar) */
  function deriveShortAnswer(answer) {
    const flat = String(answer || '').replace(/\s*\n\s*/g, ' ').trim();
    if (flat.length <= 200) return '';
    const sents = flat.split(/(?<=[.!?])\s+(?=[A-ZА-ЯЎҚҒҲ“"«•])/);
    let out = '';
    for (const s of sents) { if (out.length >= 110) break; out = (out + ' ' + s).trim(); }
    if (out.length > 300) { const cut = out.slice(0, 290); out = cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '') + ' …'; }
    return out === flat ? '' : out;
  }

  /** RFC 4180 CSV parser: qo‘shtirnoqlar, qator ichidagi yangi qatorlar, ajratkichni aniqlash */
  function parseCSV(text) {
    text = String(text).replace(/^\uFEFF/, '');
    const firstLine = text.split(/\r?\n/, 1)[0] || '';
    const counts = { ',': 0, ';': 0, '\t': 0 };
    let inQ = false;
    for (const ch of firstLine) { if (ch === '"') inQ = !inQ; else if (!inQ && ch in counts) counts[ch]++; }
    const delim = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || ',';
    const rows = [];
    let row = [], field = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false; }
        else field += c;
      } else if (c === '"') quoted = true;
      else if (c === delim) { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); rows.push(row); row = []; field = '';
      } else field += c;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows.filter((r) => r.some((x) => String(x).trim() !== ''));
  }

  function toCSV(rows) {
    const esc = (v) => {
      const s = v == null ? '' : String(v);
      return /[",\n\r;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    return '\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
  }

  /** 2D massiv (sarlavha qatori bilan) → obyektlar. Sarlavha birinchi 5 qatordan qidiriladi. */
  function rowsToRecords(rows) {
    let headerIdx = -1, map = null;
    for (let i = 0; i < Math.min(5, rows.length); i++) {
      const m = rows[i].map(headerKey);
      if (m.includes('question') && m.includes('answer')) { headerIdx = i; map = m; break; }
      if (m.includes('question') && headerIdx < 0) { headerIdx = i; map = m; }
    }
    if (headerIdx < 0) {
      return { error: 'Sarlavha qatori topilmadi. Kamida "Question" (Savol) va "Answer" (Javob) ustunlari bo‘lishi kerak.', records: [] };
    }
    const unknown = rows[headerIdx].filter((h, i) => String(h || '').trim() && !map[i]).map(String);
    const records = rows.slice(headerIdx + 1).map((r, idx) => {
      const o = { __row: headerIdx + idx + 2 };
      map.forEach((k, i) => { if (k && r[i] != null && String(r[i]).trim() !== '') o[k] = r[i]; });
      return o;
    });
    return { records, unknown, missingAnswerColumn: !map.includes('answer') };
  }

  async function readFileAsArrayBuffer(file) {
    if (file.arrayBuffer) return file.arrayBuffer();
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsArrayBuffer(file); });
  }
  async function readFileAsText(file) {
    if (file.text) return file.text();
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(file, 'utf-8'); });
  }

  /** Faylni o‘qib, xom yozuvlarni qaytaradi */
  async function readFile(file) {
    const name = (file.name || '').toLowerCase();
    const ext = name.split('.').pop();
    if (ext === 'json') {
      let data;
      try { data = JSON.parse(await readFileAsText(file)); }
      catch (e) { return { error: 'JSON fayl noto‘g‘ri formatda: ' + e.message, records: [] }; }
      if (data && data.app === 'smart-exam-master' && data.data) {
        return { error: 'Bu fayl — to‘liq zaxira nusxa (backup). Uni "Zaxira va tiklash" bo‘limi orqali tiklang.', records: [], isBackup: true };
      }
      const arr = Array.isArray(data) ? data : (data && Array.isArray(data.questions) ? data.questions : null);
      if (!arr) return { error: 'JSON ichida savollar massivi topilmadi. Kutilgan format: [ {"question": "...", "answer": "..."} ]', records: [] };
      const records = arr.map((o, i) => {
        const r = { __row: i + 1 };
        if (!o || typeof o !== 'object') return r;
        for (const k of Object.keys(o)) { const hk = headerKey(k) || (k in HEADER_ALIASES ? k : null); if (hk) r[hk] = o[k]; }
        return r;
      });
      return { records, format: 'JSON' };
    }
    if (ext === 'csv' || ext === 'txt' || ext === 'tsv') {
      const rows = parseCSV(await readFileAsText(file));
      return Object.assign(rowsToRecords(rows), { format: 'CSV' });
    }
    if (ext === 'xlsx' || ext === 'xls' || ext === 'ods') {
      try { if (!root.XLSX && SEM.util.ensureXLSX) await SEM.util.ensureXLSX(); } catch (e) { /* quyida xabar beriladi */ }
      if (!root.XLSX) return { error: 'Excel kutubxonasi (SheetJS) yuklanmadi. assets/vendor/xlsx.full.min.js faylini tekshiring.', records: [] };
      let wb;
      try { wb = root.XLSX.read(await readFileAsArrayBuffer(file), { type: 'array' }); }
      catch (e) { return { error: 'Excel faylni o‘qib bo‘lmadi: ' + e.message, records: [] }; }
      for (const sn of wb.SheetNames) {
        const rows = root.XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: false, defval: '' });
        const res = rowsToRecords(rows);
        if (!res.error) return Object.assign(res, { format: 'Excel', sheet: sn });
      }
      return { error: 'Excel varaqlarida "Question" va "Answer" ustunlari topilmadi.', records: [] };
    }
    return { error: `"${ext}" formati qo‘llab-quvvatlanmaydi. XLSX, CSV yoki JSON fayl tanlang.`, records: [] };
  }

  /** Xom yozuvlarni tekshirish va normallashtirish. existing — bazadagi savollar */
  function analyze(records, existing = []) {
    const T = SEM.text;
    const existingByNorm = new Map(existing.map((q) => [T.normalize(q.question), q]));
    const seen = new Map();
    const items = [];
    const stats = { total: 0, valid: 0, empty: 0, noQuestion: 0, noAnswer: 0, dupInFile: 0, dupInDb: 0, invalid: 0 };
    for (const r of records) {
      const question = String(r.question ?? '').replace(/\s+\n/g, '\n').trim();
      const answer = String(r.answer ?? '').trim();
      if (!question && !answer && !r.explanation && !r.keywords) { stats.empty++; continue; }
      stats.total++;
      const issues = [];
      const it = {
        row: r.__row,
        srcId: r.id != null && String(r.id).trim() !== '' ? String(r.id).trim() : null,
        topic: String(r.topic ?? '').trim(),
        question, answer,
        shortAnswer: String(r.shortAnswer ?? '').trim() || deriveShortAnswer(answer),
        explanation: String(r.explanation ?? '').trim(),
        keywords: splitList(r.keywords),
        acceptedAnswers: splitList(r.acceptedAnswers, /[|;\n]+/),
        synonyms: parseSynonyms(r.synonyms),
        issues, status: 'ok', existingId: null,
      };
      if (typeof r.question === 'object' && r.question !== null) { issues.push('invalid'); stats.invalid++; }
      if (!question) { issues.push('noQuestion'); stats.noQuestion++; }
      if (!answer) { issues.push('noAnswer'); stats.noAnswer++; }
      const norm = T.normalize(question);
      if (norm) {
        if (seen.has(norm)) { issues.push('dupInFile'); stats.dupInFile++; it.dupOfRow = seen.get(norm); }
        else seen.set(norm, r.__row);
        const ex = existingByNorm.get(norm);
        if (ex) { issues.push('dupInDb'); stats.dupInDb++; it.existingId = ex.id; }
      }
      if (issues.includes('noQuestion') || issues.includes('invalid')) it.status = 'error';
      else if (issues.includes('dupInFile')) it.status = 'skip';
      else if (issues.length) it.status = 'warn';
      if (it.status === 'ok' || it.status === 'warn') stats.valid++;
      items.push(it);
    }
    return { items, stats };
  }

  const ISSUE_LABELS = {
    noQuestion: 'Savol matni yo‘q',
    noAnswer: 'Javob yo‘q',
    dupInFile: 'Faylda takroriy',
    dupInDb: 'Bazada mavjud',
    invalid: 'Noto‘g‘ri format',
  };

  /**
   * Import rejasini tuzish.
   * mode: 'append' — yangi savollar qo‘shiladi, bazadagilari o‘zgarmaydi;
   *       'update' — bazada bor savollar yangilanadi, yangilari qo‘shiladi;
   *       'replace' — barcha eski savollar o‘chirilib, fayldagilar yoziladi.
   */
  function plan(analysis, existing, mode = 'append', opts = {}) {
    const includeNoAnswer = !!opts.includeNoAnswer;
    let nextId = existing.reduce((m, q) => Math.max(m, Number(q.id) || 0), 0) + 1;
    if (mode === 'replace') nextId = 1;
    const now = Date.now();
    const toAdd = [], toUpdate = [], skipped = [];
    for (const it of analysis.items) {
      if (it.status === 'error' || it.status === 'skip') { skipped.push(it); continue; }
      if (!it.answer && !includeNoAnswer) { skipped.push(it); continue; }
      const base = {
        topic: it.topic, question: it.question, answer: it.answer, shortAnswer: it.shortAnswer,
        explanation: it.explanation, keywords: it.keywords, acceptedAnswers: it.acceptedAnswers,
        synonyms: it.synonyms, srcId: it.srcId, updatedAt: now,
      };
      if (it.existingId != null && mode !== 'replace') {
        if (mode === 'update') toUpdate.push(Object.assign({ id: it.existingId }, base));
        else skipped.push(it);
        continue;
      }
      const id = nextId++;
      toAdd.push(Object.assign({ id, order: id, createdAt: now, source: opts.sourceName || 'import' }, base));
    }
    return { toAdd, toUpdate, skipped, mode };
  }

  SEM.importer = {
    readFile, analyze, plan, parseCSV, toCSV, rowsToRecords, headerKey, splitList, parseSynonyms,
    deriveShortAnswer, ISSUE_LABELS,
  };
})(typeof window !== 'undefined' ? window : globalThis);
