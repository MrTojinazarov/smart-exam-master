# Test hisoboti — 2026-12-17

| To‘plam | Natija |
|---|---|
| Unit testlar (`tests/engines.test.js`) | 16/16 |
| Yozma baholash (`tests/written-engine.test.js`, 38 test-case) | 38/38 |
| Brauzer E2E (`tests/e2e.test.js`, Chromium: iPhone 13, Pixel 7, desktop 1366px, file:// + localhost + oflayn) | 26/26 |

Qo‘shimcha tekshiruv (180 savolning barchasi): to‘liq etalon javob → 100%; faqat savolni ko‘chirish → maksimal 20%.

## Yozma baholash natijalari (ball, [kutilgan oraliq], izoh, signallar)
```
OK   q1001 100% [100-100] aniq moslik | kw=0.47 rec=0.00 cos=0.00 rel=0.00 len=0.00 lev=0.00 conf=high
OK   q1001 100% [100-100] tinish belgisi va katta-kichik harf | kw=0.47 rec=0.00 cos=0.00 rel=0.00 len=0.00 lev=0.00 conf=high
OK   q1001 100% [100-100] acceptedAnswers | kw=0.47 rec=0.00 cos=0.00 rel=0.00 len=0.00 lev=0.00 conf=high
OK   q1001 100% [100-100] acceptedAnswers 2 | kw=0.90 rec=0.00 cos=0.00 rel=0.00 len=0.00 lev=0.00 conf=high
OK   q1001  97% [80-100] mazmunan to‘g‘ri, kengaytirilgan | kw=1.00 rec=1.00 cos=0.78 rel=0.86 len=1.00 lev=0.54 conf=high
OK   q1001  95% [85-99] imlo xatosi bilan qabul qilinadigan javob | kw=0.00 rec=0.50 cos=0.35 rel=0.93 len=1.00 lev=0.96 conf=high
OK   q1001  79% [70-99] imlo xatolari | kw=0.31 rec=0.76 cos=0.54 rel=0.42 len=1.00 lev=0.86 conf=medium
OK   q1001  92% [75-100] sinonim: belgilash = markup | kw=0.47 rec=1.00 cos=0.87 rel=1.00 len=1.00 lev=0.36 conf=high
OK   q1001   0% [0-60] noto‘g‘ri tushuncha, faqat "tili" mos | kw=0.00 rec=0.00 cos=0.00 rel=0.50 len=1.00 lev=0.60 conf=high
OK   q1002 100% [100-100] aniq moslik | kw=0.66 rec=0.00 cos=0.00 rel=0.00 len=0.00 lev=0.00 conf=high
OK   q1002  93% [75-100] mazmunan to‘g‘ri | kw=0.81 rec=0.77 cos=0.63 rel=0.83 len=1.00 lev=0.47 conf=high
OK   q1002  19% [0-24] aloqasiz | kw=0.24 rec=0.27 cos=0.27 rel=0.30 len=1.00 lev=0.33 conf=medium
OK   q6  80% [75-100] birinchi jumla aynan | kw=0.25 rec=1.00 cos=1.00 rel=1.00 len=0.93 lev=0.63 conf=low
OK   q6  76% [75-100] boshqacha so‘zlar bilan to‘liq javob | kw=0.55 rec=0.53 cos=0.61 rel=0.67 len=1.00 lev=0.40 conf=medium
OK   q6  80% [75-100] kirill alifbosida | kw=0.25 rec=1.00 cos=1.00 rel=1.00 len=0.93 lev=0.63 conf=low
OK   q6  30% [25-70] qisqa, yarim javob | kw=0.18 rec=0.36 cos=0.57 rel=1.00 len=0.64 lev=0.22 conf=low
OK   q6  20% [0-24] savolni takrorlash | kw=0.25 rec=0.31 cos=0.65 rel=1.00 len=0.86 lev=0.31 conf=low
OK   q6  20% [0-45] bitta so‘z | kw=0.18 rec=0.22 cos=0.53 rel=1.00 len=0.57 lev=0.10 conf=low
OK   q1  81% [80-100] to‘g‘ri javob | kw=0.17 rec=1.00 cos=0.82 rel=1.00 len=1.00 lev=0.50 conf=medium
OK   q1  79% [65-100] sinonimlar bilan (elektron, dars berish) | kw=0.21 rec=0.82 cos=0.79 rel=0.75 len=1.00 lev=0.60 conf=medium
OK   q1   0% [0-15] butunlay aloqasiz | kw=0.00 rec=0.00 cos=0.00 rel=0.00 len=0.88 lev=0.17 conf=low
OK   q1   0% [0-10] ma’nosiz matn | kw=0.00 rec=0.00 cos=0.00 rel=0.00 len=0.81 lev=0.08 conf=low
OK   q1   0% [0-0] bo‘sh javob | kw=0.00 rec=0.00 cos=0.00 rel=0.00 len=0.00 lev=0.00 conf=high
OK   q10  88% [80-100] kalit so‘zlar bilan to‘g‘ri | kw=0.52 rec=1.00 cos=0.86 rel=0.89 len=1.00 lev=0.57 conf=high
OK   q10  84% [60-100] sinonim: talaba = o‘quvchi | kw=0.65 rec=0.57 cos=0.79 rel=1.00 len=1.00 lev=0.51 conf=medium
OK   q48  94% [80-100] to‘g‘ri, grammatik boshqacha | kw=0.70 rec=0.80 cos=0.82 rel=0.86 len=1.00 lev=0.86 conf=high
OK   q48  13% [0-35] noto‘g‘ri tushuncha | kw=0.00 rec=0.10 cos=0.26 rel=0.94 len=0.75 lev=0.14 conf=low
OK   q51  86% [75-100] to‘g‘ri | kw=0.49 rec=0.82 cos=0.84 rel=1.00 len=1.00 lev=0.65 conf=high
OK   q51  16% [15-60] qisman | kw=0.20 rec=0.10 cos=0.33 rel=1.00 len=0.64 lev=0.23 conf=low
OK   q172  92% [80-100] to‘g‘ri | kw=1.00 rec=0.43 cos=0.66 rel=0.86 len=1.00 lev=0.58 conf=high
OK   q172  10% [10-60] noto‘g‘ri tur, lekin mavzuga yaqin | kw=0.00 rec=0.07 cos=0.13 rel=0.65 len=0.88 lev=0.28 conf=low
OK   q172  22% [20-60] juda qisqa, lekin to‘g‘ri atama | kw=0.37 rec=0.10 cos=0.30 rel=1.00 len=0.56 lev=0.09 conf=low
OK   q135  93% [75-100] to‘g‘ri | kw=1.00 rec=0.40 cos=0.76 rel=0.99 len=1.00 lev=0.47 conf=high
OK   q135  24% [10-60] noto‘g‘ri xulosa | kw=0.29 rec=0.10 cos=0.34 rel=0.60 len=1.00 lev=0.23 conf=medium
OK   q60  85% [75-100] to‘g‘ri | kw=0.91 rec=0.42 cos=0.43 rel=0.75 len=1.00 lev=0.45 conf=medium
OK   q60   2% [0-20] aloqasiz | kw=0.00 rec=0.05 cos=0.03 rel=0.25 len=0.75 lev=0.12 conf=low
OK   q25  71% [60-100] to‘g‘ri, lekin savol so‘zlari ko‘p | kw=0.00 rec=1.00 cos=1.00 rel=1.00 len=0.88 lev=0.00 conf=low
OK   q74  20% [0-24] uzun savolni so‘zma-so‘z ko‘chirish (savol matni o‘zi) | kw=0.68 rec=0.77 cos=0.66 rel=1.00 len=1.00 lev=0.00 c

Yozma baholash: 38/38 test-case o‘tdi.
```
