# FikrPortal — foydalanuvchi fikr bildirish portali

"Veb tizimlari" fanidan mustaqil ta'lim loyihasi.
Mavzu: **Foydalanuvchi fikr bildirish formasi bo'lgan web-portal**.
Muallif: **Rahimjonova Ozoda O'tkirjon qizi**

## Ochish

O'rnatish shart emas. Papkadagi **`index.html`** faylini istalgan brauzerda (Chrome, Edge, Firefox) oching.
Internet ham kerak emas.

## Sahifalar

| Fayl | Mazmuni |
|---|---|
| `index.html` | Bosh sahifa: tezkor baho, umumiy ko'rsatkichlar, ishlash tartibi, so'nggi fikrlar |
| `fikr.html` | Fikr bildirish formasi: yulduzli baho, kategoriya, anonim rejim, belgilar sanog'i, tekshiruv |
| `fikrlar.html` | Barcha fikrlar: qidiruv, kategoriya va baho bo'yicha filtr, 5 xil saralash, "Foydali" ovozi |
| `statistika.html` | Avtomatik hisoblanadigan ko'rsatkichlar va 4 ta grafik |
| `haqida.html` | Loyiha haqida, texnologiyalar, FAQ |

Texnologiyalar: HTML5, CSS3 (Grid, Flexbox, o'zgaruvchilar, media so'rovlar), JavaScript (DOM, localStorage).
Fikrlar brauzerning localStorage xotirasida saqlanadi. Har bir brauzer o'z nusxasini ko'radi,
birinchi ochilishda namuna fikrlar yaratiladi.

## Internetga joylash (GitHub Pages, bepul)

1. github.com da **New repository** → nomi, masalan, `fikrportal` → **Public** → **Create repository**.
2. **uploading an existing file** havolasi → shu papkadagi fayllarni (`index.html` va boshqalar) hamda
   `css`, `js` papkalarini sudrab tashlang → **Commit changes**.
3. Repozitoriyda **Settings → Pages** → *Branch*: `main`, papka: `/ (root)` → **Save**.
4. 1–2 daqiqadan keyin sayt shu manzilda ochiladi: `https://<foydalanuvchi-nomingiz>.github.io/fikrportal/`
