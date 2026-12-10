"use strict";

const SIZE = 20;
const STEP_MS = 250;
const STORAGE_KEY = "miku-snake:v1";
const DEFAULT_COLORS = { page: null, background: "#102b32", body: "#36ddbc", head: "#b4ffdf" };
const DIRECTIONS = {
  up: { x: 0, y: -1, opposite: "down" },
  down: { x: 0, y: 1, opposite: "up" },
  left: { x: -1, y: 0, opposite: "right" },
  right: { x: 1, y: 0, opposite: "left" },
};
const KEY_DIRECTIONS = new Map([
  ["arrowup", "up"], ["w", "up"], ["arrowdown", "down"], ["s", "down"],
  ["arrowleft", "left"], ["a", "left"], ["arrowright", "right"], ["d", "right"],
]);

const byId = (id) => document.getElementById(id);
const canvas = byId("canvas");
const board = byId("board");
const context = canvas.getContext("2d");
const cell = canvas.width / SIZE;
const scoreDisplay = byId("score");
const bestDisplay = byId("best");
const pauseButton = byId("pause");
const restartButton = byId("restart");
const primaryButton = byId("primary");
const muteSwitch = byId("mute");
const darkSwitch = byId("dark");
const announcement = byId("announcement");
const colorInputs = document.querySelectorAll("[data-color]");
const systemDark = matchMedia("(prefers-color-scheme: dark)");

const music = new Audio("assets/loop.mp3");
music.loop = true;
music.volume = 0.39;
music.preload = "none";
const eatSound = new Audio("assets/eat.mp3");
eatSound.volume = 0.65;
eatSound.preload = "auto";

function loadPreferences() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    saved = null;
  }

  const colors = { ...DEFAULT_COLORS };
  for (const part of Object.keys(colors)) {
    const color = saved?.colors?.[part];
    if (typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)) colors[part] = color;
  }
  return {
    colors,
    mute: saved?.mute === true,
    dark: typeof saved?.dark === "boolean" ? saved.dark : null,
    best: Number.isSafeInteger(saved?.best) && saved.best >= 0 && saved.best <= SIZE ** 2 - 3 ? saved.best : 0,
  };
}

const preferences = loadPreferences();

function savePreferences() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Storage can be disabled. The game still keeps preferences for this tab.
  }
}

function applyTheme() {
  darkSwitch.checked = preferences.dark ?? systemDark.matches;
  document.documentElement.dataset.theme = darkSwitch.checked ? "dark" : "light";
  const themeColor = darkSwitch.checked ? "#101e24" : "#edf9f6";
  document.querySelector('meta[name="theme-color"]').content = preferences.colors.page ?? themeColor;
  const style = document.documentElement.style;
  if (preferences.colors.page) {
    style.setProperty("--custom-page", preferences.colors.page);
    style.setProperty("--page-glow", "none");
    style.setProperty("--footer-text", contrastColor(preferences.colors.page));
  } else {
    style.removeProperty("--custom-page");
    style.removeProperty("--page-glow");
    style.removeProperty("--footer-text");
  }
  const pageColor = byId("page-color");
  pageColor.value = preferences.colors.page ?? themeColor;
  pageColor.previousElementSibling.textContent = pageColor.value.toUpperCase();
}

function reflectColors() {
  for (const input of colorInputs) {
    if (input.dataset.color === "page") continue;
    input.value = preferences.colors[input.dataset.color];
    input.previousElementSibling.textContent = input.value.toUpperCase();
  }
}

let phase = "ready";
let score = 0;
let snake = [
  { x: 15, y: 16 }, { x: 14, y: 16 }, { x: 13, y: 16 }, { x: 12, y: 16 },
  { x: 11, y: 16 }, { x: 10, y: 16 }, { x: 9, y: 16 }, { x: 8, y: 16 },
  { x: 8, y: 15 }, { x: 8, y: 14 }, { x: 8, y: 13 }, { x: 7, y: 13 }, { x: 6, y: 13 },
];
let direction = "right";
let apple = { x: 14, y: 3 };
let turnQueue = [];
let timer;
let swipe;

const sameCell = (a, b) => a.x === b.x && a.y === b.y;
const formatScore = (value) => String(value).padStart(2, "0");

function brightness(hex) {
  const rgb = Number.parseInt(hex.slice(1), 16);
  return ((rgb >> 16) * 299 + ((rgb >> 8) & 255) * 587 + (rgb & 255) * 114) / 1000;
}

function contrastColor(hex) {
  const [red, green, blue] = hex.slice(1).match(/../g).map((pair) => {
    const channel = Number.parseInt(pair, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722;
  return luminance > 0.179 ? "#000" : "#fff";
}

function roundedRect(x, y, width, height, radius, fill, outline) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
  context.fillStyle = fill;
  context.fill();
  if (outline) {
    context.lineWidth = 2.1;
    context.strokeStyle = outline;
    context.stroke();
  }
}

function drawBoard() {
  const { background, head, body } = preferences.colors;
  const backdropBrightness = brightness(background);
  const light = backdropBrightness > 145;
  const outline = light ? "#163039ad" : "#d5fff5c0";

  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.beginPath();
  for (let line = cell; line < canvas.width; line += cell) {
    context.moveTo(line, 0);
    context.lineTo(line, canvas.height);
    context.moveTo(0, line);
    context.lineTo(canvas.width, line);
  }
  context.lineWidth = 1.6;
  context.strokeStyle = light ? "#142b3325" : "#9deee629";
  context.stroke();

  if (apple) {
    const x = apple.x * cell;
    const y = apple.y * cell;
    context.save();
    context.shadowColor = "#ff638f";
    context.shadowBlur = 16;
    roundedRect(x + 10, y + 14, 30, 28, 10, "#ff6f99", "#ffe0ea");
    context.restore();
    roundedRect(x + 24, y + 7, 12, 7, 3, "#c3fddc");
    roundedRect(x + 16, y + 19, 6, 6, 3, "#ffdae5");
  }

  const bodyOutline = Math.abs(backdropBrightness - brightness(body)) < 66 ? outline : null;
  const headOutline = Math.abs(backdropBrightness - brightness(head)) < 66 ? outline : null;
  for (const segment of snake.slice(1)) {
    roundedRect(segment.x * cell + 3, segment.y * cell + 3, 44, 44, 10, body, bodyOutline);
  }

  const x = (snake[0].x + 0.5) * cell;
  const y = (snake[0].y + 0.5) * cell;
  context.save();
  context.shadowColor = head;
  context.shadowBlur = 13;
  roundedRect(x - 23, y - 23, 46, 46, 11, head, headOutline);
  context.restore();

  const vector = DIRECTIONS[direction];
  const eyeColor = brightness(head) > 142 ? "#11383a" : "#f2fffa";
  for (const side of [-1, 1]) {
    const eyeX = x + 8 * vector.x + 8 * vector.y * side;
    const eyeY = y + 8 * vector.y + 8 * vector.x * side;
    roundedRect(eyeX - 3.5, eyeY - 3.5, 7, 7, 2, eyeColor);
  }
}

function updateScore() {
  scoreDisplay.textContent = formatScore(score);
  bestDisplay.textContent = formatScore(preferences.best);
}

function updateAudio() {
  music.muted = eatSound.muted = preferences.mute;
  if (phase === "playing" && !preferences.mute) {
    music.play().catch(() => {});
  } else {
    music.pause();
    eatSound.pause();
  }
}

function updatePhase() {
  const playing = phase === "playing";
  byId("overlay").hidden = playing;
  board.classList.toggle("is-playing", playing);
  canvas.tabIndex = playing ? 0 : -1;
  pauseButton.disabled = !playing && phase !== "paused";
  restartButton.disabled = phase === "ready";
  byId("pause-label").textContent = phase === "paused" ? "Continuar" : "Pausar";
  byId("pause-icon").classList.toggle("is-play", phase === "paused");

  if (!playing) {
    const messages = {
      ready: ["♪", "¿Todo listo?", "Atrapa las manzanas y esquiva las paredes.", "Jugar"],
      paused: ["Ⅱ", "Partida en pausa", "Continúa cuando quieras.", "Continuar"],
      ended: ["×", "Fin de la partida", `Puntuación final: ${score}.`, "Jugar de nuevo"],
      won: ["★", "¡Tablero completo!", `Puntuación final: ${score}.`, "Jugar de nuevo"],
    };
    const [symbol, title, detail, action] = messages[phase];
    byId("overlay-symbol").textContent = symbol;
    byId("overlay-title").textContent = title;
    byId("overlay-detail").textContent = detail;
    byId("primary-label").textContent = action;
    announcement.textContent = `${title} ${detail}`;
  } else {
    announcement.textContent = "Partida en marcha.";
  }
}

function randomApple() {
  const occupied = new Set(snake.map(({ x, y }) => y * SIZE + x));
  const free = [];
  for (let index = 0; index < SIZE ** 2; index++) {
    if (!occupied.has(index)) free.push(index);
  }
  if (free.length === 0) return null;
  const index = free[Math.floor(Math.random() * free.length)];
  return { x: index % SIZE, y: Math.floor(index / SIZE) };
}

function changePhase(next, focusBoard = false) {
  const boardHadFocus = document.activeElement === canvas;
  phase = next;
  clearInterval(timer);
  swipe = undefined;
  updatePhase();
  updateAudio();

  if (phase === "playing") {
    timer = setInterval(move, STEP_MS);
    if (focusBoard) canvas.focus({ preventScroll: true });
  } else if (boardHadFocus) {
    primaryButton.focus({ preventScroll: true });
  }
  drawBoard();
}

function startGame() {
  score = 0;
  snake = [{ x: 10, y: 9 }, { x: 9, y: 9 }, { x: 8, y: 9 }];
  direction = "right";
  turnQueue = [];
  apple = randomApple();
  music.currentTime = 0;
  eatSound.pause();
  updateScore();
  changePhase("playing", true);
}

function move() {
  direction = turnQueue.shift() ?? direction;
  const vector = DIRECTIONS[direction];
  const next = { x: snake[0].x + vector.x, y: snake[0].y + vector.y };
  const eating = apple && sameCell(next, apple);
  const body = eating ? snake : snake.slice(0, -1);
  const hitWall = next.x < 0 || next.x >= SIZE || next.y < 0 || next.y >= SIZE;
  if (hitWall || body.some((part) => sameCell(part, next))) {
    changePhase("ended");
    return;
  }

  snake.unshift(next);
  if (eating) {
    score++;
    if (score > preferences.best) {
      preferences.best = score;
      savePreferences();
    }
    if (!preferences.mute) {
      eatSound.currentTime = 0;
      eatSound.play().catch(() => {});
    }
    updateScore();
    announcement.textContent = `Puntos: ${score}.`;
    apple = randomApple();
    if (!apple) {
      changePhase("won");
      return;
    }
  } else {
    snake.pop();
  }
  drawBoard();
}

function queueDirection(next) {
  if (phase !== "playing" || turnQueue.length >= 2) return;
  const latest = turnQueue.at(-1) ?? direction;
  if (next !== latest && next !== DIRECTIONS[latest].opposite) turnQueue.push(next);
}

function primaryAction() {
  if (phase === "playing") changePhase("paused");
  else if (phase === "paused") changePhase("playing", true);
  else startGame();
}

primaryButton.addEventListener("click", primaryAction);
pauseButton.addEventListener("click", primaryAction);
restartButton.addEventListener("click", startGame);

document.addEventListener("keydown", (event) => {
  const target = event.target;
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || target.matches("input, textarea, select, [contenteditable]")) return;

  const next = KEY_DIRECTIONS.get(event.key.toLowerCase());
  if (phase === "playing" && next) {
    event.preventDefault();
    if (!event.repeat) queueDirection(next);
  }
  if (event.code === "Space" && !target.closest("button")) {
    event.preventDefault();
    if (!event.repeat) primaryAction();
  }
  if (event.key === "Escape" && phase === "playing") changePhase("paused");
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && phase === "playing") changePhase("paused");
});

for (const button of document.querySelectorAll("[data-direction]")) {
  button.addEventListener("click", () => queueDirection(button.dataset.direction));
}

board.addEventListener("pointerdown", (event) => {
  if (phase !== "playing" || event.pointerType === "mouse" || !event.isPrimary) return;
  swipe = { x: event.clientX, y: event.clientY, id: event.pointerId };
  board.setPointerCapture(event.pointerId);
});

board.addEventListener("pointermove", (event) => {
  if (swipe?.id !== event.pointerId) return;
  const x = event.clientX - swipe.x;
  const y = event.clientY - swipe.y;
  if (Math.max(Math.abs(x), Math.abs(y)) < 18) return;
  queueDirection(Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : (y > 0 ? "down" : "up"));
  swipe = undefined;
});

function clearSwipe(event) {
  if (swipe?.id === event.pointerId) swipe = undefined;
}
board.addEventListener("pointerup", clearSwipe);
board.addEventListener("pointercancel", clearSwipe);
board.addEventListener("lostpointercapture", clearSwipe);

muteSwitch.checked = preferences.mute;
muteSwitch.addEventListener("change", () => {
  preferences.mute = muteSwitch.checked;
  updateAudio();
  savePreferences();
});

darkSwitch.addEventListener("change", () => {
  preferences.dark = darkSwitch.checked;
  applyTheme();
  savePreferences();
});
systemDark.addEventListener("change", applyTheme);

for (const input of colorInputs) {
  input.addEventListener("input", () => {
    preferences.colors[input.dataset.color] = input.value;
    input.previousElementSibling.textContent = input.value.toUpperCase();
    if (input.dataset.color === "page") applyTheme();
    else drawBoard();
  });
  input.addEventListener("change", savePreferences);
}
byId("reset-colors").addEventListener("click", () => {
  preferences.colors = { ...DEFAULT_COLORS };
  applyTheme();
  reflectColors();
  drawBoard();
  savePreferences();
  announcement.textContent = "Colores originales restablecidos.";
});

applyTheme();
reflectColors();
updateScore();
updatePhase();
updateAudio();
drawBoard();
