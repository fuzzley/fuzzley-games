/**
 * Runs the sketch as a page to play: the rules of `sketch/engine.mjs`, drawn
 * by `view.mjs` on a canvas, with the sounds of `sound/sounds.mjs` made in the
 * browser.
 *
 * It is a sketch to feel the rules with, not the game: `make-play.mjs` puts
 * it and what it imports into `play.html`.
 */

/** @import { Game, Input } from "../sketch/engine.mjs" */
/** @import { CardWords } from "../words.mjs" */
import { PALETTES, paint } from "../art/fuzz.mjs";
import { RULES, SLOW, newGame, step, whereIs } from "../sketch/engine.mjs";
import { LADDER, LADDER_HOLDS, SOUNDS } from "../sound/sounds.mjs";
import { RATE, render } from "../sound/synth.mjs";
import { CARDS, PROMPTS, SPOKEN, overLines } from "../words.mjs";
import { draw, follow, newView, placed } from "./view.mjs";

/**
 * Returns an element of the page by its id.
 *
 * @param {string} id
 * @returns {HTMLElement}
 */
function el(id) {
  const found = document.getElementById(id);
  if (!found) throw new Error(`no element with the id ${id}`);
  return found;
}

const canvas = /** @type {HTMLCanvasElement} */ (el("sky"));
const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));

/** What the player has set, which the page keeps from visit to visit. */
const settings = {
  sound: true,
  slow: false,
  always: false,
  less: matchMedia("(prefers-reduced-motion: reduce)").matches,
  light: false,
  drag: 1,
};
try {
  Object.assign(
    settings,
    JSON.parse(localStorage.getItem("fuzz-snooze-sketch") ?? "{}"),
  );
} catch {
  // A page opened from a file may have no storage, and plays without it.
}

/** @type {Game} */
let game = newGame(Date.now() % 100000, { speed: settings.slow ? SLOW : 1 });
let view = newView(settings.less);
let paused = false;
let width = 40;
let line = "";
let lineUntil = 0;
let rung = 0;
let lastWake = -9;
let saidLow = false;
let wasPushing = false;
let wasStarted = false;
/** Whether a resumed game is still waiting for a key or a touch. */
let waiting = false;

/** The keys and fingers that are down. */
const held = {
  left: false,
  right: false,
  spark: false,
  finger: false,
  jolt: false,
};
/** @type {number | undefined} */
let goTo;
let fingerX = 0;

// --- Sound ---------------------------------------------------------------

/** @type {AudioContext | undefined} */
let audio;
/** @type {Map<string, AudioBuffer>} */
const buffers = new Map();

/**
 * Plays a sound by its name, once the player has touched the page.
 *
 * @param {string} name
 * @returns {void}
 */
function play(name) {
  if (!settings.sound || !audio) return;
  const buffer = buffers.get(name);
  if (!buffer) return;
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  source.start();
}

/**
 * Starts the sound on the player's first key or touch, as a browser asks.
 *
 * @returns {void}
 */
function wakeAudio() {
  if (audio) {
    if (audio.state === "suspended") void audio.resume();
    return;
  }
  audio = new AudioContext();
  SOUNDS.forEach((sound, index) => {
    const samples = render(sound.recipe, index + 1);
    const buffer = /** @type {AudioContext} */ (audio).createBuffer(
      1,
      samples.length,
      RATE,
    );
    buffer.getChannelData(0).set(samples);
    buffers.set(sound.name, buffer);
  });
}

// --- The game ------------------------------------------------------------

/**
 * Returns the best score kept for the speed that is set.
 *
 * @returns {number}
 */
function best() {
  try {
    return Number(
      localStorage.getItem(
        settings.slow
          ? "fuzz-snooze-sketch-best-slow"
          : "fuzz-snooze-sketch-best",
      ) ?? 0,
    );
  } catch {
    return 0;
  }
}

/**
 * Keeps the settings, and a best score where one is given.
 *
 * @param {number} [score]
 * @returns {void}
 */
function keep(score) {
  try {
    localStorage.setItem("fuzz-snooze-sketch", JSON.stringify(settings));
    if (score !== undefined) {
      localStorage.setItem(
        settings.slow
          ? "fuzz-snooze-sketch-best-slow"
          : "fuzz-snooze-sketch-best",
        String(score),
      );
    }
  } catch {
    // Nothing is kept where there is no storage.
  }
}

/**
 * Says a line to a screen reader, and shows it under the sky for a moment.
 *
 * @param {string} shown
 * @param {string} [spoken]
 * @param {number} [seconds]
 * @returns {void}
 */
function say(shown, spoken = shown, seconds = 2.6) {
  line = shown;
  lineUntil = performance.now() + seconds * 1000;
  el("said").textContent = spoken;
}

/**
 * Shows a card over the sky, or takes it away.
 *
 * @param {CardWords | undefined} card
 * @param {(() => void)[]} [does] What each button does.
 * @returns {void}
 */
function show(card, does = []) {
  const box = el("card");
  box.hidden = !card;
  if (!card) {
    canvas.focus();
    return;
  }
  box.replaceChildren();
  const title = document.createElement("h2");
  title.textContent = card.title;
  box.append(title);
  for (const words of card.lines) {
    const p = document.createElement("p");
    p.textContent = words;
    box.append(p);
  }
  card.buttons.forEach((label, index) => {
    const button = document.createElement("button");
    button.textContent = label;
    if (index === 0) button.className = "lit";
    button.addEventListener("click", () => {
      wakeAudio();
      play("button");
      does[index]?.();
    });
    box.append(button);
  });
  /** @type {HTMLElement | null} */ (box.querySelector("button"))?.focus();
}

/**
 * Starts a new game.
 *
 * @returns {void}
 */
function fresh() {
  game = newGame(Date.now() % 100000, { speed: settings.slow ? SLOW : 1 });
  view = newView(settings.less);
  paused = false;
  waiting = false;
  rung = 0;
  saidLow = false;
  wasStarted = false;
  goTo = undefined;
  show(undefined);
  say(
    matchMedia("(pointer: coarse)").matches ? PROMPTS.touch : PROMPTS.keys,
    undefined,
    600,
  );
}

/**
 * Pauses the game, as a key, the Pause button or leaving the page does.
 *
 * @returns {void}
 */
function pause() {
  if (paused || game.over || !game.started) return;
  paused = true;
  play("pause");
  el("said").textContent = SPOKEN.paused(game.wave, game.score);
  show(CARDS.paused, [resume, fresh]);
}

/**
 * Resumes a paused game.
 *
 * @returns {void}
 */
function resume() {
  if (!paused) return;
  paused = false;
  waiting = true;
  play("resume");
  show(undefined);
}

/**
 * Takes in what happened in a step: its sounds, its lines and its cards.
 *
 * @returns {void}
 */
function hear() {
  if (game.started && !wasStarted) {
    // The first flock came in before the first move, so its line is said here.
    wasStarted = true;
    const first = game.flock;
    if (first)
      say(
        PROMPTS.wave(game.wave, first.name),
        SPOKEN.wave(game.wave, first.name, first.sleepers.length),
      );
    play("start");
  }
  for (const event of game.events) {
    if (event.type === "wake") {
      rung =
        game.t - lastWake <= LADDER_HOLDS
          ? Math.min(LADDER.length - 1, rung + 1)
          : 0;
      lastWake = game.t;
      play(`wake-${rung + 1}`);
    } else if (event.type === "wave") {
      saidLow = false;
      const flock = game.flock;
      if (flock)
        say(
          PROMPTS.wave(game.wave, flock.name),
          SPOKEN.wave(game.wave, flock.name, flock.sleepers.length),
        );
      play("wave");
    } else if (event.type === "cleared") {
      say(
        PROMPTS.cleared(game.wave),
        SPOKEN.cleared(game.wave, game.score),
        1.5,
      );
      play("cleared");
    } else if (event.type === "ready") {
      el("said").textContent = SPOKEN.ready;
      play("ready");
    } else if (event.type === "drowsy") {
      el("said").textContent = SPOKEN.drowsy;
      play("drowsy");
    } else if (event.type === "over") {
      const record = game.score > best();
      if (record) keep(game.score);
      play("over");
      if (record) setTimeout(() => play("best"), 1500);
      const lines = overLines(game.wave, game.score);
      el("said").textContent = SPOKEN.over(game.wave, game.score);
      setTimeout(
        () =>
          show(
            {
              title: record ? CARDS.best.title : CARDS.over.title,
              lines,
              buttons: CARDS.over.buttons,
            },
            [fresh],
          ),
        1200,
      );
    } else if (
      [
        "spark",
        "stir",
        "yawn",
        "pop",
        "wide",
        "rock",
        "roll",
        "land",
        "jolt",
      ].includes(event.type)
    ) {
      play(event.type);
    }
  }
  const pushing = game.you.pushing !== 0;
  if (pushing && !wasPushing) play("push");
  wasPushing = pushing;
  const flock = game.flock;
  if (flock && !flock.coming && !saidLow && flock.sleepers.length > 0) {
    const lowest = Math.min(
      ...flock.sleepers.map((sleeper) => whereIs(game, sleeper).y),
    );
    if (lowest < RULES.landY + 2) {
      saidLow = true;
      el("said").textContent = SPOKEN.low;
      play("low");
    }
  }
}

// --- Drawing -------------------------------------------------------------

/**
 * Fits the sky to the window.
 *
 * @returns {void}
 */
function fit() {
  const most = Math.min(
    (innerWidth - 24) / RULES.fieldW,
    (innerHeight - 250) / RULES.fieldH,
  );
  width = Math.max(18, Math.min(48, Math.floor(most)));
  const ratio = devicePixelRatio || 1;
  canvas.style.width = `${RULES.fieldW * width}px`;
  canvas.style.height = `${RULES.fieldH * width}px`;
  canvas.width = Math.round(RULES.fieldW * width * ratio);
  canvas.height = Math.round(RULES.fieldH * width * ratio);
  el("page").style.width = `${RULES.fieldW * width}px`;
}

/**
 * Draws the game as it stands.
 *
 * @returns {void}
 */
function frame() {
  const palette = settings.light ? PALETTES.felt : PALETTES.midnight;
  const ratio = devicePixelRatio || 1;
  if (document.body.dataset["palette"] !== palette.name) {
    document.body.dataset["palette"] = palette.name;
    const root = document.documentElement.style;
    root.colorScheme = settings.light ? "light" : "dark";
    for (const name of /** @type {const} */ ([
      "page",
      "text",
      "edge",
      "panel",
      "static",
      "onStatic",
      "muted",
    ])) {
      root.setProperty(`--${name}`, palette[name]);
    }
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.fillStyle = palette.sky;
  ctx.fillRect(0, 0, RULES.fieldW * width, RULES.fieldH * width);
  const shake = settings.less ? 0 : view.shake * width * Math.sin(view.t * 90);
  const at = { x: shake, y: 0, w: width, H: RULES.fieldH };
  for (const drawn of draw(game, view, palette))
    paint(ctx, drawn.shapes, placed(drawn, at));

  el("score").textContent = game.score.toLocaleString("en-US");
  el("wave").textContent = String(game.wave);
  el("best").textContent = Math.max(best(), game.score).toLocaleString("en-US");
  const ready = game.you.static >= 1 && game.you.drowsy <= 0;
  const jolt = el("jolt");
  jolt.classList.toggle("lit", ready);
  jolt.style.setProperty(
    "--full",
    `${Math.round(100 * Math.min(1, game.you.static))}%`,
  );
  el("line").textContent = ready
    ? PROMPTS.ready
    : performance.now() < lineUntil || !game.started
      ? line
      : "";
}

let then = performance.now();
let owed = 0;

/**
 * Plays the steps a frame owes and draws it.
 *
 * @param {number} now
 * @returns {void}
 */
function tick(now) {
  owed += Math.min(0.1, (now - then) / 1000);
  then = now;
  while (owed >= RULES.step) {
    owed -= RULES.step;
    if (paused) continue;
    /** @type {Input} */
    const input = {
      move: (held.right ? 1 : 0) - (held.left ? 1 : 0),
      spark: held.spark || held.finger || (settings.always && game.started),
      jolt: held.jolt,
      ...(goTo === undefined ? {} : { goTo }),
    };
    held.jolt = false;
    if (waiting) {
      if (input.move === 0 && !held.spark && !held.finger && !input.jolt)
        continue;
      waiting = false;
    }
    step(game, input);
    follow(view, game);
    hear();
  }
  frame();
  requestAnimationFrame(tick);
}

// --- Keys, fingers and buttons -------------------------------------------

addEventListener("keydown", (event) => {
  if (
    event.target instanceof HTMLButtonElement &&
    (event.code === "Space" || event.code === "Enter")
  )
    return;
  wakeAudio();
  const code = event.code;
  if (code === "ArrowLeft" || code === "KeyA") held.left = true;
  else if (code === "ArrowRight" || code === "KeyD") held.right = true;
  else if (code === "Space") held.spark = true;
  else if ((code === "KeyX" || code === "ArrowUp") && !event.repeat)
    held.jolt = true;
  else if (code === "KeyP" || code === "Escape") {
    if (paused) resume();
    else pause();
  } else if (code === "Enter" && paused) resume();
  else return;
  goTo = undefined;
  event.preventDefault();
});
addEventListener("keyup", (event) => {
  const code = event.code;
  if (code === "ArrowLeft" || code === "KeyA") held.left = false;
  else if (code === "ArrowRight" || code === "KeyD") held.right = false;
  else if (code === "Space") held.spark = false;
});

for (const pad of [canvas, el("strip")]) {
  pad.addEventListener("pointerdown", (event) => {
    wakeAudio();
    if (paused || game.over) return;
    pad.setPointerCapture(event.pointerId);
    held.finger = true;
    fingerX = event.clientX;
    goTo = game.you.x;
    event.preventDefault();
  });
  pad.addEventListener("pointermove", (event) => {
    if (!held.finger || goTo === undefined) return;
    goTo = Math.max(
      0.5,
      Math.min(
        RULES.fieldW - 0.5,
        goTo + ((event.clientX - fingerX) / width) * settings.drag,
      ),
    );
    fingerX = event.clientX;
  });
  for (const type of ["pointerup", "pointercancel"]) {
    pad.addEventListener(type, () => {
      held.finger = false;
      goTo = undefined;
    });
  }
}

el("jolt").addEventListener("click", () => {
  wakeAudio();
  held.jolt = true;
});
el("pause").addEventListener("click", () => {
  wakeAudio();
  if (paused) resume();
  else pause();
});

/**
 * Wires a switch of the page to a setting.
 *
 * @param {string} id
 * @param {"sound" | "slow" | "always" | "less" | "light"} name
 * @param {() => void} [then] What a change also does.
 * @returns {void}
 */
function wire(id, name, then) {
  const box = /** @type {HTMLInputElement} */ (el(id));
  box.checked = settings[name];
  box.addEventListener("change", () => {
    settings[name] = box.checked;
    keep();
    then?.();
  });
}
wire("set-sound", "sound");
wire("set-slow", "slow", fresh);
wire("set-always", "always");
wire("set-less", "less", () => {
  view.lessMotion = settings.less;
});
wire("set-light", "light");

document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
addEventListener("blur", pause);
addEventListener("resize", fit);

fit();
show(CARDS.start, [
  fresh,
  () => {
    el("help").scrollIntoView({ behavior: settings.less ? "auto" : "smooth" });
  },
]);
requestAnimationFrame(tick);
