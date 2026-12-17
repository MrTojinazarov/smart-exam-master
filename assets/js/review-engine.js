/* SMART EXAM MASTER — Smart Review: har bir savol bo‘yicha o‘zlashtirish tarixi
 * va qayta o‘rganish ro‘yxatlari. */
(function (root) {
  'use strict';
  const SEM = (root.SEM = root.SEM || {});

  function emptyProgress(qid) {
    return {
      qid, attempts: 0, correct: 0, partial: 0, wrong: 0, unanswered: 0,
      quizAttempts: 0, quizCorrect: 0, writtenAttempts: 0, writtenScoreSum: 0,
      lastScore: null, lastStatus: null, lastMode: null, lastWrittenScore: null,
      bestScore: null, mastery: null, lastSeen: null, history: [],
    };
  }

  /** Yakunlangan sessiya asosida progress va urinishlar (attempts) yozuvlarini tayyorlaydi */
  function applySession(session, progressMap, th) {
    const attempts = [];
    const ts = session.finishedAt || Date.now();
    session.items.forEach((it, idx) => {
      const r = SEM.stats.itemResult(it, th);
      attempts.push({
        id: session.id + '_' + idx, sessionId: session.id, qid: it.qid, mode: it.mode, ts,
        status: r.status, score: r.score, choice: it.choice, text: it.text || '',
        manualScore: it.manualScore, question: it.q.question,
        evaluation: it.evaluation ? {
          score: it.evaluation.score, band: it.evaluation.band, confidence: it.evaluation.confidence,
          matchedKeywords: it.evaluation.matchedKeywords, missingKeywords: it.evaluation.missingKeywords,
        } : null,
      });
      if (r.status === 'unanswered') return; // javob berilmagan savol o‘zlashtirishga ta’sir qilmaydi
      const p = progressMap.get(it.qid) || emptyProgress(it.qid);
      p.attempts++;
      p[r.status]++;
      if (it.mode === 'quiz') { p.quizAttempts++; if (r.status === 'correct') p.quizCorrect++; }
      else { p.writtenAttempts++; p.writtenScoreSum += r.score; p.lastWrittenScore = r.score; }
      p.lastScore = r.score; p.lastStatus = r.status; p.lastMode = it.mode; p.lastSeen = ts;
      p.bestScore = p.bestScore == null ? r.score : Math.max(p.bestScore, r.score);
      // Eksponensial o‘rtacha: yangi natija kuchliroq ta’sir qiladi
      p.mastery = p.mastery == null ? r.score : Math.round(0.6 * r.score + 0.4 * p.mastery);
      p.history = (p.history || []).concat([{ ts, score: r.score, mode: it.mode }]).slice(-12);
      progressMap.set(it.qid, p);
    });
    return attempts;
  }

  /** Smart Review ro‘yxatlari */
  function categorize(questions, progress, th) {
    th = th || SEM.written.DEFAULT_THRESHOLDS;
    const pm = new Map(progress.map((p) => [p.qid, p]));
    const withP = questions.map((q) => ({ q, p: pm.get(q.id) || null }));
    const byMastery = (a, b) => (a.p ? a.p.mastery : -1) - (b.p ? b.p.mastery : -1);
    return {
      wrong: withP.filter((x) => x.p && x.p.lastStatus === 'wrong').sort(byMastery),
      lowWritten: withP.filter((x) => x.p && x.p.lastWrittenScore != null && x.p.lastWrittenScore < th.good)
        .sort((a, b) => a.p.lastWrittenScore - b.p.lastWrittenScore),
      never: withP.filter((x) => !x.p || !x.p.attempts),
      frequentWrong: withP.filter((x) => x.p && x.p.wrong >= 2).sort((a, b) => b.p.wrong - a.p.wrong || byMastery(a, b)),
      mastered: withP.filter((x) => x.p && x.p.attempts >= 2 && x.p.mastery >= 90).sort((a, b) => b.p.mastery - a.p.mastery),
      all: withP.slice().sort(byMastery),
    };
  }

  function masteryLabel(p) {
    if (!p || !p.attempts) return { label: 'Ishlanmagan', tone: 'muted' };
    if (p.mastery >= 90) return { label: 'O‘zlashtirilgan', tone: 'good' };
    if (p.mastery >= 75) return { label: 'Yaxshi', tone: 'good' };
    if (p.mastery >= 50) return { label: 'O‘rtacha', tone: 'warn' };
    return { label: 'Takrorlash kerak', tone: 'bad' };
  }

  SEM.review = { emptyProgress, applySession, categorize, masteryLabel };
})(typeof window !== 'undefined' ? window : globalThis);
