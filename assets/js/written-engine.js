/* SMART EXAM MASTER — yozma javobni lokal baholash.
 *
 * MUHIM: bu tizim haqiqiy semantik tushunishga ega emas. U bir nechta matniy
 * o‘xshashlik signallarini birlashtirib, TAXMINIY moslik foizini hisoblaydi:
 *   • kalit so‘zlar qamrovi (IDF og‘irlik bilan, sinonimlar hisobga olingan);
 *   • etalon/qabul qilinadigan javoblar bo‘yicha qamrov (recall);
 *   • TF‑IDF kosinus va BM25 o‘xshashligi;
 *   • Jaccard va token overlap (hisobotda);
 *   • Levenshtein / belgi trigramlari (imlo xatolari va qisqa javoblar uchun);
 *   • mavzuga aloqadorlik (javobdagi so‘zlar mavzuga tegishlimi) va uzunlik omili.
 * Noaniq hollarda foydalanuvchi bahoni qo‘lda o‘zgartira oladi. */
(function (root) {
  'use strict';
  const SEM = (root.SEM = root.SEM || {});

  const DEFAULT_THRESHOLDS = { excellent: 90, good: 75, partial: 50, low: 25 };

  const BANDS = {
    excellent: { label: 'A’lo moslik', tone: 'good' },
    good: { label: 'Yaxshi moslik', tone: 'good' },
    partial: { label: 'Qisman to‘g‘ri', tone: 'warn' },
    low: { label: 'Past moslik', tone: 'serious' },
    wrong: { label: 'Deyarli noto‘g‘ri', tone: 'bad' },
  };

  function bandOf(score, th = DEFAULT_THRESHOLDS) {
    if (score >= th.excellent) return 'excellent';
    if (score >= th.good) return 'good';
    if (score >= th.partial) return 'partial';
    if (score >= th.low) return 'low';
    return 'wrong';
  }

  class WrittenEvaluator {
    /** @param {{questions:Array, synonymText?:string, thresholds?:object}} opts */
    constructor(opts = {}) {
      const K = SEM.keywords;
      this.thresholds = Object.assign({}, DEFAULT_THRESHOLDS, opts.thresholds || {});
      this.syn = new K.SynonymIndex(K.parseSynonymText(opts.synonymText == null ? K.DEFAULT_SYNONYMS : opts.synonymText));
      this.cache = new Map();
      this.corpus = new SEM.similarity.Corpus();
      for (const q of opts.questions || []) {
        const t = K.analyze([q.question, q.answer, q.explanation, (q.acceptedAnswers || []).join(' ')].join(' '), this.syn).tokens;
        this.corpus.add(t);
      }
    }

    synFor(q) {
      const groups = SEM.keywords.objectToGroups(q.synonyms);
      if (!groups.length) return this.syn;
      return this.syn.merge(new SEM.keywords.SynonymIndex(groups));
    }

    prepare(q) {
      const key = q.id + '|' + (q.updatedAt || 0);
      if (this.cache.has(key)) return this.cache.get(key);
      const K = SEM.keywords;
      const syn = this.synFor(q);
      const refs = [];
      const addRef = (text, kind) => {
        if (!text || !String(text).trim()) return;
        const a = K.analyze(text, syn);
        if (!a.tokens.length && !a.norm) return;
        refs.push({ kind, text: String(text), norm: a.norm, tokens: a.tokens, uniq: [...new Set(a.tokens)] });
      };
      addRef(q.answer, 'answer');
      if (q.shortAnswer && q.shortAnswer !== q.answer) addRef(q.shortAnswer.replace(/\s*…$/, ''), 'short');
      for (const acc of q.acceptedAnswers || []) addRef(acc, 'accepted');
      // Etalonning birinchi jumlasi (odatda ta’rif/asosiy fikr) — alohida mezon sifatida
      const lead = String(q.answer || '').replace(/\s*\n\s*/g, ' ').split(/(?<=[.!?])\s+/)[0];
      if (lead && lead.length >= 35 && lead !== q.answer && SEM.keywords.analyze(lead, syn).tokens.length >= 5) addRef(lead, 'lead');
      const qTokens = new Set(K.analyze(q.question || '', syn).tokens);
      const keywords = K.buildKeywords(q, this.corpus, syn);
      const pool = new Set();
      refs.forEach((r) => r.tokens.forEach((t) => pool.add(t)));
      K.analyze(q.explanation || '', syn).tokens.forEach((t) => pool.add(t));
      keywords.forEach((k) => k.tokens.forEach((t) => pool.add(t)));
      qTokens.forEach((t) => pool.add(t));
      // sinonim iboralarisiz oddiy o‘zaklar ham (masalan, "markup tili" dagi "tili")
      [q.question, q.answer, q.shortAnswer, q.explanation, ...(q.acceptedAnswers || []), ...(q.keywords || [])]
        .forEach((t) => SEM.text.contentTokens(t || '').forEach((x) => pool.add(x)));
      const main = refs.find((r) => r.kind === 'short') || refs[0];
      const expected = Math.max(2, Math.min(8, Math.round((main ? main.uniq.length : 4) * 0.5)));
      const prep = { syn, refs, qTokens, keywords, pool: [...pool], expected };
      this.cache.set(key, prep);
      return prep;
    }

    /** Asosiy baholash funksiyasi */
    evaluate(q, userText) {
      const S = SEM.similarity, K = SEM.keywords;
      const prep = this.prepare(q);
      const user = K.analyze(userText || '', prep.syn);
      const uniq = [...new Set(user.tokens)];
      const notes = [];
      const result = (score, extra = {}) => {
        const s = Math.round(SEM.util.clamp(score, 0, 100));
        return Object.assign({
          score: s,
          band: bandOf(s, this.thresholds),
          matchedKeywords: [], missingKeywords: prep.keywords.map((k) => k.label),
          keywordsAuto: prep.keywords.some((k) => k.auto),
          components: {}, confidence: 'high', notes, approximate: true,
          evaluatedAt: Date.now(),
        }, extra);
      };

      if (!user.norm) { notes.push('Javob yozilmagan.'); return result(0); }
      if (!uniq.length) { notes.push('Javobda mazmunli so‘z topilmadi.'); return result(0, { confidence: 'high' }); }

      const kw = K.matchKeywords(user.tokens, prep.keywords, this.corpus, prep.qTokens);

      // 1) Aniq moslik
      for (const r of prep.refs) {
        if (r.kind !== 'lead' && r.norm && r.norm === user.norm) {
          notes.push(r.kind === 'accepted' ? 'Qabul qilinadigan javob bilan aynan mos.' : 'Etalon javob bilan aynan mos.');
          return result(100, { matchedKeywords: kw.matched, missingKeywords: kw.missing, components: { exact: 1, keywords: kw.coverage } });
        }
      }

      // 2) Deyarli aynan (imlo xatolari bilan) — qisqa etalonlar uchun belgi darajasidagi o‘xshashlik
      let nearExact = 0, nearKind = null;
      for (const r of prep.refs) {
        if (r.kind === 'lead' || r.norm.length > 220 || user.norm.length > 260) continue;
        const lev = S.levenshteinRatio(user.norm, r.norm);
        const dice = S.diceCoefficient(user.norm, r.norm);
        const v = Math.max(lev, dice * 0.98);
        if (v > nearExact) { nearExact = v; nearKind = r.kind; }
      }

      // 3) Har bir etalon bo‘yicha token signallari
      const idfW = (t) => this.corpus.idf(t) * (prep.qTokens.has(t) ? 0.35 : 1);
      let best = { score: 0 }, bestJac = 0, bestOverlap = 0, bestCos = 0, bestBm = 0, bestRecall = 0;
      for (const r of prep.refs) {
        if (!r.uniq.length) continue;
        let wSum = 0, wGot = 0, inter = 0;
        for (const t of r.uniq) {
          const w = idfW(t);
          const m = S.bestMatch(t, uniq);
          wSum += w; wGot += w * m;
          if (m >= 0.84) inter++;
        }
        const recall = wSum ? wGot / wSum : 0;
        const cos = this.corpus.cosine(user.tokens, r.tokens);
        const bm = this.corpus.bm25Normalized(user.tokens, r.tokens);
        const jac = inter / (uniq.length + r.uniq.length - inter || 1);
        const ovl = Math.min(1, inter / Math.min(uniq.length, r.uniq.length));
        // To‘liq (uzun) etalonning hammasini yozish shart emas: ~55% muhim mazmun = to‘liq javob
        const need = r.kind === 'answer' ? 0.55 : r.kind === 'short' ? 0.7 : 0.8;
        const recallAdj = Math.min(1, recall / need);
        // birinchi jumla javobning faqat bir qismi — undan olingan ball biroz cheklanadi
        const sc = (0.6 * recallAdj + 0.25 * cos + 0.15 * bm) * (r.kind === 'lead' ? 0.92 : 1);
        if (sc > best.score) best = { score: sc, kind: r.kind };
        bestJac = Math.max(bestJac, jac); bestOverlap = Math.max(bestOverlap, ovl);
        bestCos = Math.max(bestCos, cos); bestBm = Math.max(bestBm, bm); bestRecall = Math.max(bestRecall, recall);
      }

      const content = best.score;
      const kwCov = prep.keywords.length ? kw.coverage : content;
      // Kalit so‘zlar ham, umumiy mazmun ham — qaysi biri kuchliroq bo‘lsa, o‘sha ustun
      let base = Math.max(0.75 * content + 0.25 * kwCov, 0.4 * content + 0.6 * kwCov);

      // 4) Mavzuga aloqadorlik: javobdagi so‘zlar mavzuga tegishlimi?
      let relSum = 0;
      for (const u of uniq) relSum += S.bestMatch(u, prep.pool);
      const relevance = relSum / uniq.length;
      const relFactor = relevance >= 0.65 ? 1 : SEM.util.clamp(0.15 + relevance * 1.3, 0.2, 1);
      if (relevance < 0.35) notes.push('Javobdagi ko‘p so‘zlar savol mavzusiga aloqador emas.');

      // 5) Uzunlik omili: juda qisqa javob avtomatik yuqori baho olmaydi
      const n = uniq.length;
      const lenFactor = n >= prep.expected ? 1 : 0.5 + 0.5 * (n / prep.expected);
      if (n < prep.expected) notes.push('Javob juda qisqa — muhim tushunchalarni kengroq yozing.');

      // 6) Savolni shunchaki takrorlash
      const fromQuestion = uniq.filter((u) => S.bestMatch(u, [...prep.qTokens]) >= 0.84).length / n;
      // (etalon mazmunini to‘liq qamragan javob — savol so‘zlari ko‘p bo‘lsa ham — jazolanmaydi)
      const qDice = S.diceCoefficient(user.norm, SEM.text.normalize(q.question || ''));
      const copiesQuestion = (fromQuestion >= 0.8 && qDice >= 0.85) || // savol deyarli so‘zma-so‘z ko‘chirilgan
        (fromQuestion >= 0.8 && kw.matched.length <= Math.ceil(prep.keywords.length / 3) && (bestRecall < 0.6 || qDice >= 0.6));

      // Aloqasiz so‘zlar ko‘p va faqat bitta tushuncha tasodifan mos kelgan bo‘lsa — tasodifiy moslik
      const allRef = new Set(); prep.refs.forEach((r) => r.uniq.forEach((t) => allRef.add(t)));
      prep.keywords.forEach((k) => k.tokens.forEach((t) => allRef.add(t)));
      const hits = uniq.filter((u) => !prep.qTokens.has(u) && S.bestMatch(u, [...allRef]) >= 0.84).length;
      const hitFactor = relevance < 0.65 && hits <= 1 ? 0.75 : 1;

      let s = SEM.util.clamp(base * relFactor * lenFactor * hitFactor, 0, 1);
      s = 1 - Math.pow(1 - s, 1.35); // kalibrlash egri chizig‘i (o‘rta qiymatlarni biroz ko‘taradi)
      let score = s * 100;

      if (n <= 2 && prep.expected >= 4) score = Math.min(score, 45);
      if (copiesQuestion) { score = Math.min(score, 20); notes.push('Javob asosan savolning o‘zini takrorlaydi.'); }

      // Deyarli aynan mos (masalan, imlo xatosi bilan yozilgan qisqa etalon)
      if (nearExact >= 0.9) {
        score = Math.max(score, 88 + (nearExact - 0.9) * 120);
        notes.push(nearKind === 'accepted' ? 'Qabul qilinadigan javobga juda yaqin (kichik imlo farqi).' : 'Etalon javobga juda yaqin (kichik imlo farqi).');
      } else if (nearExact >= 0.8 && n >= 2) {
        score = Math.max(score, 70 + (nearExact - 0.8) * 150);
      }

      score = SEM.util.clamp(score, 0, 100);
      if (score > 97 && nearExact < 0.97) score = 97; // aynan bo‘lmasa 100 qo‘yilmaydi

      let confidence = 'medium';
      if ((score >= 85 || score <= 15) && n >= prep.expected) confidence = 'high';
      if ((score >= 35 && score <= 70) || n < prep.expected || prep.keywords.every((k) => k.auto)) confidence = 'low';
      if (nearExact >= 0.9) confidence = 'high';

      return result(score, {
        matchedKeywords: kw.matched,
        missingKeywords: kw.missing,
        confidence,
        components: {
          keywords: kw.coverage, recall: bestRecall, cosine: bestCos, bm25: bestBm, jaccard: bestJac,
          overlap: bestOverlap, levenshtein: nearExact, relevance, lengthFactor: lenFactor, bestRef: best.kind || null,
        },
      });
    }
  }

  SEM.written = { WrittenEvaluator, bandOf, BANDS, DEFAULT_THRESHOLDS };
})(typeof window !== 'undefined' ? window : globalThis);
