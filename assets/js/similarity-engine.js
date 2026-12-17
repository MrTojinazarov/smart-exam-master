/* SMART EXAM MASTER — lokal matn o‘xshashligi algoritmlari.
 * Levenshtein, Jaccard, token overlap, belgi n-gram Dice, TF‑IDF kosinus va BM25.
 * Hech qanday tarmoq yoki tashqi API ishlatilmaydi. */
(function (root) {
  'use strict';
  const SEM = (root.SEM = root.SEM || {});

  /** Levenshtein masofasi — ikki qatorli dinamik dasturlash, O(n·m) vaqt, O(min) xotira */
  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    if (a.length < b.length) { const t = a; a = b; b = t; }
    let prev = new Array(b.length + 1);
    let cur = new Array(b.length + 1);
    for (let j = 0; j <= b.length; j++) prev[j] = j;
    for (let i = 1; i <= a.length; i++) {
      cur[0] = i;
      const ca = a.charCodeAt(i - 1);
      for (let j = 1; j <= b.length; j++) {
        const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      const t = prev; prev = cur; cur = t;
    }
    return prev[b.length];
  }

  /** 0..1 — 1 = bir xil */
  function levenshteinRatio(a, b) {
    const m = Math.max(a.length, b.length);
    return m === 0 ? 1 : 1 - levenshtein(a, b) / m;
  }

  function jaccard(aTokens, bTokens) {
    const A = new Set(aTokens), B = new Set(bTokens);
    if (!A.size && !B.size) return 1;
    let inter = 0;
    for (const t of A) if (B.has(t)) inter++;
    return inter / (A.size + B.size - inter);
  }

  /** Token overlap koeffitsienti: |A∩B| / min(|A|,|B|) */
  function overlap(aTokens, bTokens) {
    const A = new Set(aTokens), B = new Set(bTokens);
    if (!A.size || !B.size) return 0;
    let inter = 0;
    for (const t of A) if (B.has(t)) inter++;
    return inter / Math.min(A.size, B.size);
  }

  function charNgrams(s, n = 3) {
    const str = ' ' + s + ' ';
    const out = new Map();
    for (let i = 0; i <= str.length - n; i++) {
      const g = str.slice(i, i + n);
      out.set(g, (out.get(g) || 0) + 1);
    }
    return out;
  }

  /** Sørensen–Dice belgi trigramlari bo‘yicha — imlo xatolariga chidamli */
  function diceCoefficient(a, b, n = 3) {
    if (!a.length && !b.length) return 1;
    if (!a.length || !b.length) return 0;
    const A = charNgrams(a, n), B = charNgrams(b, n);
    let inter = 0, total = 0;
    for (const [g, c] of A) { total += c; if (B.has(g)) inter += Math.min(c, B.get(g)); }
    for (const c of B.values()) total += c;
    return (2 * inter) / total;
  }

  /** Ikki o‘zak orasidagi yumshoq moslik (0..1):
   *  aynan teng → 1; umumiy prefiks (agglyutinativ qo‘shimchalar) → 0.9;
   *  kichik imlo xatosi (Levenshtein) → nisbat. */
  function tokenSimilarity(a, b) {
    if (a === b) return 1;
    const minLen = Math.min(a.length, b.length);
    const maxLen = Math.max(a.length, b.length);
    if (minLen < 3) return 0;
    let p = 0;
    while (p < minLen && a.charCodeAt(p) === b.charCodeAt(p)) p++;
    if (p === minLen && (minLen >= 5 || (minLen >= 4 && maxLen - minLen <= 4))) return 0.9;
    if (p >= 5 && p / maxLen >= 0.6) return 0.85;
    if (maxLen >= 5 && Math.abs(a.length - b.length) <= 2) {
      const r = levenshteinRatio(a, b);
      if (r >= 0.8) return r * 0.95;
    }
    return 0;
  }

  /** `token` ning `pool` ichidagi eng yaxshi mosligi */
  function bestMatch(token, pool) {
    let best = 0;
    for (const t of pool) {
      const s = tokenSimilarity(token, t);
      if (s > best) { best = s; if (best === 1) break; }
    }
    return best;
  }

  /** Lokal korpus: TF‑IDF va BM25 uchun hujjat chastotalari */
  class Corpus {
    constructor(docs = []) {
      this.df = new Map();
      this.N = 0;
      this.totalLen = 0;
      docs.forEach((d) => this.add(d));
    }
    add(tokens) {
      this.N++;
      this.totalLen += tokens.length;
      for (const t of new Set(tokens)) this.df.set(t, (this.df.get(t) || 0) + 1);
    }
    get avgLen() { return this.N ? this.totalLen / this.N : 1; }
    /** Silliqlangan IDF — korpusda yo‘q so‘z ham noldan katta og‘irlik oladi */
    idf(t) {
      const df = this.df.get(t) || 0;
      return Math.log(1 + (this.N + 1) / (df + 0.5));
    }
    vector(tokens) {
      const tf = new Map();
      for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
      const v = new Map();
      for (const [t, c] of tf) v.set(t, (1 + Math.log(c)) * this.idf(t));
      return v;
    }
    /** TF‑IDF kosinus, yumshoq token mosligi bilan */
    cosine(aTokens, bTokens) {
      const A = this.vector(aTokens), B = this.vector(bTokens);
      if (!A.size || !B.size) return 0;
      let dot = 0, na = 0, nb = 0;
      for (const w of A.values()) na += w * w;
      for (const w of B.values()) nb += w * w;
      const bKeys = [...B.keys()];
      for (const [t, wa] of A) {
        if (B.has(t)) { dot += wa * B.get(t); continue; }
        let best = 0, bestKey = null;
        for (const k of bKeys) { const s = tokenSimilarity(t, k); if (s > best) { best = s; bestKey = k; } }
        if (bestKey) dot += wa * B.get(bestKey) * best;
      }
      return Math.min(1, dot / (Math.sqrt(na) * Math.sqrt(nb)));
    }
    /** BM25 bali (normallashtirilmagan) — so‘rov tokenlari hujjatga nisbatan */
    bm25(queryTokens, docTokens, k1 = 1.2, b = 0.75) {
      const tf = new Map();
      for (const t of docTokens) tf.set(t, (tf.get(t) || 0) + 1);
      const dl = docTokens.length || 1;
      let score = 0;
      for (const q of new Set(queryTokens)) {
        let f = tf.get(q) || 0;
        if (!f) { // yumshoq moslik
          for (const [k, c] of tf) { const s = tokenSimilarity(q, k); if (s >= 0.85) { f = c * s; break; } }
        }
        if (!f) continue;
        score += this.idf(q) * (f * (k1 + 1)) / (f + k1 * (1 - b + (b * dl) / this.avgLen));
      }
      return score;
    }
    /** BM25'ni 0..1 oralig‘iga keltirish: hujjatning o‘ziga nisbatan */
    bm25Normalized(queryTokens, docTokens) {
      const self = this.bm25(docTokens, docTokens);
      if (!self) return 0;
      return Math.min(1, this.bm25(queryTokens, docTokens) / self);
    }
  }

  SEM.similarity = {
    levenshtein, levenshteinRatio, jaccard, overlap, diceCoefficient,
    tokenSimilarity, bestMatch, Corpus,
  };
})(typeof window !== 'undefined' ? window : globalThis);
