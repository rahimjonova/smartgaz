// SmartGaz — logic.js: Biznes-qoidalar: navbat, antifrod, marshrut, topshirish, parol; sxematik xarita.
// Fayllar index.html'da tartib bilan ulanadi: config.js → data.js → logic.js → views.js → events.js.
// Ular bitta umumiy global doirada ishlaydi (oddiy <script> fayllar, modul emas).
"use strict";

// =================================================================== biznes-amallar
function createOrder() {
  const u = me(); const h = hhById(u.householdId);
  if (h.blocked) fail("Xonadoningiz vaqtincha bloklangan. Iltimos, mahalla (MFY) yoki dispecher bilan bog'laning.");
  if (activeOrderOf(h.id)) fail("Siz yaqinda gaz olgansiz yoki navbatdasiz: xonadoningiz allaqachon navbatda.");
  const end = cooldownEnd(h.id);
  if (end && end > Date.now()) fail(`Siz yaqinda gaz olgansiz yoki navbatdasiz. Keyingi navbat ${fmtD(end)} dan ochiladi.`);
  const q = S.orders.filter((o) => orderMahalla(o) === h.mahallaId).reduce((m, o) => Math.max(m, o.queue), 0) + 1;
  const o = { id: nid(), queue: q, userId: u.id, householdId: h.id, status: "PENDING", requestedAt: Date.now(), routeId: null, deliveredAt: null, kg: null, amount: null, payment: null, notHome: 0 };
  S.orders.push(o);
  notify(u.id, `Navbatga qo'shildingiz. Navbat raqamingiz: #${q}`);
  save(); return o;
}
function cancelOwnOrder() {
  const o = activeOrderOf(me().householdId);
  if (!o) fail("Faol navbatingiz yo'q.");
  if (o.status === "ON_WAY") fail("Mashina yo'lda — navbatni bekor qilib bo'lmaydi.");
  o.status = "CANCELLED"; o.routeId = null; save();
}
function createRoute({ driverId, mahallaId, count, date }) {
  const d = drvById(driverId); if (!d || !d.active) fail("Haydovchini tanlang.");
  if (!mahallaId) fail("Mahallani tanlang.");
  if (!(count > 0)) fail("Ballonlar sonini kiriting.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) fail("Sanani tanlang.");
  if (date < todayKey()) fail("O'tgan sanaga marshrut yaratib bo'lmaydi.");
  if (date > tzKey(Date.now() + MAX_ROUTE_AHEAD_DAYS * DAY)) fail(`Marshrutni ko'pi bilan ${MAX_ROUTE_AHEAD_DAYS} kun oldinga rejalash mumkin.`);
  if (count > d.capacity) fail(`Ballonlar soni mashina sig'imidan (${d.capacity}) oshmasligi kerak.`);
  if (S.routes.some((r) => r.driverId === driverId && r.mahallaId === mahallaId && r.date === date && (r.status === "PLANNED" || r.status === "IN_PROGRESS"))) fail("Bu haydovchi uchun shu sanada ushbu mahallaga marshrut allaqachon bor.");
  const pending = S.orders.filter((o) => o.status === "PENDING" && !o.routeId && orderMahalla(o) === mahallaId && !hhById(o.householdId).blocked).sort((a, b) => a.queue - b.queue);
  if (!pending.length) fail("Bu mahallada navbatda turgan xonadon yo'q.");
  const picked = pending.slice(0, count);
  // Ajratilgan ballonlar soni = haqiqatda band qilingan xonadonlar soni (aks holda marshrut hech qachon 100% bo'lmaydi)
  const r = { id: nid(), driverId, mahallaId, allocated: picked.length, delivered: 0, status: "PLANNED", date, createdAt: Date.now(), startedAt: null, finishedAt: null };
  S.routes.push(r);
  picked.forEach((o) => { o.status = "APPROVED"; o.routeId = r.id; notifyHousehold(o.householdId, `Marshrutga kiritildingiz. Sana: ${fmtD(new Date(date + "T12:00:00+05:00"))}. Haydovchi: ${d.name}, ${d.car}.`); });
  audit("Marshrut yaratildi", `#${r.id} ${mById(mahallaId).name}, ${d.name}, ${count} ballon (${picked.length} xonadon band qilindi)`);
  save(); return { r, n: picked.length, asked: count };
}
function cancelRoute(rid, reason) {
  const r = routeById(rid);
  if (r.status !== "PLANNED") fail("Faqat boshlanmagan (rejalashtirilgan) marshrutni bekor qilish mumkin.");
  if (!reason || reason.trim().length < 5) fail("Bekor qilish sababini kamida 5 belgi bilan yozing.");
  const back = S.orders.filter((o) => o.routeId === rid && o.status === "APPROVED");
  back.forEach((o) => { o.status = "PENDING"; o.routeId = null; notifyHousehold(o.householdId, "Marshrut bekor qilindi. Navbatdagi o'rningiz saqlandi — keyingi marshrutga kiritilasiz."); });
  r.status = "CANCELLED"; r.finishedAt = Date.now();
  audit("Marshrut bekor qilindi", `#${rid} ${mById(r.mahallaId).name}: ${back.length} ta xonadon navbatga qaytdi`, reason.trim());
  save(); return back.length;
}
const overdueRoutes = () => S.routes.filter((r) => r.status === "PLANNED" && r.date < todayKey());
function startRoute(rid) {
  const r = routeById(rid); if (r.status !== "PLANNED") fail("Faqat rejalashtirilgan marshrutni boshlash mumkin.");
  r.status = "IN_PROGRESS"; r.startedAt = Date.now();
  S.orders.filter((o) => o.routeId === rid && o.status === "APPROVED").forEach((o) => { o.status = "ON_WAY"; notifyHousehold(o.householdId, `Gaz mashinasi mahallangizga yo'lga chiqdi (${drvById(r.driverId).car}). Xaritada kuzating.`); });
  audit("Marshrut boshlandi", `#${rid} ${mById(r.mahallaId).name}`); save();
}
function deliver(oid, kg, payment) {
  const o = S.orders.find((x) => x.id === oid);
  if (!o || !ACTIVE.includes(o.status)) fail("Buyurtma topilmadi yoki allaqachon yakunlangan.");
  if (!(kg > 0 && kg <= 60)) fail("Og'irlikni to'g'ri kiriting (kg).");
  const r = o.routeId ? routeById(o.routeId) : null;
  if (r) { if (r.delivered >= r.allocated) fail("Marshrut bo'yicha ajratilgan ballonlar tugagan."); r.delivered++; }
  o.status = "DELIVERED"; o.deliveredAt = Date.now(); o.kg = kg; o.payment = payment; o.amount = kg * S.settings.pricePerKg;
  notifyHousehold(o.householdId, `Gaz balloni topshirildi: ${kg} kg, ${money(o.amount)} (${PAY[payment]}). Keyingi navbat ${fmtD(Date.now() + S.settings.cooldownDays * DAY)} dan ochiladi.`);
  audit("Ballon topshirildi", `Buyurtma #${o.queue}, ${hhName(o.householdId)}: ${kg} kg, ${money(o.amount)} (${PAY[payment]})`);
  save();
}
function notHome(oid) {
  const o = S.orders.find((x) => x.id === oid); if (o.status !== "ON_WAY") fail("Holat mos emas.");
  o.status = "PENDING"; o.routeId = null; o.notHome++;
  notifyHousehold(o.householdId, "Sizni uyda topa olmadik. Navbatdagi o'rningiz saqlandi — keyingi marshrutda birinchilardan bo'lasiz.");
  audit("Uyda yo'q", `Buyurtma #${o.queue}, ${hhName(o.householdId)}`); save();
}
function finishRoute(rid) {
  const r = routeById(rid); if (r.status === "COMPLETED") fail("Marshrut allaqachon yakunlangan.");
  const left = S.orders.filter((o) => o.routeId === rid && (o.status === "APPROVED" || o.status === "ON_WAY"));
  left.forEach((o) => { o.status = "PENDING"; o.routeId = null; notifyHousehold(o.householdId, "Bugungi marshrut yakunlandi, sizga yetib bo'lmadi. Navbatdagi o'rningiz saqlandi."); });
  r.status = "COMPLETED"; r.finishedAt = Date.now();
  audit("Marshrut yakunlandi", `#${rid} ${mById(r.mahallaId).name}: ${r.delivered} topshirildi, ${left.length} navbatga qaytdi`); save();
  return left.length;
}
function manualStatus(oid, status, reason) {
  if (!reason || reason.trim().length < 5) fail("Sababni kamida 5 belgi bilan yozing.");
  const o = S.orders.find((x) => x.id === oid); const from = o.status;
  if (!ACTIVE.includes(from)) fail("Yakunlangan buyurtmani o'zgartirib bo'lmaydi.");
  if (status === "CANCELLED") { o.status = "CANCELLED"; o.routeId = null; notifyHousehold(o.householdId, `Navbatingiz dispecher tomonidan bekor qilindi. Sabab: ${reason}`); }
  else if (status === "PENDING") { o.status = "PENDING"; o.routeId = null; }
  audit("Holat qo'lda o'zgartirildi", `Buyurtma #${o.queue} (${hhName(o.householdId)}): ${LABEL[from]} → ${LABEL[status]}`, reason); save();
}
function changePassword(cur, nw, nw2) {
  const u = me();
  if (u.password !== cur) fail("Joriy parol noto'g'ri.");
  if ((nw || "").length < 6) fail("Yangi parol kamida 6 belgidan iborat bo'lsin.");
  if (!/\d/.test(nw) || !/[a-zA-Z]/.test(nw)) fail("Yangi parolda kamida bitta harf va bitta raqam bo'lsin.");
  if (nw !== nw2) fail("Yangi parol va tasdiqlash mos emas.");
  if (nw === cur) fail("Yangi parol eskisidan farq qilishi kerak.");
  u.password = nw; audit("Parol o'zgartirildi", `${u.name} (${u.email})`); save();
}
function resetPassword(uid) {
  const u = userById(uid);
  const pw = Math.random().toString(36).slice(2, 6) + Math.floor(1000 + Math.random() * 9000);
  u.password = pw; audit("Parol tiklandi", `${u.name} (${u.email})`, "Administrator tomonidan"); save();
  return { u, pw };
}
function createStaff({ name, phone, email, role, mahallaId }) {
  name = (name || "").trim().replace(/\s+/g, " "); if (name.split(" ").length < 2) fail("F.I.Sh. ni to'liq yozing.");
  phone = normPhone(phone); email = norm(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fail("To'g'ri email kiriting.");
  if (S.users.some((u) => u.email === email)) fail("Bu email band.");
  if (!["dispatcher", "mfy", "admin"].includes(role)) fail("Rolni tanlang.");
  const u = { id: nid(), email, password: "demo123", role, name, phone, createdAt: Date.now() };
  if (role === "mfy") { if (!mById(+mahallaId)) fail("MFY vakili uchun mahallani tanlang."); u.mahallaId = +mahallaId; }
  S.users.push(u); audit("Xodim qo'shildi", `${name}, ${ROLE[role]}, ${email}`); save(); return u;
}
function suspicious() {
  const out = [];
  for (const h of S.households) {
    const accs = hhUsers(h.id).length;
    if (accs > 3) out.push({ hid: h.id, why: `Bitta xonadonda ${accs} ta akkaunt` });
    const canc = S.orders.filter((o) => o.householdId === h.id && o.status === "CANCELLED" && o.requestedAt > Date.now() - 30 * DAY).length;
    if (canc > 2) out.push({ hid: h.id, why: `30 kunda ${canc} marta bekor qilingan` });
  }
  const byPhone = {};
  S.users.filter((u) => u.role === "citizen").forEach((u) => { (byPhone[u.phone] ||= new Set()).add(u.householdId); });
  for (const [ph, set] of Object.entries(byPhone)) if (set.size > 1) set.forEach((hid) => out.push({ hid, why: `${ph} raqami ${set.size} ta xonadonda` }));
  return out;
}
function stats() {
  const tk = todayKey();
  return S.mahallas.map((m) => {
    const hs = S.households.filter((h) => h.mahallaId === m.id); const ids = new Set(hs.map((h) => h.id));
    const os = S.orders.filter((o) => ids.has(o.householdId));
    return { m, households: hs.length, pending: os.filter((o) => o.status === "PENDING").length, routed: os.filter((o) => o.status === "APPROVED").length,
      onway: os.filter((o) => o.status === "ON_WAY").length, delivered: os.filter((o) => o.status === "DELIVERED").length,
      today: os.filter((o) => o.status === "DELIVERED" && tzKey(o.deliveredAt) === tk).length,
      longWait: os.filter((o) => ACTIVE.includes(o.status) && Date.now() - o.requestedAt > S.settings.cooldownDays * DAY).length };
  });
}
function avgWaitDays() {
  const d = S.orders.filter((o) => o.status === "DELIVERED" && o.deliveredAt > Date.now() - 30 * DAY);
  return d.length ? d.reduce((s, o) => s + (o.deliveredAt - o.requestedAt), 0) / d.length / DAY : 0;
}

// =================================================================== xarita (sxematik)
function geo(mid) {
  const hs = S.households.filter((h) => h.mahallaId === mid);
  const streets = [...new Set(hs.map((h) => h.street))].sort();
  const height = 70 + streets.length * 70;
  const pos = {};
  hs.forEach((h) => { const i = streets.indexOf(h.street); const n = Math.min(parseInt(h.house, 10) || 1, 40); pos[h.id] = { x: 170 + (n / 40) * 400, y: 62 + i * 70 }; });
  return { streets, height, pos, depot: { x: 60, y: height / 2 } };
}
function vehiclePos(r, g) {
  const seq = S.orders.filter((o) => o.routeId === r.id).sort((a, b) => a.queue - b.queue);
  let from = g.depot, fromT = r.startedAt;
  for (const o of seq) if (o.status === "DELIVERED" && g.pos[o.householdId]) { if (o.deliveredAt >= fromT) { from = g.pos[o.householdId]; fromT = o.deliveredAt; } }
  const next = seq.find((o) => o.status === "ON_WAY");
  if (!next || !g.pos[next.householdId]) return { ...from, arrived: true };
  const to = g.pos[next.householdId]; const t = Math.max(0, Math.min(1, (Date.now() - fromT) / (100 * 1000)));
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, arrived: t >= 1, next };
}
function mapSVG(mid, mine = null) {
  const g = geo(mid); const tk = todayKey();
  let s = `<svg viewBox="0 0 620 ${g.height}" role="img" aria-label="${esc(mById(mid).name)} mahallasi xaritasi">`;
  s += `<rect x="0" y="0" width="620" height="${g.height}" fill="var(--map)"/>`;
  s += `<line x1="${g.depot.x}" y1="20" x2="${g.depot.x}" y2="${g.height - 20}" stroke="var(--street)" stroke-width="10" stroke-linecap="round"/>`;
  g.streets.forEach((st, i) => {
    const y = 62 + i * 70;
    s += `<line x1="${g.depot.x}" y1="${y}" x2="590" y2="${y}" stroke="var(--street)" stroke-width="10" stroke-linecap="round"/>`;
    s += `<text x="100" y="${y - 12}" font-size="12" fill="var(--muted)" font-family="Onest, sans-serif">${esc(st)} ko'chasi</text>`;
  });
  s += `<g transform="translate(${g.depot.x} ${g.depot.y})"><rect x="-26" y="-18" width="52" height="36" rx="8" fill="var(--ink)"/><text x="0" y="5" text-anchor="middle" font-size="11" font-weight="700" fill="var(--paper)" font-family="Onest, sans-serif">GAZ</text></g>`;
  for (const [hid, p] of Object.entries(g.pos)) {
    const o = activeOrderOf(+hid);
    const delToday = S.orders.some((x) => x.householdId === +hid && x.status === "DELIVERED" && tzKey(x.deliveredAt) === tk);
    const c = o ? (o.status === "ON_WAY" ? "var(--flame)" : o.status === "APPROVED" ? "var(--steel)" : "var(--warn)") : delToday ? "var(--ok)" : "var(--muted)";
    const isMine = mine === +hid;
    s += `<g transform="translate(${p.x} ${p.y})">${isMine ? `<circle r="15" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="3 3"/>` : ""}<rect x="-9" y="-9" width="18" height="18" rx="4" fill="${c}"/><text y="26" text-anchor="middle" font-size="10.5" fill="var(--muted)" font-family="Onest, sans-serif">${esc(hhById(+hid).house)}${isMine ? " · siz" : ""}</text></g>`;
  }
  S.routes.filter((r) => r.mahallaId === mid && r.status === "IN_PROGRESS").forEach((r) => {
    const v = vehiclePos(r, g); const d = drvById(r.driverId);
    s += `<g transform="translate(${v.x.toFixed(1)} ${v.y.toFixed(1)})"><circle r="22" fill="var(--flame)" opacity=".18"/><rect x="-16" y="-10" width="32" height="20" rx="5" fill="var(--flame)"/><rect x="6" y="-7" width="8" height="8" rx="2" fill="#fff" opacity=".85"/><text y="-16" text-anchor="middle" font-size="11" font-weight="700" fill="var(--flame)" font-family="Onest, sans-serif">${esc(d.car)}</text></g>`;
  });
  return s + "</svg>";
}
const legend = `<div class="legend"><span><i style="background:var(--warn)"></i>Navbatda</span><span><i style="background:var(--steel)"></i>Marshrutda</span><span><i style="background:var(--flame)"></i>Yo'lda</span><span><i style="background:var(--ok)"></i>Bugun oldi</span><span><i style="background:var(--muted)"></i>Navbatsiz</span></div>`;
function gpsLine(r) {
  if (r.status !== "IN_PROGRESS") return "";
  const sec = Math.floor(((Date.now() - r.startedAt) / 1000) % S.settings.gpsInterval);
  return `<span class="gps" data-rid="${r.id}"><span class="dot"></span>GPS: oxirgi signal ${sec} soniya oldin</span>`;
}
