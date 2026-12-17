/* SMART EXAM MASTER — test yaratish va Multiple Choice variantlari.
 * • To‘g‘ri javob doim variantlar ichida bo‘ladi.
 * • Noto‘g‘ri variantlar faqat BOSHQA savollarning haqiqiy javoblaridan olinadi (uydirilmaydi).
 * • Bir xil (normallashtirilgan) matnli variantlar takrorlanmaydi.
 * • Variantlar Fisher–Yates bilan aralashtiriladi; to‘g‘ri javob o‘rni A/B/C/D bo‘yicha
 *   test davomida teng taqsimlanadi (aralashtirilgan pozitsiyalar rejasi). */
(function (root) {
  'use strict';
  const SEM = (root.SEM = root.SEM || {});
  const U = () => SEM.util;
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

  function optionText(q, display) {
    if (display === 'full') return q.answer || '';
    return q.shortAnswer || q.answer || '';
  }

  /** Bir xil taqsimlangan to‘g‘ri javob pozitsiyalari rejasi (masalan, 20 savol → har harfga 5 tadan) */
  function positionPlan(n, k = 4) {
    const base = [];
    for (let i = 0; i < n; i++) base.push(i % k);
    return U().shuffle(base);
  }

  /**
   * Bitta savol uchun variantlar.
   * @returns {{options:Array<{text,qid,correct}>, correctIndex:number, warning:string|null}}
   */
  function buildOptions(question, allQuestions, opts = {}) {
    const display = opts.display || 'short';
    const want = opts.optionCount || 4;
    const T = SEM.text;
    const correctText = optionText(question, display);
    const used = new Set([T.normalize(correctText)]);
    // Qisqa ko‘rinishdagi matnlar bir xil bo‘lmasa ham, to‘liq javoblar bir xil bo‘lishi mumkin
    used.add('full:' + T.normalize(question.answer || ''));

    const others = allQuestions.filter((q) => q.id !== question.id && (q.answer || '').trim());
    let candidates;
    if (opts.distractorSource === 'random') {
      candidates = U().shuffle(others);
    } else {
      // Avval shu mavzudan (ishonarliroq chalg‘ituvchilar), yetmasa — boshqa mavzulardan
      const same = U().shuffle(others.filter((q) => question.topic && q.topic === question.topic));
      const rest = U().shuffle(others.filter((q) => !(question.topic && q.topic === question.topic)));
      candidates = same.concat(rest);
    }

    const distractors = [];
    for (const q of candidates) {
      if (distractors.length >= want - 1) break;
      const text = optionText(q, display);
      const n = T.normalize(text);
      const nf = 'full:' + T.normalize(q.answer || '');
      if (!n || used.has(n) || used.has(nf)) continue;
      used.add(n); used.add(nf);
      distractors.push({ text, qid: q.id, correct: false });
    }

    let warning = null;
    if (distractors.length < want - 1) {
      warning = `Bu savol uchun ${want - 1} ta noyob noto‘g‘ri variant topilmadi (${distractors.length} ta topildi). ` +
        'Noto‘g‘ri javoblar uydirilmaydi — variantlar soni kamroq.';
    }

    const opts2 = U().shuffle(distractors);
    const total = opts2.length + 1;
    let pos = typeof opts.correctPos === 'number' ? opts.correctPos % total : U().randInt(total);
    const options = opts2.slice();
    options.splice(pos, 0, { text: correctText, qid: question.id, correct: true });
    return { options, correctIndex: pos, warning };
  }

  function snapshot(q) {
    return {
      id: q.id, question: q.question, answer: q.answer, shortAnswer: q.shortAnswer || '',
      explanation: q.explanation || '', topic: q.topic || '', keywords: (q.keywords || []).slice(),
      acceptedAnswers: (q.acceptedAnswers || []).slice(), synonyms: q.synonyms || {}, updatedAt: q.updatedAt || 0,
    };
  }

  /** Savollarni 20 tadan to‘plamlarga ajratish (180 → 9 to‘plam) */
  function makeSets(questions, size = 20) {
    const sorted = questions.slice().sort((a, b) => (a.order ?? a.id) - (b.order ?? b.id));
    return U().chunk(sorted, size).map((qs, i) => ({
      index: i + 1,
      label: `${i + 1}-to‘plam`,
      range: `${i * size + 1}–${i * size + qs.length}`,
      ids: qs.map((q) => q.id),
    }));
  }

  /**
   * Yangi test sessiyasini yaratish.
   * @param {Array} pool tanlangan savollar
   * @param {Array} allQuestions barcha savollar (chalg‘ituvchilar uchun)
   * @param {object} cfg {mode:'quiz'|'written'|'mixed', count:number|'all', shuffle:boolean,
   *                      feedback:'instant'|'exam', display, distractorSource, sourceLabel}
   */
  function createSession(pool, allQuestions, cfg = {}) {
    const mode = cfg.mode || 'quiz';
    let list = cfg.shuffle === false ? pool.slice() : U().shuffle(pool);
    const count = cfg.count === 'all' || !cfg.count ? list.length : Math.min(Number(cfg.count), list.length);
    list = list.slice(0, count);

    // Aralash rejim: yarmi quiz, yarmi yozma — tasodifiy tartibda
    let modes;
    if (mode === 'mixed') {
      modes = U().shuffle(list.map((_, i) => (i % 2 === 0 ? 'quiz' : 'written')));
    } else {
      modes = list.map(() => mode);
    }
    const quizCount = modes.filter((m) => m === 'quiz').length;
    const plan = positionPlan(quizCount);
    let pi = 0;

    const items = list.map((q, i) => {
      const item = {
        qid: q.id, mode: modes[i], q: snapshot(q),
        options: null, correctIndex: null, warning: null,
        choice: null, text: '', evaluation: null, manualScore: null, attempts: 0,
        answeredAt: null, locked: false, flagged: false,
      };
      if (item.mode === 'quiz') {
        const built = buildOptions(q, allQuestions, {
          display: cfg.display, distractorSource: cfg.distractorSource, correctPos: plan[pi++],
        });
        if (built.options.length < 2) {
          // Birorta ham noto‘g‘ri variant topilmadi — savol yozma shaklga o‘tkaziladi
          item.mode = 'written';
          item.warning = 'Variantlar yaratib bo‘lmadi (boshqa savollar yetarli emas), shuning uchun bu savol yozma shaklda beriladi.';
        } else {
          item.options = built.options;
          item.correctIndex = built.correctIndex;
          item.warning = built.warning;
        }
      }
      return item;
    });

    const now = Date.now();
    return {
      id: U().uid('s'),
      createdAt: now, updatedAt: now,
      status: 'in_progress',
      mode,
      config: {
        count, shuffle: cfg.shuffle !== false, feedback: cfg.feedback || 'instant',
        display: cfg.display || 'short', distractorSource: cfg.distractorSource || 'topic',
        sourceLabel: cfg.sourceLabel || 'Barcha savollar',
      },
      items, current: 0, elapsedMs: 0, finishedAt: null, summary: null,
    };
  }

  /** Quiz javobini tekshirish */
  function isCorrectChoice(item) {
    return item.choice != null && item.options && !!item.options[item.choice] && item.options[item.choice].correct === true;
  }

  SEM.quiz = { buildOptions, positionPlan, createSession, makeSets, isCorrectChoice, snapshot, LETTERS, optionText };
})(typeof window !== 'undefined' ? window : globalThis);
