# SmartGaz — loyiha arxitekturasi

Muallif: Rahimjonova Ozoda, 301-kunduzgi ATT

## Umumiy ko'rinish

```
                 ┌──────────────────────────────────────┐
 Fuqaro, haydovchi,│ 1. SmartGaz platformasi (index.html) │  HTML + CSS + JS, Vercel
 dispecher, MFY,  │    navbat · marshrut · xarita ·      │  ma'lumotlar: brauzer (localStorage)
 administrator ──▶│    kvitansiya · audit                │  — sinov / namoyish rejimi
                 └──────────────┬───────────────────────┘
                                │ "Xizmatni baholash" (URL parametrlari:
                                │  manba, buyurtma, mahalla, ism, baho)
                                ▼
                 ┌──────────────────────────────────────┐
                 │ 2. SmartGaz Fikr portali (fikr-portal)│  PHP 8 + MySQL (PDO), XAMPP / hosting
                 │    fikr · kuzatish · statistika ·     │  4 jadval + VIEW, admin panel
                 │    admin panel                        │  — ishlaydigan server qismi
                 └──────────────────────────────────────┘

 Ishlab chiqarish (production) uchun tayyorlangan server variantlari:
   3. backend/   — FastAPI + PostgreSQL + Telegram-bot (to'liq REST API, migratsiyalar, sinov ssenariysi)
   4. supabase/  — xuddi shu biznes-qoidalar Supabase (PostgreSQL + RLS) funksiyalari ko'rinishida
```

## Qismlar va ularning holati

| Papka | Vazifasi | Texnologiya | Holati |
|---|---|---|---|
| `index.html`, `css/`, `js/` | Platforma interfeysi, 5 ta rol | HTML, CSS, JavaScript | Vercel'da ishlaydi (sinov rejimi) |
| `fikr-portal/` | Fikr bildirish portali | PHP, MySQL | XAMPP'da ishlaydi, SmartGaz'ga ulangan |
| `fikr/` | Fikr portalining namoyish versiyasi | HTML, CSS, JavaScript | Vercel'da ishlaydi (smartgaz.vercel.app/fikr/) |
| `backend/` | Navbat, marshrut, GPS uchun REST API va Telegram-bot | Python, FastAPI, PostgreSQL | Ishga tushiriladi va sinovdan o'tgan; platforma interfeysiga hali ulanmagan |
| `supabase/` | Navbat va antifrod qoidalarining Supabase varianti | PostgreSQL, RLS | Sxema sinovdan o'tgan; interfeysga hali ulanmagan |
| `docs/` | Texnik topshiriq va shu hujjat | — | — |

Platforma interfeysi hozircha ma'lumotlarni brauzerda saqlaydi — bu uni o'rnatishsiz ochib, barcha rollarni
sinab ko'rish imkonini beradi. `backend/` va `supabase/` — keyingi bosqichda interfeysni umumiy bazaga
ulash uchun tayyorlangan ikki muqobil yo'l: o'z serverida (FastAPI) yoki boshqariladigan xizmatda (Supabase).

## Fikr portaliga havolalar qayerga olib boradi

| SmartGaz qayerda ochilgan | Havola |
|---|---|
| Vercel (smartgaz.vercel.app) | `fikr/…html` — namoyish versiyasi, shu saytning o'zida |
| O'z kompyuterida (localhost yoki fayl sifatida) | Sozlamalardagi manzil, sukut bo'yicha `http://localhost/smartgaz-fikr/…php` — haqiqiy PHP + MySQL portali |
| Administrator portal manzilini hostingdagi manzilga almashtirgan | O'sha hostingdagi PHP portal |

Ikkala versiyada sahifa nomlari va URL parametrlari (`manba`, `buyurtma`, `mahalla`, `ism`, `kategoriya`, `baho`) bir xil.

## Platforma JavaScript fayllari

Fayllar `index.html` da shu tartibda ulanadi va bitta umumiy global doirada ishlaydi:

| Fayl | Mazmuni |
|---|---|
| `js/config.js` | Konstantalar, holat yorliqlari, formatlash yordamchilari |
| `js/data.js` | Sinov ma'lumotlari (seed), localStorage, oyna sessiyasi, so'rov funksiyalari |
| `js/logic.js` | Biznes-qoidalar: navbat, antifrod, marshrut, topshirish, parol, xodim; sxematik xarita |
| `js/views.js` | Ko'rinishlar: yuqori panel, bosh sahifa, kirish, 5 ta rol kabinetlari, kvitansiya |
| `js/events.js` | Click / submit / input hodisalari va ilovani ishga tushirish |

## Bir xil biznes-qoidalar uchala qatlamda

| Qoida | Platforma (JS) | backend (FastAPI) | supabase (SQL) |
|---|---|---|---|
| Bitta xonadonda bitta faol navbat | `createOrder` | `order_service.create_order` | `create_order()` |
| 20 kunlik cheklov | `cooldownEnd` | `REORDER_COOLDOWN_DAYS` | `interval '20 days'` |
| Manzilni bir xil ko'rinishga keltirish (G'/Gʻ/G’) | `norm` | `core.utils` | `sg_norm()` |
| FIFO: navbat tartibida band qilish | `createRoute` | `route_service.create_route` | `queue_number` |
| Navbatdan tashqari topshirishda FIFO buzilmasligi | (navbatdan tashqari topshirish yo'q) | `_mark_delivered` | — |
| O'tgan sanaga marshrut taqiqlanadi | `createRoute` | `RouteCreate._date_range` | — |
| Boshlanmagan marshrutni bekor qilish | `cancelRoute` | `POST /admin/routes/{id}/cancel` | — |

## Tekshiruvdan keyin tuzatilgan kamchiliklar (v1.3)

| Qism | Kamchilik | Tuzatish |
|---|---|---|
| backend | Haydovchi navbatda oxirgi turgan xonadonga ballonni oldin berib yuborishi mumkin edi; navbatdagi xonadon esa "ballonlar tugagan" javobini olardi | Navbatdan tashqari topshirishda oldinroq turgan xonadonlar va band qilingan ballonlar tekshiriladi |
| backend | O'tgan sanaga marshrut yaratish mumkin edi — xonadonlar APPROVED holatida qotib qolardi | Sana tekshiruvi; haydovchi muddati o'tgan marshrutlarni ham ko'radi; bekor qilish endpointi |
| backend | Bekor qilingan marshrut o'rniga o'sha kuni yangisini yaratib bo'lmasdi (to'liq UNIQUE) | `0002` migratsiya: cheklov faqat ochiq marshrutlarga |
| backend | `.env.example` repozitoriyda yo'q edi — `docker compose` va sozlamalar ishga tushmasdi | `backend/.env.example` qo'shildi |
| supabase | `Bog'bon` va `Bogʻbon` turli xonadon hisoblanardi — bitta uydan ikki navbat | `sg_norm()` funksiyasi bilan kalitlar |
| supabase | Fuqaro manzilini o'zi o'zgartirib, 20 kunlik cheklovni chetlab o'tishi mumkin edi | Faqat ism va telefonni o'zgartirishga ruxsat |
| platforma | 110 KB'lik bitta HTML fayl | `index.html` + `css/style.css` + 5 ta JS fayl |
| platforma | favicon va meta tavsif yo'q edi | Qo'shildi |
