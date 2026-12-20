# SmartGaz Fikr portali (PHP + MySQL)

SmartGaz elektron navbat platformasining fikr bildirish qismi. Fuqarolar gaz yetkazib berish, haydovchi,
navbat yoki platforma haqida fikr, taklif va shikoyat qoldiradi; administrator (dispecher) holatni
yuritadi va javob yozadi. Barcha ma'lumotlar MySQL bazasida saqlanadi.

Muallif: Rahimjonova Ozoda O'tkirjon qizi

> Internetda ko'rish uchun shu portalning namoyish versiyasi bor: https://smartgaz.vercel.app/fikr/
> (repozitoriyda `fikr/` papkasi). U xuddi shu sahifalarni ko'rsatadi, lekin ma'lumotlarni brauzerda saqlaydi.

## Imkoniyatlar

| Sahifa | Vazifasi |
|---|---|
| `index.php` | Bosh sahifa: tezkor baho, bazadan hisoblangan ko'rsatkichlar, so'nggi fikrlar |
| `fikr.php` | Fikr bildirish formasi: yulduzli baho, kategoriya, mahalla, kvitansiya raqami, anonim rejim. Server tomonida tekshiruv, spamdan himoya |
| `fikrlar.php` | Barcha fikrlar: qidiruv, kategoriya / baho / holat bo'yicha filtr, 5 xil saralash, sahifalash, "Foydali" ovozi |
| `kuzatish.php` | Murojaat raqami (F-1013) bo'yicha holat va javobni ko'rish |
| `statistika.php` | SQL agregat funksiyalari bilan hisoblangan grafiklar, mahallalar jadvali |
| `admin/` | Kirish (parol xeshi), holatni o'zgartirish, javob yozish, o'chirish, CSV eksport, parolni almashtirish |

**SmartGaz bilan bog'lanish.** SmartGaz'da ballon topshirilgach, kvitansiyadagi "Xizmatni baholash"
tugmasi portalni quyidagi ko'rinishda ochadi va forma oldindan to'ldiriladi:

```
fikr.php?manba=smartgaz&buyurtma=SG-000058&mahalla=Yangiobod&ism=Aliyeva+Malika&kategoriya=yetkazish&baho=5
```

Bunday fikrlar bazada `manba = 'smartgaz'` bilan belgilanadi va ro'yxatda "✔ SG-000058" belgisi bilan ko'rinadi.

## Xavfsizlik

- Barcha SQL so'rovlar PDO tayyorlangan ifodalari orqali (SQL-in'ektsiyadan himoya)
- Chiqariladigan matnlar `htmlspecialchars` bilan ekranlanadi (XSS'dan himoya)
- Har bir POST forma CSRF tokeni bilan
- Administrator paroli `password_hash` / `password_verify`, kirishda `session_regenerate_id`
- 5 ta noto'g'ri paroldan keyin 60 soniya bloklash; fikrlar orasida 30 soniya kutish
- "Foydali" ovozi bazadagi `UNIQUE (fikr_id, ovozchi)` kaliti bilan bir marta

## Ma'lumotlar bazasi

`database.sql` — 4 ta jadval va 1 ta ko'rinish (VIEW):

- `kategoriyalar` — spravochnik (7 ta kategoriya)
- `fikrlar` — asosiy jadval: baho uchun `CHECK (1–5)`, kategoriyaga tashqi kalit, FULLTEXT indeks
- `ovozlar` — "Foydali" ovozlari, `ON DELETE CASCADE`
- `adminlar` — administratorlar, parol xeshi
- `v_fikrlar` — fikrlar kategoriya nomi bilan birga

## XAMPP'da ishga tushirish

1. XAMPP Control Panel'da **Apache** va **MySQL** ni Start qiling.
2. `fikr-portal` papkasini `C:\xampp\htdocs\` ichiga nusxalab, nomini `smartgaz-fikr` qiling.
3. Brauzerda `http://localhost/phpmyadmin` → **Import** → `database.sql` faylini tanlang → **Go**.
   (`smartgaz_fikr` bazasi va namuna ma'lumotlar yaratiladi.)
4. Portal: `http://localhost/smartgaz-fikr/`
5. Admin panel: `http://localhost/smartgaz-fikr/admin/` — login `admin`, parol `admin123`
   (kirgandan keyin "Parolni o'zgartirish" orqali almashtiring).

Agar MySQL'da root paroli bo'lsa, `config.php` dagi `DB_PASS` ni o'zgartiring.

SmartGaz'dagi havolalar sukut bo'yicha `http://localhost/smartgaz-fikr/` ga yo'naltiradi. Portal boshqa
manzilda (masalan, bepul PHP hostingda) joylashsa, SmartGaz'ga administrator sifatida kirib,
**Sozlamalar → Fikr portali manzili** maydoniga yangi manzilni yozing.

## Bepul hostingga joylash (ixtiyoriy)

PHP + MySQL'ni qo'llab-quvvatlaydigan bepul hosting (masalan, InfinityFree) da:
1. Hosting panelida MySQL baza yarating, phpMyAdmin orqali `database.sql` ni import qiling
   (fayl boshidagi `CREATE DATABASE` va `USE` qatorlarini o'chirib, hosting bergan bazani tanlang).
2. `config.php` ga hosting bergan host, baza nomi, foydalanuvchi va parolni yozing.
3. Fayllarni File Manager yoki FTP orqali `htdocs` papkasiga yuklang.
