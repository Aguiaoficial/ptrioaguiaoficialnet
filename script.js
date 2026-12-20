const SLOTS = ["09:20","11:20","14:20","16:20","18:20","21:30"];

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function seedRand(seed) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function makePalpite(date, idx) {
  const s = parseInt(date.replace(/-/g, "")) + idx * 3571;
  const num = String(Math.floor(seedRand(s) * 10000)).padStart(4, "0");
  const grupo = Math.floor(seedRand(s + 7) * 25) + 1;
  const bichos = ["Avestruz","Águia","Burro","Borboleta","Cachorro","Cabra","Carneiro","Camelo","Cobra","Coelho","Cavalo","Elefante","Galo","Gato","Jacaré","Leão","Macaco","Porco","Pavão","Peru","Touro","Tigre","Urso","Veado","Vaca"];
  return { num, grupo, bicho: bichos[grupo-1] };
}

function getNextPrev() {
  const now = new Date();
  const m = now.getHours()*60 + now.getMinutes();
  let next = 0, prev = -1;
  for (let i = 0; i < SLOTS.length; i++) {
    const [h, min] = SLOTS[i].split(":").map(Number);
    if (m < h*60 + min) { next = i; prev = i-1; break; }
    if (i === SLOTS.length-1) { next = 0; prev = SLOTS.length-1; }
  }
  return { next, prev };
}

function load() {
  try { return JSON.parse(localStorage.getItem("lt_palpites") || "{}"); }
  catch { return {}; }
}
function save(d) { localStorage.setItem("lt_palpites", JSON.stringify(d)); }

function render() {
  const key = todayKey();
  const store = load();
  if (!store[key]) store[key] = {};
  const { next, prev } = getNextPrev();

  if (!store[key][next]) {
    store[key][next] = makePalpite(key, next);
    save(store);
  }
  const p = store[key][next];
  document.getElementById("next-slot").textContent = SLOTS[next];
  document.getElementById("palpite-num").textContent = p.num;
  document.getElementById("palpite-info").textContent = `Grupo ${String(p.grupo).padStart(2,"0")} • ${p.bicho}`;

  const bingo = document.getElementById("bingo-box");
  const hist = document.getElementById("palpite-history");
  hist.innerHTML = "";

  if (prev >= 0 && store[key][prev]) {
    const pp = store[key][prev];
    if (pp.hit) {
      bingo.classList.remove("hidden");
      document.getElementById("bingo-msg").textContent = `${SLOTS[prev]} — ${pp.num} • ${pp.bicho}`;
    } else bingo.classList.add("hidden");

    const div = document.createElement("div");
    div.className = "history-item";
    div.innerHTML = `
      <span>${SLOTS[prev]} • ${pp.num} • ${pp.bicho}</span>
      <button class="btn-mark ${pp.hit?'active':''}" onclick="toggleHit('${key}',${prev})">
        ${pp.hit ? "BINGO" : "Marcar"}
      </button>`;
    hist.appendChild(div);
  } else bingo.classList.add("hidden");
}

window.toggleHit = (k, i) => {
  const s = load();
  if (s[k]?.[i]) {
    s[k][i].hit = !s[k][i].hit;
    save(s);
    render();
  }
};

// Modal
const modal = document.getElementById("modal");
document.getElementById("btn-jogar").onclick = () => {
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
};
function closeM() {
  modal.classList.add("hidden");
  document.body.style.overflow = "";
}
document.getElementById("close-modal").onclick = closeM;
document.querySelector(".modal-overlay").onclick = closeM;

// Date filter (simple placeholder - opens lottotrivo with note)
document.getElementById("btn-load-date").onclick = () => {
  const d = document.getElementById("date-picker").value;
  if (!d) return;
  document.getElementById("date-results").innerHTML = `
    <p class="muted">Resultados de <strong>${d}</strong></p>
    <p style="margin-top:0.5rem">Para ver o histórico completo, acesse <a href="https://www.lottotrivo.net/" target="_blank" style="color:#22c55e">lottotrivo.net</a> e selecione a data desejada.</p>
  `;
};

const today = new Date().toISOString().split("T")[0];
document.getElementById("date-picker").max = today;
document.getElementById("date-picker").value = today;

render();
setInterval(render, 20000);
