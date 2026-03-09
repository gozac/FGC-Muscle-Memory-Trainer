const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const soundToggleBtn = document.getElementById("soundToggleBtn");
const characterSelectEl = document.getElementById("characterSelect");
const beginnerModeEl = document.getElementById("beginnerMode");
const overlay = document.getElementById("overlay");

const keyboardBindingsEl = document.getElementById("keyboardBindings");
const gamepadBindingsEl = document.getElementById("gamepadBindings");
const gamepadStatusEl = document.getElementById("gamepadStatus");
const resetKeyboardBtn = document.getElementById("resetKeyboardBtn");
const resetGamepadBtn = document.getElementById("resetGamepadBtn");

const customComboCharacterEl = document.getElementById("customComboCharacter");
const customComboNameEl = document.getElementById("customComboName");
const customComboDamageEl = document.getElementById("customComboDamage");
const customComboStepsEl = document.getElementById("customComboSteps");
const addCustomComboBtn = document.getElementById("addCustomComboBtn");
const clearCustomCombosBtn = document.getElementById("clearCustomCombosBtn");
const comboFileInputEl = document.getElementById("comboFileInput");
const importComboFileBtn = document.getElementById("importComboFileBtn");
const exportCombosBtn = document.getElementById("exportCombosBtn");
const customComboStatusEl = document.getElementById("customComboStatus");

const scoreEl = document.getElementById("score");
const comboEl = document.getElementById("combo");
const accuracyEl = document.getElementById("accuracy");
const timeLeftEl = document.getElementById("timeLeft");
const calloutEl = document.getElementById("callout");
const fighterInfoEl = document.getElementById("fighterInfo");
const nextTechniqueEl = document.getElementById("nextTechnique");
const playerHpBar = document.getElementById("playerHpBar");
const enemyHpBar = document.getElementById("enemyHpBar");

const INPUTS = ["UP", "DOWN", "LEFT", "RIGHT", "P", "K"];
const CHARACTER_KEYS = ["ryu", "guile", "cammy", "chunli"];

const STORAGE_KEYS = {
  keyboardBindings: "comboBeat.keyboardBindings",
  gamepadBindings: "comboBeat.gamepadBindings",
  customMovesets: "comboBeat.customMovesets",
  soundEnabled: "comboBeat.soundEnabled"
};

const INPUT_STYLE = {
  UP: { color: "#80ed99", label: "U" },
  DOWN: { color: "#4cc9f0", label: "D" },
  LEFT: { color: "#f9c74f", label: "L" },
  RIGHT: { color: "#90be6d", label: "R" },
  P: { color: "#f94144", label: "P" },
  K: { color: "#f3722c", label: "K" }
};

const tap = (input) => ({ input, holdMs: 0 });
const hold = (input, holdMs) => ({ input, holdMs });

const BASE_MOVESETS = {
  ryu: {
    name: "Ryu",
    techniques: [
      { name: "Hadouken", steps: [tap("DOWN"), tap("RIGHT"), tap("P")], damage: 11 },
      { name: "Shoryuken", steps: [tap("RIGHT"), tap("DOWN"), tap("RIGHT"), tap("P")], damage: 15 },
      { name: "Tatsumaki", steps: [tap("DOWN"), tap("LEFT"), tap("K")], damage: 12 },
      { name: "Denjin Hadouken", steps: [tap("DOWN"), tap("RIGHT"), tap("DOWN"), tap("RIGHT"), tap("P")], damage: 20 }
    ]
  },
  guile: {
    name: "Guile",
    techniques: [
      { name: "Sonic Boom", steps: [hold("LEFT", 430), tap("RIGHT"), tap("P")], damage: 14 },
      { name: "Flash Kick", steps: [hold("DOWN", 430), tap("UP"), tap("K")], damage: 14 },
      { name: "Sonic Blade", steps: [tap("LEFT"), tap("RIGHT"), tap("P"), tap("P")], damage: 12 },
      { name: "Double Somersault", steps: [hold("DOWN", 540), tap("UP"), tap("K"), tap("K")], damage: 19 }
    ]
  },
  cammy: {
    name: "Cammy",
    techniques: [
      { name: "Spiral Arrow", steps: [tap("DOWN"), tap("RIGHT"), tap("K")], damage: 12 },
      { name: "Cannon Spike", steps: [tap("RIGHT"), tap("DOWN"), tap("RIGHT"), tap("K")], damage: 15 },
      { name: "Hooligan Combo", steps: [tap("LEFT"), tap("RIGHT"), tap("K"), tap("P")], damage: 13 },
      { name: "Spin Drive Smasher", steps: [tap("DOWN"), tap("RIGHT"), tap("DOWN"), tap("RIGHT"), tap("K")], damage: 20 }
    ]
  },
  chunli: {
    name: "Chun-Li",
    techniques: [
      { name: "Kikoken", steps: [hold("LEFT", 430), tap("RIGHT"), tap("P")], damage: 13 },
      { name: "Spinning Bird Kick", steps: [hold("DOWN", 430), tap("UP"), tap("K")], damage: 14 },
      { name: "Lightning Legs", steps: [tap("K"), tap("K"), tap("K"), tap("K")], damage: 12 },
      { name: "Hoyoku-sen", steps: [tap("DOWN"), tap("RIGHT"), tap("DOWN"), tap("RIGHT"), tap("K")], damage: 20 }
    ]
  }
};

const DEFAULT_CHARACTER_KEY = "ryu";

const SETTINGS = {
  bpm: 168,
  matchDurationMs: 60000,
  leadInMs: 1600,
  perfectWindow: 70,
  goodWindow: 130,
  missWindow: 170,
  noteSpeed: 460,
  laneTop: 56,
  laneHeight: 62,
  hitX: 180,
  beginnerExtraGapMs: 700,
  beginnerStepScale: 1.35,
  beginnerHoldExtraMs: 140,
  holdStepPaddingMs: 120,
  bannerDurationMs: 1000
};

const DEFAULT_KEYBOARD_BINDINGS = {
  UP: "ArrowUp",
  DOWN: "ArrowDown",
  LEFT: "ArrowLeft",
  RIGHT: "ArrowRight",
  P: "KeyJ",
  K: "KeyK"
};

const DEFAULT_GAMEPAD_BINDINGS = {
  UP: 12,
  DOWN: 13,
  LEFT: 14,
  RIGHT: 15,
  P: 0,
  K: 1
};

let keyboardBindings = loadBindings(
  STORAGE_KEYS.keyboardBindings,
  DEFAULT_KEYBOARD_BINDINGS,
  (value) => typeof value === "string" && value.length > 0
);

let gamepadBindings = loadBindings(
  STORAGE_KEYS.gamepadBindings,
  DEFAULT_GAMEPAD_BINDINGS,
  (value) => Number.isInteger(value) && value >= 0 && value <= 19
);

let customMovesets = loadCustomMovesetsFromStorage();
let soundEnabled = localStorage.getItem(STORAGE_KEYS.soundEnabled) !== "false";

let gamepadConnected = false;
let gamepadPrevPressed = createReleasedInputMap();
let waitingKeyboardBindFor = null;

let audioCtx = null;
let audioMaster = null;
let bgmTimer = null;
let bgmStep = 0;

let state = createInitialState();

function createInitialState() {
  return {
    running: false,
    ended: false,
    characterKey: DEFAULT_CHARACTER_KEY,
    characterName: BASE_MOVESETS[DEFAULT_CHARACTER_KEY].name,
    notes: [],
    combosById: {},
    comboOrder: [],
    resolutionIndex: 0,
    gameTimeMs: 0,
    score: 0,
    streak: 0,
    maxStreak: 0,
    hpPlayer: 100,
    hpEnemy: 100,
    judgements: {
      perfect: 0,
      good: 0,
      miss: 0,
      wrong: 0
    },
    heldCounts: {},
    activeHold: null,
    effects: [],
    techniqueBanner: null,
    activeCallout: "Press Start Match",
    lastFrameTs: performance.now()
  };
}

function createReleasedInputMap() {
  return {
    UP: false,
    DOWN: false,
    LEFT: false,
    RIGHT: false,
    P: false,
    K: false
  };
}

function getAudioContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) {
      return null;
    }

    audioCtx = new Ctx();
    audioMaster = audioCtx.createGain();
    audioMaster.gain.value = 0.24;
    audioMaster.connect(audioCtx.destination);
  }

  return audioCtx;
}

async function ensureAudioReady() {
  const ctx = getAudioContext();
  if (!ctx) {
    return null;
  }

  if (ctx.state === "suspended") {
    try {
      await ctx.resume();
    } catch {
      return null;
    }
  }

  return ctx;
}

function tone(freq, duration, type = "sine", volume = 0.2, attack = 0.005, release = 0.09) {
  if (!soundEnabled || !audioCtx || !audioMaster) {
    return;
  }

  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration + release);
  osc.connect(gain);
  gain.connect(audioMaster);
  osc.start(now);
  osc.stop(now + duration + release + 0.02);
}

function noise(duration = 0.08, volume = 0.08) {
  if (!soundEnabled || !audioCtx || !audioMaster) {
    return;
  }

  const bufferSize = Math.max(1, Math.floor(audioCtx.sampleRate * duration));
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }

  const src = audioCtx.createBufferSource();
  const gain = audioCtx.createGain();
  gain.gain.value = volume;
  src.buffer = buffer;
  src.connect(gain);
  gain.connect(audioMaster);
  src.start();
}

function playSfx(name) {
  if (!soundEnabled || !audioCtx) {
    return;
  }

  if (name === "perfect") {
    tone(740, 0.04, "square", 0.15);
    tone(988, 0.06, "triangle", 0.14);
    return;
  }
  if (name === "good") {
    tone(620, 0.05, "triangle", 0.14);
    return;
  }
  if (name === "miss") {
    tone(180, 0.08, "sawtooth", 0.09);
    noise(0.06, 0.05);
    return;
  }
  if (name === "wrong") {
    tone(160, 0.06, "square", 0.08);
    return;
  }
  if (name === "combo") {
    tone(780, 0.05, "triangle", 0.14);
    tone(1170, 0.07, "sine", 0.12);
    return;
  }
  if (name === "hold_start") {
    tone(420, 0.03, "sine", 0.1);
    return;
  }
  if (name === "hold_fail") {
    tone(150, 0.1, "sawtooth", 0.08);
    return;
  }
  if (name === "win") {
    tone(784, 0.06, "triangle", 0.14);
    tone(988, 0.08, "triangle", 0.12);
    tone(1318, 0.12, "triangle", 0.11);
    return;
  }
  if (name === "lose") {
    tone(392, 0.08, "sawtooth", 0.1);
    tone(247, 0.12, "sawtooth", 0.09);
  }
}

function scheduleBgmStep() {
  if (!soundEnabled || !audioCtx || !state.running) {
    return;
  }

  const base = state.running ? 118 : 110;
  const seq = [base, base, base * 1.25, base, base * 1.5, base * 1.25, base, base * 2];
  const freq = seq[bgmStep % seq.length];
  tone(freq, 0.055, "triangle", 0.06, 0.004, 0.06);
  bgmStep += 1;
}

function startBgm() {
  stopBgm();
  bgmStep = 0;
  scheduleBgmStep();
  bgmTimer = setInterval(scheduleBgmStep, 60000 / SETTINGS.bpm / 2);
}

function stopBgm() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

function setSoundEnabled(next) {
  soundEnabled = next;
  localStorage.setItem(STORAGE_KEYS.soundEnabled, soundEnabled ? "true" : "false");
  soundToggleBtn.textContent = `Sound: ${soundEnabled ? "ON" : "OFF"}`;

  if (!soundEnabled) {
    stopBgm();
  } else if (state.running) {
    startBgm();
  }
}

function saveJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function loadBindings(storageKey, defaults, validator) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) {
      return { ...defaults };
    }

    const parsed = JSON.parse(raw);
    const output = { ...defaults };

    INPUTS.forEach((input) => {
      if (validator(parsed?.[input])) {
        output[input] = parsed[input];
      }
    });

    return output;
  } catch {
    return { ...defaults };
  }
}

function emptyMovesetMap() {
  return {
    ryu: [],
    guile: [],
    cammy: [],
    chunli: []
  };
}

function loadCustomMovesetsFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.customMovesets);
    if (!raw) {
      return emptyMovesetMap();
    }

    const parsed = JSON.parse(raw);
    return sanitizeMovesetMap(parsed);
  } catch {
    return emptyMovesetMap();
  }
}

function sanitizeInput(value) {
  const normalized = String(value || "").trim().toUpperCase();
  if (normalized === "U") {
    return "UP";
  }
  if (normalized === "D") {
    return "DOWN";
  }
  if (normalized === "L") {
    return "LEFT";
  }
  if (normalized === "R") {
    return "RIGHT";
  }
  if (INPUTS.includes(normalized)) {
    return normalized;
  }
  return null;
}

function sanitizeTechnique(technique) {
  if (!technique || typeof technique !== "object") {
    return null;
  }

  const name = String(technique.name || "").trim();
  if (!name) {
    return null;
  }

  const damage = clamp(Number(technique.damage) || 10, 1, 40);
  if (!Array.isArray(technique.steps) || technique.steps.length < 2 || technique.steps.length > 8) {
    return null;
  }

  const steps = [];
  for (const step of technique.steps) {
    const input = sanitizeInput(step?.input);
    if (!input) {
      return null;
    }

    const holdMs = clamp(Number(step?.holdMs) || 0, 0, 1500);
    steps.push({ input, holdMs });
  }

  return { name, damage, steps };
}

function sanitizeMovesetMap(rawMap) {
  const output = emptyMovesetMap();

  for (const character of CHARACTER_KEYS) {
    if (!Array.isArray(rawMap?.[character])) {
      continue;
    }

    for (const item of rawMap[character]) {
      const clean = sanitizeTechnique(item);
      if (clean) {
        output[character].push(clean);
      }
    }
  }

  return output;
}

function comboSignature(technique) {
  const steps = technique.steps.map((step) => `${step.input}:${step.holdMs || 0}`).join("|");
  return `${technique.name.toLowerCase()}#${steps}`;
}

function mergeMovesets(first, second) {
  const merged = emptyMovesetMap();

  for (const character of CHARACTER_KEYS) {
    const seen = new Set();
    const source = [...(first[character] || []), ...(second[character] || [])];

    source.forEach((item) => {
      const clean = sanitizeTechnique(item);
      if (!clean) {
        return;
      }

      const sign = comboSignature(clean);
      if (seen.has(sign)) {
        return;
      }

      seen.add(sign);
      merged[character].push(clean);
    });
  }

  return merged;
}

function saveCustomMovesets() {
  saveJson(STORAGE_KEYS.customMovesets, customMovesets);
}

function getTechniquesForCharacter(characterKey) {
  return [...BASE_MOVESETS[characterKey].techniques, ...(customMovesets[characterKey] || [])];
}

function createChart(beginnerMode, techniques) {
  const beatMs = 60000 / SETTINGS.bpm;
  const stepMs = beatMs / 2;
  const activeStepMs = beginnerMode ? stepMs * SETTINGS.beginnerStepScale : stepMs;
  const notes = [];
  const combosById = {};
  const comboOrder = [];
  let comboId = 0;

  let cursor = SETTINGS.leadInMs + beatMs * 2;
  const endAt = SETTINGS.leadInMs + SETTINGS.matchDurationMs;

  while (cursor < endAt - beatMs * 1.5) {
    const combo = techniques[Math.floor(Math.random() * techniques.length)];
    const id = comboId++;
    comboOrder.push(id);

    combosById[id] = {
      id,
      name: combo.name,
      damage: combo.damage,
      steps: combo.steps.map((step) => ({ ...step })),
      total: combo.steps.length,
      hits: 0,
      judged: 0,
      broken: false,
      done: false,
      announced: false
    };

    let localCursor = cursor;

    combo.steps.forEach((step) => {
      notes.push({
        time: localCursor,
        input: step.input,
        holdMs: step.holdMs,
        lane: INPUTS.indexOf(step.input),
        comboId: id,
        judged: false,
        hit: false,
        miss: false,
        holdStarted: false,
        rating: null
      });

      const stepGap = step.holdMs > 0
        ? Math.max(activeStepMs, step.holdMs + SETTINGS.holdStepPaddingMs + (beginnerMode ? SETTINGS.beginnerHoldExtraMs : 0))
        : activeStepMs;
      localCursor += stepGap;
    });

    const comboSpan = localCursor - cursor;
    const burstGap = beatMs * (Math.random() > 0.58 ? 0.85 : 1.25)
      + (beginnerMode ? SETTINGS.beginnerExtraGapMs : 0);

    cursor += comboSpan + burstGap;
  }

  return { notes, combosById, comboOrder };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function shortInput(input) {
  return input === "UP"
    ? "U"
    : input === "DOWN"
      ? "D"
      : input === "LEFT"
        ? "L"
        : input === "RIGHT"
          ? "R"
          : input;
}

function formatComboSteps(steps) {
  return steps
    .map((step) => (step.holdMs > 0 ? `Hold ${shortInput(step.input)} ${step.holdMs}ms` : shortInput(step.input)))
    .join(" -> ");
}

function setCallout(message) {
  state.activeCallout = message;
  calloutEl.textContent = message;
}

function getSelectedCharacter() {
  const key = characterSelectEl.value in BASE_MOVESETS
    ? characterSelectEl.value
    : DEFAULT_CHARACTER_KEY;
  return { key, ...BASE_MOVESETS[key] };
}

function updateFighterInfo() {
  const fighterKey = state.running ? state.characterKey : getSelectedCharacter().key;
  const fighterName = state.running ? state.characterName : getSelectedCharacter().name;
  const customCount = customMovesets[fighterKey].length;
  fighterInfoEl.textContent = `Fighter: ${fighterName}${customCount > 0 ? ` (+${customCount} custom)` : ""}`;
}

function updateUpcomingTechnique() {
  if (!state.running) {
    nextTechniqueEl.textContent = "Next: -";
    return;
  }

  const pending = state.comboOrder.filter((id) => !state.combosById[id].announced);
  if (pending.length === 0) {
    nextTechniqueEl.textContent = "Next: Finish!";
    return;
  }

  const next = state.combosById[pending[0]];
  nextTechniqueEl.textContent = `Next: ${next.name} (${formatComboSteps(next.steps)})`;
}

async function beginMatch() {
  await ensureAudioReady();
  const selectedCharacter = getSelectedCharacter();
  const techniques = getTechniquesForCharacter(selectedCharacter.key);
  const chart = createChart(beginnerModeEl.checked, techniques);

  state = createInitialState();
  state.characterKey = selectedCharacter.key;
  state.characterName = selectedCharacter.name;
  state.notes = chart.notes;
  state.combosById = chart.combosById;
  state.comboOrder = chart.comboOrder;
  state.running = true;
  state.lastFrameTs = performance.now();

  overlay.classList.remove("show");
  startBtn.disabled = true;
  restartBtn.disabled = false;
  characterSelectEl.disabled = true;
  setCallout(`${selectedCharacter.name} ready. Fight!`);
  updateFighterInfo();
  updateUpcomingTechnique();

  if (soundEnabled) {
    startBgm();
    playSfx("good");
  }
}

function endMatch(reason) {
  if (!state.running || state.ended) {
    return;
  }

  state.running = false;
  state.ended = true;

  const total = state.judgements.perfect + state.judgements.good + state.judgements.miss;
  const acc = total > 0
    ? ((state.judgements.perfect + state.judgements.good * 0.6) / total) * 100
    : 100;

  const title = reason === "win"
    ? "You Win"
    : reason === "lose"
      ? "You Lose"
      : "Time Up";

  overlay.classList.add("show");
  overlay.innerHTML = `
    <h2>${title}</h2>
    <p>Score: <strong>${state.score}</strong> | Max Combo: <strong>${state.maxStreak}</strong></p>
    <p>Accuracy: <strong>${acc.toFixed(1)}%</strong></p>
    <p>Press Restart for another match.</p>
  `;

  setCallout(
    reason === "win"
      ? "K.O.! Opponent defeated."
      : reason === "lose"
        ? "Knocked out. Tighten your timing."
        : "Round ended."
  );

  startBtn.disabled = false;
  characterSelectEl.disabled = false;
  updateFighterInfo();
  updateUpcomingTechnique();
  stopBgm();

  if (reason === "win") {
    playSfx("win");
  } else if (reason === "lose") {
    playSfx("lose");
  } else {
    playSfx("good");
  }
}

function showTechniqueBanner(text, success, damage) {
  state.techniqueBanner = {
    text,
    success,
    damage,
    bornAt: performance.now()
  };
}

function maybeConcludeCombo(comboRef) {
  if (comboRef.announced || comboRef.judged < comboRef.total) {
    return;
  }

  comboRef.announced = true;

  if (comboRef.done) {
    setCallout(`${comboRef.name}! ${comboRef.damage} dmg`);
    showTechniqueBanner(comboRef.name, true, comboRef.damage);
  }
}

function incrementHeld(input) {
  state.heldCounts[input] = (state.heldCounts[input] || 0) + 1;
}

function decrementHeld(input) {
  const next = (state.heldCounts[input] || 0) - 1;
  state.heldCounts[input] = Math.max(next, 0);
}

function isHeld(input) {
  return (state.heldCounts[input] || 0) > 0;
}

function getKeyboardAction(code) {
  for (const input of INPUTS) {
    if (keyboardBindings[input] === code) {
      return input;
    }
  }
  return null;
}

function formatCodeLabel(code) {
  if (!code) {
    return "(unbound)";
  }
  return code
    .replace("Arrow", "Arrow ")
    .replace("Key", "")
    .replace("Digit", "");
}

function startKeyboardRebind(input) {
  waitingKeyboardBindFor = input;
  setCallout(`Press a key for ${input} (Esc to cancel)`);
  renderKeyboardBindings();
}

function applyKeyboardBinding(input, code) {
  INPUTS.forEach((name) => {
    if (keyboardBindings[name] === code) {
      keyboardBindings[name] = "";
    }
  });

  keyboardBindings[input] = code;

  saveJson(STORAGE_KEYS.keyboardBindings, keyboardBindings);
  renderKeyboardBindings();
}

function handleKeyDown(event) {
  ensureAudioReady();

  if (event.key.startsWith("Arrow")) {
    event.preventDefault();
  }

  if (waitingKeyboardBindFor) {
    event.preventDefault();
    if (event.code === "Escape") {
      waitingKeyboardBindFor = null;
      setCallout("Keyboard rebind canceled");
      renderKeyboardBindings();
      return;
    }

    applyKeyboardBinding(waitingKeyboardBindFor, event.code);
    setCallout(`${waitingKeyboardBindFor} bound to ${formatCodeLabel(event.code)}`);
    waitingKeyboardBindFor = null;
    renderKeyboardBindings();
    return;
  }

  const mapped = getKeyboardAction(event.code);
  if (!mapped) {
    return;
  }

  if (!event.repeat) {
    incrementHeld(mapped);
  }

  if (!state.running || event.repeat) {
    return;
  }

  processInput(mapped, state.gameTimeMs);
}

function handleKeyUp(event) {
  if (event.key.startsWith("Arrow")) {
    event.preventDefault();
  }

  const mapped = getKeyboardAction(event.code);
  if (!mapped) {
    return;
  }

  decrementHeld(mapped);
}

function applyHitResult(note, comboRef, delta, isHoldStep) {
  note.judged = true;
  note.hit = true;
  comboRef.hits += 1;
  comboRef.judged += 1;

  const perfect = delta <= SETTINGS.perfectWindow;

  if (perfect) {
    note.rating = "Perfect";
    state.judgements.perfect += 1;
    state.score += (isHoldStep ? 340 : 300) + state.streak * 5;
    state.hpPlayer = clamp(state.hpPlayer + 1.8, 0, 100);
    setCallout(isHoldStep ? "Charge Perfect" : "Perfect");
    addEffect(note.input, isHoldStep ? "Charge!" : "Perfect", "#4dffbf");
    playSfx("perfect");
  } else {
    note.rating = "Good";
    state.judgements.good += 1;
    state.score += (isHoldStep ? 190 : 160) + state.streak * 3;
    state.hpPlayer = clamp(state.hpPlayer + 0.8, 0, 100);
    setCallout(isHoldStep ? "Charge Good" : "Good");
    addEffect(note.input, isHoldStep ? "Charge" : "Good", "#f6bd60");
    playSfx("good");
  }

  state.streak += 1;
  state.maxStreak = Math.max(state.maxStreak, state.streak);

  if (comboRef.hits === comboRef.total && !comboRef.broken && !comboRef.done) {
    comboRef.done = true;
    state.hpEnemy = clamp(state.hpEnemy - comboRef.damage, 0, 100);
    state.score += comboRef.damage * 50;
    playSfx("combo");
  }

  maybeConcludeCombo(comboRef);
}

function applyMiss(note, comboRef, message, fxText) {
  note.judged = true;
  note.miss = true;
  note.rating = "Miss";
  comboRef.broken = true;
  comboRef.judged += 1;

  state.judgements.miss += 1;
  state.streak = 0;
  state.hpPlayer = clamp(state.hpPlayer - 9, 0, 100);
  setCallout(message);
  addEffect(note.input, fxText, "#ff4d6d");
  playSfx(message === "Charge broken" ? "hold_fail" : "miss");
  maybeConcludeCombo(comboRef);
}

function processInput(input, nowMs) {
  let bestIdx = -1;
  let bestDelta = Infinity;

  for (let i = state.resolutionIndex; i < state.notes.length && i < state.resolutionIndex + 24; i += 1) {
    const note = state.notes[i];
    if (note.judged || note.holdStarted || note.input !== input) {
      continue;
    }

    const delta = Math.abs(nowMs - note.time);
    if (delta <= SETTINGS.missWindow && delta < bestDelta) {
      bestDelta = delta;
      bestIdx = i;
    }
  }

  if (bestIdx < 0) {
    state.judgements.wrong += 1;
    state.streak = 0;
    state.hpPlayer = clamp(state.hpPlayer - 4, 0, 100);
    setCallout("Wrong input");
    addEffect(input, "X", "#ff4d6d");
    playSfx("wrong");
    return;
  }

  const note = state.notes[bestIdx];
  const comboRef = state.combosById[note.comboId];

  if (note.holdMs > 0) {
    note.holdStarted = true;
    state.activeHold = {
      noteIndex: bestIdx,
      comboId: note.comboId,
      input,
      startAtMs: nowMs,
      startDeltaMs: bestDelta
    };
    setCallout(`Hold ${input}...`);
    addEffect(input, `Hold ${Math.round(note.holdMs / 10) / 100}s`, "#8ecae6");
    playSfx("hold_start");
    return;
  }

  applyHitResult(note, comboRef, bestDelta, false);
}

function updateActiveHold(nowMs) {
  if (!state.activeHold) {
    return;
  }

  const holdRef = state.activeHold;
  const note = state.notes[holdRef.noteIndex];

  if (!note || note.judged) {
    state.activeHold = null;
    return;
  }

  const comboRef = state.combosById[holdRef.comboId];

  if (!isHeld(holdRef.input)) {
    applyMiss(note, comboRef, "Charge broken", "Charge Fail");
    state.activeHold = null;
    return;
  }

  const holdForMs = nowMs - holdRef.startAtMs;
  if (holdForMs >= note.holdMs) {
    applyHitResult(note, comboRef, holdRef.startDeltaMs, true);
    state.activeHold = null;
  }
}

function addEffect(input, text, color) {
  state.effects.push({
    input,
    text,
    color,
    bornAt: performance.now()
  });
}

function resolveMisses(nowMs) {
  while (state.resolutionIndex < state.notes.length) {
    const note = state.notes[state.resolutionIndex];

    if (note.judged) {
      state.resolutionIndex += 1;
      continue;
    }

    if (note.holdStarted) {
      break;
    }

    if (nowMs <= note.time + SETTINGS.missWindow) {
      break;
    }

    const comboRef = state.combosById[note.comboId];
    applyMiss(note, comboRef, "Miss", "Miss");
    state.resolutionIndex += 1;
  }
}

function updateHud(nowMs) {
  const totalJudged = state.judgements.perfect + state.judgements.good + state.judgements.miss;
  const acc = totalJudged > 0
    ? ((state.judgements.perfect + state.judgements.good * 0.6) / totalJudged) * 100
    : 100;

  const left = clamp((SETTINGS.matchDurationMs - nowMs) / 1000, 0, SETTINGS.matchDurationMs / 1000);

  scoreEl.textContent = String(Math.floor(state.score));
  comboEl.textContent = String(state.streak);
  accuracyEl.textContent = `${acc.toFixed(1)}%`;
  timeLeftEl.textContent = `${left.toFixed(1)}s`;

  playerHpBar.style.width = `${state.hpPlayer}%`;
  enemyHpBar.style.width = `${state.hpEnemy}%`;
  updateUpcomingTechnique();
}

function drawLane(y, idx) {
  const label = INPUTS[idx];
  ctx.fillStyle = "#111a24";
  ctx.fillRect(0, y, canvas.width, SETTINGS.laneHeight - 2);

  ctx.strokeStyle = "#243244";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, y + SETTINGS.laneHeight - 2);
  ctx.lineTo(canvas.width, y + SETTINGS.laneHeight - 2);
  ctx.stroke();

  ctx.fillStyle = "#b8cae7";
  ctx.font = "bold 18px Trebuchet MS";
  ctx.fillText(label, 28, y + 37);
}

function drawHitLine() {
  ctx.fillStyle = "#f6bd60";
  ctx.fillRect(SETTINGS.hitX - 2, SETTINGS.laneTop - 8, 4, INPUTS.length * SETTINGS.laneHeight + 10);

  ctx.fillStyle = "#f6bd6088";
  ctx.fillRect(SETTINGS.hitX - 24, SETTINGS.laneTop - 8, 22, INPUTS.length * SETTINGS.laneHeight + 10);
}

function drawRoundedRect(x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawNotes(nowMs) {
  for (const note of state.notes) {
    if (note.judged && nowMs - note.time > 260) {
      continue;
    }

    const laneY = SETTINGS.laneTop + note.lane * SETTINGS.laneHeight;
    const x = SETTINGS.hitX + ((note.time - nowMs) / 1000) * SETTINGS.noteSpeed;

    if (x < SETTINGS.hitX - 140 || x > canvas.width + 120) {
      continue;
    }

    const style = INPUT_STYLE[note.input];
    const w = 64;
    const h = 42;
    const y = laneY + 10;

    if (note.miss) {
      ctx.globalAlpha = 0.35;
    } else if (note.hit) {
      ctx.globalAlpha = 0.75;
    } else {
      ctx.globalAlpha = 1;
    }

    if (note.holdMs > 0) {
      const holdW = (note.holdMs / 1000) * SETTINGS.noteSpeed;
      ctx.fillStyle = note.miss ? "#ff4d6d66" : `${style.color}88`;
      drawRoundedRect(x, y + 14, holdW, 14, 7);
      ctx.fill();
    }

    ctx.fillStyle = style.color;
    drawRoundedRect(x - w / 2, y, w, h, 10);
    ctx.fill();

    if (note.holdStarted && !note.judged) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      drawRoundedRect(x - w / 2, y, w, h, 10);
      ctx.stroke();
    }

    ctx.fillStyle = "#091018";
    ctx.font = "bold 18px Trebuchet MS";
    ctx.textAlign = "center";
    ctx.fillText(style.label, x, y + 27);

    if (note.holdMs > 0) {
      ctx.fillStyle = "#d9ecff";
      ctx.font = "bold 11px Trebuchet MS";
      ctx.fillText("HOLD", x, y + 41);
    }

    ctx.textAlign = "left";
  }

  ctx.globalAlpha = 1;
}

function drawEffects() {
  const now = performance.now();
  state.effects = state.effects.filter((fx) => now - fx.bornAt < 600);

  for (const fx of state.effects) {
    const age = now - fx.bornAt;
    const life = 1 - age / 600;
    const lane = INPUTS.indexOf(fx.input);
    const y = SETTINGS.laneTop + lane * SETTINGS.laneHeight + 28;

    ctx.globalAlpha = life;
    ctx.fillStyle = fx.color;
    ctx.font = "bold 16px Trebuchet MS";
    ctx.fillText(fx.text, SETTINGS.hitX + 10 + age * 0.15, y - age * 0.03);
  }
  ctx.globalAlpha = 1;
}

function drawHoldProgress(nowMs) {
  if (!state.activeHold) {
    return;
  }

  const holdRef = state.activeHold;
  const note = state.notes[holdRef.noteIndex];
  if (!note || note.judged) {
    return;
  }

  const laneY = SETTINGS.laneTop + note.lane * SETTINGS.laneHeight;
  const progress = clamp((nowMs - holdRef.startAtMs) / note.holdMs, 0, 1);

  ctx.fillStyle = "#000000aa";
  drawRoundedRect(SETTINGS.hitX + 16, laneY + 20, 110, 18, 8);
  ctx.fill();

  ctx.fillStyle = "#4dffbf";
  drawRoundedRect(SETTINGS.hitX + 18, laneY + 22, 106 * progress, 14, 6);
  ctx.fill();

  ctx.fillStyle = "#d7edff";
  ctx.font = "bold 12px Trebuchet MS";
  ctx.fillText(`CHARGE ${Math.round(progress * 100)}%`, SETTINGS.hitX + 22, laneY + 34);
}

function drawTechniqueBanner() {
  if (!state.techniqueBanner) {
    return;
  }

  const age = performance.now() - state.techniqueBanner.bornAt;
  if (age > SETTINGS.bannerDurationMs) {
    state.techniqueBanner = null;
    return;
  }

  const life = 1 - age / SETTINGS.bannerDurationMs;
  const alpha = clamp(life * 1.5, 0, 1);
  const yShift = age * 0.05;

  ctx.globalAlpha = alpha;
  ctx.fillStyle = state.techniqueBanner.success ? "#0e2d20dd" : "#3a1616dd";
  drawRoundedRect(canvas.width * 0.5 - 200, 26 - yShift, 400, 64, 14);
  ctx.fill();

  ctx.strokeStyle = state.techniqueBanner.success ? "#4dffbf" : "#ff6f7f";
  ctx.lineWidth = 2;
  drawRoundedRect(canvas.width * 0.5 - 200, 26 - yShift, 400, 64, 14);
  ctx.stroke();

  ctx.fillStyle = state.techniqueBanner.success ? "#b8ffe8" : "#ffd4d9";
  ctx.font = "bold 28px Trebuchet MS";
  ctx.textAlign = "center";
  ctx.fillText(state.techniqueBanner.text, canvas.width * 0.5, 67 - yShift);

  if (state.techniqueBanner.success && state.techniqueBanner.damage > 0) {
    ctx.font = "bold 14px Trebuchet MS";
    ctx.fillText(`${state.techniqueBanner.damage} DAMAGE`, canvas.width * 0.5, 84 - yShift);
  }

  ctx.textAlign = "left";
  ctx.globalAlpha = 1;
}

function draw(nowMs) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "#08101a");
  grad.addColorStop(1, "#111d30");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < INPUTS.length; i += 1) {
    drawLane(SETTINGS.laneTop + i * SETTINGS.laneHeight, i);
  }

  drawHitLine();
  drawNotes(nowMs);
  drawEffects();
  drawHoldProgress(nowMs);

  ctx.fillStyle = "#d4e1f4";
  ctx.font = "bold 20px Trebuchet MS";
  ctx.fillText("INPUT LINE", SETTINGS.hitX - 70, SETTINGS.laneTop - 18);

  drawTechniqueBanner();
}

function pollGamepadInputs() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const pad = pads && pads[0] ? pads[0] : null;

  gamepadConnected = !!pad;
  gamepadStatusEl.textContent = pad
    ? `Gamepad connected: ${pad.id}`
    : "No gamepad detected";

  for (const input of INPUTS) {
    const buttonIndex = gamepadBindings[input];
    const pressed = !!(pad && pad.buttons[buttonIndex] && pad.buttons[buttonIndex].pressed);
    const wasPressed = !!gamepadPrevPressed[input];

    if (pressed && !wasPressed) {
      incrementHeld(input);
      if (state.running) {
        processInput(input, state.gameTimeMs);
      }
    }

    if (!pressed && wasPressed) {
      decrementHeld(input);
    }

    gamepadPrevPressed[input] = pressed;
  }
}

function gameLoop(ts) {
  const deltaMs = clamp(ts - state.lastFrameTs, 0, 40);
  state.lastFrameTs = ts;

  pollGamepadInputs();

  if (state.running) {
    state.gameTimeMs += deltaMs;
    updateActiveHold(state.gameTimeMs);
    resolveMisses(state.gameTimeMs);
    updateHud(state.gameTimeMs);

    if (state.hpEnemy <= 0) {
      endMatch("win");
    } else if (state.hpPlayer <= 0) {
      endMatch("lose");
    } else if (state.gameTimeMs >= SETTINGS.matchDurationMs + SETTINGS.leadInMs) {
      endMatch("timeout");
    }
  }

  draw(state.gameTimeMs);
  requestAnimationFrame(gameLoop);
}

function createBindingRow(label, valueNode, controlNode) {
  const row = document.createElement("div");
  row.className = "bind-row";

  const name = document.createElement("span");
  name.className = "bind-label";
  name.textContent = label;

  row.append(name, valueNode, controlNode);
  return row;
}

function renderKeyboardBindings() {
  keyboardBindingsEl.innerHTML = "";

  INPUTS.forEach((input) => {
    const valueNode = document.createElement("div");
    valueNode.className = "bind-value";
    valueNode.textContent = formatCodeLabel(keyboardBindings[input]);

    const btn = document.createElement("button");
    btn.className = "small-btn";
    btn.textContent = waitingKeyboardBindFor === input ? "Press key..." : "Rebind";
    btn.disabled = waitingKeyboardBindFor !== null && waitingKeyboardBindFor !== input;
    btn.addEventListener("click", () => startKeyboardRebind(input));

    keyboardBindingsEl.append(createBindingRow(input, valueNode, btn));
  });
}

function createGamepadButtonOptions(selectEl) {
  for (let idx = 0; idx <= 19; idx += 1) {
    const option = document.createElement("option");
    option.value = String(idx);
    option.textContent = `Button ${idx}`;
    selectEl.append(option);
  }
}

function renderGamepadBindings() {
  gamepadBindingsEl.innerHTML = "";

  INPUTS.forEach((input) => {
    const valueNode = document.createElement("div");
    valueNode.className = "bind-value";
    valueNode.textContent = `Button ${gamepadBindings[input]}`;

    const select = document.createElement("select");
    select.className = "bind-select";
    createGamepadButtonOptions(select);
    select.value = String(gamepadBindings[input]);
    select.addEventListener("change", () => {
      gamepadBindings[input] = Number(select.value);
      saveJson(STORAGE_KEYS.gamepadBindings, gamepadBindings);
      renderGamepadBindings();
      setCallout(`${input} mapped to gamepad button ${select.value}`);
    });

    gamepadBindingsEl.append(createBindingRow(input, valueNode, select));
  });
}

function setCustomComboStatus(message) {
  customComboStatusEl.textContent = message;
}

function countAllCustomCombos() {
  return CHARACTER_KEYS.reduce((sum, key) => sum + customMovesets[key].length, 0);
}

function refreshCustomComboStatus() {
  const total = countAllCustomCombos();
  setCustomComboStatus(total > 0 ? `${total} custom combo(s) loaded.` : "No custom combo loaded.");
  updateFighterInfo();
}

function parseCustomStepToken(token) {
  const cleanToken = token.trim().toUpperCase().replace(/\s+/g, "");
  if (!cleanToken) {
    return null;
  }

  const holdMatch = cleanToken.match(/^HOLD\((UP|DOWN|LEFT|RIGHT|P|K|U|D|L|R),(\d{2,4})\)$/);
  if (holdMatch) {
    const input = sanitizeInput(holdMatch[1]);
    const holdMs = clamp(Number(holdMatch[2]), 60, 1500);
    return { input, holdMs };
  }

  const starMatch = cleanToken.match(/^(UP|DOWN|LEFT|RIGHT|P|K|U|D|L|R)\*(\d{2,4})$/);
  if (starMatch) {
    const input = sanitizeInput(starMatch[1]);
    const holdMs = clamp(Number(starMatch[2]), 60, 1500);
    return { input, holdMs };
  }

  const input = sanitizeInput(cleanToken);
  if (!input) {
    return null;
  }

  return { input, holdMs: 0 };
}

function parseCustomStepSequence(raw) {
  const normalized = raw.replace(/\s*->\s*/g, ",");
  const tokens = [];
  let current = "";
  let depth = 0;

  for (const char of normalized) {
    if (char === "(") {
      depth += 1;
      current += char;
      continue;
    }

    if (char === ")") {
      depth = Math.max(0, depth - 1);
      current += char;
      continue;
    }

    if (char === "," && depth === 0) {
      if (current.trim()) {
        tokens.push(current.trim());
      }
      current = "";
      continue;
    }

    current += char;
  }

  if (current.trim()) {
    tokens.push(current.trim());
  }

  if (tokens.length < 2) {
    return null;
  }

  const steps = [];
  for (const token of tokens) {
    const step = parseCustomStepToken(token);
    if (!step) {
      return null;
    }
    steps.push(step);
  }

  return steps;
}

function addCustomCombo() {
  const character = customComboCharacterEl.value;
  if (!CHARACTER_KEYS.includes(character)) {
    setCustomComboStatus("Invalid character for custom combo.");
    return;
  }

  const name = customComboNameEl.value.trim();
  if (!name) {
    setCustomComboStatus("Technique name is required.");
    return;
  }

  const steps = parseCustomStepSequence(customComboStepsEl.value);
  if (!steps) {
    setCustomComboStatus("Invalid sequence. Example: DOWN,RIGHT,P or HOLD(DOWN,500),UP,K");
    return;
  }

  const damage = clamp(Number(customComboDamageEl.value) || 10, 1, 40);
  const technique = sanitizeTechnique({ name, damage, steps });
  if (!technique) {
    setCustomComboStatus("Unable to parse combo.");
    return;
  }

  customMovesets[character].push(technique);
  customMovesets = sanitizeMovesetMap(customMovesets);
  saveCustomMovesets();

  customComboNameEl.value = "";
  customComboStepsEl.value = "";

  setCustomComboStatus(`Custom combo added for ${BASE_MOVESETS[character].name}.`);
  refreshCustomComboStatus();
}

function clearCustomCombosForCharacter() {
  const character = customComboCharacterEl.value;
  customMovesets[character] = [];
  saveCustomMovesets();
  setCustomComboStatus(`Custom combos cleared for ${BASE_MOVESETS[character].name}.`);
  refreshCustomComboStatus();
}

function exportCustomCombos() {
  const payload = {
    version: 1,
    movesets: customMovesets,
    exportedAt: new Date().toISOString()
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "custom-combos.json";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  setCustomComboStatus("Custom combos exported to file.");
}

async function importCustomCombosFromSelectedFile() {
  const file = comboFileInputEl.files && comboFileInputEl.files[0];
  if (!file) {
    setCustomComboStatus("Select a JSON file first.");
    return;
  }

  try {
    const text = await file.text();
    const data = JSON.parse(text);
    const imported = sanitizeMovesetMap(data.movesets || data);
    customMovesets = mergeMovesets(customMovesets, imported);
    saveCustomMovesets();
    refreshCustomComboStatus();
    setCustomComboStatus(`Imported custom combos from ${file.name}.`);
  } catch {
    setCustomComboStatus("Invalid JSON file format.");
  }
}

async function tryLoadCustomCombosFileFromProject() {
  try {
    const response = await fetch("./custom-combos.json", { cache: "no-store" });
    if (!response.ok) {
      return;
    }

    const payload = await response.json();
    const fileMovesets = sanitizeMovesetMap(payload.movesets || payload);
    customMovesets = mergeMovesets(fileMovesets, customMovesets);
    saveCustomMovesets();
    refreshCustomComboStatus();
  } catch {
    // Ignore if file is missing or unreadable.
  }
}

function resetKeyboardBindings() {
  keyboardBindings = { ...DEFAULT_KEYBOARD_BINDINGS };
  saveJson(STORAGE_KEYS.keyboardBindings, keyboardBindings);
  waitingKeyboardBindFor = null;
  renderKeyboardBindings();
  setCallout("Keyboard bindings reset");
}

function resetGamepadBindings() {
  gamepadBindings = { ...DEFAULT_GAMEPAD_BINDINGS };
  saveJson(STORAGE_KEYS.gamepadBindings, gamepadBindings);
  renderGamepadBindings();
  setCallout("Gamepad bindings reset");
}

startBtn.addEventListener("click", beginMatch);
restartBtn.addEventListener("click", beginMatch);
soundToggleBtn.addEventListener("click", async () => {
  await ensureAudioReady();
  setSoundEnabled(!soundEnabled);
  if (soundEnabled) {
    playSfx("good");
  }
});

characterSelectEl.addEventListener("change", () => {
  if (!state.running) {
    updateFighterInfo();
  }
});

addCustomComboBtn.addEventListener("click", addCustomCombo);
clearCustomCombosBtn.addEventListener("click", clearCustomCombosForCharacter);
importComboFileBtn.addEventListener("click", importCustomCombosFromSelectedFile);
exportCombosBtn.addEventListener("click", exportCustomCombos);

resetKeyboardBtn.addEventListener("click", resetKeyboardBindings);
resetGamepadBtn.addEventListener("click", resetGamepadBindings);

document.addEventListener("keydown", handleKeyDown, { passive: false });
document.addEventListener("keyup", handleKeyUp, { passive: false });

window.addEventListener("gamepadconnected", () => {
  setCallout("Gamepad connected");
});

window.addEventListener("gamepaddisconnected", () => {
  setCallout("Gamepad disconnected");
});

renderKeyboardBindings();
renderGamepadBindings();
refreshCustomComboStatus();
updateFighterInfo();
updateUpcomingTechnique();
setSoundEnabled(soundEnabled);
tryLoadCustomCombosFileFromProject();
requestAnimationFrame(gameLoop);
