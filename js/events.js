// SmartGaz — events.js: Hodisalar (click, submit, input) va ilovani ishga tushirish.
// Fayllar index.html'da tartib bilan ulanadi: config.js → data.js → logic.js → views.js → events.js.
// Ular bitta umumiy global doirada ishlaydi (oddiy <script> fayllar, modul emas).
"use strict";

// =================================================================== hodisalar
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]"); if (!el) return;
  const a = el.dataset.act; const id = el.dataset.id ? +el.dataset.id : null;
  switch (a) {
    case "home": setView("bosh"); break;
    case "login-view": setView("kirish"); break;
    case "open-app": ui.tab = null; setView("ilova"); break;
    case "auth-tab": ui.authTab = el.dataset.tab; render(); break;
    case "quick": { const u = S.users.find((x) => x.email === el.dataset.email); if (!u) { toast("Sinov akkaunti topilmadi. Administrator ma'lumotlarni qayta yaratishi mumkin.", "error"); break; } setSession(u.id); ui.tab = null; ui.receipt = null; ui.deliverFor = ui.statusFor = null; toast(`${ROLE[u.role]} sifatida kirdingiz: ${u.name}`, "success"); setView("ilova"); break; }
    case "logout": setSession(null); ui.receipt = null; $("toast").className = "toast"; setView("bosh"); break;
    case "tab": ui.tab = el.dataset.tab; if (ui.tab === "xabar" && me()) { S.notifications.forEach((n) => { if (n.userId === me().id) n.read = true; }); save(); } ui.deliverFor = ui.statusFor = null; ui.confirmCancel = false; if (ui.view !== "ilova") setView("ilova"); else { render(); } break;
    case "order": act(createOrder, (o) => `Navbatga qo'shildingiz. Navbat raqamingiz: #${o.queue}`); break;
    case "cancel-ask": ui.confirmCancel = true; render(); break;
    case "cancel-no": ui.confirmCancel = false; render(); break;
    case "cancel-yes": ui.confirmCancel = false; act(cancelOwnOrder, "Navbat bekor qilindi"); break;
    case "route-start": act(() => startRoute(id), "Marshrut boshlandi. Xonadonlarga xabar yuborildi, GPS yoqildi."); break;
    case "route-finish": act(() => finishRoute(id), (n) => n ? `Marshrut yakunlandi. ${n} ta xonadon navbatga qaytdi.` : "Marshrut yakunlandi."); break;
    case "deliver-open": ui.deliverFor = id; render(); break;
    case "deliver-close": ui.deliverFor = null; render(); break;
    case "nothome": act(() => notHome(id), "Xonadon navbatdagi o'rnini saqlagan holda qaytarildi"); break;
    case "status-open": ui.statusFor = id; render(); break;
    case "status-close": ui.statusFor = null; render(); break;
    case "route-toggle": ui.openRoute = ui.openRoute === id ? null : id; render(); break;
    case "map-m": ui.mapM = id; render(); break;
    case "block": act(() => { const h = hhById(id); h.blocked = !h.blocked; audit(h.blocked ? "Xonadon bloklandi" : "Blokdan chiqarildi", `${hhName(id)}, ${hhLabel(h)}`, "Antifrod tekshiruvi"); save(); return h.blocked; }, (b) => b ? "Xonadon bloklandi" : "Xonadon blokdan chiqarildi"); break;
    case "verify": act(() => { const h = hhById(id); h.verified = true; audit("Xonadon tasdiqlandi", `${hhName(id)}, ${hhLabel(h)}`); notifyHousehold(id, "Xonadoningiz MFY tomonidan tasdiqlandi."); save(); }, "Xonadon tasdiqlandi"); break;
    case "multi-off": act(() => { const h = hhById(id); h.multiFamily = false; h.actNo = ""; audit("Bir necha oila belgisi olindi", hhLabel(h)); save(); }, "Belgi olib tashlandi"); break;
    case "needy": act(() => { const h = hhById(id); h.needy = !h.needy; audit(h.needy ? "Ehtiyojmand deb belgilandi" : "Ehtiyojmand belgisi olindi", `${hhName(id)}, ${hhLabel(h)}`); save(); }); break;
    case "driver-toggle": act(() => { const d = drvById(id); d.active = !d.active; audit(d.active ? "Haydovchi faollashtirildi" : "Haydovchi o'chirildi", `${d.name}, ${d.car}`); save(); }); break;
    case "reset": S = seed(); save(); setSession(null); ui.tab = null; toast("Sinov ma'lumotlari qaytadan yaratildi", "success"); setView("bosh"); break;
    case "sample-signup": { const f = document.querySelector('[data-form="signup"]'); const v = { name: "Abdullayeva Mohira", phone: "90 555 12 34", email: "mohira" + (S.seq % 97) + "@mail.uz", password: "demo123", street: "Bog'bon", house: "31", familySize: "5", cardId: "" }; for (const [k, val] of Object.entries(v)) f.elements[k].value = val; break; }
    case "theme": { const t = currentTheme() === "dark" ? "light" : "dark"; applyTheme(t); try { localStorage.setItem(THEME_KEY, t); } catch { /* xotira yo'q */ } render(); break; }
    case "receipt": ui.receipt = id; render(); window.scrollTo(0, 0); break;
    case "receipt-close": ui.receipt = null; render(); break;
    case "print": window.print(); break;
    case "portal-info": e.preventDefault(); toast(`Fikr portali (PHP + MySQL) hozircha XAMPP orqali shu manzilda ishlaydi: ${fikrUrl()}. Uni ochish uchun portal o'rnatilgan kompyuterda SmartGaz'ni ham localhost orqali oching yoki portalni hostingga joylab, manzilini Sozlamalarda kiriting.`); break;
    case "route-cancel-open": ui.cancelRoute = id; render(); break;
    case "route-cancel-close": ui.cancelRoute = null; render(); break;
    case "pw-reset": act(() => resetPassword(id), (r) => `${r.u.name} uchun yangi parol: ${r.pw}`); break;
    case "csv-download": downloadFile(`smartgaz_buyurtmalar_${todayKey()}.csv`, ordersCSV(), "text/csv"); toast("CSV fayl yuklab olindi — Excel'da oching", "success"); break;
    case "backup": downloadFile(`smartgaz_zaxira_${todayKey()}.json`, JSON.stringify(S, null, 1), "application/json"); audit("Zaxira nusxa olindi", `${S.orders.length} buyurtma, ${S.users.length} foydalanuvchi`); save(); toast("Zaxira nusxa yuklab olindi", "success"); break;
    case "copy-csv": {
      const csv = ordersCSV();
      if (!navigator.clipboard) { toast("Brauzer nusxalashga ruxsat bermadi — «CSV yuklab olish» tugmasidan foydalaning", "error"); break; }
      navigator.clipboard.writeText(csv).then(() => toast("CSV nusxalandi — Excel'ga joylashtiring", "success"), () => toast("Nusxalab bo'lmadi: brauzer ruxsat bermadi", "error"));
      break;
    }
  }
});
document.addEventListener("change", (e) => {
  const f = e.target.dataset.filter; if (f) { ui[f] = e.target.value; render(); }
  if (e.target.matches("[data-restore]")) {
    const file = e.target.files[0]; if (!file) return;
    file.text().then((txt) => {
      const d = JSON.parse(txt);
      if (!d || d.v !== 1 || !Array.isArray(d.users) || !Array.isArray(d.orders) || !d.settings) throw new Error("Fayl SmartGaz zaxira nusxasi emas.");
      const keep = me();
      S = d; save();
      if (!keep || !S.users.some((u) => u.id === keep.id && u.role === "admin")) setSession(null);
      audit("Zaxiradan tiklandi", file.name); save();
      toast("Ma'lumotlar zaxiradan tiklandi", "success"); render();
    }).catch((err) => toast(err instanceof SyntaxError ? "Fayl JSON formatida emas." : err.message, "error"));
  }
});
// Qidiruv: har bir harfdan keyin jadval yangilanadi, kursor joyida qoladi
document.addEventListener("input", (e) => {
  const k = e.target.dataset.search; if (!k) return;
  ui[k] = e.target.value; const id = e.target.id; const pos = e.target.selectionStart;
  render(); const el = $(id); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch { /* type=search */ } }
});
document.addEventListener("submit", (e) => {
  const form = e.target.closest("[data-form]"); if (!form) return; e.preventDefault();
  const d = Object.fromEntries(new FormData(form).entries()); const id = form.dataset.id ? +form.dataset.id : null;
  switch (form.dataset.form) {
    case "login": { const u = S.users.find((x) => x.email === norm(d.email) && x.password === d.password); if (!u) return toast("Email yoki parol noto'g'ri", "error"); setSession(u.id); ui.tab = null; toast(`Xush kelibsiz, ${u.name}`, "success"); setView("ilova"); break; }
    case "signup": try {
      const name = d.name.trim().replace(/\s+/g, " "); if (name.split(" ").length < 2) fail("Ism va familiyani to'liq yozing.");
      const phone = normPhone(d.phone); const email = norm(d.email); if (!email.includes("@")) fail("To'g'ri email kiriting.");
      if (S.users.some((u) => u.email === email)) fail("Bu email bilan allaqachon ro'yxatdan o'tilgan.");
      if ((d.password || "").length < 6) fail("Parol kamida 6 belgidan iborat bo'lsin.");
      if (!d.street.trim() || !d.house.trim()) fail("Ko'cha va uy raqamini kiriting.");
      const mid = +d.mahallaId; let h = S.households.find((x) => x.mahallaId === mid && norm(x.street) === norm(d.street) && norm(x.house).replace(/\s/g, "") === norm(d.house).replace(/\s/g, ""));
      if (!h) { h = { id: nid(), mahallaId: mid, street: d.street.trim(), house: d.house.trim(), cardId: d.cardId.trim().toUpperCase(), familySize: +d.familySize || 1, verified: false, multiFamily: false, actNo: "", needy: false, blocked: false, createdAt: Date.now() }; S.households.push(h); }
      const u = { id: nid(), email, password: d.password, role: "citizen", name, phone, householdId: h.id, createdAt: Date.now() }; S.users.push(u); setSession(u.id);
      notify(u.id, "SmartGaz'ga xush kelibsiz! Xonadoningiz MFY tasdig'ini kutmoqda, navbatga hozirdan turishingiz mumkin.");
      save(); ui.tab = null; toast("Ro'yxatdan o'tdingiz", "success"); setView("ilova");
    } catch (err) { toast(err.message, "error"); } break;
    case "profile": act(() => {
      const u = me(); const h = hhById(u.householdId); const name = d.name.trim().replace(/\s+/g, " "); if (name.split(" ").length < 2) fail("Ism va familiyani to'liq yozing.");
      u.name = name; u.phone = normPhone(d.phone); h.familySize = +d.familySize || h.familySize; h.cardId = (d.cardId || "").trim().toUpperCase();
      if (d.street !== undefined && !activeOrderOf(h.id)) { h.street = d.street.trim() || h.street; h.house = d.house.trim() || h.house; }
      save(); }, "Profil saqlandi"); break;
    case "complaint": act(() => { if ((d.text || "").trim().length < 10) fail("Murojaat matnini batafsilroq yozing (kamida 10 belgi)."); const u = me(); S.complaints.push({ id: nid(), userId: u.id, orderId: activeOrderOf(u.householdId)?.id || null, type: d.type, text: d.text.trim(), status: "NEW", answer: "", at: Date.now() }); save(); }, "Murojaat dispecherga yuborildi"); break;
    case "answer": act(() => { if ((d.answer || "").trim().length < 3) fail("Javob matnini yozing."); const c = S.complaints.find((x) => x.id === id); c.answer = d.answer.trim(); c.status = "ANSWERED"; notify(c.userId, `Murojaatingizga javob: ${c.answer}`); audit("Murojaatga javob", `${c.type} — ${userById(c.userId).name}`); save(); }, "Javob yuborildi"); break;
    case "deliver": act(() => { deliver(id, parseFloat(d.kg), d.payment); ui.deliverFor = null; }, "Ballon topshirildi, fuqaroga xabar yuborildi"); break;
    case "status": act(() => { manualStatus(id, d.status, d.reason); ui.statusFor = null; }, "Holat o'zgartirildi va audit jurnaliga yozildi"); break;
    case "route": act(() => createRoute({ driverId: +d.driverId, mahallaId: +d.mahallaId, count: parseInt(d.count, 10), date: d.date || todayKey() }), (r) => `Marshrut #${r.r.id} yaratildi: ${r.n} ta xonadon band qilindi${r.n < r.asked ? ` (navbatda faqat ${r.n} ta xonadon bor edi)` : ""}`); break;
    case "route-cancel": act(() => { const n = cancelRoute(id, d.reason); ui.cancelRoute = null; return n; }, (n) => `Marshrut bekor qilindi. ${n} ta xonadon navbatdagi o'rni bilan qaytdi.`); break;
    case "password": act(() => { changePassword(d.cur, d.nw, d.nw2); form.reset(); }, "Parol o'zgartirildi"); break;
    case "staff": act(() => createStaff(d), (u) => `${ROLE[u.role]} qo'shildi. Kirish: ${u.email} / demo123`); break;
    case "multi": act(() => { if ((d.act || "").trim().length < 2) fail("O'rganish dalolatnomasi raqamini kiriting."); const h = hhById(id); h.multiFamily = true; h.actNo = d.act.trim(); audit("Bir necha oila belgilandi", hhLabel(h), `Dalolatnoma ${h.actNo}`); save(); }, "Belgilandi"); break;
    case "settings": act(() => {
      const n = { cooldownDays: +d.cooldownDays, dailyPlan: +d.dailyPlan, pricePerKg: +d.pricePerKg, defaultKg: +d.defaultKg, gpsInterval: +d.gpsInterval };
      if (Object.values(n).some((v) => !(v >= 0)) || n.cooldownDays < 1 || n.dailyPlan < 1) fail("Qiymatlarni to'g'ri kiriting.");
      let fu = (d.fikrUrl || "").trim(); if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(fu)) fail("Fikr portali manzili http:// yoki https:// bilan boshlansin."); if (!fu.endsWith("/")) fu += "/";
      n.fikrUrl = fu;
      const ch = Object.entries(n).filter(([k, v]) => S.settings[k] !== v).map(([k, v]) => `${k}: ${S.settings[k]} → ${v}`);
      S.settings = n; if (ch.length) audit("Sozlamalar o'zgartirildi", ch.join(", ")); save(); }, "Sozlamalar saqlandi"); break;
    case "driver": act(() => {
      const name = (d.name || "").trim(); if (name.split(" ").length < 2) fail("F.I.Sh. ni to'liq yozing."); const phone = normPhone(d.phone); const car = (d.car || "").replace(/[\s-]/g, "").toUpperCase();
      if (car.length < 6) fail("Avtomobil raqamini kiriting."); if (S.drivers.some((x) => x.car === car)) fail("Bu avtomobil raqami allaqachon bor.");
      const dr = { id: nid(), name, phone, car, capacity: +d.capacity || 50, active: true }; S.drivers.push(dr);
      S.users.push({ id: nid(), email: `haydovchi${dr.id}@smartgaz.uz`, password: "demo123", role: "driver", name, phone, driverId: dr.id, createdAt: Date.now() });
      audit("Haydovchi qo'shildi", `${name}, ${car}`); save(); return dr; }, (dr) => `Haydovchi qo'shildi. Kirish: haydovchi${dr.id}@smartgaz.uz`); break;
    case "mahalla": act(() => { const name = (d.name || "").trim(); if (name.length < 2) fail("Mahalla nomini kiriting."); if (S.mahallas.some((m) => norm(m.name) === norm(name) && norm(m.district) === norm(d.district))) fail("Bu mahalla allaqachon bor."); S.mahallas.push({ id: nid(), region: d.region, district: d.district.trim(), name }); audit("Mahalla qo'shildi", `${name}, ${d.district}`); save(); }, "Mahalla qo'shildi"); break;
  }
});

// Jonli xarita va GPS ko'rsatkichi: faqat xarita SVG'si yangilanadi, formalar buzilmaydi.
setInterval(() => {
  document.querySelectorAll("[data-live-map]").forEach((el) => { el.innerHTML = mapSVG(+el.dataset.liveMap, el.dataset.mine ? +el.dataset.mine : null); });
  document.querySelectorAll(".gps[data-rid]").forEach((el) => { const r = routeById(+el.dataset.rid); if (r && r.status === "IN_PROGRESS") el.outerHTML = gpsLine(r); });
}, 2000);

// Boshqa oynada (masalan, boshqa rol) qilingan o'zgarishlarni olish
window.addEventListener("hashchange", () => { const h = location.hash.slice(1); const v = h === "kirish" ? "kirish" : h === "ilova" && me() ? "ilova" : h === "bosh" || !h ? "bosh" : ui.view; if (v !== ui.view) { ui.view = v; render(); } });
window.addEventListener("storage", (e) => { if (e.key === KEY) { load(); render(); } });

(() => { let t = null; try { t = localStorage.getItem(THEME_KEY); } catch { /* xotira yo'q */ } applyTheme(t); })();
load();
// v1.0 da sessiya umumiy holatda saqlanardi — bir marta shu oynaga ko'chiramiz
if (!SESSION && S.session) { setSession(S.session); S.session = null; save(); }
const h0 = (location.hash || "").slice(1);
ui.view = h0 === "kirish" ? "kirish" : h0 === "ilova" && me() ? "ilova" : "bosh";
render();
