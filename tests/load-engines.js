/* Node.js uchun: brauzer modullarini (klassik skriptlar) global muhitga yuklaydi */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');
const FILES = ['util.js', 'text-normalizer.js', 'similarity-engine.js', 'keyword-analyzer.js',
  'written-engine.js', 'quiz-engine.js', 'importer.js', 'review-engine.js', 'statistics.js', 'backup.js'];
function load(only) {
  if (!globalThis.crypto) globalThis.crypto = require('crypto').webcrypto;
  for (const f of only || FILES) {
    const p = path.join(ROOT, 'assets/js', f);
    if (!fs.existsSync(p)) continue;
    vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: p });
  }
  return globalThis.SEM;
}
function sampleQuestions() {
  return JSON.parse(fs.readFileSync(path.join(ROOT, 'samples/sample-questions.json'), 'utf8'));
}
module.exports = { load, sampleQuestions, ROOT };
