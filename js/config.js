// SmartGaz — config.js: Konstantalar, matn yorliqlari va formatlash yordamchilari.
// Fayllar index.html'da tartib bilan ulanadi: config.js → data.js → logic.js → views.js → events.js.
// Ular bitta umumiy global doirada ishlaydi (oddiy <script> fayllar, modul emas).
"use strict";

// =================================================================== konstantalar
const KEY = "smartgaz_platform_v1";
const MIN = 6e4, H = 36e5, DAY = 864e5;
const ACTIVE = ["PENDING", "APPROVED", "ON_WAY"];
const LABEL = { PENDING: "Navbatda", APPROVED: "Marshrutda", ON_WAY: "Yo'lda", DELIVERED: "Topshirildi", CANCELLED: "Bekor qilindi" };
const RLABEL = { PLANNED: "Rejalashtirilgan", IN_PROGRESS: "Yo'lda", COMPLETED: "Yakunlangan", CANCELLED: "Bekor qilingan" };
const SKEY = "smartgaz_session";      // har bir brauzer oynasining o'z sessiyasi (sessionStorage)
const THEME_KEY = "smartgaz_theme";
const MAX_ROUTE_AHEAD_DAYS = 14;      // marshrutni ko'pi bilan necha kun oldinga rejalash mumkin
// Fikr portali (PHP + MySQL) manzili. Administrator «Sozlamalar» bo'limida o'zgartiradi.
const FIKR_DEFAULT = "http://localhost/smartgaz-fikr/";
const ROLE = { citizen: "Fuqaro", driver: "Haydovchi", dispatcher: "Dispecher", mfy: "MFY vakili", admin: "Administrator" };
const PAY = { CASH: "Naqd", CARD: "ID-karta hisobi", ONLINE: "Onlayn" };
const REGIONS = ["Qoraqalpog'iston Respublikasi", "Andijon viloyati", "Buxoro viloyati", "Farg'ona viloyati", "Jizzax viloyati", "Xorazm viloyati", "Namangan viloyati", "Navoiy viloyati", "Qashqadaryo viloyati", "Samarqand viloyati", "Sirdaryo viloyati", "Surxondaryo viloyati", "Toshkent viloyati", "Toshkent shahri"];

const norm = (s) => String(s ?? "").trim().toLowerCase().replace(/[ʻʼ’‘`´]/g, "'").replace(/\s+/g, " ");
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmtD = (t) => (t ? new Date(t).toLocaleDateString("ru-RU", { timeZone: "Asia/Tashkent" }) : "—");
const fmtDT = (t) => (t ? new Date(t).toLocaleString("ru-RU", { timeZone: "Asia/Tashkent", dateStyle: "short", timeStyle: "short" }) : "—");
const fmtT = (t) => (t ? new Date(t).toLocaleTimeString("ru-RU", { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit" }) : "—");
const money = (n) => Math.round(n).toLocaleString("ru-RU").replace(/ /g, " ") + " so'm";
const tzKey = (t) => new Date(t).toLocaleDateString("sv-SE", { timeZone: "Asia/Tashkent" });
const todayKey = () => tzKey(Date.now());
const pill = (s, map = LABEL) => `<span class="pill ${esc(s)}">${esc(map[s] || s)}</span>`;
const ago = (t) => { const m = Math.round((Date.now() - t) / MIN); return m < 1 ? "hozirgina" : m < 60 ? `${m} daqiqa oldin` : m < 1440 ? `${Math.round(m / 60)} soat oldin` : `${Math.round(m / 1440)} kun oldin`; };
function normPhone(raw) {
  let d = String(raw).replace(/\D/g, ""); if (d.length === 9) d = "998" + d;
  if (d.length !== 12 || !d.startsWith("998")) throw new Error("Telefon raqam +998 XX XXX XX XX ko'rinishida bo'lsin");
  return "+" + d;
}
