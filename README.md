# SMART EXAM MASTER

**Oflayn imtihon, test va yozma javoblarni lokal baholash tizimi.**
100% client-side: backend, server, login va internet kerak emas. Ma’lumotlar faqat sizning qurilmangizda (IndexedDB) saqlanadi.

Ichida **180 ta tayyor savol** bor (“180 savolga qisqa javoblar”, 7-semestr oraliq nazorat). Dasturni ochganingizda ular darhol yuklanadi va testni boshlash mumkin.

---

## 1. Tez ishga tushirish

### A) Eng oddiy usul: faylni ochish (file://)
`index.html` faylini Chrome, Edge, Firefox yoki Safari’da oching.
Asosiy funksiyalarning hammasi ishlaydi: test, yozma baholash, statistika, import/eksport va zaxira.
Bu rejimda **Service Worker va “ilovani o‘rnatish” ishlamaydi**. Bu brauzerning xavfsizlik cheklovi.

### B) To‘liq PWA rejimi: localhost
| Tizim | Buyruq |
|---|---|
| Windows | `start-server.bat` ni ikki marta bosing (Python → Node → PowerShell, qaysi biri bor bo‘lsa) |
| macOS / Linux | `./start-server.sh` |
| Node.js bor bo‘lsa | `npm start` yoki `node tools/serve.js 8080` |
| Python bor bo‘lsa | `python3 -m http.server 8080` |

So‘ng brauzerda **http://localhost:8080** ni oching. Birinchi ochilishda barcha fayllar keshlanadi. Shundan keyin ilova internetsiz ham ochiladi. Chrome yoki Edge’da manzil satridagi **“Install”** belgisi orqali uni kompyuterga o‘rnatish mumkin.

### C) Telefon (iPhone / Android): HTTPS kerak
Telefonda PWA faqat **HTTPS** orqali o‘rnatiladi. Papkani istalgan bepul statik hostingga yuklang: GitHub Pages, Netlify Drop (papkani sudrab tashlash kifoya), Cloudflare Pages va h.k. Server kodi kerak emas, faqat statik fayllar.
- **iPhone (Safari):** saytni oching → “Ulashish” → **Add to Home Screen**.
- **Android (Chrome):** menyu ⋮ → **Install app** (yoki “Bosh ekranga qo‘shish”).

O‘rnatilgandan keyin ilova to‘liq oflayn ishlaydi. Har bir telefonning ma’lumotlari faqat o‘sha telefonda saqlanadi.

---

## 2. Imkoniyatlar

- **Test (4 variant):** to‘g‘ri javob doim variantlar ichida bo‘ladi. 3 ta noto‘g‘ri variant faqat *boshqa savollarning haqiqiy javoblaridan* olinadi (avval shu mavzudan). Takrorlanish yo‘q. Aralashtirish Fisher–Yates usulida, `crypto.getRandomValues` bilan. To‘g‘ri javob A/B/C/D pozitsiyalari bo‘yicha teng taqsimlanadi. Noyob noto‘g‘ri variant yetmasa, ogohlantirish chiqadi va variant uydirilmaydi.
- **Yozma javob:** katta matn maydoni, lokal baholash, kalit so‘zlar tahlili, qayta yozish va qo‘lda baholash.
- **Aralash rejim:** bitta testda yarmi test, yarmi yozma.
- **Test tashkil etish:** 10/20/30/barcha savol. 180 savol avtomatik ravishda 20 tadan 9 ta to‘plamga bo‘linadi. Mavzu bo‘yicha tanlash, aralashtirish, pauza va davom ettirish mumkin (sahifa yopilsa ham saqlanadi). Javobsiz savollar to‘ri ko‘rsatiladi, yakunlashdan oldin tasdiq so‘raladi. Ikki rejim bor: “o‘rganish” (natija darhol) va “imtihon” (natija oxirida, javobni o‘zgartirish mumkin).
- **Natijalar:** to‘g‘ri, noto‘g‘ri, qisman to‘g‘ri, javobsiz, umumiy foiz, sarflangan vaqt, har bir savol bo‘yicha tahlil. Yozma javoblar uchun o‘rtacha moslik, eng yaxshi va eng past javoblar hamda yetishmayotgan tushunchalar ko‘rsatiladi. Natijani Excel, CSV, JSON ga eksport qilish va chop etish (PDF) mumkin.
- **Smart Review:** xato javoblar, 75% dan past yozma javoblar, ishlanmagan savollar, ko‘p xato qilinganlar va o‘zlashtirilganlar. Har bir ro‘yxat bo‘yicha alohida test boshlash mumkin. Savollarni o‘zlashtirish darajasi bo‘yicha saralash mumkin.
- **Statistika:** vaqt bo‘yicha o‘zlashtirish grafigi (jadval ko‘rinishi bilan), to‘g‘ri/noto‘g‘ri ulushi, test va yozma rejimlar taqqoslanishi, 180 savolning issiqlik xaritasi, testlar tarixi.
- **Import (XLSX, CSV, JSON):** importdan oldin preview ko‘rsatiladi. Savollar soni, bo‘sh qatorlar, javobsiz savollar, faylda takrorlanganlar, bazada mavjudlar va noto‘g‘ri format aniqlanadi. Uch xil usul bor: *Qo‘shish*, *Qo‘shish va yangilash*, *Almashtirish* (alohida tasdiq va zaxira taklifi bilan). Har bir savolga unikal ID beriladi. Import qilingan savollarni tahrirlash mumkin.
- **Zaxira:** to‘liq JSON zaxira SHA‑256 nazorat summasi bilan olinadi (Web Crypto; u bo‘lmasa, sof JS varianti). Tiklash ikki usulda: almashtirish yoki birlashtirish. To‘liq Excel hisobot olish mumkin. Muntazam zaxira eslatmasi bor. Barcha ma’lumotlarni o‘chirish uchun “O‘CHIRISH” so‘zini yozib tasdiqlash kerak.
- **Interfeys:** o‘zbek tilida, mobile-first. Yorug‘ va qorong‘i rejim, katta shrift varianti, iOS Safe Area. Virtual klaviatura ochilganda pastki panellar yashiriladi. 100vh/dvh muammosi tuzatilgan. Kiritish maydonlari ≥16px, shuning uchun iOS’da zoom bo‘lmaydi. Kompyuterda klaviatura bilan ishlash mumkin: `1–4`/`A–D`, `←/→`, `Ctrl+Enter`.

### Import formati
| ID | Question | Answer | Explanation | Keywords |
|---|---|---|---|---|
| 1 | HTML nima? | Belgilash tili | HTML veb sahifa tuzilishini belgilaydi | HTML, markup |

Ixtiyoriy ustunlar: `Topic`, `ShortAnswer` (Quiz variantida ko‘rsatiladigan qisqa javob), `AcceptedAnswers` (`|` bilan ajratiladi), `Synonyms` (`so‘z = sin1, sin2; ...`). O‘zbekcha sarlavhalar ham tushuniladi: *Savol, Javob, Izoh, Kalit so‘zlar, Mavzu*.
Namunalar `samples/` papkasida: `template-questions.xlsx/json` (HTML/PHP misoli) va `sample-questions.xlsx/csv/json` (180 savol).

---

## 3. Yozma javob qanday baholanadi va uning cheklovlari

Baholash `assets/js/` ichidagi modullarda, butunlay lokal bajariladi:

1. **Normallashtirish** (`text-normalizer.js`): Unicode NFKC, kichik harf, o‘zbekcha apostroflar (o‘/g‘/’ ning barcha yozilishi), tinish belgilari, bo‘shliqlar. **Kirill yozuvi lotinga o‘giriladi.** Shundan keyin tokenizatsiya, to‘xtash so‘zlarini olib tashlash va yengil o‘zbekcha o‘zak ajratish bajariladi.
2. **O‘xshashlik** (`similarity-engine.js`): Levenshtein, Jaccard, token overlap, belgi trigramlari (Dice), TF‑IDF kosinus, BM25. Hammasida qo‘shimchalarga chidamli “yumshoq” token mosligi ishlatiladi.
3. **Kalit so‘zlar va sinonimlar** (`keyword-analyzer.js`): IDF bilan og‘irlashtirilgan kalit so‘z qamrovi. Kalit so‘z kam bo‘lsa, etalondan avtomatik ajratiladi. Sinonimlar global lug‘atda (Sozlamalarda tahrirlanadi) va har bir savol uchun alohida beriladi.
4. **Yakuniy ball** (`written-engine.js`): aynan moslik 100%. Qabul qilinadigan javob yoki imlo xatoli javob ≈ 88–97%. Qolgan hollarda kalit so‘zlar, etalon qamrovi, TF‑IDF va BM25 birlashtiriladi, keyin **aloqadorlik omili** (aloqasiz matn jazolanadi), **uzunlik omili** (juda qisqa javob 100% olmaydi) va **savolni takrorlash tekshiruvi** qo‘llanadi.

Natija darajalari standart holatda: 90–100 a’lo, 75–89 yaxshi, 50–74 qisman, 25–49 past, 0–24 deyarli noto‘g‘ri. Chegaralarni Sozlamalarda o‘zgartirish mumkin.

> **Muhim cheklov.** Internet va sun’iy intellekt API’siz *haqiqiy semantik tushunishga erishib bo‘lmaydi*. Bu algoritm so‘z va tushunchalarning o‘xshashligini o‘lchaydi, ma’noni emas. To‘g‘ri fikr butunlay boshqa so‘zlar bilan yozilsa, ball past chiqishi mumkin. Kalit so‘zlar noto‘g‘ri mantiq bilan ishlatilsa, ball yuqoriroq chiqishi mumkin. Shuning uchun interfeysda har bir ball yonida **“taxminiy matniy moslik”** yozuvi va ishonchlilik darajasi ko‘rsatiladi. Ishonchlilik past bo‘lsa, **qo‘lda baholash** tavsiya etiladi (0/25/50/75/100%). Natija shunga qarab qayta hisoblanadi.

---

## 4. Ma’lumotlarni saqlash

- **IndexedDB** quyidagi omborlarga ega: `questions`, `sessions` (testlar, davom ettirish holati ham shu yerda), `attempts` (javoblar tarixi), `progress` (savollar bo‘yicha o‘zlashtirish), `kv` (sozlamalar).
- IndexedDB ishlamasa, avtomatik ravishda **LocalStorage**’ga o‘tiladi. U ham bo‘lmasa, vaqtinchalik xotiradan foydalaniladi va bu haqda ogohlantirish chiqadi.
- `navigator.storage.persist()` so‘raladi. Sozlamalarda ishlatilgan joy va doimiy saqlash holati ko‘rinadi.
- **Safari (iOS) cheklovi:** sayt ~7 kun ochilmasa, Safari uning ma’lumotlarini o‘chirishi mumkin (Home Screen’ga o‘rnatilgan PWA’da bu xavf kamroq). Shu sababli ilovada zaxira eslatmasi bor. **Muntazam JSON zaxira oling.**

---

## 5. Loyiha tuzilmasi

```
smart-exam-master/
├── index.html, manifest.json, sw.js, README.md, package.json
├── start-server.bat / start-server.sh, tools/serve.js, tools/serve.ps1
├── assets/
│   ├── css/   main, dashboard, quiz, written, responsive
│   ├── js/    util, text-normalizer, similarity-engine, keyword-analyzer, written-engine,
│   │          quiz-engine, database, importer, statistics, review-engine, backup, ui, charts, app
│   │   └── views/  dashboard, test, results, review-stats, manage
│   ├── data/default-questions.js   (180 savol, birinchi ishga tushirishda bazaga yoziladi)
│   ├── vendor/xlsx.full.min.js     (SheetJS, lokal; kerak bo‘lganda yuklanadi)
│   └── icons/
├── samples/   sample-questions.xlsx/.csv/.json, template-questions.xlsx/.json
└── tests/     engines.test.js, written-engine.test.js (+ written-cases.js), e2e.test.js
```
Barcha skriptlar klassik `<script>` sifatida yuklanadi (ES modul emas). Shuning uchun dastur `file://` orqali ham ishlaydi. Ichki kod ES2022 sintaksisida yozilgan. CDN ishlatilmaydi.

---

## 6. Testlar

```
npm test            # unit (16) + yozma baholash (38 test-case)
npm run test:e2e    # brauzer oqimi (Playwright + Chromium kerak)
```
Oxirgi natija: **unit 16/16, yozma baholash 38/38, E2E 26/26**.
E2E test quyidagilarni tekshiradi: file:// rejimi, 180 savol, 20 savollik test, variantlarning takrorlanmasligi, to‘g‘ri javob pozitsiyalarining teng taqsimoti, yozma baholash (kalit so‘zlar, qayta yozish, qo‘lda baho), pauza → qayta ochish → tiklash, javobsiz savollar va yakunlashdan oldingi tasdiq, aralash rejim, XLSX/JSON/CSV import, JSON zaxira → o‘chirish → tiklash, Excel eksport, tahrirlash, sozlamalar, 320px va 390px kenglikda gorizontal siljish yo‘qligi, desktop maketi va klaviatura, localhost + Service Worker keshlash, **oflayn rejimda qayta ochish** hamda konsolda JS xatosi yo‘qligi.

Yozma baholash test-case’lari (`tests/written-cases.js`) quyidagilarni qamraydi: aniq moslik, acceptedAnswers, sinonimlar, imlo xatolari, kirill yozuvi, boshqacha so‘zlar bilan yozilgan to‘g‘ri javob, qisman javob, bitta so‘z, savolni takrorlash, aloqasiz va ma’nosiz matn, bo‘sh javob.

---

## 7. Eslatmalar
- SheetJS versiyasi **0.18.5** (npm’dagi so‘nggi versiya). Bu versiyada maxsus tayyorlangan zararli Excel fayl bilan ishlaydigan ma’lum zaifliklar bor (CVE‑2023‑30533, CVE‑2024‑22363), ular 0.20.x da tuzatilgan. Dastur faqat siz tanlagan fayllarni lokal o‘qiydi, lekin ishonchsiz manbadan olingan XLSX fayllarni import qilmang. Yangilash uchun `https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js` faylini yuklab, `assets/vendor/` ichidagi faylni almashtiring.
- Yangi versiya chiqarganda `sw.js` dagi `CACHE` nomini o‘zgartiring. Shunda foydalanuvchilarga yangilangan fayllar yetib boradi.
