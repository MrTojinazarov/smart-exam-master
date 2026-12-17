/* Asosiy modullar uchun unit testlar: node tests/engines.test.js */
const assert = require('assert');
const crypto = require('crypto');
const { load, sampleQuestions } = require('./load-engines');
const SEM = load();
const Q = sampleQuestions();
let passed = 0;
const results = [];
function test(name, fn) {
  try { fn(); passed++; results.push(['OK', name]); }
  catch (e) { results.push(['FAIL', name + ' — ' + e.message]); process.exitCode = 1; }
}
async function atest(name, fn) {
  try { await fn(); passed++; results.push(['OK', name]); }
  catch (e) { results.push(['FAIL', name + ' — ' + e.message]); process.exitCode = 1; }
}

(async () => {
  test('1. 180 ta savol mavjud va ID lar unikal', () => {
    assert.strictEqual(Q.length, 180);
    assert.strictEqual(new Set(Q.map((q) => q.id)).size, 180);
    assert.ok(Q.every((q) => q.question && q.answer));
  });

  test('2. JSON import: 180 ta yozuv tahlili, xatosiz', () => {
    const recs = Q.map((q, i) => Object.assign({ __row: i + 1 }, q));
    const a = SEM.importer.analyze(recs, []);
    assert.strictEqual(a.stats.total, 180);
    assert.strictEqual(a.stats.valid, 180);
    const p = SEM.importer.plan(a, [], 'append');
    assert.strictEqual(p.toAdd.length, 180);
    assert.strictEqual(new Set(p.toAdd.map((x) => x.id)).size, 180);
  });

  test('3. Import validatsiyasi: bo‘sh, javobsiz, takroriy, bazada mavjud', () => {
    const rows = [
      ['ID', 'Question', 'Answer', 'Explanation', 'Keywords'],
      ['1', 'HTML nima?', 'Belgilash tili', 'izoh', 'HTML, markup'],
      ['2', 'html  NIMA', 'x', '', ''],
      ['3', 'PHP nima?', '', '', ''],
      ['', '', '', '', ''],
      ['5', '', 'javob bor, savol yo‘q', '', ''],
      ['6', 'Raqamli didaktika nimani o‘rganadi?', 'abc', '', ''],
    ];
    const r = SEM.importer.rowsToRecords(rows);
    const a = SEM.importer.analyze(r.records, Q);
    assert.strictEqual(a.stats.total, 5);
    assert.strictEqual(a.stats.dupInFile, 1);
    assert.strictEqual(a.stats.noAnswer, 1);
    assert.strictEqual(a.stats.noQuestion, 1);
    assert.strictEqual(a.stats.dupInDb, 1);
    const p = SEM.importer.plan(a, Q, 'append');
    assert.strictEqual(p.toAdd.length, 1);           // faqat HTML
    assert.strictEqual(p.toAdd[0].id, 181);          // eski ID lar bilan to‘qnashmaydi
    assert.deepStrictEqual(p.toAdd[0].keywords, ['HTML', 'markup']);
    const pu = SEM.importer.plan(a, Q, 'update');
    assert.strictEqual(pu.toUpdate.length, 1);
  });

  test('4. CSV parser: qo‘shtirnoq, vergul, yangi qator, ; ajratkich', () => {
    const rows = SEM.importer.parseCSV('\uFEFFQuestion;Answer\n"Savol; bir";"Javob ""qo‘shtirnoq""\nikkinchi qator"\nB;C\n');
    assert.deepStrictEqual(rows, [['Question', 'Answer'], ['Savol; bir', 'Javob "qo‘shtirnoq"\nikkinchi qator'], ['B', 'C']]);
    const back = SEM.importer.parseCSV(SEM.importer.toCSV(rows));
    assert.deepStrictEqual(back, rows);
  });

  test('5. Sarlavha aliaslari (o‘zbekcha ustun nomlari)', () => {
    assert.strictEqual(SEM.importer.headerKey('Savol'), 'question');
    assert.strictEqual(SEM.importer.headerKey('Javob'), 'answer');
    assert.strictEqual(SEM.importer.headerKey('Kalit so‘zlar'), 'keywords');
    assert.strictEqual(SEM.importer.headerKey('Izoh'), 'explanation');
  });

  test('6. Quiz: 4 variant, to‘g‘ri javob doim bor, takrorlanmaydi', () => {
    for (let k = 0; k < 300; k++) {
      const q = Q[k % Q.length];
      const b = SEM.quiz.buildOptions(q, Q, {});
      assert.strictEqual(b.options.length, 4);
      assert.strictEqual(b.options.filter((o) => o.correct).length, 1);
      assert.ok(b.options[b.correctIndex].correct);
      const norms = b.options.map((o) => SEM.text.normalize(o.text));
      assert.strictEqual(new Set(norms).size, 4, 'takroriy variant');
      assert.ok(b.options.filter((o) => !o.correct).every((o) => o.qid !== q.id), 'noto‘g‘ri variant boshqa savoldan bo‘lishi kerak');
      assert.strictEqual(b.warning, null);
    }
  });

  test('7. Quiz: to‘g‘ri javob pozitsiyalari A/B/C/D bo‘yicha teng taqsimlangan', () => {
    const counts = [0, 0, 0, 0];
    for (let t = 0; t < 50; t++) {
      const s = SEM.quiz.createSession(Q, Q, { mode: 'quiz', count: 20 });
      const c = [0, 0, 0, 0];
      s.items.forEach((it) => { c[it.correctIndex]++; counts[it.correctIndex]++; });
      assert.deepStrictEqual(c, [5, 5, 5, 5], 'har testda har harfga 5 tadan');
    }
    // tasodifiy taqsimotni ham tekshiramiz (rejasiz)
    const free = [0, 0, 0, 0];
    for (let i = 0; i < 4000; i++) free[SEM.quiz.buildOptions(Q[i % 180], Q, {}).correctIndex]++;
    free.forEach((v) => assert.ok(v > 850 && v < 1150, 'taqsimot: ' + free.join(',')));
  });

  test('8. Quiz: noyob noto‘g‘ri variant yetmasa — ogohlantirish, uydirilmaydi', () => {
    const tiny = [{ id: 1, question: 'A?', answer: 'x' }, { id: 2, question: 'B?', answer: 'y' }, { id: 3, question: 'C?', answer: 'Y' }];
    const b = SEM.quiz.buildOptions(tiny[0], tiny, {});
    assert.strictEqual(b.options.length, 2);
    assert.ok(b.warning);
    const s = SEM.quiz.createSession([{ id: 9, question: 'Yolg‘iz?', answer: 'z' }], [{ id: 9, question: 'Yolg‘iz?', answer: 'z' }], { mode: 'quiz' });
    assert.strictEqual(s.items[0].mode, 'written');
  });

  test('9. Fisher–Yates: barcha elementlar saqlanadi, taqsimot bir tekis', () => {
    const freq = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    for (let i = 0; i < 8000; i++) SEM.util.shuffle([0, 1, 2, 3]).forEach((v, pos) => freq[v][pos]++);
    freq.flat().forEach((v) => assert.ok(v > 1750 && v < 2250, 'freq ' + v));
    const arr = Array.from({ length: 180 }, (_, i) => i);
    assert.deepStrictEqual(SEM.util.shuffle(arr).sort((a, b) => a - b), arr);
  });

  test('10. 20 savollik test va 9 ta to‘plam', () => {
    const s = SEM.quiz.createSession(Q, Q, { mode: 'quiz', count: 20 });
    assert.strictEqual(s.items.length, 20);
    assert.strictEqual(new Set(s.items.map((i) => i.qid)).size, 20);
    const sets = SEM.quiz.makeSets(Q, 20);
    assert.strictEqual(sets.length, 9);
    assert.ok(sets.every((x) => x.ids.length === 20));
    assert.strictEqual(sets[8].range, '161–180');
  });

  test('11. Aralash rejim: yarmi quiz, yarmi yozma', () => {
    const s = SEM.quiz.createSession(Q, Q, { mode: 'mixed', count: 30 });
    assert.strictEqual(s.items.filter((i) => i.mode === 'quiz').length, 15);
    assert.strictEqual(s.items.filter((i) => i.mode === 'written').length, 15);
  });

  test('12. Natijalarni hisoblash va progress', () => {
    const s = SEM.quiz.createSession(Q.slice(0, 4), Q, { mode: 'quiz', shuffle: false });
    s.items[0].choice = s.items[0].correctIndex;
    s.items[1].choice = (s.items[1].correctIndex + 1) % 4;
    s.items[2].choice = s.items[2].correctIndex;
    const sum = SEM.stats.summarizeSession(s);
    assert.strictEqual(sum.correct, 2); assert.strictEqual(sum.wrong, 1); assert.strictEqual(sum.unanswered, 1);
    assert.strictEqual(sum.percent, 50);
    const pm = new Map();
    s.finishedAt = Date.now();
    const att = SEM.review.applySession(s, pm);
    assert.strictEqual(att.length, 4);
    assert.strictEqual(pm.size, 3);
    const cat = SEM.review.categorize(Q, [...pm.values()]);
    assert.strictEqual(cat.wrong.length, 1);
    assert.strictEqual(cat.never.length, 177);
  });

  await atest('13. SHA-256: zaxira JS varianti Node crypto bilan bir xil', async () => {
    for (const str of ['', 'abc', 'Salom, o‘zbekcha matn!', 'x'.repeat(1000), JSON.stringify(Q.slice(0, 20))]) {
      const ref = crypto.createHash('sha256').update(str, 'utf8').digest('hex');
      assert.strictEqual(SEM.backup.sha256Fallback(new TextEncoder().encode(str)), ref);
      assert.strictEqual(await SEM.backup.sha256Hex(str), ref);
    }
  });

  await atest('14. Zaxira tekshiruvi: buzilgan fayl aniqlanadi', async () => {
    const data = { questions: Q.slice(0, 3), sessions: [], attempts: [], progress: [], kv: [] };
    const obj = { app: 'smart-exam-master', formatVersion: 1, checksum: { algorithm: 'SHA-256', value: await SEM.backup.sha256Hex(JSON.stringify(data)) }, data };
    const ok = await SEM.backup.verifyBackup(JSON.parse(JSON.stringify(obj)));
    assert.strictEqual(ok.checksumOk, true);
    const bad = JSON.parse(JSON.stringify(obj)); bad.data.questions[0].answer = 'o‘zgartirildi';
    assert.strictEqual((await SEM.backup.verifyBackup(bad)).checksumOk, false);
    assert.strictEqual((await SEM.backup.verifyBackup({ foo: 1 })).ok, false);
  });

  test('15. Normalizatsiya: apostroflar, kirill, tinish belgilari', () => {
    const T = SEM.text;
    assert.strictEqual(T.normalize('O‘qituvchi  —  ta’lim!'), 'oqituvchi talim');
    assert.strictEqual(T.normalize("O'qituvchi ta`lim"), 'oqituvchi talim');
    assert.strictEqual(T.normalize('Ўқитувчи таълим'), 'oqituvchi talim');
    assert.strictEqual(T.normalize('ＨＴＭＬ'), 'html'); // NFKC
  });

  test('16. Levenshtein va Jaccard', () => {
    const S = SEM.similarity;
    assert.strictEqual(S.levenshtein('kitten', 'sitting'), 3);
    assert.strictEqual(S.levenshtein('', 'abc'), 3);
    assert.strictEqual(S.jaccard(['a', 'b'], ['b', 'c']), 1 / 3);
    assert.ok(S.diceCoefficient('belgilash', 'belgilsh') > 0.6);
  });

  results.forEach(([s, n]) => console.log((s === 'OK' ? 'OK   ' : 'FAIL ') + n));
  console.log(`\nUnit testlar: ${passed}/${results.length} o‘tdi.`);
})();
