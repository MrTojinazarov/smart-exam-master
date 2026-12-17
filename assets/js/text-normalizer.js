/* SMART EXAM MASTER — matnni normallashtirish moduli.
 * Unicode NFKC, kichik harf, o‘zbek apostroflari, kirill→lotin, tinish belgilari,
 * tokenizatsiya, to‘xtash so‘zlari va yengil o‘zbekcha o‘zak ajratish (stemming). */
(function (root) {
  'use strict';
  const SEM = (root.SEM = root.SEM || {});

  // O‘zbek kirill → lotin (rasmiy imlo asosida, soddalashtirilgan)
  const CYR = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'j', 'з': 'z', 'и': 'i',
    'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't',
    'у': 'u', 'ф': 'f', 'х': 'x', 'ц': 's', 'ч': 'ch', 'ш': 'sh', 'щ': 'sh', 'ъ': '', 'ы': 'i', 'ь': '',
    'э': 'e', 'ю': 'yu', 'я': 'ya', 'ў': 'o', 'қ': 'q', 'ғ': 'g', 'ҳ': 'h',
  };

  // Barcha apostrof/tutuq belgilari: o‘ g‘ ta’lim — solishtirishda olib tashlanadi
  const APOS_RE = /[\u2018\u2019\u02BB\u02BC\u0060\u00B4\u0027\u2032\u02B9\u02C8]/g;

  const STOPWORDS = new Set((
    'va bilan uchun bu u ular bir ham esa lekin ammo biroq yoki emas deb kabi qanday nima nimani nimaga ' +
    'nimada qaysi yani shu shunda shuning shunday oz har eng juda boladi bolib bolgan boladigan edi ekan bor ' +
    'yoq mumkin kerak men sen biz siz uning ularning bunda bunga buni bundan ana mana yana hali endi ' +
    'faqat ya ham hamda balki orqali sababli keyin oldin hamma barcha butun ayni xuddi go ki da ' +
    'the a an of and or is are to in on for with by as be it this that'
  ).split(/\s+/));

  // Uzunroq qo‘shimchalar birinchi tekshiriladi
  const SUFFIXES = [
    'larining', 'laringiz', 'larimiz', 'larning', 'laridan', 'larida', 'lariga', 'larini', 'lardan',
    'larga', 'larda', 'larni', 'lari', 'lar',
    'lashtirish', 'lashtiradi', 'lashtirib', 'lashtirilgan',
    'ganda', 'gandan', 'gani', 'gan', 'yotgan', 'yapti', 'moqda', 'madi', 'maydi',
    'adigan', 'ydigan', 'aydi', 'ydi', 'adi', 'ishi', 'ishni', 'ishga', 'ishda',
    'ingiz', 'imiz', 'ning', 'dagi', 'dan', 'ga', 'ka', 'qa', 'da', 'ni', 'dir',
    'siz', 'gina', 'chalik',
    'ib', 'sa', 'si', 'im', 'ing', 'i',
  ];

  function translitCyrillic(s) {
    if (!/[\u0400-\u04FF]/.test(s)) return s;
    let out = '';
    for (const ch of s) {
      const lower = ch.toLowerCase();
      out += Object.prototype.hasOwnProperty.call(CYR, lower) ? CYR[lower] : ch;
    }
    return out;
  }

  /** Asosiy normallashtirish: solishtirish uchun yagona ko‘rinish */
  function normalize(text) {
    if (text == null) return '';
    let s = String(text).normalize('NFKC').toLowerCase();
    s = translitCyrillic(s);
    s = s.replace(APOS_RE, '');               // o‘qish → oqish, ta’lim → talim
    s = s.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); // diakritiklarni olib tashlash
    s = s.replace(/[^\p{L}\p{N}]+/gu, ' ');   // tinish belgilari → bo‘shliq
    return s.replace(/\s+/g, ' ').trim();
  }

  function tokenize(text) {
    const n = normalize(text);
    return n ? n.split(' ') : [];
  }

  function isStopword(t) { return STOPWORDS.has(t); }

  /** Yengil o‘zbekcha (va inglizcha) o‘zak ajratish. Ortiqcha kesishning oldini olish
   *  uchun o‘zak kamida 3–4 harf qoladi. */
  function stem(token) {
    let t = token;
    if (t.length <= 3 || /^\d+$/.test(t)) return t;
    for (let pass = 0; pass < 3; pass++) {
      let changed = false;
      for (const suf of SUFFIXES) {
        // qisqa qo‘shimchalarda o‘zak uzunroq qolishi shart (ortiqcha kesmaslik uchun)
        const minStem = suf.length <= 2 ? 4 : 3;
        if (t.endsWith(suf) && t.length - suf.length >= minStem) {
          t = t.slice(0, -suf.length);
          changed = true;
          break;
        }
      }
      if (!changed) break;
    }
    // inglizcha oddiy qo‘shimchalar
    if (/[a-z]{4,}(ing|ed|es)$/.test(t) && !/[\u0400-\u04FF]/.test(t)) {
      if (t.endsWith('ing') && t.length > 6) t = t.slice(0, -3);
    }
    return t;
  }

  /** Mazmunli tokenlar: to‘xtash so‘zlarisiz, o‘zakka keltirilgan */
  function contentTokens(text) {
    return tokenize(text).filter((t) => t.length >= 2 && !STOPWORDS.has(t)).map(stem);
  }

  SEM.text = { normalize, tokenize, stem, contentTokens, isStopword, translitCyrillic, STOPWORDS };
})(typeof window !== 'undefined' ? window : globalThis);
