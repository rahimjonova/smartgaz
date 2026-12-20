// ===== FikrPortal — brauzer tomonidagi skript =====
// Asosiy tekshiruv serverda (PHP) bajariladi. Bu yerdagi tekshiruv foydalanuvchiga
// xatoni forma yuborilmasdan oldin darhol ko'rsatish uchun (progressive enhancement).

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

// --- Kunduzgi / tungi rejim (tanlov localStorage'da saqlanadi) ---
(function mavzu() {
  const tugma = $(".mavzu-tugma");
  const qolla = m => {
    if (m === "tun") document.documentElement.dataset.mavzu = "tun"; else delete document.documentElement.dataset.mavzu;
    if (tugma) tugma.textContent = m === "tun" ? "☀️" : "🌙";
  };
  let m = "kun";
  try { m = localStorage.getItem("mavzu") || "kun"; } catch (e) {}
  qolla(m);
  tugma?.addEventListener("click", () => {
    m = m === "tun" ? "kun" : "tun";
    qolla(m);
    try { localStorage.setItem("mavzu", m); } catch (e) {}
  });
})();

// --- Mobil menyu ---
$(".menyu-tugma")?.addEventListener("click", () => $(".menyu").classList.toggle("ochiq"));

// --- Bildirishnoma 4 soniyadan keyin yashirinadi ---
const toast = $(".toast.korinsin");
if (toast) setTimeout(() => toast.classList.remove("korinsin"), 4000);

// --- FAQ akkordeon ---
$$(".faq-savol").forEach(s => s.addEventListener("click", () => s.parentElement.classList.toggle("ochiq")));

// --- O'chirishdan oldin tasdiqlash ---
document.addEventListener("click", e => {
  const t = e.target.closest("[data-tasdiq]");
  if (t && !confirm(t.dataset.tasdiq)) e.preventDefault();
});

// --- Fikrlar filtri: ro'yxat tanlanganda forma avtomatik yuboriladi ---
$$("#filtr select").forEach(s => s.addEventListener("change", () => s.form.submit()));

// --- Fikr bildirish formasi ---
const forma = $("#fikr-forma");
if (forma) {
  const IZOH = ["", "Juda yomon", "Yomon", "O'rtacha", "Yaxshi", "A'lo"];
  const izoh = $("#baho-izoh");
  const tanlanganBaho = () => +(forma.querySelector("input[name=baho]:checked")?.value || 0);
  $$("#baho input").forEach(r => r.addEventListener("change", () => { izoh.textContent = IZOH[r.value]; tekshir("baho"); }));

  // Belgilar sanog'i
  const xabar = $("#xabar"), sanoq = $("#sanoq"), MAKS = +xabar.dataset.maks;
  xabar.addEventListener("input", () => {
    const n = xabar.value.length;
    sanoq.textContent = `${n} / ${MAKS}`;
    sanoq.style.color = n > MAKS ? "var(--xato)" : "";
  });

  // Anonim: ism maydoni o'chiriladi
  $("#anonim").addEventListener("change", e => {
    $("#ism").disabled = e.target.checked;
    if (e.target.checked) { $("#ism").value = ""; tekshir("ism"); }
  });

  const qoidalar = {
    ism: () => $("#anonim").checked || $("#ism").value.trim().length >= 2 || "Ismingizni kiriting yoki «Anonim» ni belgilang",
    email: () => { const v = $("#email").value.trim(); return !v || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || "Elektron pochta noto'g'ri kiritilgan"; },
    kategoriya_id: () => $("#kategoriya_id").value !== "" || "Kategoriyani tanlang",
    baho: () => tanlanganBaho() > 0 || "Iltimos, 1 dan 5 gacha baho bering",
    mavzu: () => $("#mavzu").value.trim().length >= 3 || "Mavzu 3–80 belgidan iborat bo'lsin",
    xabar: () => { const n = xabar.value.trim().length; return n < 10 ? "Fikringizni batafsilroq yozing (kamida 10 ta belgi)" : n > MAKS ? `Matn ${MAKS} belgidan oshmasin` : true; },
    rozilik: () => $("#rozilik").checked || "Shartlarga rozilik bildiring"
  };
  function tekshir(nom) {
    const natija = qoidalar[nom]();
    const maydon = forma.querySelector(`[data-maydon="${nom}"]`);
    maydon.classList.toggle("xato", natija !== true);
    maydon.querySelector(".xato-matn").textContent = natija === true ? "" : natija;
    return natija === true;
  }
  Object.keys(qoidalar).forEach(nom => {
    const el = document.getElementById(nom);
    if (!el) return;
    el.addEventListener(el.type === "checkbox" || el.tagName === "SELECT" ? "change" : "blur", () => tekshir(nom));
    el.addEventListener("input", () => { if (el.closest(".maydon").classList.contains("xato")) tekshir(nom); });
  });
  forma.addEventListener("submit", e => {
    const hammasi = Object.keys(qoidalar).map(tekshir).every(Boolean);
    if (!hammasi) {
      e.preventDefault();
      forma.querySelector(".xato")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
}
