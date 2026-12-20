# SmartGaz — maishiy gaz ballonlari uchun elektron navbat platformasi

Loyiha ikki qismdan iborat:

| Qism | Texnologiya | Qayerda ishlaydi |
|---|---|---|
| **SmartGaz platformasi** (`index.html`, `css/`, `js/`) — navbat, marshrut, xarita, kvitansiya | HTML, CSS, JavaScript | Vercel: https://smartgaz.vercel.app |
| **SmartGaz Fikr portali** (`fikr-portal/`) — fikr bildirish, baholash, javob, statistika | PHP, MySQL (PDO) | XAMPP yoki PHP hosting |
| **Fikr portali — namoyish versiyasi** (`fikr/`) — xuddi shu sahifalar, ma'lumotlar brauzerda | HTML, CSS, JavaScript | Vercel: https://smartgaz.vercel.app/fikr/ |

Ikkala qism bog'langan: ballon topshirilgach fuqaro kvitansiyadagi **«Xizmatni baholash»** tugmasini bosadi va
fikr portali kvitansiya raqami, ismi va mahallasi oldindan to'ldirilgan holda ochiladi. Portalni o'rnatish:
[`fikr-portal/README.md`](fikr-portal/README.md).

Qo'shimcha: `backend/` (FastAPI + PostgreSQL + Telegram-bot) va `supabase/` — interfeysni umumiy bazaga ulash
uchun tayyorlangan server variantlari. Qismlar qanday bog'langani: [`docs/ARXITEKTURA.md`](docs/ARXITEKTURA.md).

Muallif: Rahimjonova Ozoda, 301-kunduzgi ATT

Qishloq hududlarida suyultirilgan gaz ballonlarini adolatli va shaffof taqsimlash uchun platforma.
Xonadon telefondan navbatga turadi, dispecher marshrutni navbat tartibida tuzadi, haydovchi
balonni topshirganini qayd etadi, mashina xaritada ko'rinadi.

## Rollar

| Rol | Imkoniyatlar |
|---|---|
| Fuqaro | Navbatga turish, mahalladagi o'rin va taxminiy sana, mashinani xaritada kuzatish, tarix, murojaat |
| Haydovchi | Bugungi marshrut (FIFO), GPS, ballon topshirish (kg, to'lov), "uyda yo'q", marshrutni yakunlash |
| Dispecher | Ko'rsatkichlar, marshrut yaratish, jonli xarita, murojaatlar, shubhali holatlar, hisobot |
| MFY vakili | Xonadonlarni tasdiqlash, bir uyda bir necha oila, ehtiyojmand oilalar |
| Administrator | Sozlamalar (20 kun, kunlik reja, narx), haydovchilar, mahallalar, audit jurnali |

Sinov akkauntlari (parol hammasida `demo123`): `jasur@mail.uz` (fuqaro),
`haydovchi2@smartgaz.uz` (haydovchi), `dispecher@smartgaz.uz`, `mfy@smartgaz.uz`, `admin@smartgaz.uz`.

## Asosiy qoidalar
- Bir xonadon 20 kunda bir marta ballon oladi; faol navbat bo'lsa, yangi navbat berilmaydi.
- Navbat har bir mahalla uchun alohida, "birinchi kelgan — birinchi oladi" (FIFO) tartibida.
- Marshrut yaratilganda navbatdagi xonadonlar avtomatik band qilinadi; topshirilmaganlar o'rnini yo'qotmaydi.

## v1.4 — Zamonaviy interfeys va onlayn fikr portali

- Yangi interfeys: ikonkali yon menyu va foydalanuvchi kartasi, gradientli bosh sahifa ("Qanday ishlaydi" bo'limi,
  rol kartalari), ikki ustunli kirish sahifasi, ikonkali KPI kartalari, yumshoq soyalar, yangilangan jadvallar,
  tungi rejim va telefon ko'rinishi. Barcha imkoniyatlar va sinov akkauntlari o'zgarmagan.
- `fikr/` — Fikr portalining namoyish versiyasi: PHP portal bilan bir xil sahifalar (fikr, ro'yxat, kuzatish,
  statistika, admin panel — `admin` / `admin123`), ma'lumotlar brauzerda. Vercel'da SmartGaz'dagi "Fikr bildirish",
  kvitansiyadagi "Xizmatni baholash" va boshqa havolalar shu versiyaga olib boradi; SmartGaz lokal (XAMPP / localhost)
  ochilganda esa haqiqiy PHP + MySQL portaliga.

## v1.3 — Tuzilma tekshiruvi va tuzatishlar

- **backend:** navbatdan tashqari topshirishda FIFO himoyasi (oxirgi turgan xonadon oldinroq ballon ololmaydi);
  o'tgan sanaga marshrut taqiqlandi; haydovchi muddati o'tgan marshrutlarni ko'radi; `POST /admin/routes/{id}/cancel`;
  `0002` migratsiya; `.env.example` qo'shildi; `tests/sinov_ssenariy.py` — 11 ta avtomatik tekshiruv.
- **supabase:** `sg_norm()` — `Bog'bon` / `Bogʻbon` bitta xonadon; fuqaro manzilini o'zi o'zgartira olmaydi
  (20 kunlik cheklovni chetlab o'tish yopildi). Sxemani eski bazaga qayta yuklash xavfsiz.
- **platforma:** `index.html` → `css/style.css` + `js/` (5 fayl), favicon va meta tavsif.
- Sayt Vercel'da ochilib, portal esa `localhost` (XAMPP) da bo'lsa, portal havolalari xato sahifa o'rniga
  portal qayerda ishlashini tushuntiradi.
- Batafsil: [`docs/ARXITEKTURA.md`](docs/ARXITEKTURA.md).

## v1.2 — Fikr portali ulandi

- `fikr-portal/` — PHP + MySQL'dagi fikr bildirish portali (4 jadval, admin panel, statistika, CSRF/XSS/SQL-in'ektsiya himoyasi).
- Kvitansiyada «Xizmatni baholash» tugmasi, fuqaro kabinetida «Oxirgi ballon qanday yetkazildi?» yulduzli kartasi,
  yuqori panelda «Fikr bildirish» havolasi, bosh sahifada portal bo'limi.
- Dispecherning «Murojaatlar» bo'limida portal administrator paneliga havola.
- Administrator «Sozlamalar»da portal manzilini o'zgartira oladi (sukut bo'yicha `http://localhost/smartgaz-fikr/`).

## v1.1 o'zgarishlari

**Tuzatilgan xatolar**
- Navbatdagi xonadonlar soni kiritilgan ballonlar sonidan kam bo'lsa, marshrut endi faqat haqiqatda band qilingan
  xonadonlar soniga yaratiladi. Avval "0/10" kabi hech qachon 100% bo'lmaydigan marshrut hosil bo'lardi.
- O'tgan sanaga (va 14 kundan uzoq kelajakka) marshrut yaratish taqiqlandi. Avval bunday marshrutdagi
  xonadonlar "Marshrutda" holatida qotib qolardi, chunki haydovchi uni ko'rmasdi.
- Sessiya endi har bir brauzer oynasida alohida: bir oynada fuqaro, ikkinchisida haydovchi yoki dispecher
  bo'lib ishlash mumkin, o'zgarishlar oynalar orasida jonli ko'rinadi. Avval ikkinchi oynada kirilsa,
  birinchi oynadagi foydalanuvchi ham almashib qolardi.

**Yangi imkoniyatlar**
- Dispecher: boshlanmagan marshrutni sabab ko'rsatib bekor qilish (xonadonlar navbatdagi o'rni bilan qaytadi),
  muddati o'tgan marshrutlar haqida ogohlantirish, navbatda ism / manzil / telefon / raqam bo'yicha qidiruv.
- Haydovchi: muddati o'tgan marshrutlarni ham ko'radi, barcha xonadonlarga borilganda "marshrutni yakunlang"
  eslatmasi, topshirilganlar bo'yicha jami kg va summa.
- Fuqaro: har bir topshirilgan ballon uchun kvitansiya (chek) va uni chop etish.
- Barcha rollar: "Profil" bo'limida parolni o'zgartirish (kamida 6 belgi, harf va raqam).
- Administrator: yangi xodim (dispecher, MFY vakili, administrator) qo'shish, foydalanuvchi parolini tiklash,
  barcha ma'lumotlarning zaxira nusxasini JSON fayl qilib yuklab olish va undan tiklash.
- Hisobot va navbatni Excel'da to'g'ri ochiladigan CSV fayl qilib yuklab olish.
- Kunduzgi / tungi ko'rinish tugmasi (tanlov eslab qolinadi).
- Ballon topshirish, parol o'zgarishi, xodim qo'shish, marshrutni bekor qilish va zaxira amallari audit jurnaliga yoziladi.

## Papkalar

```
index.html            — platforma sahifasi (5 ta rol)
css/style.css         — platforma uslublari
js/                   — config.js, data.js, logic.js, views.js, events.js
supabase/schema.sql   — Supabase ma'lumotlar bazasi (jadvallar, RLS, antifrod funksiyalari)
fikr-portal/          — fikr bildirish portali: PHP + MySQL (XAMPP'da ishlaydi)
fikr/                 — fikr portalining namoyish versiyasi (HTML + JS, Vercel'da ochiladi)
backend/              — FastAPI + PostgreSQL + Aiogram (Telegram-bot) MVP
docs/                 — texnik topshiriq va ARXITEKTURA.md
```

Hozirgi `index.html` (v1.1) sinov rejimida ishlaydi: ma'lumotlar foydalanuvchi brauzerida saqlanadi.
Bir nechta foydalanuvchi umumiy bazada ishlashi uchun `backend/` dagi API ulanadi
(`backend/README.md` ga qarang).

---

## GitHub va Vercel'ga joylash (yo'riqnoma)

### 1. GitHub'da repozitoriy ochish
1. github.com saytiga kiring → o'ng yuqorida **+** → **New repository**.
2. Repository name: `smartgaz`. **Public** ni tanlang. Boshqa belgilarni qo'ymang.
3. **Create repository** tugmasini bosing.

### 2. Fayllarni yuklash
1. Ochilgan sahifada **uploading an existing file** havolasini bosing
   (yoki keyinchalik: **Add file → Upload files**).
2. Kompyuteringizdagi `smartgaz` papkasini oching, ichidagi **hamma narsani belgilang**
   (`index.html`, `README.md`, `supabase`, `backend`, `docs` va hokazo) va brauzer oynasiga sudrab tashlang.
   Papkaning o'zini emas, uning **ichidagilarini** tashlang — shunda `index.html` repozitoriyning ildizida bo'ladi.
3. Pastda commit xabari: `SmartGaz platformasi` → **Commit changes**.
4. Tekshiring: repozitoriy bosh sahifasida `index.html` ro'yxatda ko'rinishi kerak.

> Nuqta bilan boshlanadigan fayllar (`.gitignore`, `.vercelignore`, `backend/.env.example`)
> Mac/Windows'da yashirin bo'lishi mumkin. Ular ko'rinmasa ham sayt ishlaydi.
> Mac'da yashirin fayllarni ko'rsatish: Finder'da `Cmd + Shift + .`

### 3. Vercel'ga joylash
1. vercel.com → **Sign Up / Log In** → **Continue with GitHub**.
2. **Add New… → Project** → ro'yxatdan `smartgaz` repozitoriyni topib **Import** bosing.
3. Sozlamalar:
   - Project Name: `smartgaz`
   - Framework Preset: **Other**
   - Root Directory: `./` (o'zgartirmang), Build Command bo'sh qoladi
4. **Deploy** → 20–40 soniyadan keyin "Congratulations!" chiqadi.
5. Sayt manzili: `https://smartgaz.vercel.app` (nom band bo'lsa, Vercel `smartgaz-xxxx.vercel.app` beradi;
   **Settings → Domains** bo'limida `smartgaz-uz.vercel.app` kabi boshqa nom qo'yishingiz mumkin).

### 4. Yangilash
Faylni o'zgartirsangiz, GitHub'da **Add file → Upload files** orqali yangisini yuklang —
Vercel saytni avtomatik qayta joylaydi (1 daqiqa ichida).
