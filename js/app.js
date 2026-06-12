/* Vocal Palace UI: exercise library + sing-along player. */

const engine = new AudioEngine();
let currentExercise = null;
let rafId = null;

const $ = (sel) => document.querySelector(sel);

/* ------------------------------------------------------------------ */
/* Library view                                                        */
/* ------------------------------------------------------------------ */

function difficultyBadge(level) {
  const d = DIFFICULTY[level];
  const dots = Array.from({ length: 5 }, (_, i) =>
    `<span class="dot ${i < level ? "filled" : ""}"></span>`).join("");
  return `<span class="badge difficulty" style="--diff-color:${d.color}">
            <span class="dots">${dots}</span> ${d.label}
          </span>`;
}

function renderLibrary(filter = "all") {
  const container = $("#library");
  container.innerHTML = "";
  const keys = filter === "all" ? Object.keys(CATEGORIES) : [filter];

  for (const key of keys) {
    const cat = CATEGORIES[key];
    const items = EXERCISES
      .filter((e) => e.category === key)
      .sort((a, b) => a.difficulty - b.difficulty);
    if (!items.length) continue;

    const section = document.createElement("section");
    section.className = "category";
    section.innerHTML = `
      <div class="category-header">
        <h2>${cat.icon} ${cat.name}</h2>
        <p>${cat.blurb}</p>
      </div>
      <div class="cards"></div>`;
    const cards = section.querySelector(".cards");

    items.forEach((ex, i) => {
      const card = document.createElement("button");
      card.className = "card";
      card.setAttribute("aria-label", `Open exercise: ${ex.title}`);
      card.innerHTML = `
        <div class="card-top">
          <span class="card-num">${i + 1}</span>
          <h3>${ex.title}</h3>
        </div>
        <p class="card-summary">${ex.summary}</p>
        <div class="card-meta">
          ${difficultyBadge(ex.difficulty)}
          <span class="badge duration">⏱ ${ex.minutes} min</span>
        </div>`;
      card.addEventListener("click", () => openPlayer(ex));
      cards.appendChild(card);
    });
    container.appendChild(section);
  }
}

function renderTabs() {
  const tabs = $("#tabs");
  const make = (key, label) => {
    const btn = document.createElement("button");
    btn.className = "tab";
    btn.dataset.key = key;
    btn.textContent = label;
    btn.addEventListener("click", () => {
      tabs.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
      btn.classList.add("active");
      renderLibrary(key);
    });
    tabs.appendChild(btn);
    return btn;
  };
  make("all", "All").classList.add("active");
  for (const [key, cat] of Object.entries(CATEGORIES)) make(key, `${cat.icon} ${cat.name}`);
}

/* ------------------------------------------------------------------ */
/* Player view                                                         */
/* ------------------------------------------------------------------ */

function openPlayer(ex) {
  currentExercise = ex;
  const cat = CATEGORIES[ex.category];
  $("#player-category").textContent = `${cat.icon} ${cat.name}`;
  $("#player-title").textContent = ex.title;
  $("#player-badges").innerHTML =
    `${difficultyBadge(ex.difficulty)} <span class="badge duration">⏱ ${ex.minutes} min</span>`;
  $("#player-listen").textContent = ex.listen;
  const ol = $("#player-steps");
  ol.innerHTML = "";
  for (const step of ex.steps) {
    const li = document.createElement("li");
    li.textContent = step;
    ol.appendChild(li);
  }
  resetPlayerState();
  $("#player-overlay").classList.add("open");
  document.body.style.overflow = "hidden";
}

function closePlayer() {
  engine.stop();
  stopUiLoop();
  currentExercise = null;
  $("#player-overlay").classList.remove("open");
  document.body.style.overflow = "";
}

function resetPlayerState() {
  engine.stop();
  stopUiLoop();
  $("#cue-main").textContent = "Press play to begin";
  $("#cue-sub").textContent = "";
  $("#progress-fill").style.width = "0%";
  $("#time-elapsed").textContent = "0:00";
  $("#time-total").textContent = `${currentExercise.minutes}:00`;
  setPlayButton("play");
}

function setPlayButton(mode) {
  const btn = $("#btn-play");
  btn.dataset.mode = mode;
  btn.innerHTML = mode === "pause" ? "⏸" : "▶";
  btn.setAttribute("aria-label", mode === "pause" ? "Pause" : "Play");
}

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function startUiLoop() {
  stopUiLoop();
  const loop = () => {
    const { elapsed, total } = engine.getProgress();
    $("#progress-fill").style.width = `${Math.min(100, (elapsed / total) * 100)}%`;
    $("#time-elapsed").textContent = fmtTime(elapsed);
    $("#time-total").textContent = fmtTime(total);
    if (engine.state === "playing") {
      const cue = engine.getCue();
      if (cue) {
        $("#cue-main").textContent = cue.label;
        $("#cue-sub").textContent = cue.sublabel;
      }
    }
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);
}

function stopUiLoop() {
  if (rafId) cancelAnimationFrame(rafId);
  rafId = null;
}

function handlePlayClick() {
  if (!currentExercise) return;
  if (engine.state === "playing") {
    engine.pause();
    setPlayButton("play");
    $("#cue-sub").textContent = "Paused";
  } else if (engine.state === "paused") {
    engine.resume();
    setPlayButton("pause");
  } else {
    engine.play(currentExercise.audio, currentExercise.minutes, onExerciseEnd);
    setPlayButton("pause");
    startUiLoop();
  }
}

function onExerciseEnd() {
  stopUiLoop();
  $("#cue-main").textContent = "Exercise complete! 🎉";
  $("#cue-sub").textContent = "Press play to run it again.";
  $("#progress-fill").style.width = "100%";
  setPlayButton("play");
}

/* ------------------------------------------------------------------ */
/* Init                                                                */
/* ------------------------------------------------------------------ */

document.addEventListener("DOMContentLoaded", () => {
  renderTabs();
  renderLibrary();
  $("#btn-play").addEventListener("click", handlePlayClick);
  $("#btn-restart").addEventListener("click", () => {
    if (currentExercise) resetPlayerState();
  });
  $("#btn-close").addEventListener("click", closePlayer);
  $("#player-overlay").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closePlayer();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closePlayer();
    if (e.key === " " && currentExercise && $("#player-overlay").classList.contains("open")) {
      e.preventDefault();
      handlePlayClick();
    }
  });
});
