/* SMART EXAM MASTER — natijalarni hisoblash va statistika. */
(function (root) {
  'use strict';
  const SEM = (root.SEM = root.SEM || {});

  /** Bitta savol natijasi: correct | partial | wrong | unanswered */
  function itemResult(item, th) {
    th = th || SEM.written.DEFAULT_THRESHOLDS;
    if (item.mode === 'quiz') {
      if (item.choice == null) return { status: 'unanswered', score: 0 };
      const ok = SEM.quiz.isCorrectChoice(item);
      return { status: ok ? 'correct' : 'wrong', score: ok ? 100 : 0 };
    }
    if (!item.text || !String(item.text).trim()) return { status: 'unanswered', score: 0 };
    const score = item.manualScore != null ? item.manualScore : (item.evaluation ? item.evaluation.score : 0);
    let status = 'wrong';
    if (score >= th.good) status = 'correct';
    else if (score >= th.partial) status = 'partial';
    return { status, score };
  }

  function summarizeSession(session, th) {
    const res = { total: session.items.length, correct: 0, partial: 0, wrong: 0, unanswered: 0, percent: 0,
      quiz: { total: 0, correct: 0, percent: null }, written: { total: 0, answered: 0, avg: null, best: [], worst: [], missingConcepts: [] },
      durationMs: session.elapsedMs || 0 };
    let sum = 0, wSum = 0, wCount = 0, qCorrect = 0;
    const writtenList = [];
    const missing = new Map();
    session.items.forEach((it, idx) => {
      const r = itemResult(it, th);
      res[r.status]++;
      sum += r.score;
      if (it.mode === 'quiz') { res.quiz.total++; if (r.status === 'correct') qCorrect++; }
      else {
        res.written.total++;
        if (r.status !== 'unanswered') {
          wSum += r.score; wCount++;
          writtenList.push({ idx, score: r.score, question: it.q.question });
          (it.evaluation && it.manualScore == null ? it.evaluation.missingKeywords : []).forEach((k) => missing.set(k, (missing.get(k) || 0) + 1));
        }
      }
    });
    res.percent = res.total ? Math.round(sum / res.total) : 0;
    res.quiz.correct = qCorrect;
    res.quiz.percent = res.quiz.total ? Math.round((qCorrect / res.quiz.total) * 100) : null;
    res.written.answered = wCount;
    res.written.avg = wCount ? Math.round(wSum / wCount) : null;
    writtenList.sort((a, b) => b.score - a.score);
    res.written.best = writtenList.slice(0, 3);
    // Eng past javoblar — eng yaxshilar bilan takrorlanmasligi uchun faqat qolganlaridan
    res.written.worst = writtenList.slice(3).reverse().slice(0, 3);
    res.written.missingConcepts = [...missing.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, c]) => ({ keyword: k, count: c }));
    return res;
  }

  /** Dashboard ko‘rsatkichlari */
  function dashboard(questions, sessions, progress) {
    const finished = sessions.filter((s) => s.status === 'finished' && s.summary).sort((a, b) => a.finishedAt - b.finishedAt);
    const practiced = progress.filter((p) => p.attempts > 0).length;
    const masteryAvg = progress.length
      ? Math.round(questions.reduce((a, q) => { const p = progress.find((x) => x.qid === q.id); return a + (p && p.mastery != null ? p.mastery : 0); }, 0) / (questions.length || 1))
      : 0;
    const percents = finished.map((s) => s.summary.percent);
    const quizSessions = finished.filter((s) => s.summary.quiz.total > 0);
    const writtenSessions = finished.filter((s) => s.summary.written.answered > 0);
    let quizTotal = 0, quizCorrect = 0, wSum = 0, wN = 0;
    for (const s of finished) {
      quizTotal += s.summary.quiz.total; quizCorrect += s.summary.quiz.correct;
      if (s.summary.written.avg != null) { wSum += s.summary.written.avg * s.summary.written.answered; wN += s.summary.written.answered; }
    }
    const lastActivity = Math.max(0, ...sessions.map((s) => s.updatedAt || 0));
    return {
      totalQuestions: questions.length,
      practiced,
      mastery: masteryAvg,
      totalTests: finished.length,
      best: percents.length ? Math.max(...percents) : null,
      average: percents.length ? Math.round(percents.reduce((a, b) => a + b, 0) / percents.length) : null,
      lastActivity: lastActivity || null,
      quiz: { tests: quizSessions.length, answered: quizTotal, percent: quizTotal ? Math.round((quizCorrect / quizTotal) * 100) : null },
      written: { tests: writtenSessions.length, answered: wN, avg: wN ? Math.round(wSum / wN) : null },
      totals: finished.reduce((a, s) => {
        a.correct += s.summary.correct; a.partial += s.summary.partial; a.wrong += s.summary.wrong; a.unanswered += s.summary.unanswered; return a;
      }, { correct: 0, partial: 0, wrong: 0, unanswered: 0 }),
      timeline: finished.map((s) => ({ ts: s.finishedAt, percent: s.summary.percent, mode: s.mode, id: s.id, count: s.summary.total })),
    };
  }

  SEM.stats = { itemResult, summarizeSession, dashboard };
})(typeof window !== 'undefined' ? window : globalThis);
