// ===== Fikr bildirish portali — asosiy skript =====

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

// --- XSS himoyasi: foydalanuvchi matnini HTML sifatida emas, oddiy matn sifatida chiqarish ---
function xavfsiz(matn) {
  return String(matn).replace(/[&<>"']/g, b => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[b]));
}

function yulduzlar(baho) {
  return `<span class="yulduzlar" title="${baho} / 5">${"★".repeat(baho)}<span class="bosh">${"★".repeat(5 - baho)}</span></span>`;
}

function sanaMatni(iso) {
  const d = new Date(iso);
  const farq = Math.floor((Date.now() - d) / 86400000);
  if (farq === 0) return "Bugun";
  if (farq === 1) return "Kecha";
  if (farq < 7) return farq + " kun oldin";
  return d.toLocaleDateString("uz-UZ");
}

// --- Bildirishnoma ---
function xabarBer(matn) {
  let t = $(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
  t.textContent = matn;
  t.classList.add("korinsin");
  clearTimeout(t._vaqt);
  t._vaqt = setTimeout(() => t.classList.remove("korinsin"), 2500);
}

// --- Fikr kartasi ---
function fikrKartasi(f) {
  const bosh = f.ism === "Anonim" ? "?" : xavfsiz(f.ism.trim()[0].toUpperCase());
  return `
    <article class="fikr">
      <div class="fikr-bosh">
        <div class="muallif"><div class="avatar">${bosh}</div>
          <div><b>${xavfsiz(f.ism)}</b><small>${sanaMatni(f.sana)} · #F-${f.id}</small></div></div>
        ${yulduzlar(f.baho)}
      </div>
      <h3>${xavfsiz(f.mavzu)}</h3>
      <p>${xavfsiz(f.xabar)}</p>
      <div class="fikr-oyoq">
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <span class="teg">${KATEGORIYALAR[f.kategoriya]}</span>
          <span class="holat ${f.holat}">${HOLATLAR[f.holat]}</span>
        </div>
        <button class="foydali" data-foydali="${f.id}">👍 Foydali · ${f.foydali}</button>
      </div>
    </article>`;
}

// --- Mavzu (kunduzgi / tungi rejim) ---
function mavzuniSozla() {
  let mavzu = "kun";
  try { mavzu = localStorage.getItem("mavzu") || "kun"; } catch (e) {}
  const qolla = m => {
    document.documentElement.dataset.mavzu = m;
    const t = $(".mavzu-tugma"); if (t) t.textContent = m === "tun" ? "☀️" : "🌙";
  };
  qolla(mavzu);
  $(".mavzu-tugma")?.addEventListener("click", () => {
    mavzu = mavzu === "tun" ? "kun" : "tun";
    qolla(mavzu);
    try { localStorage.setItem("mavzu", mavzu); } catch (e) {}
  });
}

// --- Menyu ---
function menyuniSozla() {
  $(".menyu-tugma")?.addEventListener("click", () => $(".menyu").classList.toggle("ochiq"));
  const joriy = location.pathname.split("/").pop() || "index.html";
  $$(".menyu a").forEach(a => a.classList.toggle("faol", a.getAttribute("href") === joriy));
}

// --- Umumiy statistika hisoblash ---
function statistika(royxat) {
  const soni = royxat.length;
  const ortacha = soni ? royxat.reduce((s, f) => s + f.baho, 0) / soni : 0;
  const mamnun = soni ? Math.round(royxat.filter(f => f.baho >= 4).length / soni * 100) : 0;
  const hal = soni ? Math.round(royxat.filter(f => f.holat === "hal").length / soni * 100) : 0;
  return { soni, ortacha, mamnun, hal };
}

// --- Bosh sahifa ---
function boshSahifa() {
  if (!$("#songgi")) return;
  const royxat = fikrlarniOl();
  const s = statistika(royxat);
  $("#st-soni").textContent = s.soni;
  $("#st-ortacha").textContent = s.ortacha.toFixed(1) + " / 5";
  $("#st-mamnun").textContent = s.mamnun + "%";
  $("#st-hal").textContent = s.hal + "%";
  $("#songgi").innerHTML = royxat.slice(0, 3).map(fikrKartasi).join("");
  // Tezkor baho: yulduzni bosganda forma shu baho bilan ochiladi
  $$("#tezkor-baho button").forEach(b => b.addEventListener("click", () => location.href = "fikr.html?baho=" + b.dataset.baho));
}

// --- Fikrlar ro'yxati sahifasi ---
function fikrlarSahifasi() {
  if (!$("#fikrlar")) return;
  $("#f-kategoriya").innerHTML = `<option value="">Barcha kategoriyalar</option>` +
    Object.entries(KATEGORIYALAR).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  const chiz = () => {
    const soz = $("#f-qidiruv").value.toLowerCase().trim();
    const kat = $("#f-kategoriya").value;
    const baho = +$("#f-baho").value;
    const tartib = $("#f-tartib").value;
    let natija = fikrlarniOl().filter(f =>
      (!kat || f.kategoriya === kat) &&
      (!baho || f.baho === baho) &&
      (!soz || (f.mavzu + " " + f.xabar + " " + f.ism).toLowerCase().includes(soz)));
    const saralash = {
      yangi: (a, b) => new Date(b.sana) - new Date(a.sana),
      eski: (a, b) => new Date(a.sana) - new Date(b.sana),
      yuqori: (a, b) => b.baho - a.baho,
      past: (a, b) => a.baho - b.baho,
      foydali: (a, b) => b.foydali - a.foydali
    };
    natija.sort(saralash[tartib]);
    $("#fikrlar").innerHTML = natija.map(fikrKartasi).join("");
    $("#natija-soni").textContent = natija.length;
    $("#bosh-natija").style.display = natija.length ? "none" : "block";
  };
  ["#f-qidiruv", "#f-kategoriya", "#f-baho", "#f-tartib"].forEach(s => $(s).addEventListener("input", chiz));
  chiz();
}

// --- "Foydali" tugmasi (har bir fikrga bir marta) ---
document.addEventListener("click", e => {
  const t = e.target.closest("[data-foydali]");
  if (!t) return;
  const id = +t.dataset.foydali;
  let bosilgan = [];
  try { bosilgan = JSON.parse(localStorage.getItem("foydali") || "[]"); } catch (er) {}
  if (bosilgan.includes(id)) { xabarBer("Siz bu fikrga ovoz bergansiz"); return; }
  const royxat = fikrlarniOl();
  const f = royxat.find(x => x.id === id);
  f.foydali++;
  fikrlarniSaqla(royxat);
  bosilgan.push(id);
  try { localStorage.setItem("foydali", JSON.stringify(bosilgan)); } catch (er) {}
  t.textContent = "👍 Foydali · " + f.foydali;
  t.classList.add("faol");
  xabarBer("Rahmat! Ovozingiz hisobga olindi");
});

// --- Fikr bildirish formasi ---
function fikrFormasi() {
  const forma = $("#fikr-forma");
  if (!forma) return;
  let baho = +(new URLSearchParams(location.search).get("baho")) || 0;

  // Yulduzli baho
  const yulduzQur = () => {
    $$("#baho button").forEach(b => b.classList.toggle("yongan", +b.dataset.baho <= baho));
    $("#baho-izoh").textContent = baho ? BAHO_IZOH[baho] : "Baho tanlang";
  };
  $("#baho").innerHTML = [1, 2, 3, 4, 5].map(n => `<button type="button" data-baho="${n}" aria-label="${n} yulduz">★</button>`).join("");
  $$("#baho button").forEach(b => {
    b.addEventListener("click", () => { baho = +b.dataset.baho; yulduzQur(); tekshir("baho"); });
    b.addEventListener("mouseenter", () => $$("#baho button").forEach(x => x.classList.toggle("yongan", +x.dataset.baho <= +b.dataset.baho)));
  });
  $("#baho").addEventListener("mouseleave", yulduzQur);
  yulduzQur();

  // Kategoriyalar ro'yxati
  $("#kategoriya").innerHTML = `<option value="">— Tanlang —</option>` +
    Object.entries(KATEGORIYALAR).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");

  // Belgilar sanog'i
  const MAKS = 500;
  $("#xabar").addEventListener("input", () => {
    const n = $("#xabar").value.length;
    $("#sanoq").textContent = `${n} / ${MAKS}`;
    $("#sanoq").style.color = n > MAKS ? "var(--xato)" : "";
  });

  // Anonim rejim: ism maydonini o'chirish
  $("#anonim").addEventListener("change", e => {
    $("#ism").disabled = e.target.checked;
    if (e.target.checked) { $("#ism").value = ""; $("#ism").closest(".maydon").classList.remove("xato"); }
  });

  // Tekshirish qoidalari
  const qoidalar = {
    ism: () => $("#anonim").checked || $("#ism").value.trim().length >= 2 || "Ismingizni kiriting yoki «Anonim» ni belgilang",
    email: () => { const v = $("#email").value.trim(); return !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || "Elektron pochta noto'g'ri kiritilgan"; },
    kategoriya: () => $("#kategoriya").value !== "" || "Kategoriyani tanlang",
    baho: () => baho > 0 || "Iltimos, 1 dan 5 gacha baho bering",
    mavzu: () => $("#mavzu").value.trim().length >= 3 || "Mavzu kamida 3 ta belgidan iborat bo'lsin",
    xabar: () => { const n = $("#xabar").value.trim().length; return (n >= 10 && n <= MAKS) || (n < 10 ? "Fikringizni batafsilroq yozing (kamida 10 ta belgi)" : `Matn ${MAKS} belgidan oshmasin`); },
    rozilik: () => $("#rozilik").checked || "Shartlarga rozilik bildiring"
  };
  function tekshir(nom) {
    const natija = qoidalar[nom]();
    const maydon = $(`[data-maydon="${nom}"]`);
    maydon.classList.toggle("xato", natija !== true);
    maydon.querySelector(".xato-matn").textContent = natija === true ? "" : natija;
    return natija === true;
  }
  Object.keys(qoidalar).forEach(nom => {
    const el = $("#" + nom); if (!el) return;
    el.addEventListener(el.type === "checkbox" || el.tagName === "SELECT" ? "change" : "blur", () => tekshir(nom));
    el.addEventListener("input", () => { if ($(`[data-maydon="${nom}"]`).classList.contains("xato")) tekshir(nom); });
  });

  forma.addEventListener("submit", e => {
    e.preventDefault();
    const hammasi = Object.keys(qoidalar).map(tekshir).every(Boolean);
    if (!hammasi) { forma.querySelector(".xato")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    const id = fikrQosh({
      ism: $("#anonim").checked ? "Anonim" : $("#ism").value.trim(),
      email: $("#email").value.trim(),
      kategoriya: $("#kategoriya").value,
      baho,
      mavzu: $("#mavzu").value.trim(),
      xabar: $("#xabar").value.trim()
    });
    forma.style.display = "none";
    $("#raqam").textContent = "#F-" + id;
    $(".muvaffaqiyat").classList.add("korinsin");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  $("#yana").addEventListener("click", () => {
    forma.reset(); baho = 0; yulduzQur(); $("#ism").disabled = false; $("#sanoq").textContent = "0 / 500";
    forma.style.display = ""; $(".muvaffaqiyat").classList.remove("korinsin");
  });
}

// --- Statistika sahifasi ---
function statistikaSahifasi() {
  if (!$("#kat-grafik")) return;
  const royxat = fikrlarniOl();
  const s = statistika(royxat);
  $("#st-soni").textContent = s.soni;
  $("#st-ortacha").textContent = s.ortacha.toFixed(1);
  $("#st-mamnun").textContent = s.mamnun + "%";
  $("#st-hal").textContent = s.hal + "%";

  // Kategoriyalar bo'yicha
  const katSoni = Object.keys(KATEGORIYALAR).map(k => [k, royxat.filter(f => f.kategoriya === k).length]);
  const katMaks = Math.max(1, ...katSoni.map(x => x[1]));
  $("#kat-grafik").innerHTML = katSoni.map(([k, n]) => `
    <div class="ustun-qator"><span>${KATEGORIYALAR[k]}</span><div class="ustun"><i data-w="${n / katMaks * 100}"></i></div><b>${n}</b></div>`).join("");

  // Baholar taqsimoti
  const bahoMaks = Math.max(1, ...[1, 2, 3, 4, 5].map(b => royxat.filter(f => f.baho === b).length));
  $("#baho-grafik").innerHTML = [5, 4, 3, 2, 1].map(b => {
    const n = royxat.filter(f => f.baho === b).length;
    return `<div class="ustun-qator"><span>${"★".repeat(b)}</span><div class="ustun sariq"><i data-w="${n / bahoMaks * 100}"></i></div><b>${n}</b></div>`;
  }).join("");

  // Oxirgi 7 kun
  const kunNomlari = ["Yak", "Dush", "Sesh", "Chor", "Pay", "Jum", "Shan"];
  const kunlar = [...Array(7)].map((_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i));
    const n = royxat.filter(f => { const x = new Date(f.sana); x.setHours(0, 0, 0, 0); return +x === +d; }).length;
    return { nom: kunNomlari[d.getDay()], n };
  });
  const kunMaks = Math.max(1, ...kunlar.map(k => k.n));
  $("#kun-grafik").innerHTML = kunlar.map(k => `<div class="kun"><b>${k.n}</b><i data-h="${k.n / kunMaks * 100}"></i><small>${k.nom}</small></div>`).join("");

  // Holatlar halqasi (conic-gradient)
  const h = Object.keys(HOLATLAR).map(k => royxat.filter(f => f.holat === k).length);
  const jami = Math.max(1, s.soni);
  const a = h[0] / jami * 100, b = a + h[1] / jami * 100;
  $("#halqa-jami").textContent = s.soni;
  $("#halqa").style.background = `conic-gradient(#f4b63f 0 ${a}%, #4a7fd4 ${a}% ${b}%, #2e9e63 ${b}% 100%)`;
  $("#halqa-izoh").innerHTML = Object.values(HOLATLAR).map((v, i) =>
    `<div class="ustun-qator" style="grid-template-columns:16px 1fr 40px"><i style="width:14px;height:14px;border-radius:4px;background:${["#f4b63f", "#4a7fd4", "#2e9e63"][i]}"></i><span>${v}</span><b>${h[i]}</b></div>`).join("");

  // Animatsiya: ustunlarni o'stirish
  requestAnimationFrame(() => setTimeout(() => {
    $$("[data-w]").forEach(el => el.style.width = el.dataset.w + "%");
    $$("[data-h]").forEach(el => el.style.height = el.dataset.h + "%");
  }, 50));
}

// --- FAQ ---
function faqniSozla() {
  $$(".faq-savol").forEach(s => s.addEventListener("click", () => s.parentElement.classList.toggle("ochiq")));
}

// --- Ishga tushirish ---
document.addEventListener("DOMContentLoaded", () => {
  mavzuniSozla();
  menyuniSozla();
  boshSahifa();
  fikrlarSahifasi();
  fikrFormasi();
  statistikaSahifasi();
  faqniSozla();
  const y = $("#yil"); if (y) y.textContent = new Date().getFullYear();
});
