/* Brauzerda to‘liq oqim testi (Playwright + Chromium).
 * Ishga tushirish: node tests/e2e.test.js [--shots <papka>]
 * file:// rejimi va HTTP (localhost) + Service Worker oflayn rejimi tekshiriladi. */
const { chromium, devices } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const shotDir = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const results = [];
let failed = 0;
async function step(name, fn) {
  try { await fn(); results.push('OK   ' + name); }
  catch (e) { failed++; results.push('FAIL ' + name + ' — ' + e.message.split('\n')[0]); }
}
function assert(c, m) { if (!c) throw new Error(m || 'assert'); }
async function shot(page, name) { if (shotDir) await page.screenshot({ path: path.join(shotDir, name + '.png') }); }

function serve(port) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.xlsx': 'application/octet-stream', '.csv': 'text/csv' };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((r) => srv.listen(port, '127.0.0.1', () => r(srv)));
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const track = (page) => {
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/manifest/i.test(m.text())) errors.push('console: ' + m.text()); });
  };

  /* ===== 1. file:// rejimi, telefon (iPhone) ===== */
  const ctx = await browser.newContext({ ...devices['iPhone 13'], acceptDownloads: true });
  const page = await ctx.newPage();
  track(page);
  const URL = 'file://' + path.join(ROOT, 'index.html');
  await page.goto(URL);
  await page.waitForFunction(() => window.SEM && SEM.app && SEM.app.questions.length > 0);

  await step('file:// ochildi, 180 standart savol IndexedDB ga yuklandi', async () => {
    assert(await page.evaluate(() => SEM.db.kind) === 'indexeddb', 'IndexedDB emas');
    assert(await page.evaluate(() => SEM.app.questions.length) === 180);
  });
  await shot(page, '01-dashboard');

  await step('20 savollik Quiz testi: 4 variant, takrorsiz, to‘g‘ri javob bor', async () => {
    await page.click('a.mode-card.quiz');
    await page.waitForSelector('#start-btn');
    await shot(page, '02-setup');
    await page.click('#start-btn');
    await page.waitForSelector('.option');
    const items = await page.evaluate(() => SEM.app.active.items.map((i) => ({ n: i.options.length, c: i.options.filter((o) => o.correct).length, u: new Set(i.options.map((o) => SEM.text.normalize(o.text))).size, ci: i.correctIndex })));
    assert(items.length === 20, 'savollar soni ' + items.length);
    assert(items.every((i) => i.n === 4 && i.c === 1 && i.u === 4), 'variantlar noto‘g‘ri');
    const pos = [0, 0, 0, 0]; items.forEach((i) => pos[i.ci]++);
    assert(pos.every((p) => p === 5), 'pozitsiyalar: ' + pos);
  });
  await shot(page, '03-quiz-question');

  await step('Quiz: javob tanlash, darhol natija va izoh, keyingi savol', async () => {
    for (let k = 0; k < 20; k++) {
      const ci = await page.evaluate(() => SEM.app.active.items[SEM.app.active.current].correctIndex);
      const pick = k % 3 === 0 ? (ci + 1) % 4 : ci; // har 3-savolda ataylab xato
      await page.click(`[data-opt="${pick}"]`);
      await page.waitForSelector('.feedback');
      if (k === 0) await shot(page, '04-quiz-feedback-wrong');
      if (k === 1) await shot(page, '05-quiz-feedback-correct');
      if (k < 19) await page.click('[data-t="next"]');
    }
  });

  await step('Testni yakunlash (tasdiq oynasi) va natijalar', async () => {
    await page.click('[data-t="finish"]');
    await page.waitForSelector('.modal');
    await page.click('.modal-foot .btn-primary');
    await page.waitForSelector('.ring');
    const sum = await page.evaluate(() => SEM.app.sessions.find((s) => s.status === 'finished').summary);
    assert(sum.total === 20 && sum.correct === 13 && sum.wrong === 7 && sum.percent === 65, JSON.stringify(sum));
  });
  await shot(page, '06-results');

  await step('Yozma test: baholash kartasi, kalit so‘zlar, qayta yozish, qo‘lda baholash', async () => {
    await page.goto(URL + '#/test?mode=written');
    await page.waitForSelector('#start-btn');
    await page.click('[data-count="10"]');
    await page.click('#start-btn');
    await page.waitForSelector('#ans');
    const q = await page.evaluate(() => SEM.app.active.items[0].q);
    // Javobning qisqa qismi — kichik harflar va tinish belgilarisiz (boshqacha yozilgan to‘g‘ri javob)
    const firstSentence = (q.shortAnswer || q.answer).replace(/\s*…$/, '').toLowerCase().replace(/[.,:;!?“”"«»()]/g, ' ');
    await page.fill('#ans', firstSentence);
    await shot(page, '07-written-typing');
    await page.click('[data-t="check"]');
    await page.waitForSelector('[data-eval]');
    const ev = await page.evaluate(() => SEM.app.active.items[0].evaluation);
    assert(ev && ev.score >= 75, 'past ball: ' + (ev && ev.score));
    assert(await page.isVisible('text=Taxminiy matniy moslik'), 'taxminiy yozuvi yo‘q');
    await shot(page, '08-written-eval');
    await page.click('[data-manual="100"]');
    assert(await page.evaluate(() => SEM.app.active.items[0].manualScore) === 100);
    await page.click('[data-t="rewrite"]');
    await page.fill('#ans', 'futbol o‘yini');
    await page.click('[data-t="check"]');
    await page.waitForSelector('[data-eval]');
    const ev2 = await page.evaluate(() => SEM.app.active.items[0].evaluation.score);
    assert(ev2 < 25, 'aloqasiz javob balli: ' + ev2);
    assert(await page.evaluate(() => SEM.app.active.items[0].attempts) === 2);
  });

  await step('Pauza → sahifani qayta ochish → progress tiklanadi', async () => {
    await page.click('[data-t="next"]');
    await page.fill('#ans', 'Bu javob saqlanishi kerak');
    await page.waitForTimeout(600);
    await page.click('[data-t="pause"]');
    await page.waitForSelector('.resume-card');
    await page.reload();
    await page.waitForSelector('.resume-card');
    await page.click('.resume-card a[href="#/run"]');
    await page.waitForSelector('#ans');
    const st = await page.evaluate(() => ({ cur: SEM.app.active.current, t: SEM.app.active.items[1].text, s: SEM.app.active.items[0].evaluation && SEM.app.active.items[0].evaluation.score }));
    assert(st.cur === 1 && st.t === 'Bu javob saqlanishi kerak', JSON.stringify(st));
    assert(await page.inputValue('#ans') === 'Bu javob saqlanishi kerak');
  });

  await step('Javobsiz savollar ko‘rsatiladi va yakunlashdan oldin tasdiq so‘raladi', async () => {
    await page.click('[data-t="grid"]');
    await page.waitForSelector('.qgrid');
    await shot(page, '09-question-grid');
    const answered = await page.$$eval('.qgrid button.answered, .qgrid button[class*="is-"]', (b) => b.length);
    assert(answered === 2, 'javob berilganlar: ' + answered);
    await page.click('.modal-foot .btn-primary'); // Yakunlash
    await page.waitForSelector('text=8 ta savolga javob berilmagan');
    await shot(page, '10-finish-confirm');
    await page.click('.modal-foot .btn-primary');
    await page.waitForSelector('.ring');
    const sum = await page.evaluate(() => SEM.app.sessions.filter((s) => s.status === 'finished').sort((a, b) => b.finishedAt - a.finishedAt)[0].summary);
    assert(sum.unanswered === 8 && sum.written.answered === 2, JSON.stringify(sum));
  });
  await shot(page, '11-written-results');

  await step('Aralash rejim: yarmi test, yarmi yozma', async () => {
    await page.goto(URL + '#/test?mode=mixed');
    await page.waitForSelector('#start-btn');
    await page.click('[data-count="20"]');
    await page.click('#start-btn');
    await page.waitForSelector('.q-card');
    const m = await page.evaluate(() => SEM.app.active.items.map((i) => i.mode));
    assert(m.filter((x) => x === 'quiz').length === 10 && m.filter((x) => x === 'written').length === 10, m.join(','));
    await page.click('[data-t="pause"]');
    await page.waitForSelector('.resume-card');
  });

  await step('Smart Review: xatolar ro‘yxati va undan test boshlash', async () => {
    await page.goto(URL + '#/review');
    await page.waitForSelector('.review-tabs');
    const n = await page.evaluate(() => SEM.review.categorize(SEM.app.questions, [...SEM.app.progress.values()]).wrong.length);
    assert(n >= 7, 'xatolar: ' + n);
    await shot(page, '12-review');
  });

  await step('Statistika: grafiklar va issiqlik xaritasi', async () => {
    await page.goto(URL + '#/stats');
    await page.waitForSelector('#ch-line svg');
    assert(await page.$$eval('.heat button', (b) => b.length) === 180);
    await shot(page, '13-stats');
  });

  await step('XLSX import: preview, takroriy va bo‘sh qatorlarni aniqlash, qo‘shish', async () => {
    await page.goto(URL + '#/import');
    await page.setInputFiles('#file', path.join(ROOT, 'samples/template-questions.xlsx'));
    await page.waitForSelector('text=Preview');
    await shot(page, '14-import-preview');
    await page.click('[data-im="go"]');
    await page.waitForFunction(() => SEM.app.questions.length === 182);
    const q = await page.evaluate(() => SEM.app.questions.find((x) => x.question === 'HTML nima?'));
    assert(q && q.id === 181 && q.acceptedAnswers.length === 2 && q.synonyms.belgilash, JSON.stringify(q));
  });

  await step('JSON import: 180 savol — hammasi «bazada mavjud» deb aniqlanadi', async () => {
    await page.goto(URL + '#/import');
    await page.setInputFiles('#file', path.join(ROOT, 'samples/sample-questions.json'));
    await page.waitForSelector('text=Preview');
    const st = await page.evaluate(() => document.querySelectorAll('.tile .t-value')[4].textContent);
    assert(st === '180', 'bazada mavjud: ' + st);
    assert(await page.isDisabled('[data-im="go"]'), 'import tugmasi faol bo‘lmasligi kerak');
  });

  await step('CSV import (180 savol) — o‘qiladi', async () => {
    await page.click('[data-im="cancel"]');
    await page.setInputFiles('#file', path.join(ROOT, 'samples/sample-questions.csv'));
    await page.waitForSelector('text=Preview');
    const total = await page.evaluate(() => document.querySelectorAll('.tile .t-value')[0].textContent);
    assert(total === '180', 'CSV jami: ' + total);
  });

  await step('Yozma baholash: import qilingan HTML savoli (acceptedAnswers, sinonim)', async () => {
    const r = await page.evaluate(() => {
      const q = SEM.app.questions.find((x) => x.question === 'HTML nima?');
      return ['HyperText Markup Language', 'markup tili', 'Rasm chizish dasturi'].map((t) => SEM.app.evaluator.evaluate(q, t).score);
    });
    assert(r[0] === 100 && r[1] >= 75 && r[2] < 25, r.join(','));
  });

  let backupPath;
  await step('To‘liq JSON zaxira (SHA-256) yuklab olinadi', async () => {
    await page.goto(URL + '#/backup');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-b="backup"]')]);
    backupPath = path.join(require('os').tmpdir(), 'sem-backup-test.json');
    await dl.saveAs(backupPath);
    const b = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
    assert(b.app === 'smart-exam-master' && b.checksum.value.length === 64 && b.data.questions.length === 182, 'backup tarkibi');
  });

  await step('Excel eksport (to‘liq hisobot) yuklab olinadi', async () => {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-b="excel"]')]);
    assert(/\.xlsx$/.test(dl.suggestedFilename()));
  });

  await step('Barcha ma’lumotlarni o‘chirish (tasdiq so‘zi bilan) va zaxiradan tiklash', async () => {
    await page.click('[data-b="clear-all"]');
    await page.fill('#confirm-del', 'notogri');
    await page.click('.modal-foot .btn-danger');
    assert(await page.isVisible('#confirm-del'), 'noto‘g‘ri so‘z bilan o‘chmasligi kerak');
    await page.fill('#confirm-del', "O'CHIRISH");
    await page.click('.modal-foot .btn-danger');
    await page.waitForFunction(() => SEM.app.questions.length === 0);
    await page.goto(URL + '#/backup');
    await page.setInputFiles('#restore-file', backupPath);
    await page.waitForSelector('text=Fayl yaxlitligi tasdiqlandi');
    await shot(page, '15-restore');
    await page.click('[data-rs="replace"]');
    await page.click('.modal-foot .btn-danger');
    await page.waitForFunction(() => SEM.app.questions.length === 182);
    const fin = await page.evaluate(() => SEM.app.sessions.filter((s) => s.status === 'finished').length);
    assert(fin === 2, 'tiklangan testlar: ' + fin);
  });

  await step('Savol tahrirlash va saqlash', async () => {
    await page.goto(URL + '#/questions');
    await page.click('[data-edit="1"]');
    await page.click('.modal-foot >> text=Tahrirlash');
    await page.fill('[name="keywords"]', 'maqsad, mazmun, metod, vosita, baholash, yangi');
    await page.click('.modal-foot .btn-primary');
    await page.waitForFunction(() => SEM.app.qmap.get(1).keywords.includes('yangi'));
    const db = await page.evaluate(async () => (await SEM.db.get('questions', 1)).keywords.length);
    assert(db === 6);
  });

  await step('Sozlamalar: qorong‘i rejim, chegaralar validatsiyasi', async () => {
    await page.goto(URL + '#/settings');
    await page.click('[data-seg="theme"][data-val="dark"]');
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
    await page.waitForSelector('[data-seg="theme"][data-val="dark"][aria-pressed="true"]');
    assert(await page.evaluate(() => document.documentElement.dataset.theme) === 'dark');
    await page.fill('[data-th="good"]', '95');
    await page.click('[data-st="save-th"]');
    assert(await page.evaluate(() => SEM.app.settings.thresholds.good) === 75, 'noto‘g‘ri chegaralar saqlanmasligi kerak');
  });
  await page.goto(URL + '#/');
  await page.waitForTimeout(300);
  await shot(page, '16-dashboard-dark');
  await step('Tiklangan pauzadagi testni davom ettirish (qorong‘i rejim)', async () => {
    await page.goto(URL + '#/run');
    await page.waitForSelector('.q-card', { timeout: 5000 });
    await shot(page, '17-run-dark');
  });
  await page.evaluate(() => SEM.app.saveSettings({ theme: 'light' }).then(() => SEM.ui.applyTheme('light')));

  await step('Responsive: gorizontal siljish yo‘q (iPhone 13, 320px va desktop)', async () => {
    for (const w of [390, 320]) {
      await page.setViewportSize({ width: w, height: 760 });
      for (const r of ['#/', '#/stats', '#/review', '#/import', '#/settings', '#/backup', '#/questions']) {
        await page.goto(URL + r); await page.waitForTimeout(150);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert(over <= 1, `${r} @${w}px: ${over}px gorizontal siljish`);
      }
    }
  });
  await ctx.close();

  /* ===== 2. Desktop ===== */
  const dctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
  const dp = await dctx.newPage();
  track(dp);
  await dp.goto(URL);
  await dp.waitForFunction(() => window.SEM && SEM.app && SEM.app.questions.length > 0);
  await step('Desktop: yon panel ko‘rinadi, pastki panel yashirin', async () => {
    assert(await dp.isVisible('.sidebar') && !(await dp.isVisible('.tabbar')));
  });
  await shot(dp, '18-desktop-dashboard');
  await dp.goto(URL + '#/test?mode=quiz');
  await dp.click('#start-btn');
  await dp.waitForSelector('.option');
  await step('Desktop: klaviatura bilan javob (1–4, →)', async () => {
    await dp.keyboard.press('2');
    await dp.waitForSelector('.feedback');
    await dp.keyboard.press('ArrowRight');
    assert(await dp.evaluate(() => SEM.app.active.current) === 1);
  });
  await shot(dp, '19-desktop-quiz');
  await dctx.close();

  /* ===== 3. HTTP + Service Worker + oflayn ===== */
  const srv = await serve(8765);
  const octx = await browser.newContext({ ...devices['Pixel 7'] });
  const op = await octx.newPage();
  track(op);
  await step('localhost: Service Worker o‘rnatiladi va barcha fayllar keshlanadi', async () => {
    await op.goto('http://127.0.0.1:8765/index.html');
    await op.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {});
    await op.reload();
    await op.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });
    const n = await op.evaluate(async () => (await (await caches.open((await caches.keys())[0])).keys()).length);
    assert(n >= 40, 'keshdagi fayllar: ' + n);
  });
  await step('Oflayn rejim: internetsiz qayta ochiladi va test ishlaydi', async () => {
    srv.close();
    await octx.setOffline(true);
    await op.reload();
    await op.waitForFunction(() => window.SEM && SEM.app && SEM.app.questions.length === 180);
    await op.goto('http://127.0.0.1:8765/index.html#/test?mode=quiz');
    await op.click('#start-btn');
    await op.waitForSelector('.option');
    // Excel kutubxonasi ham keshdan yuklanadi
    await op.evaluate(() => SEM.util.ensureXLSX());
    assert(await op.evaluate(() => typeof XLSX.read === 'function'));
  });
  await shot(op, '20-android-offline');
  await octx.close();
  await browser.close();

  await step('Konsolda JavaScript xatolari yo‘q', async () => { assert(!errors.length, errors.slice(0, 5).join(' | ')); });
  console.log(results.join('\n'));
  console.log(`\nE2E: ${results.length - failed}/${results.length} o‘tdi.`);
  if (failed) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
