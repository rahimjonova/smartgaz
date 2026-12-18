// SmartGaz — data.js: Ma'lumotlar qatlami: sinov ma'lumotlari, localStorage, sessiya va so'rovlar.
// Fayllar index.html'da tartib bilan ulanadi: config.js → data.js → logic.js → views.js → events.js.
// Ular bitta umumiy global doirada ishlaydi (oddiy <script> fayllar, modul emas).
"use strict";

// =================================================================== boshlang'ich ma'lumotlar
function seed() {
  const now = Date.now();
  const s = { v: 1, seq: 0, session: null,
    settings: { cooldownDays: 20, dailyPlan: 20, pricePerKg: 5000, defaultKg: 21, gpsInterval: 30, fikrUrl: FIKR_DEFAULT },
    mahallas: [], users: [], households: [], drivers: [], orders: [], routes: [], complaints: [], notifications: [], audit: [] };
  const id = () => ++s.seq;
  const M = (name) => { const m = { id: id(), region: "Farg'ona viloyati", district: "Oltiariq tumani", name }; s.mahallas.push(m); return m.id; };
  const mNav = M("Navbahor"), mYan = M("Yangiobod"), mBog = M("Bog'ishamol");
  const hh = (mid, street, house, extra = {}) => { const h = { id: id(), mahallaId: mid, street, house, cardId: "", familySize: 4, verified: true, multiFamily: false, actNo: "", needy: false, blocked: false, createdAt: now - 60 * DAY, ...extra }; s.households.push(h); return h.id; };
  const cit = (email, name, phone, hid) => { const u = { id: id(), email, password: "demo123", role: "citizen", name, phone, householdId: hid, createdAt: now - 50 * DAY }; s.users.push(u); return u; };
  const staff = (email, role, name, phone, extra = {}) => { const u = { id: id(), email, password: "demo123", role, name, phone, createdAt: now - 90 * DAY, ...extra }; s.users.push(u); return u; };

  const H1 = hh(mNav, "Bog'bon", "12", { cardId: "FG-104233" }), H2 = hh(mNav, "Navro'z", "4"), H3 = hh(mNav, "Bog'bon", "27"),
    H4 = hh(mNav, "Paxtakor", "8", { needy: true }), H5 = hh(mNav, "Navro'z", "15"), H6 = hh(mNav, "Paxtakor", "21", { verified: false, familySize: 6 }),
    H7 = hh(mNav, "Bog'bon", "5"), H8 = hh(mYan, "Yoshlik", "3"), H9 = hh(mYan, "Yoshlik", "19"), H10 = hh(mYan, "Do'stlik", "7"),
    H11 = hh(mYan, "Do'stlik", "14", { needy: true }), H12 = hh(mYan, "Yoshlik", "30"), H13 = hh(mBog, "Chinor", "2"), H14 = hh(mBog, "Chinor", "11"), H15 = hh(mBog, "Bahor", "6");
  const U = {
    jasur: cit("jasur@mail.uz", "Karimov Jasur", "+998911234501", H1), nodira: cit("nodira@mail.uz", "Tursunova Nodira", "+998931234502", H2),
    bekzod: cit("bekzod@mail.uz", "Ergashev Bekzod", "+998941234503", H3), dilnoza: cit("dilnoza@mail.uz", "Qodirova Dilnoza", "+998971234504", H4),
    otabek: cit("otabek@mail.uz", "Rahimov Otabek", "+998991234507", H5), gulnora: cit("gulnora@mail.uz", "Yusupova Gulnora", "+998901112233", H6),
    sherzod: cit("sherzod@mail.uz", "Xolmatov Sherzod", "+998935556677", H7), sardor: cit("sardor@mail.uz", "Sobirov Sardor", "+998901234505", H8),
    malika: cit("malika@mail.uz", "Aliyeva Malika", "+998951234506", H9), ulugbek: cit("ulugbek@mail.uz", "Nazarov Ulug'bek", "+998977778899", H10),
    zarina: cit("zarina@mail.uz", "Mirzayeva Zarina", "+998912223344", H11), akmal: cit("akmal@mail.uz", "Hamidov Akmal", "+998977778899", H12),
    farrux: cit("farrux@mail.uz", "Usmonov Farrux", "+998903334455", H13), lola: cit("lola@mail.uz", "Saidova Lola", "+998946667788", H14),
    rustam: cit("rustam@mail.uz", "To'xtayev Rustam", "+998998887766", H15),
  };
  const D1 = { id: id(), name: "Karimov Anvar", phone: "+998901010101", car: "40A123BC", capacity: 60, active: true };
  const D2 = { id: id(), name: "Jo'rayev Bahrom", phone: "+998902020202", car: "40B456CD", capacity: 50, active: true };
  s.drivers.push(D1, D2);
  staff("haydovchi1@smartgaz.uz", "driver", D1.name, D1.phone, { driverId: D1.id });
  staff("haydovchi2@smartgaz.uz", "driver", D2.name, D2.phone, { driverId: D2.id });
  staff("dispecher@smartgaz.uz", "dispatcher", "Dispecher Oltiariq", "+998901000000");
  staff("mfy@smartgaz.uz", "mfy", "Navbahor MFY raisi", "+998901000001", { mahallaId: mNav });
  staff("admin@smartgaz.uz", "admin", "Tizim administratori", "+998901000002");

  const dateStr = todayKey();
  const R1 = { id: id(), driverId: D1.id, mahallaId: mNav, allocated: 3, delivered: 0, status: "PLANNED", date: dateStr, createdAt: now - 2 * H, startedAt: null, finishedAt: null };
  const R2 = { id: id(), driverId: D2.id, mahallaId: mYan, allocated: 3, delivered: 1, status: "IN_PROGRESS", date: dateStr, createdAt: now - 3 * H, startedAt: now - 50 * MIN, finishedAt: null };
  s.routes.push(R1, R2);

  const raw = [];
  const o = (u, status, reqAgo, x = {}) => raw.push({ userId: u.id, householdId: u.householdId, status, requestedAt: now - reqAgo, routeId: null, deliveredAt: null, kg: null, amount: null, payment: null, notHome: 0, ...x });
  const del = (agoMs) => ({ deliveredAt: now - agoMs, kg: 21, amount: 21 * 5000, payment: "CASH" });
  o(U.nodira, "DELIVERED", 35 * DAY, del(31 * DAY));
  o(U.farrux, "DELIVERED", 48 * DAY, del(45 * DAY));
  o(U.ulugbek, "DELIVERED", 25 * DAY, del(22 * DAY));
  o(U.lola, "CANCELLED", 20 * DAY); o(U.lola, "CANCELLED", 14 * DAY); o(U.lola, "CANCELLED", 6 * DAY);
  o(U.otabek, "DELIVERED", 12 * DAY, del(6 * DAY));
  o(U.sardor, "DELIVERED", 9 * DAY, del(5 * DAY));
  o(U.sherzod, "DELIVERED", 8 * DAY, del(3 * DAY));
  o(U.zarina, "DELIVERED", 7 * DAY, del(2 * DAY));
  o(U.farrux, "PENDING", 23 * DAY);
  o(U.rustam, "PENDING", 10 * DAY);
  o(U.jasur, "APPROVED", 6 * DAY, { routeId: R1.id });
  o(U.nodira, "APPROVED", 5 * DAY, { routeId: R1.id });
  o(U.bekzod, "APPROVED", 4 * DAY, { routeId: R1.id });
  o(U.malika, "DELIVERED", 3 * DAY + 2 * H, { routeId: R2.id, ...del(25 * MIN) });
  o(U.akmal, "ON_WAY", 3 * DAY, { routeId: R2.id });
  o(U.ulugbek, "ON_WAY", 1 * DAY, { routeId: R2.id });
  o(U.dilnoza, "PENDING", 2 * DAY);
  o(U.gulnora, "PENDING", 20 * H);
  raw.sort((a, b) => a.requestedAt - b.requestedAt);
  const qn = {};
  for (const r of raw) {
    const m = s.households.find((h) => h.id === r.householdId).mahallaId;
    qn[m] = (qn[m] || 0) + 1;
    s.orders.push({ id: id(), queue: qn[m], ...r });
  }
  const jo = s.orders.find((x) => x.userId === U.jasur.id);
  s.notifications.push(
    { id: id(), userId: U.jasur.id, text: `Navbatga qo'shildingiz. Navbat raqamingiz: #${jo.queue}`, at: jo.requestedAt, read: true },
    { id: id(), userId: U.jasur.id, text: `Bugungi marshrutga kiritildingiz. Haydovchi: ${D1.name}, ${D1.car}.`, at: now - 2 * H, read: false });
  const fo = s.orders.find((x) => x.userId === U.farrux.id && x.status === "PENDING");
  s.complaints.push(
    { id: id(), userId: U.farrux.id, orderId: fo.id, type: "Kechikish", text: "23 kundan beri navbatdaman, mashina mahallamizga hali kelmadi.", status: "NEW", answer: "", at: now - 1 * DAY },
    { id: id(), userId: U.zarina.id, orderId: null, type: "Og'irlik", text: "Ballon odatdagidan yengilroq tuyuldi, tarozida tekshirib berishingizni so'rayman.", status: "ANSWERED", answer: "Haydovchi tarozi ko'rsatkichini tekshirdi: 21 kg. Keyingi safar qabul qilishda tarozini birga ko'rishingiz mumkin.", at: now - 2 * DAY + 3 * H });
  s.audit.push(
    { id: id(), at: now - 3 * H, actor: "Dispecher Oltiariq", action: "Marshrut yaratildi", detail: `#${R2.id} Yangiobod, ${D2.name}, 3 ballon`, reason: "" },
    { id: id(), at: now - 2 * H, actor: "Dispecher Oltiariq", action: "Marshrut yaratildi", detail: `#${R1.id} Navbahor, ${D1.name}, 3 ballon`, reason: "" },
    { id: id(), at: now - 50 * MIN, actor: D2.name, action: "Marshrut boshlandi", detail: `#${R2.id} Yangiobod`, reason: "" });
  return s;
}

let S;
function load() { try { S = JSON.parse(localStorage.getItem(KEY) || "null"); } catch { S = null; } if (!S || S.v !== 1) { S = seed(); save(); } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* xotira mavjud emas */ } }
const nid = () => ++S.seq;
const fail = (m) => { throw new Error(m); };

// =================================================================== so'rovlar
// Sessiya umumiy holatda emas, har bir oynaning sessionStorage'ida saqlanadi:
// bitta brauzerda bir oynada fuqaro, boshqasida haydovchi bo'lib ishlash mumkin.
let SESSION = (() => { try { return +sessionStorage.getItem(SKEY) || null; } catch { return null; } })();
function setSession(id) { SESSION = id; try { id ? sessionStorage.setItem(SKEY, String(id)) : sessionStorage.removeItem(SKEY); } catch { /* sandbox */ } }
const me = () => (SESSION ? S.users.find((u) => u.id === SESSION) || null : null);
const hhById = (id) => S.households.find((h) => h.id === id);
const mById = (id) => S.mahallas.find((m) => m.id === id);
const drvById = (id) => S.drivers.find((d) => d.id === id);
const userById = (id) => S.users.find((u) => u.id === id);
const routeById = (id) => S.routes.find((r) => r.id === id);
const orderMahalla = (o) => hhById(o.householdId)?.mahallaId;
const hhLabel = (h) => `${h.street} ko'chasi, ${h.house}-uy`;
const hhUsers = (hid) => S.users.filter((u) => u.householdId === hid);
const hhName = (hid) => hhUsers(hid)[0]?.name || "—";
const activeOrderOf = (hid) => S.orders.filter((o) => o.householdId === hid && ACTIVE.includes(o.status)).sort((a, b) => a.queue - b.queue)[0] || null;
const lastDelivery = (hid) => S.orders.filter((o) => o.householdId === hid && o.status === "DELIVERED").reduce((m, o) => Math.max(m, o.deliveredAt || 0), 0) || null;
const cooldownEnd = (hid) => { const l = lastDelivery(hid); return l ? l + S.settings.cooldownDays * DAY : null; };
const activeInMahalla = (mid) => S.orders.filter((o) => ACTIVE.includes(o.status) && orderMahalla(o) === mid);

function queueInfo(hid) {
  const h = hhById(hid); const o = activeOrderOf(hid);
  const total = activeInMahalla(h.mahallaId).length;
  if (!o) return { order: null, total };
  const pos = activeInMahalla(h.mahallaId).filter((x) => x.queue < o.queue).length + 1;
  let est;
  if (o.status === "ON_WAY") est = Date.now();
  else if (o.routeId) est = new Date(routeById(o.routeId).date + "T12:00:00+05:00").getTime();
  else est = Date.now() + (1 + Math.floor((pos - 1) / S.settings.dailyPlan)) * DAY;
  return { order: o, pos, total, est };
}

function notify(userId, text) { S.notifications.push({ id: nid(), userId, text, at: Date.now(), read: false }); }
function notifyHousehold(hid, text) { hhUsers(hid).forEach((u) => notify(u.id, text)); }
function audit(action, detail, reason = "") { S.audit.push({ id: nid(), at: Date.now(), actor: me()?.name || "Tizim", action, detail, reason }); }
