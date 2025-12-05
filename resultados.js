const CSV_RESUMEN_BASE =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vS6qufnR3W4Bo87svjSDnSc1dgN9DESpWtk-Py-_1XvLb-LdX2bGskNwJ-xpKP8V_QwWvc8aBHtskU1/pub?gid=749931577&single=true&output=csv";

const CSV_ANALISIS_BASE =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vS6qufnR3W4Bo87svjSDnSc1dgN9DESpWtk-Py-_1XvLb-LdX2bGskNwJ-xpKP8V_QwWvc8aBHtskU1/pub?gid=131982095&single=true&output=csv";

console.log("📊 Chart.js cargado correctamente.");

// ======================================================================
// FUNCIÓN PARA ELIMINAR CACHE DE GOOGLE SHEETS
// ======================================================================
function noCache(url) {
  return `${url}&t=${Date.now()}`;
}

// ======================================================================
// CSV PARSER ROBUSTO
// ======================================================================
function parseCSV(text) {
  console.log("📥 Parseando CSV…");
  return text
    .trim()
    .split("\n")
    .map(line => {
      const parts = [];
      let inside = false, cur = "";
      for (let ch of line) {
        if (ch === '"') inside = !inside;
        else if (ch === "," && !inside) { parts.push(cur.trim()); cur = ""; }
        else cur += ch;
      }
      parts.push(cur.trim());
      return parts;
    });
}

// ======================================================================
// COLORES LISTAS
// ======================================================================
const coloresListas = [
  "#1e88e5", "#ffb300", "#43a047", "#e53935",
  "#8e24aa", "#00acc1"
];


const imagenesListas = {
  "SIN ESFUERZO NO HAY EXITO": "Lista1.jpeg",
  "UTAM(UNION TRABAJO Y ACCION MODELISTA)": "Lista2.jpeg",
  "IDENTIDAD MODELISTA": "Lista3.jpeg",
  "MODELISTAS EN ACCION": "Lista4.jpeg"
};


let resumenChartInstance = null;
let gradosChartInstance = null;
let ganadorActual = null;

// ======================================================================
// 1️⃣ GRÁFICO RESUMEN — TOTAL DE VOTOS POR LISTA
// ======================================================================
async function drawResumenChart() {
  console.log("\n==============================");
  console.log("🔄 Actualizando gráfico RESUMEN…");
  console.log("==============================");

  try {
    const url = noCache(CSV_RESUMEN_BASE);
    console.log("🔗 Fetch URL:", url);

    const res = await fetch(url);
    console.log("📥 Estado FETCH:", res.status);

    const csv = await res.text();
    const parsed = parseCSV(csv);

    const rows = parsed.filter(r => r.length >= 2 && r[0]).slice(1);

    const labels = rows.map(r => r[0]);
    const values = rows.map(r => Number(r[1]));

    const maxVotos = Math.max(...values);
    ganadorActual = labels[values.indexOf(maxVotos)] ?? null;

    if (resumenChartInstance) resumenChartInstance.destroy();

    const ctx = document.getElementById("resumenChart").getContext("2d");

    resumenChartInstance = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [{
          label: "Votos",
          data: values,
          backgroundColor: coloresListas,
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 300 },
        scales: { y: { beginAtZero: true } },
        plugins: { legend: { display: false } }
      }
    });

  } catch (err) {
    console.error("❌ ERROR RESUMEN:", err);
    document.getElementById("resumen_chart_div").innerHTML =
      "<p style='color:red;text-align:center'>⚠️ Error cargando datos del resumen.</p>";
  }

  // 🔁 Actualización cada 30 segundos
  setTimeout(drawResumenChart, 30000);
}

// ======================================================================
// 2️⃣ GRÁFICO POR GRADOS — PARTICIPACIÓN
// ======================================================================
async function drawGradosChart() {
  console.log("\n==============================");
  console.log("🔄 Actualizando gráfico GRADOS…");
  console.log("==============================");

  try {
    const url = noCache(CSV_ANALISIS_BASE);
    const res = await fetch(url);
    const csv = await res.text();

    const rows = parseCSV(csv);

    const listas = rows[0].slice(1);
    const grados = rows.slice(1).map(r => r[0]);
    const valores = rows.slice(1).map(r =>
      r.slice(1).map(v => Number(v))
    );

    if (gradosChartInstance) gradosChartInstance.destroy();

    const ctx = document.getElementById("gradosChart").getContext("2d");

    gradosChartInstance = new Chart(ctx, {
      type: "bar",
      data: {
        labels: grados,
        datasets: listas.map((lista, i) => ({
          label: lista,
          data: valores.map(v => v[i]),
          backgroundColor: coloresListas[i % coloresListas.length]
        }))
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 300 },
        scales: { y: { beginAtZero: true } },
        plugins: { legend: { position: "top" } }
      }
    });

  } catch (err) {
    console.error("❌ ERROR GRADOS:", err);
    document.getElementById("grados_chart_div").innerHTML =
      "<p style='color:red;text-align:center'>⚠️ Error cargando participación por grado.</p>";
  }

  // 🔁 Actualización cada 30 segundos
  setTimeout(drawGradosChart, 30000);
}

// ======================================================================
// ⭐ MOSTRAR GANADOR
// ======================================================================
function mostrarGanador() {
  if (!ganadorActual) return alert("⚠️ Aún no hay ganador.");

  document.getElementById("winnerName").innerHTML = `🏆 ${ganadorActual}`;

  const imgName = imagenesListas[ganadorActual] ?? null;

  if (imgName) {
    document.getElementById("winnerImage").src = `./logos/${imgName}`;
    document.getElementById("winnerImage").style.display = "block";
  } else {
    document.getElementById("winnerImage").style.display = "none";
  }

  document.getElementById("winnerModal").style.display = "flex";

  iniciarConfeti(); // ⭐ AHORA SÍ SE ACTIVA EL CONFETI
}


function cerrarGanador() {
  document.getElementById("winnerModal").style.display = "none";

}

/* ==============================================================
   ⭐ CONFETTI — explosión inicial + lluvia continua
 ============================================================== */

let confettiInterval = null;
let confettiInstance = null;

function iniciarConfeti() {
  detenerConfeti();

  const canvas = document.getElementById("confettiCanvas");

  confettiInstance = confetti.create(canvas, {
    resize: true,
    useWorker: true
  });

  /* 🎇 1) EXPLOSIÓN INICIAL — al abrir el modal */
  confettiInstance({
    particleCount: 250,
    startVelocity: 55,
    spread: 95,
    ticks: 240,
    scalar: 2.0,       // partículas grandes
    origin: { x: 0.5, y: 0.55 } // centrado detrás del modal
  });

  /* 🎉 2) Lluvia continua */
  confettiInterval = setInterval(() => {
    confettiInstance({
      particleCount: 90,
      spread: 160,
      startVelocity: 35,
      gravity: 1.0,
      scalar: 1.6,
      ticks: 280,
      origin: {
        x: Math.random(),
        y: -0.2
      }
    });
  }, 280);
}

function detenerConfeti() {
  if (confettiInterval) {
    clearInterval(confettiInterval);
    confettiInterval = null;
  }
}

// ======================================================================
// 🚀 INICIO
// ======================================================================
drawResumenChart();
drawGradosChart();
