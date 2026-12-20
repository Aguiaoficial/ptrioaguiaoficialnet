const HORARIOS = [
  { time: "09:20", nome: "PPT" },
  { time: "11:20", nome: "PTM" },
  { time: "14:20", nome: "PT" },
  { time: "16:20", nome: "PTV" },
  { time: "18:20", nome: "PTN" },
  { time: "21:30", nome: "Coruja" }
];

const BICHOS = [
  "Avestruz","Águia","Burro","Borboleta","Cachorro",
  "Cabra","Carneiro","Camelo","Cobra","Coelho",
  "Cavalo","Elefante","Galo","Gato","Jacaré",
  "Leão","Macaco","Porco","Pavão","Peru",
  "Touro","Tigre","Urso","Veado","Vaca"
];

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function seededRandom(seed) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function generatePalpite(dateKey, slotIndex) {
  const seed = parseInt(dateKey.replace(/-/g, "")) + slotIndex * 7919;
  const milhar = String(Math.floor(seededRandom(seed) * 10000)).padStart(4, "0");
  const grupo = Math.floor(seededRandom(seed + 13) * 25) + 1;
  return { milhar, grupo, bicho: BICHOS[grupo - 1], slotIndex, dateKey };
}

function getNextAndPrevious() {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  let next = 0;
  let prev = -1;

  for (let i = 0; i < HORARIOS.length; i++) {
    const [h, m] = HORARIOS[i].time.split(":").map(Number);
    if (mins < h * 60 + m) {
      next = i;
      prev = i - 1;
      break;
    }
    if (i === HORARIOS.length - 1) {
      next = 0;
      prev = HORARIOS.length - 1;
    }
  }
  return { next, prev };
}

function loadStore() {
  try { return JSON.parse(localStorage.getItem("aguia_ptrio") || "{}"); }
  catch { return {}; }
}

function saveStore(data) {
  localStorage.setItem("aguia_ptrio", JSON.stringify(data));
}

function renderPalpites() {
  const dateKey = getTodayKey();
  const store = loadStore();
  if (!store[dateKey]) store[dateKey] = {};

  const { next, prev } = getNextAndPrevious();

  if (!store[dateKey][next]) {
    store[dateKey][next] = generatePalpite(dateKey, next);
    saveStore(store);
  }

  const p = store[dateKey][next];
  const slot = HORARIOS[next];

  document.getElementById("proximo-horario").textContent = `${slot.time} • ${slot.nome}`;
  document.getElementById("palpite-numero").textContent = p.milhar;
  document.getElementById("palpite-bicho").textContent = `Grupo ${String(p.grupo).padStart(2,"0")} • ${p.bicho}`;

  // Bingo
  const bingo = document.getElementById("bingo-section");
  const hist = document.getElementById("historico-palpites");
  hist.innerHTML = "";

  if (prev >= 0 && store[dateKey][prev]) {
    const prevP = store[dateKey][prev];
    const prevSlot = HORARIOS[prev];

    if (prevP.hit) {
      bingo.classList.remove("hidden");
      document.getElementById("bingo-texto").textContent =
        `Acertou no ${prevSlot.time} (${prevSlot.nome}) — ${prevP.milhar} • ${prevP.bicho}`;
    } else {
      bingo.classList.add("hidden");
    }

    const item = document.createElement("div");
    item.className = `historico-item ${prevP.hit ? "hit" : ""}`;
    item.innerHTML = `
      <div>
        <strong>${prevSlot.time}</strong> • ${prevP.milhar} • ${prevP.bicho}
      </div>
      <button class="btn-marcar ${prevP.hit ? "hit" : ""}" onclick="marcarHit('${dateKey}', ${prev})">
        ${prevP.hit ? "BINGO ✓" : "Marcar BINGO"}
      </button>
    `;
    hist.appendChild(item);
  } else {
    bingo.classList.add("hidden");
  }
}

window.marcarHit = function(dateKey, slot) {
  const store = loadStore();
  if (store[dateKey]?.[slot]) {
    store[dateKey][slot].hit = !store[dateKey][slot].hit;
    saveStore(store);
    renderPalpites();
  }
};

// Modal
const modal = document.getElementById("modal");
const fechar = document.getElementById("fechar-modal");
const backdrop = document.querySelector(".modal-backdrop");

document.getElementById("jogar-btn").addEventListener("click", () => {
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
});

function closeModal() {
  modal.classList.add("hidden");
  document.body.style.overflow = "";
}

fechar.addEventListener("click", closeModal);
backdrop.addEventListener("click", closeModal);

// Histórico
const dataInput = document.getElementById("data-historico");
const btnVer = document.getElementById("ver-historico");
const frameContainer = document.getElementById("historico-container");
const placeholder = document.getElementById("historico-placeholder");
const iframeHist = document.getElementById("iframe-historico");

// Set max date to today
const today = new Date().toISOString().split("T")[0];
dataInput.max = today;
dataInput.value = today;

btnVer.addEventListener("click", () => {
  const data = dataInput.value;
  if (!data) return;
  const url = `https://www.resultadofacil.com.br/resultados-pt-rio-do-dia-${data}`;
  iframeHist.src = url;
  frameContainer.classList.remove("hidden");
  placeholder.classList.add("hidden");
});

// Init
renderPalpites();
setInterval(renderPalpites, 30000);
