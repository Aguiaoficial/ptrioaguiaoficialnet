// PT-RIO approximate draw times (HH:MM)
const HORARIOS = [
  { time: "09:20", nome: "PPT" },
  { time: "11:20", nome: "PTM" },
  { time: "14:20", nome: "PT" },
  { time: "16:20", nome: "PTV" },
  { time: "18:20", nome: "PTN" },
  { time: "21:30", nome: "Coruja" }
];

const BICHOS = [
  "Avestruz", "Águia", "Burro", "Borboleta", "Cachorro",
  "Cabra", "Carneiro", "Camelo", "Cobra", "Coelho",
  "Cavalo", "Elefante", "Galo", "Gato", "Jacaré",
  "Leão", "Macaco", "Porco", "Pavão", "Peru",
  "Touro", "Tigre", "Urso", "Veado", "Vaca"
];

function getTodayKey() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function seededRandom(seed) {
  let x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function generatePalpite(dateKey, slotIndex) {
  const seed = parseInt(dateKey.replace(/-/g, "")) + slotIndex * 7919;
  const r1 = seededRandom(seed);
  const r2 = seededRandom(seed + 1);
  const milhar = String(Math.floor(r1 * 10000)).padStart(4, "0");
  const grupo = Math.floor(r2 * 25) + 1;
  const bicho = BICHOS[grupo - 1];
  return { milhar, grupo, bicho, slotIndex, dateKey };
}

function getCurrentAndNextSlot() {
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  let nextIndex = 0;
  let previousIndex = -1;

  for (let i = 0; i < HORARIOS.length; i++) {
    const [h, m] = HORARIOS[i].time.split(":").map(Number);
    const slotMinutes = h * 60 + m;
    if (currentMinutes < slotMinutes) {
      nextIndex = i;
      previousIndex = i - 1;
      break;
    }
    if (i === HORARIOS.length - 1) {
      nextIndex = 0; // next day
      previousIndex = HORARIOS.length - 1;
    }
  }
  return { nextIndex, previousIndex, currentMinutes };
}

function loadStorage() {
  try {
    return JSON.parse(localStorage.getItem("ptrio_palpites") || "{}");
  } catch {
    return {};
  }
}

function saveStorage(data) {
  localStorage.setItem("ptrio_palpites", JSON.stringify(data));
}

function updatePalpites() {
  const dateKey = getTodayKey();
  const storage = loadStorage();
  if (!storage[dateKey]) storage[dateKey] = {};

  const { nextIndex, previousIndex } = getCurrentAndNextSlot();
  const nextSlot = HORARIOS[nextIndex];

  // Generate and lock next palpite if not yet generated
  if (!storage[dateKey][nextIndex]) {
    storage[dateKey][nextIndex] = generatePalpite(dateKey, nextIndex);
    saveStorage(storage);
  }

  const palpite = storage[dateKey][nextIndex];
  document.getElementById("proximo-horario").textContent = nextSlot.time + " • " + nextSlot.nome;
  document.getElementById("palpite-texto").textContent = palpite.milhar;
  document.getElementById("palpite-bicho").textContent = `Grupo ${String(palpite.grupo).padStart(2, "0")} • ${palpite.bicho}`;

  // Previous for BINGO
  const bingoSection = document.getElementById("bingo-section");
  const historicoDiv = document.getElementById("historico");
  historicoDiv.innerHTML = "";

  if (previousIndex >= 0 && storage[dateKey][previousIndex]) {
    const prev = storage[dateKey][previousIndex];
    const prevSlot = HORARIOS[previousIndex];

    // Check if marked as hit
    if (prev.hit) {
      bingoSection.classList.remove("hidden");
      document.getElementById("bingo-texto").textContent =
        `Acertou no ${prevSlot.time} (${prevSlot.nome})! Palpite: ${prev.milhar} • ${prev.bicho}`;
    } else {
      bingoSection.classList.add("hidden");
    }

    const item = document.createElement("div");
    item.className = "historico-item";
    item.innerHTML = `
      <span>${prevSlot.time} • ${prev.milhar} • ${prev.bicho}</span>
      <button onclick="marcarBingo('${dateKey}', ${previousIndex})" style="background:#00c853;color:#000;border:none;padding:4px 10px;border-radius:6px;font-weight:600;cursor:pointer;">
        ${prev.hit ? "BINGO!" : "Marcar BINGO"}
      </button>
    `;
    historicoDiv.appendChild(item);
  } else {
    bingoSection.classList.add("hidden");
  }

  // Show other past of the day
  Object.keys(storage[dateKey] || {}).forEach(idx => {
    const i = parseInt(idx);
    if (i !== nextIndex && i !== previousIndex && storage[dateKey][i]) {
      const p = storage[dateKey][i];
      const slot = HORARIOS[i];
      const item = document.createElement("div");
      item.className = "historico-item";
      item.innerHTML = `<span>${slot.time} • ${p.milhar} • ${p.bicho}</span>`;
      historicoDiv.appendChild(item);
    }
  });
}

function marcarBingo(dateKey, slotIndex) {
  const storage = loadStorage();
  if (storage[dateKey] && storage[dateKey][slotIndex]) {
    storage[dateKey][slotIndex].hit = true;
    saveStorage(storage);
    updatePalpites();
  }
}

// JOGAR modal
document.getElementById("jogar-btn").addEventListener("click", () => {
  document.getElementById("iframe-modal").classList.remove("hidden");
});

document.getElementById("fechar-modal").addEventListener("click", () => {
  document.getElementById("iframe-modal").classList.add("hidden");
});

// Init
updatePalpites();
setInterval(updatePalpites, 60000); // refresh every minute
