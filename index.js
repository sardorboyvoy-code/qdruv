// ================= SUPABASE ULANISH =================
const SUPABASE_URL = "https://jqwckwmsmiieaptqligc.supabase.co";
const SUPABASE_KEY = "sb_publishable_HzrGVUPht9qNLOci6SIZyA_1F-XPROA";

const { createClient } = window.supabase;
const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

// ================= YORDAMCHILAR =================
function fmtSom(n) {
  if (n == null || isNaN(n)) return "0";
  return Number(n).toLocaleString("ru-RU").replace(/,/g, " ");
}

function toast(msg, tur = "info") {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.background = tur === "error" ? "#e53935" : tur === "ok" ? "#2e7d32" : "#333";
  el.style.opacity = "1";
  clearTimeout(el._t);
  el._t = setTimeout(() => (el.style.opacity = "0"), 2500);
}

// ================= TEMA =================
function temaYangila() {
  const joriy = localStorage.getItem("tema") || "tungi";
  document.documentElement.setAttribute("data-tema", joriy);
  document.getElementById("tema-tugma").textContent = joriy === "tungi" ? "☀️" : "🌙";
  document.querySelector('meta[name="theme-color"]').content = joriy === "tungi" ? "#0a0e14" : "#f5f7fa";
}

document.getElementById("tema-tugma").addEventListener("click", () => {
  const joriy = document.documentElement.getAttribute("data-tema");
  const yangi = joriy === "tungi" ? "kunduz" : "tungi";
  localStorage.setItem("tema", yangi);
  temaYangila();
});

// ================= SOAT =================
function soatniYangila() {
  document.getElementById("soat").textContent = new Date().toTimeString().slice(0, 5);
}
setInterval(soatniYangila, 1000);
soatniYangila();

// ================= GLOBAL =================
let barchaTavarlar = [];
let ustamaMap = {};

// ================= TAVARLARNI YUKLASH =================
async function tavarlarniYukla() {
  const { data, error } = await sb.from("tavarlar")
    .select("*, turlar(id, nomi)")
    .gt("soni", 0)
    .eq("arxiv", false)
    .order("kod");

  if (error) {
    console.error("Tavarlarni yuklashda xato:", error);
    toast("Xato: " + error.message, "error");
    return;
  }

  barchaTavarlar = data || [];

  const { data: u } = await sb.from("ustamalar").select("tur_id, foiz, qiymat");
  ustamaMap = {};
  (u || []).forEach(x => (ustamaMap[x.tur_id] = x));

  turFiltrniYangila();
  markaFiltrniYangila();
  rangFiltrniYangila();
  qidir();
}

// ================= SOTUV NARXI =================
function sotuvNarxHisobla(t) {
  const u = ustamaMap[t.tur_id];
  if (!u) return t.tan_narx || 0;
  let narx = Number(t.tan_narx) || 0;
  if (u.foiz > 0) narx += narx * (Number(u.foiz) / 100);
  if (u.qiymat > 0) narx += Number(u.qiymat);
  return Math.round(narx);
}

// ================= TUR FILTRI =================
function turFiltrniYangila() {
  const sel = document.getElementById("f-tur");
  const joriy = sel.value;

  const turMap = {};
  barchaTavarlar.forEach(t => {
    if (t.turlar && t.turlar.id && t.turlar.nomi) {
      turMap[t.turlar.id] = t.turlar.nomi;
    }
  });

  sel.innerHTML = `<option value="">— Barchasi —</option>` +
    Object.entries(turMap)
      .sort((a, b) => a[1].localeCompare(b[1]))
      .map(([id, nomi]) => `<option value="${id}">${nomi}</option>`)
      .join("");

  if (joriy && turMap[joriy]) sel.value = joriy;
}

// ================= MARKA FILTRI =================
function markaFiltrniYangila() {
  const turId = document.getElementById("f-tur").value;
  const sel = document.getElementById("f-marka");
  const joriy = sel.value;

  const markalar = new Set();
  barchaTavarlar.forEach(t => {
    if (turId && String(t.tur_id) !== String(turId)) return;
    if (t.marka) markalar.add(t.marka);
  });

  sel.innerHTML = `<option value="">— Barchasi —</option>` +
    [...markalar].sort().map(m => `<option value="${m}">${m}</option>`).join("");

  if (joriy && [...markalar].includes(joriy)) sel.value = joriy;
  else sel.value = "";
}

// ================= RANG FILTRI =================
function rangFiltrniYangila() {
  const turId = document.getElementById("f-tur").value;
  const marka = document.getElementById("f-marka").value;
  const sel = document.getElementById("f-rang");
  const joriy = sel.value;

  const ranglar = new Set();
  barchaTavarlar.forEach(t => {
    if (turId && String(t.tur_id) !== String(turId)) return;
    if (marka && t.marka !== marka) return;
    if (t.rang) ranglar.add(t.rang);
  });

  sel.innerHTML = `<option value="">— Barchasi —</option>` +
    [...ranglar].sort().map(r => `<option value="${r}">${r}</option>`).join("");

  if (joriy && [...ranglar].includes(joriy)) sel.value = joriy;
  else sel.value = "";
}

// ================= ASOSIY QIDIRUV =================
function qidir() {
  const turId = document.getElementById("f-tur").value;
  const marka = document.getElementById("f-marka").value;
  const rang = document.getElementById("f-rang").value;
  const holati = document.getElementById("f-holati").value;
  const matn = document.getElementById("q-input").value;

  let natija = [...barchaTavarlar];

  if (turId) natija = natija.filter(t => String(t.tur_id) === String(turId));
  if (marka) natija = natija.filter(t => t.marka === marka);
  if (rang) natija = natija.filter(t => t.rang === rang);
  if (holati) {
    if (holati === "yangi") {
      natija = natija.filter(t => !t.holati || t.holati === "yangi");
    } else {
      natija = natija.filter(t => t.holati === holati);
    }
  }

  if (matn.trim()) {
    const sozlar = matn.toLowerCase().trim().split(/\s+/).filter(Boolean);
    for (const soz of sozlar) {
      natija = natija.filter(t => {
        const m = [t.kod, t.model, t.marka, t.turlar?.nomi]
          .filter(Boolean).join(" ").toLowerCase();
        return m.includes(soz);
      });
    }
  }

  // Jadval
  const tbody = document.getElementById("natija-tbody");
  if (!natija.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="bosh">Natija topilmadi</td></tr>`;
    return;
  }

  tbody.innerHTML = natija.map(t => {
    const holatiMatn = !t.holati || t.holati === "yangi" ? "Yangi" : "Ishlatilgan";
    const holatiClass = !t.holati || t.holati === "yangi" ? "holati-yangi" : "holati-ishlatilgan";
    const narx = sotuvNarxHisobla(t);
    return `<tr>
      <td class="kod">${t.kod}</td>
      <td>
        <div class="model-nom">${t.model || "—"}</div>
        ${t.marka ? `<div class="marka-nom">${t.marka}</div>` : ""}
      </td>
      <td class="rang-nom">${t.rang || "—"}</td>
      <td class="${holatiClass}">${holatiMatn}</td>
      <td class="markaz">${t.soni}</td>
      <td class="ong">${fmtSom(narx)}</td>
    </tr>`;
  }).join("");
}

// ================= HODISALAR =================
document.getElementById("f-tur").addEventListener("change", () => {
  markaFiltrniYangila();
  rangFiltrniYangila();
  qidir();
});

document.getElementById("f-marka").addEventListener("change", () => {
  rangFiltrniYangila();
  qidir();
});

document.getElementById("f-rang").addEventListener("change", qidir);
document.getElementById("f-holati").addEventListener("change", qidir);

let qTimer = null;
document.getElementById("q-input").addEventListener("input", () => {
  clearTimeout(qTimer);
  qTimer = setTimeout(qidir, 200);
});

document.getElementById("q-tozalash").addEventListener("click", () => {
  document.getElementById("q-input").value = "";
  document.getElementById("f-tur").value = "";
  document.getElementById("f-marka").value = "";
  document.getElementById("f-rang").value = "";
  document.getElementById("f-holati").value = "";
  markaFiltrniYangila();
  rangFiltrniYangila();
  qidir();
});

// ================= ISHGA TUSHIRISH =================
temaYangila();
tavarlarniYukla();
