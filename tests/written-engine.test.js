/* Yozma baholash dvigateli testlari: node tests/written-engine.test.js */
const { load, sampleQuestions } = require('./load-engines');
const SEM = load();
const cases = require('./written-cases');
const questions = sampleQuestions().concat([
  { id: 1001, question: 'HTML nima?', answer: 'Belgilash tili',
    acceptedAnswers: ['HyperText Markup Language', 'Veb sahifa tuzilishini belgilash tili'],
    keywords: ['belgilash', 'markup', 'web', 'sahifa', 'HTML'], synonyms: {},
    explanation: 'HTML veb sahifa tuzilishini belgilash uchun ishlatiladi.' },
  { id: 1002, question: 'PHP nima?', answer: 'Server tomonidagi dasturlash tili', acceptedAnswers: [],
    keywords: ['PHP', 'backend'], synonyms: {}, explanation: 'PHP backend dasturlash tilidir' },
]);
const ev = new SEM.written.WrittenEvaluator({ questions });
const byId = new Map(questions.map((q) => [q.id, q]));
let pass = 0, fail = 0;
const verbose = process.argv.includes('-v');
for (const [id, text, min, max, note] of cases) {
  const q = byId.get(id);
  const r = ev.evaluate(q, text === '__QUESTION__' ? q.question : text);
  const ok = r.score >= min && r.score <= max;
  ok ? pass++ : fail++;
  if (!ok || verbose) {
    const c = r.components;
    console.log(`${ok ? 'OK  ' : 'FAIL'} q${id} ${String(r.score).padStart(3)}% [${min}-${max}] ${note} | ` +
      `kw=${(c.keywords ?? 0).toFixed(2)} rec=${(c.recall ?? 0).toFixed(2)} cos=${(c.cosine ?? 0).toFixed(2)} ` +
      `rel=${(c.relevance ?? 0).toFixed(2)} len=${(c.lengthFactor ?? 0).toFixed(2)} lev=${(c.levenshtein ?? 0).toFixed(2)} conf=${r.confidence}`);
  }
}
console.log(`\nYozma baholash: ${pass}/${cases.length} test-case o‘tdi${fail ? `, ${fail} ta xato` : ''}.`);
if (fail) process.exitCode = 1;
