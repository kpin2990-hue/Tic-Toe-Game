// first.js - Tic Tac Game Logic, AI Opponent, Sound & Confetti

const WINNING_COMBINATIONS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

let gridBox = ["", "", "", "", "", "", "", "", ""];
let turn = "X";
let totalInsert = 0;
let winnerDecide = false;
let gameMode = "pvp"; // "pvp" | "ai"
let soundEnabled = true;
let aiThinking = false;

const scores = { X: 0, O: 0, draw: 0 };

// DOM Elements
const board = document.getElementById("Board");
const cells = Array.from(document.querySelectorAll(".cell"));
const stat = document.getElementById("status");
const resetBtn = document.getElementById("reset");
const resetScoresBtn = document.getElementById("reset-scores");
const modePvpBtn = document.getElementById("mode-pvp");
const modeAiBtn = document.getElementById("mode-ai");
const soundToggleBtn = document.getElementById("sound-toggle");

const scoreXEl = document.getElementById("score-x");
const scoreOEl = document.getElementById("score-o");
const scoreDrawEl = document.getElementById("score-draw");
const cardX = document.getElementById("card-x");
const cardO = document.getElementById("card-o");
const labelO = document.getElementById("label-o");

// Lightweight Web Audio API sound effects (no external audio files needed)
let audioCtx = null;

function playTone(freq, duration, type = "sine", volume = 0.08) {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}

function playMoveSound(player) {
  playTone(player === "X" ? 520 : 410, 0.11, "triangle", 0.09);
}

function playWinSound() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.22, "sine", 0.1), i * 85);
  });
}

function playDrawSound() {
  playTone(300, 0.18, "sawtooth", 0.05);
  setTimeout(() => playTone(260, 0.25, "sawtooth", 0.05), 140);
}

// Check for a winning combination and return it (or null)
function getWinningCombo(player) {
  return WINNING_COMBINATIONS.find(([a, b, c]) =>
    gridBox[a] === player && gridBox[b] === player && gridBox[c] === player
  ) || null;
}

function updateTurnUI() {
  board.setAttribute("data-turn", turn);
  cardX.classList.toggle("active", !winnerDecide && turn === "X");
  cardO.classList.toggle("active", !winnerDecide && turn === "O");
}

function updateScoreboard() {
  scoreXEl.textContent = scores.X;
  scoreOEl.textContent = scores.O;
  scoreDrawEl.textContent = scores.draw;
}

function makeMove(index) {
  if (winnerDecide || totalInsert === 9 || gridBox[index] !== "") {
    return false;
  }

  const cell = cells[index];
  gridBox[index] = turn;
  cell.textContent = turn;
  cell.classList.add("taken", turn.toLowerCase());
  totalInsert++;
  playMoveSound(turn);

  const winCombo = getWinningCombo(turn);
  if (winCombo) {
    winnerDecide = true;
    winCombo.forEach((idx) => cells[idx].classList.add("win-cell"));
    cells.forEach((c) => c.classList.add("game-over"));

    const winnerName = gameMode === "ai" && turn === "O" ? "Computer (O)" : `Player ${turn}`;
    stat.textContent = `${winnerName} Wins! 🎉`;
    stat.classList.add("win");

    scores[turn]++;
    updateScoreboard();
    updateTurnUI();
    playWinSound();
    launchConfetti();
    return true;
  }

  if (totalInsert === 9) {
    winnerDecide = true;
    cells.forEach((c) => c.classList.add("game-over"));
    stat.textContent = "It's a Draw! 🤝";
    stat.classList.add("draw");
    scores.draw++;
    updateScoreboard();
    updateTurnUI();
    playDrawSound();
    return true;
  }

  turn = turn === "X" ? "O" : "X";
  const nextLabel = gameMode === "ai" && turn === "O" ? "Computer's Turn..." : `Player ${turn}'s Turn`;
  stat.textContent = nextLabel;
  updateTurnUI();
  return true;
}

// Smart AI (win -> block -> center -> corner -> random)
function getBestAiMove() {
  const empty = gridBox
    .map((val, idx) => (val === "" ? idx : -1))
    .filter((idx) => idx !== -1);

  if (empty.length === 0) return -1;

  // 1. Win if possible
  for (const idx of empty) {
    gridBox[idx] = "O";
    if (getWinningCombo("O")) {
      gridBox[idx] = "";
      return idx;
    }
    gridBox[idx] = "";
  }

  // 2. Block X from winning
  for (const idx of empty) {
    gridBox[idx] = "X";
    if (getWinningCombo("X")) {
      gridBox[idx] = "";
      return idx;
    }
    gridBox[idx] = "";
  }

  // 3. Take center if free
  if (gridBox[4] === "") return 4;

  // 4. Take a random available corner
  const corners = [0, 2, 6, 8].filter((idx) => gridBox[idx] === "");
  if (corners.length > 0) {
    return corners[Math.floor(Math.random() * corners.length)];
  }

  // 5. Fallback to any empty cell
  return empty[Math.floor(Math.random() * empty.length)];
}

board.addEventListener("click", (e) => {
  const cell = e.target.closest(".cell");
  if (!cell || aiThinking) return;

  const index = Number(cell.dataset.index);
  const moved = makeMove(index);

  if (moved && !winnerDecide && gameMode === "ai" && turn === "O") {
    aiThinking = true;
    setTimeout(() => {
      const aiMove = getBestAiMove();
      if (aiMove !== -1) {
        makeMove(aiMove);
      }
      aiThinking = false;
    }, 360);
  }
});

function resetRound() {
  gridBox = ["", "", "", "", "", "", "", "", ""];
  totalInsert = 0;
  winnerDecide = false;
  aiThinking = false;
  turn = "X";

  cells.forEach((cell) => {
    cell.textContent = "";
    cell.className = "cell";
  });

  stat.textContent = "Player X's Turn";
  stat.classList.remove("win", "draw");
  updateTurnUI();
}

function setMode(mode) {
  gameMode = mode;
  modePvpBtn.classList.toggle("active", mode === "pvp");
  modeAiBtn.classList.toggle("active", mode === "ai");
  labelO.textContent = mode === "ai" ? "Computer O" : "Player O";
  resetRound();
}

resetBtn.addEventListener("click", resetRound);

resetScoresBtn.addEventListener("click", () => {
  scores.X = 0;
  scores.O = 0;
  scores.draw = 0;
  updateScoreboard();
  resetRound();
});

modePvpBtn.addEventListener("click", () => setMode("pvp"));
modeAiBtn.addEventListener("click", () => setMode("ai"));

soundToggleBtn.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggleBtn.textContent = soundEnabled ? "🔊" : "🔇";
});

// Confetti animation on win
const confettiCanvas = document.getElementById("confetti-canvas");
const ctx = confettiCanvas.getContext("2d");
let confettiPieces = [];
let confettiFrame = null;

function resizeCanvas() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function launchConfetti() {
  const colors = ["#22d3ee", "#fb7185", "#34d399", "#fbbf24", "#a855f7"];
  confettiPieces = Array.from({ length: 90 }, () => ({
    x: confettiCanvas.width / 2 + (Math.random() - 0.5) * 160,
    y: confettiCanvas.height / 2 - 40,
    vx: (Math.random() - 0.5) * 12,
    vy: Math.random() * -11 - 3,
    size: Math.random() * 7 + 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    rotation: Math.random() * 360,
    vRot: (Math.random() - 0.5) * 12,
    life: 110,
  }));

  if (confettiFrame) cancelAnimationFrame(confettiFrame);
  animateConfetti();
}

function animateConfetti() {
  ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  confettiPieces = confettiPieces.filter((p) => p.life > 0);

  confettiPieces.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.35; // gravity
    p.rotation += p.vRot;
    p.life--;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((p.rotation * Math.PI) / 180);
    ctx.globalAlpha = Math.min(1, p.life / 30);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
    ctx.restore();
  });

  if (confettiPieces.length > 0) {
    confettiFrame = requestAnimationFrame(animateConfetti);
  } else {
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  }
}

// Initialize UI state
updateTurnUI();
