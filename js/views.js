// SmartGaz — views.js: Ko'rinishlar: yuqori panel, bosh sahifa, kirish va 5 ta rol kabinetlari.
// Fayllar index.html'da tartib bilan ulanadi: config.js → data.js → logic.js → views.js → events.js.
// Ular bitta umumiy global doirada ishlaydi (oddiy <script> fayllar, modul emas).
"use strict";

// =================================================================== UI holati
const ui = { view: "bosh", tab: null, authTab: "login", mfilter: "all", sfilter: "active", openRoute: null, deliverFor: null, statusFor: null, mapM: null, hudud: null };
const $ = (id) => document.getElementById(id);
let tt;
function downloadFile(name, text, mime) {
  // Excel o'zbekcha harflarni to'g'ri ochishi uchun CSV boshiga BOM qo'shiladi
  const blob = new Blob([mime === "text/csv" ? "\ufeff" + text : text], { type: mime + ";charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function ordersCSV() {
  const rows = [["Mahalla", "Navbat", "Xonadon", "Manzil", "Holat", "Navbatga turgan", "Topshirilgan", "kg", "Summa"]].concat(S.orders.map((o) => { const h = hhById(o.householdId); return [mById(h.mahallaId).name, o.queue, hhName(h.id), hhLabel(h), LABEL[o.status], fmtDT(o.requestedAt), fmtDT(o.deliveredAt), o.kg || "", o.amount || ""]; }));
  return rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\r\n");
}
const fikrUrl = () => { const u = S.settings.fikrUrl || FIKR_DEFAULT; return u.endsWith("/") ? u : u + "/"; };
// Fikr portaliga havola: SmartGaz ma'lumotlari (kvitansiya, mahalla, ism) URL parametrlari orqali oldindan to'ldiriladi
// Portal localhost'da (XAMPP) bo'lsa, u faqat shu kompyuterda ochiladi. Sayt boshqa joyda (masalan, Vercel'da)
// ochilganda yoki index.html fayl sifatida (file://) ochilganda havolalar namoyish versiyasiga (fikr/) olib boradi.
function portalOchiladi() {
  const u = fikrUrl();
  const lokalPortal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(u);
  const lokalSayt = ["localhost", "127.0.0.1"].includes(location.hostname);
  return !lokalPortal || lokalSayt;
}
// Portal sahifasi manzili: PHP portal ochiladigan bo'lsa — o'sha (…/fikr.php), aks holda (masalan, Vercel'da)
// shu saytdagi namoyish versiyasi (fikr/fikr.html). Ikkala versiyada sahifa nomlari va parametrlar bir xil.
function portalSahifa(nom, qs = "") {
  if (portalOchiladi()) return nom === "index" ? fikrUrl() : nom === "admin" ? fikrUrl() + "admin/" : fikrUrl() + nom + ".php" + qs;
  return "fikr/" + nom + ".html" + qs;
}
const portalAttr = (url) => `href="${esc(url)}" target="_blank" rel="noopener"`;
function fikrLink(o, baho) {
  const p = new URLSearchParams({ manba: "smartgaz", kategoriya: "yetkazish" });
  const u = me();
  if (u?.role === "citizen") { p.set("ism", u.name); const h = hhById(u.householdId); if (h) p.set("mahalla", mById(h.mahallaId).name); }
  if (o) p.set("buyurtma", "SG-" + String(o.id).padStart(6, "0"));
  if (baho) p.set("baho", baho);
  return portalSahifa("fikr", "?" + p.toString());
}
function applyTheme(t) { if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; }
function currentTheme() { return document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); }
function toast(msg, type = "") { const el = $("toast"); el.textContent = msg; el.className = `toast show ${type}`; clearTimeout(tt); tt = setTimeout(() => (el.className = "toast"), Math.max(4200, String(msg).length * 55)); }
function act(fn, okMsg) { try { const r = fn(); if (okMsg) toast(typeof okMsg === "function" ? okMsg(r) : okMsg, "success"); } catch (e) { toast(e.message, "error"); } render(); }

const TABS = {
  citizen: [["navbat", "Navbatim"], ["xarita", "Mashina xaritada"], ["tarix", "Tarix"], ["murojaat", "Murojaatlar"], ["xabar", "Bildirishnomalar"], ["profil", "Profil"]],
  driver: [["marshrut", "Bugungi marshrut"], ["xarita", "Xarita"], ["tarix", "Topshirilganlar"], ["profil", "Profil"]],
  dispatcher: [["panel", "Panel"], ["navbat", "Navbat"], ["marshrut", "Marshrutlar"], ["xarita", "Xarita"], ["murojaat", "Murojaatlar"], ["shubhali", "Shubhali holatlar"], ["hisobot", "Hisobot"], ["profil", "Profil"]],
  mfy: [["xonadon", "Xonadonlar"], ["navbat", "Mahalla navbati"], ["profil", "Profil"]],
  admin: [["sozlama", "Sozlamalar"], ["foydalanuvchi", "Foydalanuvchilar"], ["haydovchi", "Haydovchilar"], ["mahalla", "Mahallalar"], ["audit", "Audit jurnali"], ["hisobot", "Hisobot"], ["profil", "Profil"]],
};

// =================================================================== yuqori panel
// =================================================================== ikonkalar (chiziqli SVG, 24x24)
const IP = {
  navbat: '<path d="M10 6h11M10 12h11M10 18h11"/><path d="M4 6h1v4M4 10h2M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>',
  xarita: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
  tarix: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  murojaat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  xabar: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  profil: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
  marshrut: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  panel: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  shubhali: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v4M12 16h.01"/>',
  hisobot: '<path d="M3 3v18h18"/><path d="M8 17V9M13 17V5M18 17v-6"/>',
  xonadon: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  sozlama: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  foydalanuvchi: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  haydovchi: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62L18.3 8.38A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  mahalla: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  audit: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  dispecher: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
  mfy: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M9 10h.01M15 10h.01"/>',
  admin: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  chiqish: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  oy: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
  quyosh: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  fikr: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>',
  olov: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  soat: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  tekshir: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>',
  strelka: '<path d="M5 12h14M12 5l7 7-7 7"/>',
};
const ic = (k, cls = "ic") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IP[k] || ""}</svg>`;
const initials = (n) => String(n || "?").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

function topbar() {
  const u = me();
  const unread = u ? S.notifications.filter((n) => n.userId === u.id && !n.read).length : 0;
  $("topbar").innerHTML = `
    <button class="logo" type="button" data-act="home" aria-label="SmartGaz bosh sahifa">
      <svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="var(--flame)"/><path d="M16 6c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z" fill="#fff"/></svg>SmartGaz</button>
    <div class="who"><a class="btn btn-line btn-sm fikr-link" ${portalAttr(portalSahifa("index"))} title="SmartGaz Fikr portali">${ic("fikr")}<span>Fikr bildirish</span></a><button class="btn btn-line btn-sm theme-btn" type="button" data-act="theme" aria-label="Kunduzgi yoki tungi ko'rinish" title="Kunduzgi / tungi ko'rinish">${ic(currentTheme() === "dark" ? "quyosh" : "oy")}</button>${u ? `
      <span class="user-chip"><span class="avatar">${esc(initials(u.name))}</span><span class="uchip-txt"><span class="uname">${esc(u.name)}</span><span class="role-badge">${ROLE[u.role]}</span></span></span>
      ${u.role === "citizen" ? `<button class="btn btn-line btn-sm bell" type="button" data-act="tab" data-tab="xabar" aria-label="Bildirishnomalar">Xabarlar${unread ? `<b>${unread}</b>` : ""}</button>` : ""}
      ${ui.view !== "ilova" ? `<button class="btn btn-flame btn-sm" type="button" data-act="open-app">Kabinetga o'tish</button>` : ""}
      <button class="btn btn-ink btn-sm logout-btn" type="button" data-act="logout" title="Chiqish">${ic("chiqish")}<span>Chiqish</span></button>` : `
      <button class="btn btn-flame btn-sm" type="button" data-act="login-view">Kirish</button>`}
    </div>`;
}

// =================================================================== bosh sahifa
const CYL = `<svg viewBox="0 0 200 420" role="img" aria-label="Gaz balloni"><defs><linearGradient id="gb" x1="0" x2="1"><stop offset="0" stop-color="#b8361a"/><stop offset=".35" stop-color="#ff6a33"/><stop offset=".6" stop-color="#e8501c"/><stop offset="1" stop-color="#9e2c12"/></linearGradient><linearGradient id="gm" x1="0" x2="1"><stop offset="0" stop-color="#6b7a90"/><stop offset=".4" stop-color="#d6dee8"/><stop offset="1" stop-color="#5a687d"/></linearGradient></defs><rect x="84" y="8" width="32" height="26" rx="5" fill="url(#gm)"/><rect x="94" y="0" width="12" height="12" rx="3" fill="url(#gm)"/><path d="M52 70 Q52 34 100 34 Q148 34 148 70 L148 84 L52 84 Z" fill="url(#gm)"/><rect x="66" y="46" width="68" height="26" rx="10" fill="var(--paper)" opacity=".85"/><path d="M30 140 Q30 84 100 84 Q170 84 170 140 L170 360 Q170 392 100 392 Q30 392 30 360 Z" fill="url(#gb)"/><rect x="30" y="200" width="140" height="6" fill="#000" opacity=".12"/><rect x="30" y="300" width="140" height="6" fill="#000" opacity=".12"/><text x="100" y="252" text-anchor="middle" font-family="Unbounded, Arial Black, sans-serif" font-weight="800" font-size="20" fill="#fff">GAZ</text><text x="100" y="274" text-anchor="middle" font-family="Onest, sans-serif" font-weight="600" font-size="11" fill="#fff" opacity=".85">PROPAN</text><path d="M44 384 L156 384 L150 414 L50 414 Z" fill="url(#gm)"/></svg>`;
const DEMO = [
  ["citizen", "jasur@mail.uz", "Fuqaro", "Navbatga turish, o'rni va taxminiy sana, mashinani xaritada kuzatish, murojaat."],
  ["driver", "haydovchi2@smartgaz.uz", "Haydovchi", "Bugungi marshrut, GPS, ballon topshirish, \"uyda yo'q\"."],
  ["dispatcher", "dispecher@smartgaz.uz", "Dispecher", "Marshrut yaratish, xarita, murojaatlar, shubhali holatlar, hisobot."],
  ["mfy", "mfy@smartgaz.uz", "MFY vakili", "Xonadonlarni tasdiqlash, bir necha oila, ehtiyojmand oilalar."],
  ["admin", "admin@smartgaz.uz", "Administrator", "Sozlamalar (20 kun, kunlik reja, narx), haydovchilar, audit."],
];
const ROLE_IC = { citizen: "xonadon", driver: "haydovchi", dispatcher: "dispecher", mfy: "mfy", admin: "admin" };
function viewHome() {
  const st = stats(); const sum = (k) => st.reduce((s, r) => s + r[k], 0);
  const qadam = [["navbat", "Navbatga turish", "Fuqaro telefondan bir bosishda navbatga turadi, mahalladagi o'rnini va taxminiy sanani ko'radi."],
    ["marshrut", "Marshrut tuzish", "Dispecher marshrut yaratadi — xonadonlar navbat tartibida (FIFO) avtomatik band qilinadi."],
    ["xarita", "Mashinani kuzatish", "Gaz mashinasi yo'lga chiqqach, fuqaro uni mahalla xaritasida jonli kuzatadi."],
    ["tekshir", "Topshirish va baho", "Haydovchi ballonni qayd etadi, fuqaro kvitansiya oladi va xizmatni baholaydi."]];
  return `
  <section class="hero"><div class="hero-glow" aria-hidden="true"></div><div class="wrap">
    <div class="hero-txt">
      <span class="kicker">${ic("olov")} Suyultirilgan gaz · elektron navbat platformasi</span>
      <h1>Gaz balloni uchun navbat endi <em>shaffof</em>.</h1>
      <p class="lead">SmartGaz fuqaro, haydovchi, dispecher va mahallani bitta platformada birlashtiradi. Xonadon telefondan navbatga turadi, dispecher marshrutni navbat tartibida tuzadi, mashina xaritada ko'rinadi.</p>
      <div class="row hero-cta"><button class="btn btn-flame btn-lg" type="button" data-act="login-view">Platformaga kirish ${ic("strelka")}</button><a class="btn btn-glass btn-lg" href="#rollar">Rollar bilan tanishish</a></div>
      <div class="rules">
        <div><b class="num">${sum("pending") + sum("routed") + sum("onway")}</b><span>xonadon hozir navbatda</span></div>
        <div><b class="num">${sum("today")}</b><span>ballon bugun tarqatildi</span></div>
        <div><b class="num">${S.settings.cooldownDays} kun</b><span>bir xonadonga bitta ballon</span></div>
      </div>
    </div>
    <div class="cyl"><div class="cyl-ring" aria-hidden="true"></div>${CYL}
      <div class="float-chip c1">${ic("navbat")}<span><b>#4</b> navbatdasiz</span></div>
      <div class="float-chip c2">${ic("haydovchi")}<span>Mashina yo'lda</span></div>
      <div class="float-chip c3">${ic("tekshir")}<span>21 kg · topshirildi</span></div>
    </div>
  </div></section>${uzXarita()}
  <section class="wrap home-sec">
    <span class="sec-kicker">Qanday ishlaydi</span>
    <h2 class="sec-title">To'rt qadamda — navbatdan ballongacha</h2>
    <div class="steps">${qadam.map(([k, t, d], n) => `<div class="step"><div class="step-ic">${ic(k)}</div><span class="step-n">0${n + 1}</span><b>${t}</b><p>${d}</p></div>`).join("")}</div>
  </section>
  <section class="wrap home-sec" id="rollar">
    <span class="sec-kicker">Sinov rejimi</span>
    <h2 class="sec-title">Bir bosishda istalgan rolda kiring</h2>
    <div class="roles">${DEMO.map(([r, email, t, d]) => `<button class="role-card" type="button" data-act="quick" data-email="${email}" data-role="${r}"><span class="role-ic">${ic(ROLE_IC[r])}</span><b>${t}</b><span>${d}</span><span class="go">Shu rolda kirish ${ic("strelka")}</span></button>`).join("")}</div>
    <div class="card fikr-card home-fikr">
      <div class="fikr-ic">${ic("fikr")}</div>
      <div><h3 style="margin-bottom:4px">SmartGaz Fikr portali</h3><p class="muted" style="margin:0">Gaz yetkazib berish, haydovchi yoki navbat haqida fikr, taklif va shikoyat qoldiring. To'liq versiya PHP va MySQL'da ishlaydi, saytda esa uning namoyish versiyasi ochiladi; javob va holatni murojaat raqami orqali kuzatasiz.</p></div>
      <a class="btn btn-flame" ${portalAttr(portalSahifa("index"))}>Portalni ochish ${ic("strelka")}</a></div>
  </section>`;
}

// =================================================================== O'zbekiston xaritasi (bosh sahifa)
function uzXarita() {
  const TARTIB = ["karakalpakstan", "xorazm", "bukhara", "navoiy", "samarqand", "qashqadaryo", "surxondaryo", "jizzakh", "sirdaryo", "tashkent_v", "tashkent_s", "namangan", "fergana", "andijan"];
  const H = UZ_MAP.hududlar.filter((h) => !h.suv).sort((a, b) => TARTIB.indexOf(a.id) - TARTIB.indexOf(b.id));
  const jami = H.reduce((a, h) => a + h.punkt, 0);
  const yolda = S.routes.filter((r) => r.status === "IN_PROGRESS");
  const navbatda = S.orders.filter((o) => ["PENDING", "APPROVED"].includes(o.status) || o.status === "ON_WAY").length;
  const max = Math.max(...H.map((h) => h.punkt));
  const tan = H.find((h) => h.id === ui.hudud);
  const pos = (h) => (h.id === "tashkent_v" ? { x: 660, y: 250 } : { x: h.x, y: h.y });
  const mashina = yolda.map((r) => S.drivers.find((d) => d.id === r.driverId)).filter(Boolean);
  const info = tan
    ? `<b>${esc(tan.nom)}</b> — ${tan.punkt} ta gaz punkti${tan.id === "fergana" ? ` · pilot hudud: <b>Oltiariq tumani</b>, ${mashina.length} ta mashina yo'lda` : ""}`
    : "Hududni xaritada yoki ro'yxatda tanlang — punktlar soni ko'rinadi.";
  return `
  <section class="wrap home-sec" id="qamrov">
    <span class="sec-kicker">Qamrov</span>
    <h2 class="sec-title">Punktlar va transport — butun O'zbekiston bo'yicha</h2>
    <div class="uz-grid">
      <div class="card uz-map-card">
        <svg class="uz-map" viewBox="${UZ_MAP.viewBox}" role="img" aria-label="O'zbekiston hududlari bo'yicha gaz punktlari xaritasi">
          ${UZ_MAP.hududlar.map((h) => h.suv
            ? `<path class="uz-suv" d="${h.path}"><title>Orol dengizi</title></path>`
            : `<path class="uz-h${h.id === ui.hudud ? " on" : ""}" d="${h.path}" data-act="hudud" data-h="${h.id}" style="--t:${(0.12 + 0.5 * h.punkt / max).toFixed(2)}"><title>${esc(h.nom)}: ${h.punkt} punkt</title></path>`).join("")}
          ${H.map((h) => { const { x, y } = pos(h); return `<g class="uz-b${h.id === ui.hudud ? " on" : ""}" data-act="hudud" data-h="${h.id}"><circle cx="${x}" cy="${y}" r="15"/><text x="${x}" y="${y + 4.5}">${h.punkt}</text></g>`; }).join("")}
          ${mashina.length ? `<g class="uz-car"><circle cx="690" cy="338" r="6"/><rect x="699" y="330" width="62" height="17" rx="5"/><text x="730" y="342.5">${esc(mashina[0].car)}</text></g>` : ""}
        </svg>
        <p class="uz-info" aria-live="polite">${info}</p>
        <div class="uz-legend"><span><i class="lg-b"></i>Hududdagi punktlar soni (bosing)</span><span><i class="lg-h"></i>Rang qancha to'q — punkt shuncha ko'p</span><span><i class="lg-c"></i>Yo'ldagi mashina</span></div>
      </div>
      <div class="uz-side">
        <div class="card uz-stat">
          <div class="uz-kpis"><div><b>${jami}</b><span>punkt</span></div><div><b>${yolda.length}</b><span>mashina yo'lda</span></div><div><b>${navbatda}</b><span>navbatda</span></div></div>
          <p class="muted">Punktlar soni sinov ma'lumoti. Mashinalar joylashuvi haydovchi GPS signalidan olinadi.</p>
        </div>
        <div class="card uz-list"><h3>Hududlar</h3>
          <div class="uz-rows">${H.map((h) => `<button type="button" class="${h.id === ui.hudud ? "on" : ""}" data-act="hudud" data-h="${h.id}"><span>${esc(h.nom)}</span><b>${h.punkt}</b></button>`).join("")}</div>
        </div>
      </div>
    </div>
    <p class="uz-src">Xarita: @svg-maps/uzbekistan (CC BY 4.0)</p>
  </section>`;
}

// =================================================================== kirish
function viewLogin() {
  const login = ui.authTab === "login";
  return `<main class="wrap app auth"><div class="grid2 auth-grid">
    <div class="card auth-brand">
      <div class="auth-glow" aria-hidden="true"></div>
      <span class="kicker">${ic("olov")} SmartGaz</span>
      <h3>Sinov akkauntlari</h3>
      <p class="muted small" style="margin-top:-6px">Barcha sinov akkauntlarining paroli: <b>demo123</b></p>
      <ul class="list">${DEMO.map(([r, email, t, d]) => `<li class="row"><span class="role-ic sm">${ic(ROLE_IC[r])}</span><div class="grow"><b>${t}</b><div class="small muted">${email}</div></div><button class="btn btn-line btn-sm" type="button" data-act="quick" data-email="${email}">Kirish</button></li>`).join("")}</ul>
    </div>
    <div class="card auth-form">
      <h3 class="auth-title">Xush kelibsiz</h3>
      <div class="tabs seg" style="padding-top:0">
        <button type="button" class="${login ? "on" : ""}" data-act="auth-tab" data-tab="login">Kirish</button>
        <button type="button" class="${!login ? "on" : ""}" data-act="auth-tab" data-tab="signup">Fuqaro sifatida ro'yxatdan o'tish</button>
      </div>
      ${login ? `
      <form data-form="login" novalidate>
        <div class="field"><label for="l_email">Email</label><input id="l_email" name="email" type="email" autocomplete="email" placeholder="ism@mail.uz"></div>
        <div class="field"><label for="l_pw">Parol</label><input id="l_pw" name="password" type="password" autocomplete="current-password"></div>
        <button class="btn btn-flame" type="submit">Kirish</button>
      </form>` : `
      <form data-form="signup" novalidate>
        <div class="f2">
          <div class="field"><label for="s_name">Ism-familiya</label><input id="s_name" name="name" placeholder="Abdullayeva Mohira"></div>
          <div class="field"><label for="s_phone">Telefon</label><input id="s_phone" name="phone" inputmode="tel" placeholder="+998 90 555 12 34"></div>
          <div class="field"><label for="s_email">Email</label><input id="s_email" name="email" type="email" placeholder="ism@mail.uz"></div>
          <div class="field"><label for="s_pw">Parol</label><input id="s_pw" name="password" type="password" placeholder="kamida 6 belgi"></div>
        </div>
        <div class="field"><label for="s_m">Mahalla</label><select id="s_m" name="mahallaId">${S.mahallas.map((m) => `<option value="${m.id}">${esc(m.name)} MFY — ${esc(m.district)}, ${esc(m.region)}</option>`).join("")}</select></div>
        <div class="f3">
          <div class="field"><label for="s_st">Ko'cha</label><input id="s_st" name="street" placeholder="Bog'bon"></div>
          <div class="field"><label for="s_h">Uy raqami</label><input id="s_h" name="house" placeholder="31"></div>
          <div class="field"><label for="s_fs">Oila a'zolari</label><input id="s_fs" name="familySize" type="number" min="1" max="30" value="4"></div>
        </div>
        <div class="field"><label for="s_card">Gaz ID-karta raqami (ixtiyoriy)</label><input id="s_card" name="cardId" placeholder="FG-000000"></div>
        <div class="row"><button class="btn btn-flame" type="submit">Ro'yxatdan o'tish</button><button class="btn btn-line" type="button" data-act="sample-signup">Namuna bilan to'ldirish</button></div>
      </form>`}
    </div>
  </div></main>`;
}

// =================================================================== fuqaro
function vCitizen() {
  const u = me(); const h = hhById(u.householdId); const m = mById(h.mahallaId);
  const head = `<div class="page-head"><div><h2>Assalomu alaykum, ${esc(u.name.split(" ")[1] || u.name)}!</h2><div class="muted">${esc(m.name)} MFY, ${esc(hhLabel(h))} · ${h.verified ? `<span class="pill ok">MFY tasdiqlagan</span>` : `<span class="pill muted">MFY tasdig'i kutilmoqda</span>`}${h.blocked ? ` <span class="pill bad">Bloklangan</span>` : ""}</div></div></div>`;
  const tab = ui.tab;
  if (tab === "navbat") {
    const q = queueInfo(h.id); const end = cooldownEnd(h.id); const last = lastDelivery(h.id);
    let status;
    if (q.order) {
      const r = q.order.routeId ? routeById(q.order.routeId) : null;
      status = `<div class="metrics"><div class="metric"><b class="num">${q.pos}</b><span>mahalladagi o'rningiz</span></div><div class="metric"><b class="num">${q.total}</b><span>jami navbatda</span></div><div class="metric"><b class="num">#${q.order.queue}</b><span>navbat raqami</span></div></div>
        <div class="note info">Holat: ${pill(q.order.status)} · Taxminiy yetkazish: <b>${q.order.status === "ON_WAY" ? "bugun" : fmtD(q.est)}</b>${r ? ` · Haydovchi: ${esc(drvById(r.driverId).name)}, ${esc(drvById(r.driverId).car)}` : ""}</div>
        ${q.order.status === "ON_WAY" ? `<div class="note warn">Mashina yo'lda. «Mashina xaritada» bo'limida kuzating.</div>` : ""}
        ${q.order.status !== "ON_WAY" ? (ui.confirmCancel ? `<div class="row" style="margin-top:12px"><button class="btn btn-bad grow" type="button" data-act="cancel-yes">Ha, bekor qilish</button><button class="btn btn-line grow" type="button" data-act="cancel-no">Yo'q, qolsin</button></div>` : `<button class="btn btn-line" style="width:100%;margin-top:12px" type="button" data-act="cancel-ask">Navbatni bekor qilish</button>`) : ""}`;
    } else {
      status = `<p class="muted" style="margin:0">Faol navbatingiz yo'q. Mahallangizda <b class="num">${q.total}</b> ta xonadon navbatda.</p>
        ${end && end > Date.now() ? `<div class="note warn">Oxirgi ballon ${fmtDT(last)} da olingan. Keyingi navbat <b>${fmtD(end)}</b> dan ochiladi.</div>` : ""}`;
    }
    return head + `<div class="grid-main">
      <div class="stack">
        <div class="card"><button class="btn btn-flame btn-big" type="button" data-act="order">Gazga navbatga turish</button>
          <p class="small muted" style="margin:10px 0 0">Bir xonadon ${S.settings.cooldownDays} kunda bir marta navbatga tura oladi. Mahalla bo'yicha kunlik reja: ${S.settings.dailyPlan} ballon.</p></div>
        <div class="card"><h3>Navbat holati</h3>${status}</div>
      </div>
      <div class="stack">${(() => { const lo = S.orders.filter((o) => o.householdId === h.id && o.status === "DELIVERED" && o.deliveredAt > Date.now() - 7 * DAY).sort((a, b) => b.deliveredAt - a.deliveredAt)[0];
        return lo ? `<div class="card fikr-card"><h3>Oxirgi ballon qanday yetkazildi?</h3><p class="small muted" style="margin:-6px 0 0">${fmtDT(lo.deliveredAt)} · SG-${String(lo.id).padStart(6, "0")} · yulduzni bosing — Fikr portali ochiladi</p>
          <div class="rate">${[1, 2, 3, 4, 5].map((n) => `<a ${portalAttr(fikrLink(lo, n))} aria-label="${n} yulduz">★</a>`).join("")}</div></div>` : ""; })()}
        <div class="card"><h3>So'nggi xabarlar</h3>${notifList(u.id, 4)}</div></div>
    </div>`;
  }
  if (tab === "xarita") {
    const r = S.routes.find((x) => x.mahallaId === h.mahallaId && x.status === "IN_PROGRESS");
    return head + `<div class="card"><div class="row" style="margin-bottom:10px"><h3 class="grow" style="margin:0">${esc(m.name)} MFY xaritasi</h3>${r ? `${gpsLine(r)} <span class="pill ON_WAY">${esc(drvById(r.driverId).car)} yo'lda</span>` : `<span class="pill muted">Hozir mahallangizda mashina yo'q</span>`}</div>
      <div class="map" data-live-map="${h.mahallaId}" data-mine="${h.id}">${mapSVG(h.mahallaId, h.id)}</div>${legend}</div>`;
  }
  if (tab === "tarix") {
    const os = S.orders.filter((o) => o.householdId === h.id).sort((a, b) => b.requestedAt - a.requestedAt);
    const rc = ui.receipt && os.find((o) => o.id === ui.receipt && o.status === "DELIVERED");
    if (rc) return head + receiptView(rc);
    return head + `<div class="card"><h3>Xonadon buyurtmalari tarixi</h3>${os.length ? `<div class="table-wrap"><table><thead><tr><th>№</th><th>Navbatga turgan</th><th>Holat</th><th>Topshirilgan</th><th>Og'irlik</th><th>Summa</th><th></th></tr></thead><tbody>${os.map((o) => `<tr><td class="num"><b>#${o.queue}</b></td><td class="num">${fmtDT(o.requestedAt)}</td><td>${pill(o.status)}</td><td class="num">${fmtDT(o.deliveredAt)}</td><td class="num">${o.kg ? o.kg + " kg" : "—"}</td><td class="num">${o.amount ? money(o.amount) : "—"}</td><td>${o.status === "DELIVERED" ? `<button class="btn btn-line btn-sm" type="button" data-act="receipt" data-id="${o.id}">Kvitansiya</button>` : ""}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">Hali buyurtma yo'q.</div>`}</div>`;
  }
  if (tab === "murojaat") {
    const cs = S.complaints.filter((c) => c.userId === u.id).sort((a, b) => b.at - a.at);
    return head + `<div class="grid2"><div class="card"><h3>Yangi murojaat</h3><form data-form="complaint" novalidate>
      <div class="field"><label for="c_t">Mavzu</label><select id="c_t" name="type"><option>Kechikish</option><option>Og'irlik</option><option>Haydovchi muomalasi</option><option>Ma'lumot xato</option><option>Boshqa</option></select></div>
      <div class="field"><label for="c_x">Matn</label><textarea id="c_x" name="text" placeholder="Muammoni qisqacha yozing"></textarea></div>
      <button class="btn btn-flame" type="submit">Yuborish</button></form></div>
      <div class="card"><h3>Murojaatlarim</h3>${cs.length ? `<ul class="list">${cs.map((c) => `<li><div class="row"><b class="grow">${esc(c.type)}</b>${c.status === "NEW" ? `<span class="pill PENDING">Ko'rib chiqilmoqda</span>` : `<span class="pill ok">Javob berilgan</span>`}</div><div class="small muted">${fmtDT(c.at)}</div><p style="margin:6px 0">${esc(c.text)}</p>${c.answer ? `<div class="note ok">Dispecher: ${esc(c.answer)}</div>` : ""}</li>`).join("")}</ul>` : `<div class="empty">Murojaat yo'q.</div>`}</div></div>`;
  }
  if (tab === "xabar") {
    return head + `<div class="card"><h3>Bildirishnomalar</h3>${notifList(u.id, 50)}</div>`;
  }
  if (tab === "profil") {
    const active = activeOrderOf(h.id);
    return head + `<div class="card" style="max-width:640px"><h3>Profil va xonadon</h3><form data-form="profile" novalidate>
      <div class="f2"><div class="field"><label for="p_n">Ism-familiya</label><input id="p_n" name="name" value="${esc(u.name)}"></div>
      <div class="field"><label for="p_p">Telefon</label><input id="p_p" name="phone" value="${esc(u.phone)}"></div></div>
      <div class="f3"><div class="field"><label for="p_st">Ko'cha</label><input id="p_st" name="street" value="${esc(h.street)}" ${active ? "disabled" : ""}></div>
      <div class="field"><label for="p_h">Uy</label><input id="p_h" name="house" value="${esc(h.house)}" ${active ? "disabled" : ""}></div>
      <div class="field"><label for="p_fs">Oila a'zolari</label><input id="p_fs" name="familySize" type="number" min="1" max="30" value="${h.familySize}"></div></div>
      <div class="field"><label for="p_c">Gaz ID-karta</label><input id="p_c" name="cardId" value="${esc(h.cardId)}"></div>
      ${active ? `<div class="note warn" style="margin-bottom:12px">Faol navbatingiz bor — manzilni o'zgartirish uchun avval navbatni bekor qiling.</div>` : ""}
      <button class="btn btn-flame" type="submit">Saqlash</button></form></div><div style="margin-top:16px">${passwordCard()}</div>`;
  }
  return "";
}
function passwordCard() {
  return `<div class="card" style="max-width:640px"><h3>Parolni o'zgartirish</h3><form data-form="password" novalidate>
    <div class="field"><label for="pw_c">Joriy parol</label><input id="pw_c" name="cur" type="password" autocomplete="current-password"></div>
    <div class="f2"><div class="field"><label for="pw_n">Yangi parol</label><input id="pw_n" name="nw" type="password" autocomplete="new-password" placeholder="kamida 6 belgi, harf va raqam"></div>
    <div class="field"><label for="pw_n2">Yangi parolni takrorlang</label><input id="pw_n2" name="nw2" type="password" autocomplete="new-password"></div></div>
    <button class="btn btn-ink" type="submit">Parolni yangilash</button></form></div>`;
}
function staffProfile(title) {
  const u = me();
  return `<div class="page-head"><div><h2>${esc(title)}</h2><div class="muted">${ROLE[u.role]} · ${esc(u.email)}</div></div></div>
    <div class="stack"><div class="card" style="max-width:640px"><h3>Ma'lumotlar</h3><ul class="list">
      <li class="row"><span class="grow muted">F.I.Sh.</span><b>${esc(u.name)}</b></li>
      <li class="row"><span class="grow muted">Telefon</span><b class="num">${esc(u.phone)}</b></li>
      <li class="row"><span class="grow muted">Ro'yxatdan o'tgan</span><b class="num">${fmtD(u.createdAt)}</b></li></ul></div>${passwordCard()}</div>`;
}
function receiptView(o) {
  const h = hhById(o.householdId); const m = mById(h.mahallaId); const r = o.routeId ? routeById(o.routeId) : null; const d = r ? drvById(r.driverId) : null;
  return `<div class="card receipt"><div class="row"><h3 class="grow" style="margin:0">SmartGaz · Kvitansiya</h3><span class="pill ok">Topshirildi</span></div>
    <div class="small muted">№ SG-${String(o.id).padStart(6, "0")} · ${fmtDT(o.deliveredAt)}</div>
    <dl><dt>Xonadon</dt><dd>${esc(hhName(h.id))}</dd><dt>Manzil</dt><dd>${esc(m.name)} MFY, ${esc(hhLabel(h))}</dd>
    <dt>Navbat raqami</dt><dd class="num">#${o.queue}</dd><dt>Navbatga turgan</dt><dd class="num">${fmtDT(o.requestedAt)}</dd>
    ${d ? `<dt>Haydovchi</dt><dd>${esc(d.name)}, ${esc(d.car)}</dd>` : ""}<dt>Og'irlik</dt><dd class="num">${o.kg} kg</dd>
    <dt>To'lov turi</dt><dd>${PAY[o.payment] || "—"}</dd></dl>
    <div class="total"><span>Jami</span><span class="num">${money(o.amount)}</span></div>
    <p class="small muted">Keyingi navbat ${fmtD(o.deliveredAt + S.settings.cooldownDays * DAY)} dan ochiladi.</p>
    <div class="row no-print"><button class="btn btn-flame" type="button" data-act="print">Chop etish</button><a class="btn btn-ok" ${portalAttr(fikrLink(o))}>Xizmatni baholash ↗</a><button class="btn btn-line" type="button" data-act="receipt-close">Orqaga</button></div></div>`;
}
function notifList(uid, n) {
  const ns = S.notifications.filter((x) => x.userId === uid).sort((a, b) => b.at - a.at).slice(0, n);
  return ns.length ? `<ul class="list">${ns.map((x) => `<li><div class="row"><span class="grow">${x.read ? "" : "<b>● </b>"}${esc(x.text)}</span></div><div class="small muted">${ago(x.at)}</div></li>`).join("")}</ul>` : `<div class="empty">Xabarlar yo'q.</div>`;
}

// =================================================================== haydovchi
function vDriver() {
  const u = me(); const d = drvById(u.driverId);
  const head = `<div class="page-head"><div><h2>${esc(d.name)}</h2><div class="muted">${esc(d.car)} · sig'imi ${d.capacity} ballon</div></div></div>`;
  // Bugungi, yo'ldagi va muddati o'tib ketgan (boshlanmagan) marshrutlar
  const routes = S.routes.filter((r) => r.driverId === d.id && (r.status === "IN_PROGRESS" || (r.status === "PLANNED" && r.date <= todayKey()) || (r.date === todayKey() && r.status === "COMPLETED"))).sort((a, b) => a.id - b.id);
  if (ui.tab === "marshrut") {
    if (!routes.length) return head + `<div class="card"><div class="empty">Bugun sizga marshrut biriktirilmagan.</div></div>`;
    return head + `<div class="stack">${routes.map((r) => {
      const os = S.orders.filter((o) => o.routeId === r.id).sort((a, b) => a.queue - b.queue);
      return `<div class="card"><div class="row" style="margin-bottom:10px"><h3 class="grow" style="margin:0">#${r.id} · ${esc(mById(r.mahallaId).name)} MFY</h3>${gpsLine(r)} ${pill(r.status, RLABEL)}</div>
        <div class="row small muted" style="margin-bottom:6px"><span class="grow">Topshirildi: <b class="num">${r.delivered} / ${r.allocated}</b></span></div>
        <div class="bar" style="margin-bottom:14px"><i style="width:${r.allocated ? Math.round((r.delivered / r.allocated) * 100) : 0}%"></i></div>
        ${r.status === "PLANNED" && r.date < todayKey() ? `<div class="note warn" style="margin:0 0 12px">Marshrut ${fmtD(new Date(r.date + "T12:00:00+05:00"))} kuniga rejalashtirilgan edi, lekin boshlanmagan.</div>` : ""}
        ${r.status === "IN_PROGRESS" && !os.some((o) => o.status === "ON_WAY") ? `<div class="note ok" style="margin:0 0 12px">Barcha xonadonlarga borildi. Marshrutni yakunlang.</div>` : ""}
        <div class="table-wrap"><table><thead><tr><th>№</th><th>Xonadon</th><th>Manzil</th><th>Holat</th><th>Amal</th></tr></thead><tbody>
        ${os.map((o) => { const h = hhById(o.householdId); const open = ui.deliverFor === o.id; return `<tr${open ? ' class="sel"' : ""}>
          <td class="num"><b>#${o.queue}</b></td><td>${esc(hhName(h.id))}<div class="small muted num">${esc(hhUsers(h.id)[0]?.phone || "")}</div></td>
          <td>${esc(hhLabel(h))}${h.cardId ? `<div class="small muted">ID: ${esc(h.cardId)}</div>` : ""}</td><td>${pill(o.status)}</td>
          <td>${o.status === "ON_WAY" ? (open ? deliverForm(o) : `<div class="row"><button class="btn btn-ok btn-sm" type="button" data-act="deliver-open" data-id="${o.id}">Topshirildi</button><button class="btn btn-warn btn-sm" type="button" data-act="nothome" data-id="${o.id}">Uyda yo'q</button></div>`) : o.status === "DELIVERED" ? `<span class="small muted">${fmtT(o.deliveredAt)}, ${o.kg} kg</span>` : "—"}</td></tr>`; }).join("")}
        </tbody></table></div>
        <div class="row" style="margin-top:14px">${r.status === "PLANNED" ? `<button class="btn btn-flame" type="button" data-act="route-start" data-id="${r.id}">Marshrutni boshlash</button>` : ""}${r.status === "IN_PROGRESS" ? `<button class="btn btn-ink" type="button" data-act="route-finish" data-id="${r.id}">Marshrutni yakunlash</button>` : ""}</div>
      </div>`; }).join("")}</div>`;
  }
  if (ui.tab === "xarita") {
    const r = routes.find((x) => x.status === "IN_PROGRESS") || routes[0];
    if (!r) return head + `<div class="card"><div class="empty">Faol marshrut yo'q.</div></div>`;
    return head + `<div class="card"><div class="row" style="margin-bottom:10px"><h3 class="grow" style="margin:0">${esc(mById(r.mahallaId).name)} MFY</h3>${gpsLine(r)}</div><div class="map" data-live-map="${r.mahallaId}">${mapSVG(r.mahallaId)}</div>${legend}</div>`;
  }
  if (ui.tab === "tarix") {
    const os = S.orders.filter((o) => o.status === "DELIVERED" && o.routeId && routeById(o.routeId)?.driverId === d.id).sort((a, b) => b.deliveredAt - a.deliveredAt);
    return head + `<div class="card"><h3>Topshirilgan ballonlar</h3>${os.length ? `<p class="muted small" style="margin-top:-4px">Jami: <b class="num">${os.length}</b> ta ballon, <b class="num">${os.reduce((s, o) => s + (o.kg || 0), 0).toFixed(1)}</b> kg, <b class="num">${money(os.reduce((s, o) => s + (o.amount || 0), 0))}</b></p><div class="table-wrap"><table><thead><tr><th>Vaqt</th><th>Xonadon</th><th>Og'irlik</th><th>To'lov</th><th>Summa</th></tr></thead><tbody>${os.map((o) => `<tr><td class="num">${fmtDT(o.deliveredAt)}</td><td>${esc(hhName(o.householdId))}<div class="small muted">${esc(hhLabel(hhById(o.householdId)))}</div></td><td class="num">${o.kg} kg</td><td>${PAY[o.payment]}</td><td class="num">${money(o.amount)}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">Hali yo'q.</div>`}</div>`;
  }
  if (ui.tab === "profil") return staffProfile(d.name);
  return "";
}
function deliverForm(o) {
  return `<form class="inline-form" data-form="deliver" data-id="${o.id}" novalidate>
    <div class="field"><label for="d_kg">Og'irlik, kg</label><input id="d_kg" name="kg" type="number" step="0.1" min="1" max="60" value="${S.settings.defaultKg}"></div>
    <div class="field"><label for="d_pay">To'lov</label><select id="d_pay" name="payment">${Object.entries(PAY).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></div>
    <button class="btn btn-ok btn-sm" type="submit">Tasdiqlash</button><button class="btn btn-line btn-sm" type="button" data-act="deliver-close">Bekor</button></form>`;
}

// =================================================================== dispecher
function kpiBlock() {
  const st = stats(); const sum = (k) => st.reduce((s, r) => s + r[k], 0);
  return `<div class="kpis">
    <div class="kpi" style="--c:var(--warn)">${ic("soat","kpi-ic")}<span>Kutayotgan navbat</span><b class="num">${sum("pending")}</b></div>
    <div class="kpi" style="--c:var(--steel)">${ic("marshrut","kpi-ic")}<span>Marshrutda / yo'lda</span><b class="num">${sum("routed")} / ${sum("onway")}</b></div>
    <div class="kpi" style="--c:var(--ok)">${ic("tekshir","kpi-ic")}<span>Bugun tarqatildi</span><b class="num">${sum("today")}</b></div>
    <div class="kpi" style="--c:var(--flame)">${ic("shubhali","kpi-ic")}<span>${S.settings.cooldownDays}+ kun kutganlar</span><b class="num">${sum("longWait")}</b></div>
    <div class="kpi" style="--c:var(--ink)">${ic("hisobot","kpi-ic")}<span>O'rtacha kutish (30 kun)</span><b class="num">${avgWaitDays().toFixed(1)} kun</b></div></div>`;
}
function mahallaTable() {
  return `<div class="table-wrap"><table><thead><tr><th>Mahalla</th><th>Xonadon</th><th>Navbatda</th><th>Marshrutda</th><th>Yo'lda</th><th>Bugun</th><th>Jami berilgan</th><th>Uzoq kutish</th></tr></thead><tbody class="num">${stats().map((r) => `<tr><td><b>${esc(r.m.name)}</b><div class="small muted">${esc(r.m.district)}</div></td><td>${r.households}</td><td>${r.pending}</td><td>${r.routed}</td><td>${r.onway}</td><td>${r.today}</td><td>${r.delivered}</td><td>${r.longWait ? `<span class="pill bad">${r.longWait}</span>` : "0"}</td></tr>`).join("")}</tbody></table></div>`;
}
function vDispatcher() {
  const tab = ui.tab;
  const head = (t, sub = "") => `<div class="page-head"><div><h2>${t}</h2>${sub ? `<div class="muted">${sub}</div>` : ""}</div></div>`;
  if (tab === "panel") {
    const live = S.routes.filter((r) => r.status === "IN_PROGRESS");
    const newC = S.complaints.filter((c) => c.status === "NEW").length;
    return head("Dispecher paneli", "Oltiariq tumani") + kpiBlock() + `<div class="grid-main">
      <div class="card"><h3>Mahallalar bo'yicha</h3>${mahallaTable()}</div>
      <div class="stack">
        <div class="card"><h3>Yo'ldagi mashinalar</h3>${live.length ? `<ul class="list">${live.map((r) => `<li><div class="row"><b class="grow">${esc(drvById(r.driverId).car)} · ${esc(mById(r.mahallaId).name)}</b><span class="num small">${r.delivered}/${r.allocated}</span></div><div class="small muted">${esc(drvById(r.driverId).name)} · ${gpsLine(r)}</div></li>`).join("")}</ul>` : `<div class="empty">Hozir yo'lda mashina yo'q.</div>`}</div>
        <div class="card"><h3>Diqqat talab qiladi</h3><ul class="list">
          <li class="row"><span class="grow">Javobsiz murojaatlar</span><button class="btn btn-line btn-sm" type="button" data-act="tab" data-tab="murojaat">${newC} ta</button></li>
          <li class="row"><span class="grow">Shubhali holatlar</span><button class="btn btn-line btn-sm" type="button" data-act="tab" data-tab="shubhali">${new Set(suspicious().map((x) => x.hid)).size} ta xonadon</button></li>
          <li class="row"><span class="grow">Muddati o'tgan, boshlanmagan marshrutlar</span>${overdueRoutes().length ? `<button class="btn btn-bad btn-sm" type="button" data-act="tab" data-tab="marshrut">${overdueRoutes().length} ta</button>` : `<span class="pill muted">0</span>`}</li>
          <li class="row"><span class="grow">MFY tasdig'ini kutayotgan xonadonlar</span><span class="pill muted">${S.households.filter((h) => !h.verified).length} ta</span></li></ul></div>
      </div></div>`;
  }
  if (tab === "navbat") {
    let os = S.orders.slice();
    if (ui.mfilter !== "all") os = os.filter((o) => orderMahalla(o) === +ui.mfilter);
    if (ui.sfilter === "active") os = os.filter((o) => ACTIVE.includes(o.status)); else if (ui.sfilter !== "all") os = os.filter((o) => o.status === ui.sfilter);
    const q = norm(ui.q || "").replace(/^#/, "");
    if (q) os = os.filter((o) => { const h = hhById(o.householdId); return String(o.queue) === q || norm(hhName(h.id) + " " + hhLabel(h) + " " + hhUsers(h.id).map((x) => x.phone).join(" ")).includes(q); });
    os.sort((a, b) => (orderMahalla(a) - orderMahalla(b)) || a.queue - b.queue);
    return head("Navbat", "FIFO tartibida, mahalla bo'yicha") + `<div class="card">
      <div class="row" style="margin-bottom:12px">
        <div class="field" style="margin:0"><label for="f_m">Mahalla</label><select id="f_m" data-filter="mfilter"><option value="all">Barchasi</option>${S.mahallas.map((m) => `<option value="${m.id}" ${+ui.mfilter === m.id ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></div>
        <div class="field" style="margin:0"><label for="f_s">Holat</label><select id="f_s" data-filter="sfilter">${[["active", "Faollar"], ["all", "Barchasi"], ...Object.entries(LABEL)].map(([k, v]) => `<option value="${k}" ${ui.sfilter === k ? "selected" : ""}>${v}</option>`).join("")}</select></div>
        <div class="field" style="margin:0"><label for="f_q">Qidiruv</label><input id="f_q" class="search" type="search" data-search="q" value="${esc(ui.q || "")}" placeholder="Ism, manzil, telefon yoki №"></div>
        <span class="grow"></span><span class="small muted">${os.length} ta</span><button class="btn btn-line btn-sm" type="button" data-act="csv-download">CSV yuklab olish</button><button class="btn btn-line btn-sm" type="button" data-act="copy-csv">Nusxalash</button></div>
      ${os.length ? `<div class="table-wrap"><table><thead><tr><th>Mahalla / №</th><th>Xonadon</th><th>Navbatga turgan</th><th>Kutish</th><th>Holat</th><th>Amal</th></tr></thead><tbody>${os.map((o) => {
        const h = hhById(o.householdId); const days = Math.floor(((o.deliveredAt || Date.now()) - o.requestedAt) / DAY); const open = ui.statusFor === o.id;
        return `<tr${open ? ' class="sel"' : ""}><td><b>${esc(mById(h.mahallaId).name)}</b> <span class="num">#${o.queue}</span></td><td>${esc(hhName(h.id))}<div class="small muted">${esc(hhLabel(h))}</div>${h.needy ? `<span class="pill APPROVED">Ehtiyojmand</span> ` : ""}${o.notHome ? `<span class="pill muted">Uyda yo'q: ${o.notHome}</span>` : ""}</td>
        <td class="num">${fmtDT(o.requestedAt)}</td><td class="num">${ACTIVE.includes(o.status) && days >= S.settings.cooldownDays ? `<span class="pill bad">${days} kun</span>` : `${days} kun`}</td><td>${pill(o.status)}</td>
        <td>${ACTIVE.includes(o.status) ? (open ? `<form class="inline-form" data-form="status" data-id="${o.id}" novalidate><div class="field"><label for="st_v">Yangi holat</label><select id="st_v" name="status"><option value="CANCELLED">Bekor qilish</option>${o.status !== "PENDING" ? `<option value="PENDING">Navbatga qaytarish</option>` : ""}</select></div><div class="field"><label for="st_r">Sabab</label><input id="st_r" name="reason" placeholder="majburiy"></div><button class="btn btn-ink btn-sm" type="submit">Saqlash</button><button class="btn btn-line btn-sm" type="button" data-act="status-close">Yopish</button></form>` : `<button class="btn btn-line btn-sm" type="button" data-act="status-open" data-id="${o.id}">O'zgartirish</button>`) : "—"}</td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty">Tanlangan filtr bo'yicha buyurtma yo'q.</div>`}</div>`;
  }
  if (tab === "marshrut") {
    const rs = S.routes.slice().sort((a, b) => b.id - a.id);
    return head("Marshrutlar", "Yaratilganda navbatdagi xonadonlar FIFO bo'yicha avtomatik band qilinadi") + `<div class="grid-main">
      <div class="card"><h3>Barcha marshrutlar</h3>${rs.length ? `<ul class="list">${rs.map((r) => { const d = drvById(r.driverId); const open = ui.openRoute === r.id;
        return `<li><div class="row"><b class="grow">#${r.id} · ${esc(mById(r.mahallaId).name)} · ${fmtD(new Date(r.date + "T12:00:00+05:00"))}</b>${pill(r.status, RLABEL)}</div>
          <div class="small muted">${esc(d.name)}, ${esc(d.car)} · ${r.delivered}/${r.allocated} topshirildi</div><div class="bar" style="margin:8px 0"><i style="width:${r.allocated ? Math.round((r.delivered / r.allocated) * 100) : 0}%"></i></div>
          ${r.status === "PLANNED" && r.date < todayKey() ? `<div class="note bad" style="margin:0 0 8px">Muddati o'tgan: marshrut boshlanmagan. Bekor qilib, xonadonlarni navbatga qaytaring.</div>` : ""}
          <div class="row"><button class="btn btn-line btn-sm" type="button" data-act="route-toggle" data-id="${r.id}">${open ? "Yopish" : "Xonadonlar"}</button>
          ${r.status === "PLANNED" ? (ui.cancelRoute === r.id ? `<form class="inline-form" data-form="route-cancel" data-id="${r.id}" novalidate style="width:100%"><div class="field grow"><label for="rc_${r.id}">Bekor qilish sababi</label><input id="rc_${r.id}" name="reason" style="width:100%" placeholder="majburiy"></div><button class="btn btn-bad btn-sm" type="submit">Bekor qilish</button><button class="btn btn-line btn-sm" type="button" data-act="route-cancel-close">Yopish</button></form>` : `<button class="btn btn-bad btn-sm" type="button" data-act="route-cancel-open" data-id="${r.id}">Marshrutni bekor qilish</button>`) : ""}</div>
          ${open ? `<ul class="list small">${S.orders.filter((o) => o.routeId === r.id).sort((a, b) => a.queue - b.queue).map((o) => `<li class="row"><span class="num">#${o.queue}</span><span class="grow">${esc(hhName(o.householdId))}, ${esc(hhLabel(hhById(o.householdId)))}</span>${pill(o.status)}</li>`).join("") || `<li class="muted">Xonadonlar navbatga qaytarilgan</li>`}</ul>` : ""}</li>`; }).join("")}</ul>` : `<div class="empty">Marshrut yo'q.</div>`}</div>
      <div class="card"><h3>Yangi marshrut</h3><form data-form="route" novalidate>
        <div class="field"><label for="r_d">Haydovchi</label><select id="r_d" name="driverId">${S.drivers.filter((d) => d.active).map((d) => `<option value="${d.id}">${esc(d.name)} — ${esc(d.car)} (${d.capacity})</option>`).join("")}</select></div>
        <div class="field"><label for="r_m">Mahalla</label><select id="r_m" name="mahallaId">${stats().map((s) => `<option value="${s.m.id}">${esc(s.m.name)} — navbatda ${s.pending}</option>`).join("")}</select></div>
        <div class="f2"><div class="field"><label for="r_c">Ballonlar soni</label><input id="r_c" name="count" type="number" min="1" value="5"></div>
        <div class="field"><label for="r_dt">Sana</label><input id="r_dt" name="date" type="date" value="${todayKey()}" min="${todayKey()}" max="${tzKey(Date.now() + MAX_ROUTE_AHEAD_DAYS * DAY)}"></div></div>
        <p class="small muted" style="margin:0 0 12px">Navbatdagi xonadonlar soni kiritilgan sondan kam bo'lsa, marshrutga faqat mavjud xonadonlar kiritiladi.</p>
        <button class="btn btn-flame" type="submit">Marshrut yaratish</button></form></div></div>`;
  }
  if (tab === "xarita") {
    const mid = ui.mapM || S.mahallas[0].id;
    return head("Xarita", "Mashinalar har " + S.settings.gpsInterval + " soniyada joylashuv yuboradi") + `<div class="card">
      <div class="tabs" style="padding-top:0">${S.mahallas.map((m) => `<button type="button" class="${m.id === mid ? "on" : ""}" data-act="map-m" data-id="${m.id}">${esc(m.name)}${S.routes.some((r) => r.mahallaId === m.id && r.status === "IN_PROGRESS") ? `<span class="cnt">mashina</span>` : ""}</button>`).join("")}</div>
      <div class="map" data-live-map="${mid}">${mapSVG(mid)}</div>${legend}</div>`;
  }
  if (tab === "murojaat") {
    const cs = S.complaints.slice().sort((a, b) => (a.status === "NEW" ? -1 : 1) - (b.status === "NEW" ? -1 : 1) || b.at - a.at);
    return head("Murojaatlar") + `<div class="note info" style="margin:0 0 16px">Ommaviy fikr va baholar <b>SmartGaz Fikr portali</b>da (PHP + MySQL) yig'iladi. <a ${portalAttr(portalSahifa("admin"))}><b>Portal administrator paneliga o'tish ↗</b></a></div><div class="card">${cs.length ? `<ul class="list">${cs.map((c) => { const u = userById(c.userId); const h = hhById(u.householdId);
      return `<li><div class="row"><b class="grow">${esc(c.type)} · ${esc(u.name)}</b>${c.status === "NEW" ? `<span class="pill PENDING">Yangi</span>` : `<span class="pill ok">Javob berilgan</span>`}</div>
        <div class="small muted">${esc(mById(h.mahallaId).name)}, ${esc(hhLabel(h))} · ${fmtDT(c.at)}</div><p style="margin:6px 0">${esc(c.text)}</p>
        ${c.answer ? `<div class="note ok">Javob: ${esc(c.answer)}</div>` : `<form class="inline-form" data-form="answer" data-id="${c.id}" novalidate style="display:grid;grid-template-columns:1fr auto"><div class="field"><label for="a_${c.id}">Javob</label><input id="a_${c.id}" name="answer" style="width:100%" placeholder="Fuqaroga javob"></div><button class="btn btn-ink btn-sm" type="submit">Yuborish</button></form>`}</li>`; }).join("")}</ul>` : `<div class="empty">Murojaat yo'q.</div>`}</div>`;
  }
  if (tab === "shubhali") {
    const sus = suspicious(); const byH = {}; sus.forEach((x) => (byH[x.hid] ||= []).push(x.why));
    const blocked = S.households.filter((h) => h.blocked && !byH[h.id]);
    const rows = [...Object.keys(byH).map(Number), ...blocked.map((h) => h.id)];
    return head("Shubhali holatlar", "Antifrod qoidalari asosida avtomatik aniqlangan") + `<div class="card">${rows.length ? `<div class="table-wrap"><table><thead><tr><th>Xonadon</th><th>Sabab</th><th>Holat</th><th>Amal</th></tr></thead><tbody>${rows.map((hid) => { const h = hhById(hid);
      return `<tr><td>${esc(hhName(hid))}<div class="small muted">${esc(mById(h.mahallaId).name)}, ${esc(hhLabel(h))}</div></td><td>${(byH[hid] || ["Qo'lda bloklangan"]).map(esc).join("<br>")}</td><td>${h.blocked ? `<span class="pill bad">Bloklangan</span>` : `<span class="pill muted">Faol</span>`}</td>
      <td><button class="btn ${h.blocked ? "btn-line" : "btn-bad"} btn-sm" type="button" data-act="block" data-id="${hid}">${h.blocked ? "Blokdan chiqarish" : "Bloklash"}</button></td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty">Shubhali holat aniqlanmadi.</div>`}</div>`;
  }
  if (tab === "hisobot") return head("Hisobot") + reportBlock();
  if (tab === "profil") return staffProfile(me().name);
  return "";
}
function reportBlock() {
  const days = [...Array(7)].map((_, i) => tzKey(Date.now() - (6 - i) * DAY));
  const vals = days.map((k) => S.orders.filter((o) => o.status === "DELIVERED" && tzKey(o.deliveredAt) === k).length);
  const max = Math.max(4, ...vals); const W = 560, Hh = 200, bw = 52;
  let svg = `<svg viewBox="0 0 ${W} ${Hh + 40}" style="width:100%;height:auto" role="img" aria-label="So'nggi 7 kunda tarqatilgan ballonlar">`;
  [0, 0.5, 1].forEach((f) => { const y = 10 + Hh - f * Hh; svg += `<line x1="30" x2="${W}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="24" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${Math.round(max * f)}</text>`; });
  vals.forEach((v, i) => { const x = 50 + i * 74; const h = (v / max) * Hh; const last = i === 6;
    svg += `<rect x="${x}" y="${10 + Hh - h}" width="${bw}" height="${Math.max(h, 2)}" rx="6" fill="${last ? "var(--flame)" : "var(--steel)"}" opacity="${last ? 1 : 0.75}"/><text x="${x + bw / 2}" y="${Hh + 6 - h}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--ink)">${v}</text><text x="${x + bw / 2}" y="${Hh + 30}" text-anchor="middle" font-size="11" fill="var(--muted)">${days[i].slice(8, 10)}.${days[i].slice(5, 7)}</text>`; });
  svg += "</svg>";
  const delivered30 = S.orders.filter((o) => o.status === "DELIVERED" && o.deliveredAt > Date.now() - 30 * DAY);
  const kg = delivered30.reduce((s, o) => s + (o.kg || 0), 0), sum = delivered30.reduce((s, o) => s + (o.amount || 0), 0);
  return kpiBlock() + `<div class="grid-main"><div class="card"><h3>So'nggi 7 kunda tarqatilgan ballonlar</h3>${svg}</div>
    <div class="card"><h3>30 kunlik yakun</h3><ul class="list"><li class="row"><span class="grow">Topshirilgan ballonlar</span><b class="num">${delivered30.length}</b></li><li class="row"><span class="grow">Jami gaz</span><b class="num">${kg} kg</b></li><li class="row"><span class="grow">Jami summa</span><b class="num">${money(sum)}</b></li><li class="row"><span class="grow">Ehtiyojmand oilalarga</span><b class="num">${delivered30.filter((o) => hhById(o.householdId).needy).length}</b></li></ul>
    <div class="row" style="margin-top:12px"><button class="btn btn-line btn-sm" type="button" data-act="csv-download">CSV yuklab olish (Excel)</button><button class="btn btn-line btn-sm" type="button" data-act="copy-csv">Nusxalash</button></div></div></div>
    <div class="card" style="margin-top:16px"><h3>Mahallalar bo'yicha</h3>${mahallaTable()}</div>`;
}

// =================================================================== MFY
function vMfy() {
  const u = me(); const m = mById(u.mahallaId);
  const hs = S.households.filter((h) => h.mahallaId === m.id).sort((a, b) => a.street.localeCompare(b.street) || (+a.house - +b.house));
  const head = `<div class="page-head"><div><h2>${esc(m.name)} MFY</h2><div class="muted">${hs.length} xonadon · ${hs.filter((h) => !h.verified).length} tasi tasdiq kutmoqda</div></div></div>`;
  if (ui.tab === "xonadon") return head + `<div class="card"><div class="table-wrap"><table><thead><tr><th>Xonadon</th><th>Oila</th><th>Holat</th><th>Bir necha oila</th><th>Ehtiyojmand</th></tr></thead><tbody>${hs.map((h) => `<tr>
    <td><b>${esc(hhLabel(h))}</b><div class="small muted">${esc(hhUsers(h.id).map((x) => x.name).join(", ") || "—")}</div></td><td class="num">${h.familySize} kishi</td>
    <td>${h.verified ? `<span class="pill ok">Tasdiqlangan</span>` : `<button class="btn btn-ok btn-sm" type="button" data-act="verify" data-id="${h.id}">Tasdiqlash</button>`}</td>
    <td>${h.multiFamily ? `<span class="pill APPROVED">Ha, dalolatnoma ${esc(h.actNo)}</span> <button class="btn btn-line btn-sm" type="button" data-act="multi-off" data-id="${h.id}">Bekor</button>` : `<form class="row" data-form="multi" data-id="${h.id}" novalidate><input aria-label="Dalolatnoma raqami" name="act" placeholder="Dalolatnoma №" style="width:130px;padding:7px 9px;border-radius:9px;border:1.5px solid var(--line);background:var(--paper)"><button class="btn btn-line btn-sm" type="submit">Belgilash</button></form>`}</td>
    <td><button class="btn ${h.needy ? "btn-warn" : "btn-line"} btn-sm" type="button" data-act="needy" data-id="${h.id}">${h.needy ? "Ha" : "Yo'q"}</button></td></tr>`).join("")}</tbody></table></div>
    <p class="small muted" style="margin:12px 0 0">Bir kadastr raqamli uyda alohida oshxona va gaz plitasi bo'lgan oilalar mahalla va gaz ta'minoti xodimlari tuzgan o'rganish dalolatnomasi asosida alohida xonadon sifatida belgilanadi.</p></div>`;
  if (ui.tab === "navbat") {
    const os = activeInMahalla(m.id).sort((a, b) => a.queue - b.queue);
    return head + `<div class="card"><div class="table-wrap"><table><thead><tr><th>№</th><th>Xonadon</th><th>Navbatga turgan</th><th>Holat</th></tr></thead><tbody>${os.map((o) => `<tr><td class="num"><b>#${o.queue}</b></td><td>${esc(hhName(o.householdId))}<div class="small muted">${esc(hhLabel(hhById(o.householdId)))}</div></td><td class="num">${fmtDT(o.requestedAt)}</td><td>${pill(o.status)}</td></tr>`).join("") || `<tr><td colspan="4" class="empty">Navbat bo'sh</td></tr>`}</tbody></table></div></div>`;
  }
  if (ui.tab === "profil") return staffProfile(u.name);
  return "";
}

// =================================================================== admin
function vAdmin() {
  const head = (t, sub = "") => `<div class="page-head"><div><h2>${t}</h2>${sub ? `<div class="muted">${sub}</div>` : ""}</div></div>`;
  const s = S.settings;
  if (ui.tab === "sozlama") return head("Sozlamalar", "Biznes-qoidalar parametrlari") + `<div class="card" style="max-width:640px"><form data-form="settings" novalidate>
    <div class="f2"><div class="field"><label for="st_cd">Takroriy navbat cheklovi (kun)</label><input id="st_cd" name="cooldownDays" type="number" min="1" max="90" value="${s.cooldownDays}"></div>
    <div class="field"><label for="st_dp">Mahallaga kunlik reja (ballon)</label><input id="st_dp" name="dailyPlan" type="number" min="1" max="500" value="${s.dailyPlan}"></div>
    <div class="field"><label for="st_pr">1 kg narxi (so'm)</label><input id="st_pr" name="pricePerKg" type="number" min="0" value="${s.pricePerKg}"></div>
    <div class="field"><label for="st_kg">Ballon og'irligi (sukut, kg)</label><input id="st_kg" name="defaultKg" type="number" step="0.1" min="1" max="60" value="${s.defaultKg}"></div>
    <div class="field"><label for="st_gps">GPS yuborish oralig'i (soniya)</label><input id="st_gps" name="gpsInterval" type="number" min="5" max="300" value="${s.gpsInterval}"></div></div>
    <div class="field"><label for="st_fu">Fikr portali manzili (PHP + MySQL)</label><input id="st_fu" name="fikrUrl" type="url" value="${esc(fikrUrl())}" placeholder="http://localhost/smartgaz-fikr/"></div>
    <button class="btn btn-flame" type="submit">Saqlash</button></form>
    <div class="note info">O'zgarishlar audit jurnaliga yoziladi va darhol barcha rollar uchun amal qiladi.</div>
    <hr style="border:0;border-top:1px solid var(--line);margin:18px 0"><h3>Zaxira nusxa</h3>
    <p class="small muted" style="margin-top:-6px">Barcha ma'lumotlarni JSON fayl ko'rinishida saqlab qo'yish va keyin tiklash mumkin.</p>
    <div class="row"><button class="btn btn-line" type="button" data-act="backup">Zaxira nusxani yuklab olish</button>
    <label class="btn btn-line" for="restore_f">Zaxiradan tiklash</label><input id="restore_f" type="file" accept=".json,application/json" data-restore hidden></div>
    <hr style="border:0;border-top:1px solid var(--line);margin:18px 0"><button class="btn btn-bad" type="button" data-act="reset">Sinov ma'lumotlarini qaytadan yaratish</button></div>`;
  if (ui.tab === "foydalanuvchi") return head("Foydalanuvchilar", `${S.users.length} ta`) + `<div class="grid-main"><div class="card"><div class="table-wrap"><table><thead><tr><th>F.I.Sh.</th><th>Rol</th><th>Email</th><th>Telefon</th><th>Bog'liqlik</th><th></th></tr></thead><tbody>${S.users.map((u) => `<tr><td>${esc(u.name)}</td><td><span class="role-badge">${ROLE[u.role]}</span></td><td>${esc(u.email)}</td><td class="num">${esc(u.phone)}</td><td class="small">${u.householdId ? `${esc(mById(hhById(u.householdId).mahallaId).name)}, ${esc(hhLabel(hhById(u.householdId)))}` : u.driverId ? esc(drvById(u.driverId).car) : u.mahallaId ? esc(mById(u.mahallaId).name) + " MFY" : "—"}</td><td>${u.id !== me().id ? `<button class="btn btn-line btn-sm" type="button" data-act="pw-reset" data-id="${u.id}">Parolni tiklash</button>` : `<span class="small muted">siz</span>`}</td></tr>`).join("")}</tbody></table></div></div>
    <div class="card"><h3>Yangi xodim</h3><form data-form="staff" novalidate>
      <div class="field"><label for="sf_n">F.I.Sh.</label><input id="sf_n" name="name"></div>
      <div class="field"><label for="sf_p">Telefon</label><input id="sf_p" name="phone" placeholder="+998 90 000 00 00"></div>
      <div class="field"><label for="sf_e">Email (login)</label><input id="sf_e" name="email" type="email"></div>
      <div class="f2"><div class="field"><label for="sf_r">Rol</label><select id="sf_r" name="role"><option value="dispatcher">Dispecher</option><option value="mfy">MFY vakili</option><option value="admin">Administrator</option></select></div>
      <div class="field"><label for="sf_m">Mahalla (MFY uchun)</label><select id="sf_m" name="mahallaId">${S.mahallas.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join("")}</select></div></div>
      <button class="btn btn-flame" type="submit">Qo'shish</button></form><p class="small muted">Boshlang'ich parol: demo123. Xodim birinchi kirishda «Profil» bo'limida uni o'zgartiradi.</p></div></div>`;
  if (ui.tab === "haydovchi") return head("Haydovchilar") + `<div class="grid-main"><div class="card"><div class="table-wrap"><table><thead><tr><th>Haydovchi</th><th>Avtomobil</th><th>Sig'im</th><th>Holat</th></tr></thead><tbody>${S.drivers.map((d) => `<tr><td>${esc(d.name)}<div class="small muted num">${esc(d.phone)}</div></td><td>${esc(d.car)}</td><td class="num">${d.capacity}</td><td><button class="btn ${d.active ? "btn-line" : "btn-ok"} btn-sm" type="button" data-act="driver-toggle" data-id="${d.id}">${d.active ? "Faol — o'chirish" : "Faollashtirish"}</button></td></tr>`).join("")}</tbody></table></div></div>
    <div class="card"><h3>Yangi haydovchi</h3><form data-form="driver" novalidate><div class="field"><label for="dr_n">F.I.Sh.</label><input id="dr_n" name="name"></div><div class="field"><label for="dr_p">Telefon</label><input id="dr_p" name="phone"></div>
    <div class="f2"><div class="field"><label for="dr_c">Avtomobil raqami</label><input id="dr_c" name="car" placeholder="40C789EF"></div><div class="field"><label for="dr_cap">Sig'im</label><input id="dr_cap" name="capacity" type="number" min="1" max="200" value="50"></div></div>
    <button class="btn btn-flame" type="submit">Qo'shish</button></form><p class="small muted">Haydovchi uchun kirish: email avtomatik yaratiladi, parol demo123.</p></div></div>`;
  if (ui.tab === "mahalla") return head("Mahallalar spravochnigi") + `<div class="grid-main"><div class="card"><div class="table-wrap"><table><thead><tr><th>Mahalla</th><th>Tuman</th><th>Viloyat</th><th>Xonadon</th></tr></thead><tbody>${S.mahallas.map((m) => `<tr><td><b>${esc(m.name)}</b></td><td>${esc(m.district)}</td><td>${esc(m.region)}</td><td class="num">${S.households.filter((h) => h.mahallaId === m.id).length}</td></tr>`).join("")}</tbody></table></div></div>
    <div class="card"><h3>Yangi mahalla</h3><form data-form="mahalla" novalidate><div class="field"><label for="mh_r">Viloyat</label><select id="mh_r" name="region">${REGIONS.map((r) => `<option ${r === "Farg'ona viloyati" ? "selected" : ""}>${esc(r)}</option>`).join("")}</select></div>
    <div class="field"><label for="mh_d">Tuman</label><input id="mh_d" name="district" value="Oltiariq tumani"></div><div class="field"><label for="mh_n">Mahalla nomi</label><input id="mh_n" name="name"></div><button class="btn btn-flame" type="submit">Qo'shish</button></form></div></div>`;
  if (ui.tab === "audit") return head("Audit jurnali", "Muhim amallar kim tomonidan, qachon va nima sababdan bajarilgani") + `<div class="card"><div class="table-wrap"><table><thead><tr><th>Vaqt</th><th>Kim</th><th>Amal</th><th>Tafsilot</th><th>Sabab</th></tr></thead><tbody>${S.audit.slice().sort((a, b) => b.at - a.at).map((a) => `<tr><td class="num small">${fmtDT(a.at)}</td><td>${esc(a.actor)}</td><td><b>${esc(a.action)}</b></td><td class="small">${esc(a.detail)}</td><td class="small">${esc(a.reason || "—")}</td></tr>`).join("")}</tbody></table></div></div>`;
  if (ui.tab === "hisobot") return head("Hisobot") + reportBlock();
  if (ui.tab === "profil") return staffProfile(me().name);
  return "";
}

// =================================================================== render
function render() {
  const u = me();
  if (ui.view === "ilova" && !u) ui.view = "kirish";
  topbar();
  let html;
  if (ui.view === "ilova") {
    const tabs = TABS[u.role]; if (!tabs.some(([k]) => k === ui.tab)) ui.tab = tabs[0][0];
    const unread = S.notifications.filter((n) => n.userId === u.id && !n.read).length;
    const newC = S.complaints.filter((c) => c.status === "NEW").length;
    const body = { citizen: vCitizen, driver: vDriver, dispatcher: vDispatcher, mfy: vMfy, admin: vAdmin }[u.role]();
    html = `<div class="appnav"><div class="wrap appnav-in">
      <nav class="tabs" aria-label="Bo'limlar">${tabs.map(([k, t]) => `<button type="button" class="${k === ui.tab ? "on" : ""}" data-act="tab" data-tab="${k}">${ic(k)}<span class="tab-t">${t}</span>${k === "xabar" && unread ? `<span class="cnt">${unread}</span>` : ""}${k === "murojaat" && u.role === "dispatcher" && newC ? `<span class="cnt">${newC}</span>` : ""}</button>`).join("")}</nav>
      <span class="appnav-rol">${ROLE[u.role]} kabineti</span>
    </div></div><main class="wrap app"><section class="app-body">${body}</section></main>`;
  } else if (ui.view === "kirish") html = viewLogin();
  else html = viewHome();
  $("root").innerHTML = html;
}
function setView(v) { ui.view = v; try { history.replaceState(null, "", "#" + v); } catch { /* sandbox */ } render(); window.scrollTo(0, 0); }
