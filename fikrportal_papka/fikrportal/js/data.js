// ===== Ma'lumotlar qatlami: fikrlarni saqlash va o'qish =====

const KATEGORIYALAR = {
  xizmat: "Xizmat sifati",
  sayt: "Veb-sayt ishlashi",
  taklif: "Taklif",
  shikoyat: "Shikoyat",
  rahmat: "Minnatdorchilik"
};

const HOLATLAR = {
  yangi: "Yangi",
  korib: "Ko'rib chiqilmoqda",
  hal: "Hal qilindi"
};

const BAHO_IZOH = ["", "Juda yomon", "Yomon", "O'rtacha", "Yaxshi", "A'lo"];

// Namuna fikrlar (sayt birinchi marta ochilganda ko'rsatiladi)
// kun — necha kun oldin yozilgani
const NAMUNA_FIKRLAR = [
  { ism: "Dilshod R.", kategoriya: "rahmat", baho: 5, mavzu: "Tez javob berildi", xabar: "Murojaatimga bir kun ichida javob olishdim. Operatorlar juda xushmuomala ekan, rahmat!", kun: 0, holat: "hal", foydali: 12 },
  { ism: "Anonim", kategoriya: "sayt", baho: 3, mavzu: "Mobil versiyada menyu", xabar: "Telefonda menyu ba'zan yopilmay qolyapti. Qolgan qismi qulay ishlaydi.", kun: 1, holat: "korib", foydali: 7 },
  { ism: "Malika T.", kategoriya: "taklif", baho: 4, mavzu: "Tungi rejim qo'shilsa", xabar: "Kechqurun foydalanish uchun tungi rejim bo'lsa yaxshi bo'lardi. Ko'zni charchatmaydi.", kun: 1, holat: "hal", foydali: 21 },
  { ism: "Javohir S.", kategoriya: "shikoyat", baho: 2, mavzu: "Navbat uzoq", xabar: "Xizmat ko'rsatish markazida navbat juda uzoq bo'ldi, deyarli bir soat kutdim.", kun: 2, holat: "korib", foydali: 9 },
  { ism: "Nodira A.", kategoriya: "xizmat", baho: 5, mavzu: "Hamma narsa tushunarli", xabar: "Hujjatlarni topshirish bo'yicha ko'rsatmalar aniq va tushunarli yozilgan. Muammosiz topshirdim.", kun: 3, holat: "hal", foydali: 5 },
  { ism: "Anonim", kategoriya: "sayt", baho: 4, mavzu: "Sayt tez yuklanadi", xabar: "Avvalgi versiyaga qaraganda sahifalar ancha tez ochilyapti. Qidiruv ham yaxshi ishlaydi.", kun: 3, holat: "hal", foydali: 3 },
  { ism: "Sardor M.", kategoriya: "taklif", baho: 4, mavzu: "Telegram orqali xabar", xabar: "Murojaat holati o'zgarganda Telegram orqali xabar kelsa juda qulay bo'lardi.", kun: 4, holat: "yangi", foydali: 14 },
  { ism: "Gulnoza X.", kategoriya: "xizmat", baho: 3, mavzu: "Ish vaqti", xabar: "Shanba kunlari ham ishlasangiz yaxshi bo'lardi, ish kunlari borishga vaqt topish qiyin.", kun: 5, holat: "yangi", foydali: 8 },
  { ism: "Bekzod N.", kategoriya: "rahmat", baho: 5, mavzu: "Katta rahmat", xabar: "Muammoyimni hal qilishda yordam bergan xodimlarga alohida minnatdorchilik bildiraman.", kun: 6, holat: "hal", foydali: 4 },
  { ism: "Anonim", kategoriya: "shikoyat", baho: 1, mavzu: "Telefon javob bermaydi", xabar: "Ishonch telefoniga bir necha marta qo'ng'iroq qildim, hech kim javob bermadi.", kun: 8, holat: "hal", foydali: 11 },
  { ism: "Shahnoza K.", kategoriya: "sayt", baho: 5, mavzu: "Qulay forma", xabar: "Fikr bildirish formasi juda oddiy va tushunarli. Ikki daqiqada to'ldirdim.", kun: 10, holat: "hal", foydali: 2 },
  { ism: "Otabek Y.", kategoriya: "xizmat", baho: 4, mavzu: "Yaxshi, lekin…", xabar: "Xizmat yaxshi, ammo to'lov qabul qilish punkti faqat naqd pul bilan ishlaydi. Karta orqali to'lov kerak.", kun: 12, holat: "korib", foydali: 6 }
];

const KALIT = "fikrlar_v1";

// Fikrlarni localStorage'dan o'qish (bo'lmasa — namuna fikrlarni yaratish)
function fikrlarniOl() {
  try {
    const saqlangan = localStorage.getItem(KALIT);
    if (saqlangan) return JSON.parse(saqlangan);
  } catch (e) { /* xotira mavjud emas */ }
  const bugun = Date.now();
  const boshlangich = NAMUNA_FIKRLAR.map((f, i) => ({
    id: 1001 + i,
    ism: f.ism, email: "", kategoriya: f.kategoriya, baho: f.baho,
    mavzu: f.mavzu, xabar: f.xabar, holat: f.holat, foydali: f.foydali,
    sana: new Date(bugun - f.kun * 86400000 - i * 3600000).toISOString()
  }));
  fikrlarniSaqla(boshlangich);
  return boshlangich;
}

function fikrlarniSaqla(royxat) {
  try { localStorage.setItem(KALIT, JSON.stringify(royxat)); } catch (e) {}
}

// Yangi fikr qo'shish va uning raqamini qaytarish
function fikrQosh(fikr) {
  const royxat = fikrlarniOl();
  const id = Math.max(1000, ...royxat.map(f => f.id)) + 1;
  royxat.unshift({ id, holat: "yangi", foydali: 0, sana: new Date().toISOString(), ...fikr });
  fikrlarniSaqla(royxat);
  return id;
}
