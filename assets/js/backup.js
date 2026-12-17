/* SMART EXAM MASTER — zaxira nusxa (backup), tiklash va eksport.
 * JSON zaxira SHA‑256 nazorat summasi bilan saqlanadi (Web Crypto API; u mavjud bo‘lmagan
 * muhitlarda — masalan, oddiy http:// orqali LAN'da — sof JavaScript SHA‑256 ishlatiladi). */
(function (root) {
  'use strict';
  const SEM = (root.SEM = root.SEM || {});
  const APP = 'smart-exam-master';
  const FORMAT_VERSION = 1;

  /* ---- Sof JS SHA‑256 (zaxira varianti) ---- */
  function sha256Fallback(bytes) {
    const K = new Uint32Array([
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
      0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
      0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
      0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08,
      0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
      0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
    const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const l = bytes.length;
    const withPad = ((l + 9 + 63) >> 6) << 6;
    const m = new Uint8Array(withPad);
    m.set(bytes); m[l] = 0x80;
    const bits = l * 8;
    const dv = new DataView(m.buffer);
    dv.setUint32(withPad - 4, bits >>> 0);
    dv.setUint32(withPad - 8, Math.floor(bits / 0x100000000));
    const W = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < withPad; off += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
        const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
    }
    return [...H].map((x) => x.toString(16).padStart(8, '0')).join('');
  }

  async function sha256Hex(str) {
    const bytes = new TextEncoder().encode(str);
    const subtle = root.crypto && root.crypto.subtle;
    if (subtle && (root.isSecureContext !== false)) {
      try {
        const buf = await subtle.digest('SHA-256', bytes);
        return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
      } catch (e) { /* zaxira variantga o‘tiladi */ }
    }
    return sha256Fallback(bytes);
  }

  async function createBackup() {
    const data = await SEM.db.exportAll();
    const json = JSON.stringify(data);
    const checksum = await sha256Hex(json);
    const counts = {};
    for (const k of Object.keys(data)) counts[k] = data[k].length;
    return { app: APP, formatVersion: FORMAT_VERSION, exportedAt: new Date().toISOString(), counts,
      checksum: { algorithm: 'SHA-256', value: checksum }, data };
  }

  /** Zaxira faylini tekshirish: format, versiya, nazorat summasi */
  async function verifyBackup(obj) {
    if (!obj || typeof obj !== 'object') return { ok: false, reason: 'Fayl JSON obyekt emas.' };
    if (obj.app !== APP || !obj.data) return { ok: false, reason: 'Bu fayl SMART EXAM MASTER zaxira nusxasi emas.' };
    if (obj.formatVersion > FORMAT_VERSION) return { ok: false, reason: 'Zaxira dasturning yangiroq versiyasida yaratilgan.' };
    if (!Array.isArray(obj.data.questions)) return { ok: false, reason: 'Zaxirada savollar ro‘yxati yo‘q.' };
    let checksumOk = null;
    if (obj.checksum && obj.checksum.value) {
      checksumOk = (await sha256Hex(JSON.stringify(obj.data))) === obj.checksum.value;
    }
    return { ok: true, checksumOk, counts: obj.counts || {} };
  }

  /** Tiklash. mode: 'replace' — hammasi almashtiriladi; 'merge' — mavjudlari ustiga qo‘shiladi */
  async function restore(obj, mode = 'replace') {
    const d = obj.data;
    const clean = {};
    for (const n of SEM.db.STORE_NAMES) clean[n] = Array.isArray(d[n]) ? d[n] : [];
    if (mode === 'replace') return SEM.db.replaceAll(clean);
    for (const n of SEM.db.STORE_NAMES) {
      if (n === 'kv') continue; // sozlamalar birlashtirishda o‘zgarmaydi
      if (clean[n].length) await SEM.db.bulkPut(n, clean[n]);
    }
    return true;
  }

  /* ---- Excel / CSV eksport ---- */
  function questionRows(questions) {
    const head = ['ID', 'Topic', 'Question', 'Answer', 'ShortAnswer', 'Explanation', 'Keywords', 'AcceptedAnswers', 'Synonyms'];
    const rows = questions.slice().sort((a, b) => a.id - b.id).map((q) => [
      q.id, q.topic || '', q.question, q.answer, q.shortAnswer || '', q.explanation || '',
      (q.keywords || []).join(', '), (q.acceptedAnswers || []).join(' | '),
      Object.entries(q.synonyms || {}).map(([k, v]) => `${k} = ${[].concat(v).join(', ')}`).join('; '),
    ]);
    return [head].concat(rows);
  }

  function sessionRows(session, th) {
    const head = ['№', 'Savol ID', 'Rejim', 'Savol', 'Foydalanuvchi javobi', 'To‘g‘ri javob', 'Natija', 'Ball (%)', 'Kalit so‘zlar (topilgan)', 'Yetishmagan kalit so‘zlar', 'Qo‘lda baholangan'];
    const label = { correct: 'To‘g‘ri', partial: 'Qisman', wrong: 'Noto‘g‘ri', unanswered: 'Javobsiz' };
    const rows = session.items.map((it, i) => {
      const r = SEM.stats.itemResult(it, th);
      const user = it.mode === 'quiz' ? (it.choice != null ? SEM.quiz.LETTERS[it.choice] + ') ' + it.options[it.choice].text : '') : (it.text || '');
      const correct = it.mode === 'quiz' ? SEM.quiz.LETTERS[it.correctIndex] + ') ' + it.options[it.correctIndex].text : it.q.answer;
      return [i + 1, it.qid, it.mode === 'quiz' ? 'Test' : 'Yozma', it.q.question, user, correct, label[r.status], r.score,
        it.evaluation ? it.evaluation.matchedKeywords.join(', ') : '', it.evaluation ? it.evaluation.missingKeywords.join(', ') : '',
        it.manualScore != null ? 'ha' : ''];
    });
    return [head].concat(rows);
  }

  function sheet(rows, widths) {
    const ws = root.XLSX.utils.aoa_to_sheet(rows);
    if (widths) ws['!cols'] = widths.map((w) => ({ wch: w }));
    return ws;
  }

  async function requireXLSX() {
    if (!root.XLSX && SEM.util.ensureXLSX) await SEM.util.ensureXLSX();
    if (!root.XLSX) throw new Error('Excel kutubxonasi yuklanmagan (assets/vendor/xlsx.full.min.js).');
  }

  function writeWorkbook(wb, filename) {
    const out = root.XLSX.write(wb, { bookType: 'xlsx', type: 'array', compression: true });
    SEM.util.downloadBlob(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), filename);
  }

  async function exportFullExcel(th) {
    await requireXLSX();
    const d = await SEM.db.exportAll();
    const wb = root.XLSX.utils.book_new();
    root.XLSX.utils.book_append_sheet(wb, sheet(questionRows(d.questions), [6, 28, 50, 70, 40, 40, 30, 30, 30]), 'Savollar');
    const finished = d.sessions.filter((s) => s.status === 'finished' && s.summary).sort((a, b) => a.finishedAt - b.finishedAt);
    const modeL = { quiz: 'Test (4 variant)', written: 'Yozma', mixed: 'Aralash' };
    const tests = [['Sana', 'Rejim', 'Manba', 'Savollar', 'To‘g‘ri', 'Qisman', 'Noto‘g‘ri', 'Javobsiz', 'Natija (%)', 'Vaqt']]
      .concat(finished.map((s) => [SEM.util.formatDate(s.finishedAt), modeL[s.mode] || s.mode, s.config.sourceLabel, s.summary.total,
        s.summary.correct, s.summary.partial, s.summary.wrong, s.summary.unanswered, s.summary.percent, SEM.util.formatDuration(s.summary.durationMs)]));
    root.XLSX.utils.book_append_sheet(wb, sheet(tests, [20, 16, 24, 10, 10, 10, 10, 10, 10, 10]), 'Testlar');
    const att = [['Sana', 'Savol ID', 'Rejim', 'Savol', 'Javob', 'Natija', 'Ball (%)']]
      .concat(d.attempts.sort((a, b) => a.ts - b.ts).map((a) => [SEM.util.formatDate(a.ts), a.qid, a.mode === 'quiz' ? 'Test' : 'Yozma', a.question,
        a.mode === 'quiz' ? (a.choice != null ? SEM.quiz.LETTERS[a.choice] : '') : a.text, a.status, a.score]));
    root.XLSX.utils.book_append_sheet(wb, sheet(att, [20, 8, 8, 50, 50, 12, 8]), 'Javoblar tarixi');
    const qmap = new Map(d.questions.map((q) => [q.id, q]));
    const prog = [['Savol ID', 'Savol', 'Urinishlar', 'To‘g‘ri', 'Qisman', 'Noto‘g‘ri', 'O‘zlashtirish (%)', 'Oxirgi natija', 'Oxirgi marta']]
      .concat(d.progress.sort((a, b) => a.qid - b.qid).map((p) => [p.qid, qmap.has(p.qid) ? qmap.get(p.qid).question : '', p.attempts, p.correct, p.partial, p.wrong,
        p.mastery, p.lastScore, SEM.util.formatDate(p.lastSeen)]));
    root.XLSX.utils.book_append_sheet(wb, sheet(prog, [8, 50, 10, 8, 8, 10, 14, 12, 20]), 'O‘zlashtirish');
    writeWorkbook(wb, `smart-exam-master_${SEM.util.dateStamp()}.xlsx`);
  }

  async function exportQuestions(questions, format) {
    const rows = questionRows(questions);
    const stamp = SEM.util.dateStamp();
    if (format === 'json') {
      const arr = questions.slice().sort((a, b) => a.id - b.id).map((q) => ({
        id: q.id, topic: q.topic || '', question: q.question, answer: q.answer, shortAnswer: q.shortAnswer || '',
        acceptedAnswers: q.acceptedAnswers || [], keywords: q.keywords || [], synonyms: q.synonyms || {}, explanation: q.explanation || '' }));
      SEM.util.downloadBlob(new Blob([JSON.stringify(arr, null, 2)], { type: 'application/json' }), `savollar_${stamp}.json`);
    } else if (format === 'csv') {
      SEM.util.downloadBlob(new Blob([SEM.importer.toCSV(rows)], { type: 'text/csv;charset=utf-8' }), `savollar_${stamp}.csv`);
    } else {
      await requireXLSX();
      const wb = root.XLSX.utils.book_new();
      root.XLSX.utils.book_append_sheet(wb, sheet(rows, [6, 28, 50, 70, 40, 40, 30, 30, 30]), 'Savollar');
      writeWorkbook(wb, `savollar_${stamp}.xlsx`);
    }
  }

  async function exportSession(session, format, th) {
    const rows = sessionRows(session, th);
    const name = `natija_${SEM.util.dateStamp()}`;
    if (format === 'json') {
      SEM.util.downloadBlob(new Blob([JSON.stringify(session, null, 2)], { type: 'application/json' }), name + '.json');
    } else if (format === 'csv') {
      SEM.util.downloadBlob(new Blob([SEM.importer.toCSV(rows)], { type: 'text/csv;charset=utf-8' }), name + '.csv');
    } else {
      await requireXLSX();
      const wb = root.XLSX.utils.book_new();
      const s = session.summary;
      const info = [['SMART EXAM MASTER — test natijasi'], [], ['Sana', SEM.util.formatDate(session.finishedAt)], ['Manba', session.config.sourceLabel],
        ['Jami savollar', s.total], ['To‘g‘ri', s.correct], ['Qisman to‘g‘ri', s.partial], ['Noto‘g‘ri', s.wrong], ['Javobsiz', s.unanswered],
        ['Umumiy o‘zlashtirish (%)', s.percent], ['Sarflangan vaqt', SEM.util.formatDuration(s.durationMs)],
        [], ['Eslatma', 'Yozma javoblar bahosi — taxminiy matniy moslik (lokal algoritm), haqiqiy semantik baholash emas.']];
      root.XLSX.utils.book_append_sheet(wb, sheet(info, [26, 60]), 'Umumiy');
      root.XLSX.utils.book_append_sheet(wb, sheet(rows, [5, 8, 8, 50, 50, 50, 12, 8, 30, 30, 10]), 'Savollar bo‘yicha');
      writeWorkbook(wb, name + '.xlsx');
    }
  }

  SEM.backup = { sha256Hex, sha256Fallback, createBackup, verifyBackup, restore, exportFullExcel, exportQuestions, exportSession, questionRows, sessionRows, APP };
})(typeof window !== 'undefined' ? window : globalThis);
