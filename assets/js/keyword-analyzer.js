/* SMART EXAM MASTER — kalit so‘zlar va sinonimlar tahlili.
 * Matnni mazmunli tokenlarga ajratadi, sinonimlarni yagona kanonik tokenga keltiradi,
 * savol kalit so‘zlarini topadi va foydalanuvchi javobida qaysilari borligini aniqlaydi. */
(function (root) {
  'use strict';
  const SEM = (root.SEM = root.SEM || {});

  /** Standart sinonimlar lug‘ati (sozlamalarda tahrirlanadi). Har qator — bir guruh. */
  const DEFAULT_SYNONYMS = [
    'o‘quvchi, talaba, ta’lim oluvchi, bola, tinglovchi',
    'o‘qituvchi, pedagog, ustoz, muallim',
    'baholash, nazorat, tekshirish, baho berish',
    'raqamli, elektron, digital',
    'onlayn, internet orqali, masofadan',
    'topshiriq, vazifa, mashq',
    'dars, mashg‘ulot',
    'maqsad, mo‘ljal',
    'qayta aloqa, fikr-mulohaza, feedback, fidbek',
    'sun’iy intellekt, si, ai',
    'ko‘nikma, malaka',
    'mezon, kriteriy, kriteriya',
    'tahlil, analiz',
    'usul, metod, uslub',
    'vosita, instrument, qurol',
    'xato, kamchilik, nuqson',
    'izoh, tushuntirish, sharh',
    'misol, namuna',
    'natija, samara, oqibat',
    'hamkorlik, birgalikda ishlash',
    'mustaqil, yakka, o‘z kuchi bilan',
    'belgilash tili, markup, markup language',
    'veb, web, internet sahifa',
  ].join('\n');

  /** "a, b, c" qatorlaridan iborat matnni guruhlarga ajratadi */
  function parseSynonymText(text) {
    return String(text || '')
      .split(/\r?\n/)
      .map((line) => line.replace(/[=:;|]/g, ',').split(',').map((s) => s.trim()).filter(Boolean))
      .filter((g) => g.length >= 2);
  }

  /** {"term": ["sin1","sin2"]} obyektini guruhlarga aylantiradi */
  function objectToGroups(obj) {
    if (!obj || typeof obj !== 'object') return [];
    return Object.keys(obj).map((k) => [k].concat(Array.isArray(obj[k]) ? obj[k] : String(obj[k]).split(',')))
      .map((g) => g.map((s) => String(s).trim()).filter(Boolean))
      .filter((g) => g.length >= 2);
  }

  class SynonymIndex {
    constructor(groups = []) {
      this.single = new Map(); // o‘zak → kanonik
      this.phrases = [];       // {stems:[], canon}
      groups.forEach((g, gi) => this.addGroup(g, gi));
    }
    addGroup(terms, gi) {
      const T = SEM.text;
      const canon = '§' + (T.contentTokens(terms[0])[0] || T.normalize(terms[0]).replace(/ /g, '_') || 'g' + gi);
      for (const term of terms) {
        const raw = T.tokenize(term);
        if (!raw.length) continue;
        if (raw.length === 1) {
          this.single.set(T.stem(raw[0]), canon);
          this.single.set(raw[0], canon);
        } else {
          this.phrases.push({ stems: raw.map(T.stem), canon });
        }
      }
      this.phrases.sort((a, b) => b.stems.length - a.stems.length);
    }
    merge(other) {
      const out = new SynonymIndex();
      for (const src of [this, other]) {
        if (!src) continue;
        for (const [k, v] of src.single) out.single.set(k, v);
        out.phrases.push(...src.phrases);
      }
      out.phrases.sort((a, b) => b.stems.length - a.stems.length);
      return out;
    }
  }

  /** Matn → mazmunli tokenlar (o‘zak + sinonim kanonizatsiyasi).
   *  `surface` — har bir tokenning asl ko‘rinishi (interfeysda ko‘rsatish uchun). */
  function analyze(text, synIndex) {
    const T = SEM.text;
    const raw = T.tokenize(text);
    const stems = raw.map(T.stem);
    const tokens = [], surface = [];
    for (let i = 0; i < raw.length; i++) {
      let matched = false;
      if (synIndex && synIndex.phrases.length) {
        for (const ph of synIndex.phrases) {
          const L = ph.stems.length;
          if (i + L > raw.length) continue;
          let ok = true;
          for (let k = 0; k < L; k++) {
            if (stems[i + k] !== ph.stems[k] && SEM.similarity.tokenSimilarity(stems[i + k], ph.stems[k]) < 0.85) { ok = false; break; }
          }
          if (ok) { tokens.push(ph.canon); surface.push(raw.slice(i, i + L).join(' ')); i += L - 1; matched = true; break; }
        }
      }
      if (matched) continue;
      const t = raw[i];
      if (t.length < 2 || T.isStopword(t)) continue;
      const st = stems[i];
      const canon = synIndex && (synIndex.single.get(st) || synIndex.single.get(t));
      tokens.push(canon || st);
      surface.push(t);
    }
    return { norm: T.normalize(text), tokens, surface };
  }

  /** Savol uchun kalit so‘zlar ro‘yxati. Kalit so‘zlar kam bo‘lsa, javobdan
   *  eng yuqori IDF og‘irlikdagi so‘zlar avtomatik qo‘shiladi. */
  function buildKeywords(question, corpus, synIndex, opts = {}) {
    const minKw = opts.minKeywords || 3;
    const target = opts.targetKeywords || 5;
    const list = [];
    const seen = new Set();
    for (const kwRaw of question.keywords || []) {
      const label = String(kwRaw).trim();
      if (!label) continue;
      const a = analyze(label, synIndex);
      const toks = [...new Set(a.tokens)];
      if (!toks.length) continue;
      const key = toks.join(' ');
      if (seen.has(key)) continue;
      seen.add(key);
      list.push({ label, tokens: toks, auto: false });
    }
    if (list.length < minKw && corpus) {
      const ans = analyze(question.answer || '', synIndex);
      const qTok = new Set(analyze(question.question || '', synIndex).tokens);
      const have = new Set(list.flatMap((k) => k.tokens));
      const firstSurface = new Map();
      ans.tokens.forEach((t, i) => { if (!firstSurface.has(t)) firstSurface.set(t, ans.surface[i]); });
      const ranked = [...new Set(ans.tokens)]
        .filter((t) => !qTok.has(t) && !have.has(t) && t.length >= 4 && !/^\d+$/.test(t))
        .map((t) => ({ t, w: corpus.idf(t) * (1 + Math.log(ans.tokens.filter((x) => x === t).length)) }))
        .sort((a, b) => b.w - a.w);
      for (const r of ranked) {
        if (list.length >= target) break;
        list.push({ label: firstSurface.get(r.t) || r.t, tokens: [r.t], auto: true });
      }
    }
    return list;
  }

  /** Javobdagi kalit so‘zlarni tekshirish. Har bir kalit so‘z iborasi uchun uning
   *  tokenlarining qancha qismi javobda (yumshoq moslik bilan) uchragani hisoblanadi. */
  function matchKeywords(userTokens, keywords, corpus, questionTokens) {
    const pool = [...new Set(userTokens)];
    const matched = [], missing = [];
    let wSum = 0, wGot = 0;
    for (const kw of keywords) {
      const sims = kw.tokens.map((t) => SEM.similarity.bestMatch(t, pool));
      const frac = sims.reduce((a, b) => a + b, 0) / sims.length;
      let w = kw.tokens.reduce((a, t) => a + (corpus ? corpus.idf(t) : 1), 0) / kw.tokens.length;
      // savolning o‘zida bor so‘z — savolni takrorlash bilan topiladi, shuning uchun og‘irligi kamroq
      if (questionTokens && kw.tokens.every((t) => questionTokens.has(t))) w *= 0.4;
      wSum += w;
      const isMatch = kw.tokens.length === 1 ? frac >= 0.84 : frac >= 0.5;
      if (isMatch) { matched.push(kw.label); wGot += w * Math.min(1, frac + 0.15); }
      else { missing.push(kw.label); wGot += w * (frac >= 0.3 ? frac * 0.5 : 0); }
    }
    return { matched, missing, coverage: wSum ? Math.min(1, wGot / wSum) : 0, total: keywords.length };
  }

  SEM.keywords = {
    DEFAULT_SYNONYMS, parseSynonymText, objectToGroups, SynonymIndex, analyze, buildKeywords, matchKeywords,
  };
})(typeof window !== 'undefined' ? window : globalThis);
