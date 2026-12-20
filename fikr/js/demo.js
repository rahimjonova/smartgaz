// SmartGaz Fikr portali — NAMOYISH versiyasi (Vercel uchun).
// To'liq versiya PHP + MySQL'da: ../fikr-portal/ papkasi. Bu yerda xuddi shu sahifalar va qoidalar
// brauzerda ishlaydi, ma'lumotlar esa localStorage'da saqlanadi (har bir brauzer o'z nusxasini ko'radi).
"use strict";
(() => {   // main.js bilan nomlar to'qnashmasligi uchun alohida doira

const KATEGORIYALAR = [
  [1, "yetkazish", "Gaz yetkazib berish"], [2, "haydovchi", "Haydovchi muomalasi"],
  [3, "ballon", "Ballon og'irligi va sifati"], [4, "navbat", "Navbat tartibi"],
  [5, "platforma", "SmartGaz platformasi"], [6, "taklif", "Taklif"], [7, "rahmat", "Minnatdorchilik"],
];
const MAHALLALAR = ["Navbahor", "Yangiobod", "Bog'ishamol"];
const HOLATLAR = { yangi: "Yangi", korib: "Ko'rib chiqilmoqda", hal: "Hal qilindi" };
const BAHO_IZOH = ["", "Juda yomon", "Yomon", "O'rtacha", "Yaxshi", "A'lo"];
const XABAR_MAKS = 500, SAHIFADA = 9;
const KALIT = "smartgaz_fikr_demo_v1";
const H = 36e5, D = 864e5;

const e = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const katNomi = (id) => (KATEGORIYALAR.find((k) => k[0] === +id) || [0, "", "—"])[2];
const katKod = (id) => (KATEGORIYALAR.find((k) => k[0] === +id) || [0, ""])[1];
const params = new URLSearchParams(location.search);
const $id = (id) => document.getElementById(id);

// ---------------------------------------------------------------- ma'lumotlar (database.sql dagi namuna bilan bir xil)
function namuna() {
  const t = Date.now();
  const f = (ism, kat, baho, mavzu, xabar, buyurtma, mahalla, manba, holat, javob, foydali, oldin) =>
    ({ ism, kategoria: kat, baho, mavzu, xabar, buyurtma, mahalla, manba, holat, javob, javob_vaqti: javob ? t - oldin + H : null, foydali, yaratilgan: t - oldin });
  const r = [
    f("Aliyeva Malika", 1, 5, "Ballon vaqtida keldi", "Ilovada mashina qachon kelishi ko'rinib turdi, uyda kutib oldim. Ballon 21 kg, hammasi joyida.", "SG-000058", "Yangiobod", "smartgaz", "hal", "Fikringiz uchun rahmat! Haydovchi Jo'rayev Bahromga minnatdorchiligingizni yetkazdik.", 12, 3 * H),
    f("Anonim", 5, 3, "Telefonda menyu", "Telefonda bo'limlar yorlig'i ba'zan ekrandan chiqib ketyapti, o'ngga surish kerak bo'ladi.", null, "Navbahor", "portal", "korib", null, 7, D),
    f("Usmonov Farrux", 4, 2, "23 kundan beri navbatdaman", "Mahallamizga mashina kelmayapti. Boshqa mahallalarga ikki marta kelgan, bizga hali yo'q.", null, "Bog'ishamol", "portal", "korib", "Bog'ishamol MFY uchun ertangi kunga alohida marshrut rejalashtirildi.", 21, D + 2 * H),
    f("Mirzayeva Zarina", 3, 2, "Ballon yengilroq tuyuldi", "Oxirgi ballon odatdagidan yengil edi. Tarozida tortib berishlarini so'rayman.", "SG-000044", "Yangiobod", "smartgaz", "hal", "Haydovchi tarozi ko'rsatkichini tekshirdi: 21 kg. Endi topshirishda tarozi ko'rsatkichi kvitansiyaga yoziladi.", 9, 2 * D + 4 * H),
    f("Xolmatov Sherzod", 2, 5, "Haydovchi juda xushmuomala", "Ballonni uyga olib kirib, ulab ham berdi. Bunday xizmat uchun rahmat.", "SG-000041", "Navbahor", "smartgaz", "hal", null, 5, 3 * D),
    f("Anonim", 6, 4, "SMS orqali xabar", "Hamma ham ilovaga kiravermaydi. Marshrutga kiritilganda SMS kelsa yaxshi bo'lardi.", null, "Navbahor", "portal", "yangi", null, 14, 3 * D + 5 * H),
    f("Sobirov Sardor", 1, 4, "Kechroq keldi, lekin keldi", "Taxminiy sana bir kunga surildi, lekin ilova orqali xabar berishdi. Shaffoflik yoqdi.", "SG-000038", "Yangiobod", "smartgaz", "hal", null, 8, 4 * D),
    f("Rahimov Otabek", 7, 5, "Navbat endi adolatli", "Avval tanishi borlar oldin olardi. Endi kim birinchi yozilgan bo'lsa, o'sha oladi. Katta rahmat!", "SG-000035", "Navbahor", "smartgaz", "hal", null, 19, 6 * D),
    f("Anonim", 4, 1, "Uyda yo'q deb belgilashdi", "Uyda edim, lekin haydovchi «uyda yo'q» deb belgilab ketibdi. Qo'ng'iroq ham qilmadi.", null, "Navbahor", "portal", "korib", null, 11, 7 * D),
    f("Nazarov Ulug'bek", 1, 4, "Ehtiyojmandlarga ustuvorlik", "Ehtiyojmand oilalarga navbatda ustuvorlik berilsa adolatli bo'lardi.", null, "Yangiobod", "portal", "yangi", null, 6, 9 * D),
    f("Tursunova Nodira", 5, 5, "Kvitansiya qulay", "Har bir ballon uchun kvitansiya chiqishi va uni chop etish mumkinligi juda qulay.", "SG-000031", "Navbahor", "smartgaz", "hal", null, 4, 10 * D),
    f("Saidova Lola", 6, 3, "Karta orqali to'lov", "Haydovchida terminal bo'lsa yaxshi bo'lardi, har doim ham naqd pul bo'lmaydi.", null, "Bog'ishamol", "portal", "korib", null, 6, 12 * D),
  ];
  return r.map((x, i) => ({ id: 1001 + i, ...x }));
}
function fikrlar() {
  try { const s = JSON.parse(localStorage.getItem(KALIT)); if (Array.isArray(s)) return s; } catch { /* yo'q */ }
  const n = namuna(); saqla(n); return n;
}
function saqla(r) { try { localStorage.setItem(KALIT, JSON.stringify(r)); } catch { /* xotira yo'q */ } }
const ovozlar = () => { try { return JSON.parse(localStorage.getItem(KALIT + "_ovoz")) || []; } catch { return []; } };
function flash(matn, tur = "ok") { try { sessionStorage.setItem("fp_flash", JSON.stringify({ matn, tur })); } catch { /* */ } }
function flashChiqar() {
  let f = null; try { f = JSON.parse(sessionStorage.getItem("fp_flash")); sessionStorage.removeItem("fp_flash"); } catch { /* */ }
  if (!f) return;
  const t = document.createElement("div"); t.className = `toast korinsin ${f.tur}`; t.setAttribute("role", "status"); t.textContent = f.matn;
  document.body.appendChild(t); setTimeout(() => t.classList.remove("korinsin"), 4000);
}

// ---------------------------------------------------------------- umumiy ko'rinish
const yulduzlar = (b) => `<span class="yulduzlar" title="${b} / 5">${"★".repeat(b)}<span class="bosh">${"★".repeat(5 - b)}</span></span>`;
function sanaMatni(t) {
  const d = new Date(t); const bugun = new Date(); bugun.setHours(0, 0, 0, 0);
  const k = Math.floor((bugun - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / D);
  const hm = d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  return k <= 0 ? "Bugun, " + hm : k === 1 ? "Kecha, " + hm : k < 7 ? k + " kun oldin" : d.toLocaleDateString("ru-RU");
}
const sanaVaqt = (t) => new Date(t).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" }).replace(",", "");
function statistika(r) {
  const n = r.length;
  return { soni: n, ortacha: n ? r.reduce((s, f) => s + f.baho, 0) / n : 0,
    mamnun: n ? Math.round(r.filter((f) => f.baho >= 4).length / n * 100) : 0,
    hal: n ? Math.round(r.filter((f) => f.holat === "hal").length / n * 100) : 0 };
}
function karta(f) {
  const bosh = f.ism === "Anonim" ? "?" : f.ism.trim()[0].toUpperCase();
  const berilgan = ovozlar().includes(f.id);
  return `<article class="fikr"><div class="fikr-bosh"><div class="muallif"><div class="avatar">${e(bosh)}</div>
    <div><b>${e(f.ism)}</b><small>${e(sanaMatni(f.yaratilgan))} · #F-${f.id}</small></div></div>${yulduzlar(f.baho)}</div>
    <h3>${e(f.mavzu)}</h3><p>${e(f.xabar).replace(/\n/g, "<br>")}</p>
    ${f.javob ? `<div class="javob"><b>Ma'muriyat javobi:</b> ${e(f.javob)}</div>` : ""}
    <div class="fikr-oyoq"><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="teg">${e(katNomi(f.kategoria))}</span>
    ${f.mahalla ? `<span class="teg kulrang">${e(f.mahalla)} MFY</span>` : ""}
    ${f.manba === "smartgaz" ? `<span class="teg smartgaz" title="SmartGaz kvitansiyasi orqali yuborilgan">✔ ${e(f.buyurtma || "SmartGaz")}</span>` : ""}
    <span class="holat ${e(f.holat)}">${e(HOLATLAR[f.holat])}</span></div>
    <button class="foydali${berilgan ? " faol" : ""}" type="button" data-ovoz="${f.id}"${berilgan ? " disabled" : ""}>👍 Foydali · ${f.foydali}</button></div></article>`;
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-ovoz]"); if (!b) return;
  const id = +b.dataset.ovoz; const ov = ovozlar();
  if (ov.includes(id)) { flash("Siz bu fikrga allaqachon ovoz bergansiz", "xato"); flashChiqar(); return; }
  const r = fikrlar(); const f = r.find((x) => x.id === id); f.foydali++; saqla(r);
  try { localStorage.setItem(KALIT + "_ovoz", JSON.stringify([...ov, id])); } catch { /* */ }
  b.textContent = "👍 Foydali · " + f.foydali; b.classList.add("faol"); b.disabled = true;
  flash("Rahmat! Ovozingiz hisobga olindi"); flashChiqar();
});

// ---------------------------------------------------------------- sahifalar
const SAHIFA = document.body.dataset.sahifa;
const statKartalar = (s, izoh) => `
  <div class="stat"><b>${s.soni}</b><span>jami fikrlar</span></div>
  <div class="stat"><b>${s.ortacha.toFixed(1)}${izoh ? " / 5" : ""}</b><span>o'rtacha baho${izoh ? "" : " (5 dan)"}</span></div>
  <div class="stat"><b>${s.mamnun}%</b><span>${izoh ? "mamnun foydalanuvchilar" : "4–5 baho berganlar"}</span></div>
  <div class="stat"><b>${s.hal}%</b><span>${izoh ? "hal qilingan murojaatlar" : "hal qilinganlar"}</span></div>`;

function bosh() {
  const r = fikrlar().sort((a, b) => b.yaratilgan - a.yaratilgan);
  $id("statlar").innerHTML = statKartalar(statistika(r), true);
  $id("songgi").innerHTML = r.slice(0, 3).map(karta).join("");
}

function forma() {
  const yub = +params.get("yuborildi");
  let mening = []; try { mening = JSON.parse(sessionStorage.getItem("fp_yuborilgan")) || []; } catch { /* */ }
  if (yub && mening.includes(yub)) {
    $id("fikr-forma").remove();
    const m = $id("muvaffaqiyat"); m.classList.add("korinsin");
    $id("raqam").textContent = "#F-" + yub; $id("kuzat").href = "kuzatish.html?raqam=" + yub;
    return;
  }
  $id("kategoriya_id").innerHTML = `<option value="">— Tanlang —</option>` + KATEGORIYALAR.map(([id, , n]) => `<option value="${id}">${e(n)}</option>`).join("");
  $id("mahalla").innerHTML = `<option value="">— Ko'rsatilmagan —</option>` + MAHALLALAR.map((m) => `<option>${e(m)}</option>`).join("");
  // SmartGaz'dan o'tganda (PHP versiyasidagi kabi) forma URL parametrlari bilan to'ldiriladi
  const b = +params.get("baho"); if (b >= 1 && b <= 5) { $id("baho" + b).checked = true; $id("baho-izoh").textContent = BAHO_IZOH[b]; }
  if (params.get("manba") === "smartgaz") {
    $id("manba").value = "smartgaz";
    $id("ism").value = (params.get("ism") || "").slice(0, 60);
    const bu = params.get("buyurtma") || ""; if (/^SG-\d{6}$/.test(bu)) $id("buyurtma").value = bu;
    if (MAHALLALAR.includes(params.get("mahalla"))) $id("mahalla").value = params.get("mahalla");
    const k = KATEGORIYALAR.find((x) => x[1] === params.get("kategoriya")); if (k) $id("kategoriya_id").value = k[0];
    const ban = $id("banner"); ban.hidden = false;
    ban.innerHTML = `🔥 SmartGaz platformasidan o'tdingiz${$id("buyurtma").value ? ` — kvitansiya <b>${e($id("buyurtma").value)}</b>` : ""}. Ma'lumotlar oldindan to'ldirildi.`;
  }
  const f = $id("fikr-forma");
  f.addEventListener("submit", (ev) => {
    ev.preventDefault();   // asosiy tekshiruv main.js da; xato bo'lsa, maydonlar .xato bilan belgilanadi
    const bu = $id("buyurtma").value.trim().toUpperCase();
    const bm = f.querySelector('[data-maydon="buyurtma"]');
    const buOk = !bu || /^SG-\d{6}$/.test(bu);
    bm.classList.toggle("xato", !buOk); bm.querySelector(".xato-matn").textContent = buOk ? "" : "Kvitansiya raqami SG-000058 ko'rinishida bo'lsin";
    if (f.querySelector(".xato")) return;
    const r = fikrlar(); const id = Math.max(1000, ...r.map((x) => x.id)) + 1;
    r.push({ id, ism: $id("anonim").checked ? "Anonim" : $id("ism").value.trim(), kategoria: +$id("kategoriya_id").value,
      baho: +f.querySelector("input[name=baho]:checked").value, mavzu: $id("mavzu").value.trim(), xabar: $id("xabar").value.trim(),
      buyurtma: bu || null, mahalla: $id("mahalla").value || null, manba: $id("manba").value, holat: "yangi", javob: null,
      javob_vaqti: null, foydali: 0, yaratilgan: Date.now() });
    saqla(r);
    try { sessionStorage.setItem("fp_yuborilgan", JSON.stringify([...mening, id])); } catch { /* */ }
    location.href = "fikr.html?yuborildi=" + id;
  });
}

function royxat() {
  const soz = (params.get("q") || "").trim().toLowerCase();
  const kat = params.get("kategoriya") || "", baho = +params.get("baho") || 0, holat = params.get("holat") || "";
  const TARTIB = { yangi: (a, b) => b.yaratilgan - a.yaratilgan, eski: (a, b) => a.yaratilgan - b.yaratilgan,
    yuqori: (a, b) => b.baho - a.baho || b.yaratilgan - a.yaratilgan, past: (a, b) => a.baho - b.baho || b.yaratilgan - a.yaratilgan,
    foydali: (a, b) => b.foydali - a.foydali || b.yaratilgan - a.yaratilgan };
  const tartib = TARTIB[params.get("tartib")] ? params.get("tartib") : "yangi";
  const f = $id("filtr");
  f.kategoriya.innerHTML = `<option value="">Barcha kategoriyalar</option>` + KATEGORIYALAR.map(([, k, n]) => `<option value="${k}">${e(n)}</option>`).join("");
  f.q.value = params.get("q") || ""; f.kategoriya.value = kat; f.baho.value = String(baho); f.holat.value = holat; f.tartib.value = tartib;
  const raqam = +soz.replace(/\D/g, "");
  let r = fikrlar().filter((x) => (!kat || katKod(x.kategoria) === kat) && (!baho || x.baho === baho) && (!holat || x.holat === holat) &&
    (!soz || [x.mavzu, x.xabar, x.ism, x.mahalla, x.buyurtma].join(" ").toLowerCase().includes(soz) || x.id === raqam));
  r.sort(TARTIB[tartib]);
  const sahifalar = Math.max(1, Math.ceil(r.length / SAHIFADA)); const s = Math.min(Math.max(1, +params.get("sahifa") || 1), sahifalar);
  $id("jami").textContent = r.length;
  $id("tozalash").hidden = !(soz || kat || baho || holat);
  $id("royxat").innerHTML = r.length ? `<div class="fikrlar-tor">${r.slice((s - 1) * SAHIFADA, s * SAHIFADA).map(karta).join("")}</div>`
    : `<p class="bosh-natija" style="display:block">Hech qanday fikr topilmadi. Filtrlarni o'zgartirib ko'ring.</p>`;
  if (sahifalar > 1) {
    const h = (n) => { const p = new URLSearchParams(location.search); p.set("sahifa", n); return "fikrlar.html?" + p; };
    $id("sahifalash").innerHTML = (s > 1 ? `<a href="${h(s - 1)}">← Oldingi</a>` : "") +
      [...Array(sahifalar)].map((_, i) => `<a href="${h(i + 1)}"${i + 1 === s ? ' class="faol" aria-current="page"' : ""}>${i + 1}</a>`).join("") +
      (s < sahifalar ? `<a href="${h(s + 1)}">Keyingi →</a>` : "");
  }
}

function kuzatish() {
  const matn = (params.get("raqam") || "").trim(); $id("raqam-input").value = matn;
  if (!matn) return;
  const raqam = +matn.replace(/\D/g, ""); const f = fikrlar().find((x) => x.id === raqam);
  const joy = $id("natija");
  if (!f) { joy.innerHTML = `<div class="ogohlantirish">#F-${raqam || e(matn)} raqamli murojaat topilmadi. Raqamni tekshirib, qaytadan kiriting.</div>`; return; }
  const b = { yangi: 1, korib: 2, hal: 3 }[f.holat];
  joy.innerHTML = `<div class="yon-karta"><div class="fikr-bosh" style="margin-bottom:12px"><div><b style="font-size:1.2rem">#F-${f.id} · ${e(f.mavzu)}</b>
    <div style="color:var(--matn-2)">${e(katNomi(f.kategoria))} · ${sanaVaqt(f.yaratilgan)}</div></div>${yulduzlar(f.baho)}</div>
    <ol class="bosqichlar">${["Qabul qilindi", "Ko'rib chiqilmoqda", "Hal qilindi"].map((t, i) => `<li class="${b > i ? "otdi" : ""}"><span>${i + 1}</span>${t}</li>`).join("")}</ol>
    <p style="color:var(--matn-2);margin:14px 0">${e(f.xabar)}</p>
    ${f.javob ? `<div class="javob"><b>Ma'muriyat javobi</b> (${sanaVaqt(f.javob_vaqti)}):<br>${e(f.javob)}</div>` : `<div class="javob kutish">Javob hali yozilmagan. Odatda murojaatlar 3 ish kuni ichida ko'rib chiqiladi.</div>`}</div>`;
}

function stat() {
  const r = fikrlar(); const s = statistika(r);
  $id("statlar").innerHTML = statKartalar(s, false);
  $id("ulush").textContent = (r.length ? Math.round(r.filter((x) => x.manba === "smartgaz").length / r.length * 100) : 0) + " foizi";
  const kat = KATEGORIYALAR.map(([id, , n]) => { const x = r.filter((f) => f.kategoria === id); return { n, soni: x.length, ort: x.length ? x.reduce((a, f) => a + f.baho, 0) / x.length : 0 }; });
  const km = Math.max(1, ...kat.map((k) => k.soni));
  $id("kat").innerHTML = kat.map((k) => `<div class="ustun-qator"><span>${e(k.n)}</span><div class="ustun"><i style="width:${Math.round(k.soni / km * 100)}%"></i></div><b>${k.soni}</b></div>`).join("") +
    `<p class="izoh">O'rtacha baho: ${kat.map((k) => `${e(k.n)} — ${k.ort.toFixed(1)}`).join(" · ")}</p>`;
  const bah = [5, 4, 3, 2, 1].map((b) => [b, r.filter((f) => f.baho === b).length]); const bm = Math.max(1, ...bah.map((x) => x[1]));
  $id("baho").innerHTML = bah.map(([b, n]) => `<div class="ustun-qator"><span>${"★".repeat(b)}</span><div class="ustun sariq"><i style="width:${Math.round(n / bm * 100)}%"></i></div><b>${n}</b></div>`).join("");
  const NOM = ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"];
  const kunlar = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i));
    return { nom: NOM[d.getDay()], soni: r.filter((f) => { const x = new Date(f.yaratilgan); x.setHours(0, 0, 0, 0); return +x === +d; }).length }; });
  const kmax = Math.max(1, ...kunlar.map((k) => k.soni));
  $id("kunlar").innerHTML = kunlar.map((k) => `<div class="kun"><b>${k.soni}</b><i style="height:${Math.round(k.soni / kmax * 100)}%"></i><small>${k.nom}</small></div>`).join("");
  const h = Object.keys(HOLATLAR).map((k) => r.filter((f) => f.holat === k).length); const j = Math.max(1, r.length);
  const a = h[0] / j * 100, b = a + h[1] / j * 100; const RANG = ["#f2b134", "#1d4f8f", "#158a52"];
  $id("halqa").style.background = `conic-gradient(${RANG[0]} 0 ${a}%, ${RANG[1]} ${a}% ${b}%, ${RANG[2]} ${b}% 100%)`;
  $id("halqa-jami").textContent = r.length;
  $id("holatlar").innerHTML = Object.values(HOLATLAR).map((v, i) => `<div class="ustun-qator" style="grid-template-columns:16px 1fr 40px"><i style="width:14px;height:14px;border-radius:4px;background:${RANG[i]}"></i><span>${e(v)}</span><b>${h[i]}</b></div>`).join("");
  const mm = [...MAHALLALAR, null].map((m) => { const x = r.filter((f) => (f.mahalla || null) === m); return { nom: m || "Ko'rsatilmagan", soni: x.length,
    ort: x.length ? x.reduce((s2, f) => s2 + f.baho, 0) / x.length : 0, hal: x.filter((f) => f.holat === "hal").length, sg: x.filter((f) => f.manba === "smartgaz").length }; })
    .filter((m) => m.soni).sort((p, q) => (p.nom === "Ko'rsatilmagan") - (q.nom === "Ko'rsatilmagan") || q.soni - p.soni);
  $id("mahallalar").innerHTML = mm.map((m) => `<tr><td><b>${e(m.nom)}</b></td><td>${m.soni}</td><td>${yulduzlar(Math.round(m.ort))} ${m.ort.toFixed(1)}</td><td>${m.hal} / ${m.soni}</td><td>${m.sg}</td></tr>`).join("");
}

function admin() {
  const kirgan = () => { try { return sessionStorage.getItem("fp_admin") === "1"; } catch { return false; } };
  if (!kirgan()) {
    $id("panel").hidden = true; $id("kirish").hidden = false;
    $id("admin-tugmalar").hidden = true;
    $id("kirish-forma").addEventListener("submit", (ev) => {
      ev.preventDefault();
      if ($id("login").value.trim() === "admin" && $id("parol").value === "admin123") {
        try { sessionStorage.setItem("fp_admin", "1"); } catch { /* */ }
        flash("Xush kelibsiz, Portal administratori"); location.href = "admin.html";
      } else { $id("kirish-xato").hidden = false; }
    });
    return;
  }
  $id("kirish").hidden = true; $id("panel").hidden = false;
  const r = fikrlar(); const holat = params.get("holat") || ""; const soz = (params.get("q") || "").trim().toLowerCase();
  const soni = { "": r.length, yangi: 0, korib: 0, hal: 0 }; r.forEach((f) => soni[f.holat]++);
  $id("statlar").innerHTML = `<div class="stat"><b>${soni.yangi}</b><span>yangi murojaatlar</span></div><div class="stat"><b>${soni.korib}</b><span>ko'rib chiqilmoqda</span></div>
    <div class="stat"><b>${soni.hal}</b><span>hal qilingan</span></div><div class="stat"><b>${r.filter((f) => !f.javob && f.holat !== "hal").length}</b><span>javob kutayotganlar</span></div>`;
  $id("yorliqlar").innerHTML = [["", "Hammasi"], ...Object.entries(HOLATLAR)].map(([k, v]) => `<a href="admin.html${k ? "?holat=" + k : ""}"${holat === k ? ' class="faol"' : ""}>${e(v)} (${soni[k]})</a>`).join("");
  $id("aq").value = params.get("q") || ""; $id("aholat").value = holat; $id("aholat").disabled = !holat;
  const tartib = { yangi: 0, korib: 1, hal: 2 };
  const ro = r.filter((f) => (!holat || f.holat === holat) && (!soz || [f.mavzu, f.xabar, f.ism, f.mahalla, f.buyurtma, "f-" + f.id].join(" ").toLowerCase().includes(soz)))
    .sort((a, b) => tartib[a.holat] - tartib[b.holat] || b.yaratilgan - a.yaratilgan);
  $id("admin-royxat").innerHTML = ro.length ? ro.map((f) => `<article class="admin-fikr" id="f${f.id}"><div class="admin-fikr-matn"><div class="fikr-bosh"><div><b>#F-${f.id} · ${e(f.mavzu)}</b>
    <small>${e(f.ism)} · ${sanaVaqt(f.yaratilgan)} · ${e(katNomi(f.kategoria))}${f.mahalla ? " · " + e(f.mahalla) + " MFY" : ""}</small></div>${yulduzlar(f.baho)}</div>
    <p>${e(f.xabar)}</p><div style="display:flex;gap:6px;flex-wrap:wrap"><span class="holat ${f.holat}">${HOLATLAR[f.holat]}</span><span class="teg">👍 ${f.foydali}</span>
    ${f.manba === "smartgaz" ? `<span class="teg smartgaz">✔ ${e(f.buyurtma || "SmartGaz")}</span>` : ""}${f.javob ? `<span class="teg">Javob berilgan</span>` : ""}</div></div>
    <form class="admin-amal" data-id="${f.id}"><label>Holat<select name="holat">${Object.entries(HOLATLAR).map(([k, v]) => `<option value="${k}"${f.holat === k ? " selected" : ""}>${v}</option>`).join("")}</select></label>
    <label>Javob (foydalanuvchiga ko'rinadi)<textarea name="javob" rows="3" maxlength="1000" placeholder="Javob yozing…">${e(f.javob || "")}</textarea></label>
    <div class="admin-amal-tugmalar"><button class="tugma" type="submit" value="saqlash">Saqlash</button><button class="tugma xavfli" type="submit" value="ochirish" data-tasdiq="#F-${f.id} murojaatini butunlay o'chirasizmi?">O'chirish</button></div></form></article>`).join("")
    : `<p class="bosh-natija" style="display:block">Murojaat topilmadi.</p>`;
  $id("admin-royxat").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const fm = ev.target; const id = +fm.dataset.id; const amal = ev.submitter?.value || "saqlash";
    const all = fikrlar(); const f = all.find((x) => x.id === id);
    if (amal === "ochirish") { saqla(all.filter((x) => x.id !== id)); flash(`#F-${id} o'chirildi`); }
    else {
      const j = fm.javob.value.trim(); const yangiJavob = j && j !== (f.javob || "");
      f.holat = fm.holat.value; f.javob = j || null; f.javob_vaqti = j ? (yangiJavob ? Date.now() : f.javob_vaqti) : null;
      saqla(all); flash(`#F-${id} saqlandi${yangiJavob ? ", javob e'lon qilindi" : ""}`);
    }
    location.replace("admin.html" + location.search + "#f" + id); location.reload();
  });
  $id("csv").addEventListener("click", () => {
    const sat = [["Raqam", "Sana", "Ism", "Mahalla", "Kvitansiya", "Manba", "Kategoriya", "Baho", "Mavzu", "Matn", "Holat", "Javob", "Foydali"]]
      .concat(fikrlar().sort((a, b) => a.id - b.id).map((f) => ["F-" + f.id, sanaVaqt(f.yaratilgan), f.ism, f.mahalla || "", f.buyurtma || "", f.manba, katNomi(f.kategoria), f.baho, f.mavzu, f.xabar, HOLATLAR[f.holat], f.javob || "", f.foydali]));
    const csv = "\ufeff" + sat.map((q) => q.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "fikrlar_" + new Date().toLocaleDateString("sv-SE") + ".csv"; document.body.appendChild(a); a.click(); a.remove();
  });
  $id("chiqish").addEventListener("click", () => { try { sessionStorage.removeItem("fp_admin"); } catch { /* */ } flash("Tizimdan chiqdingiz"); location.href = "index.html"; });
  $id("tiklash").addEventListener("click", () => {
    if (!confirm("Barcha fikrlar o'chib, namuna ma'lumotlar qayta yaratiladi. Davom etasizmi?")) return;
    saqla(namuna()); try { localStorage.removeItem(KALIT + "_ovoz"); } catch { /* */ } flash("Namuna ma'lumotlar qayta yaratildi"); location.reload();
  });
}

({ bosh, forma, royxat, kuzatish, stat, admin })[SAHIFA]?.();
flashChiqar();
})();
