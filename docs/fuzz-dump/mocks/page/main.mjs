/**
 * The page around the board: the numbers, the buttons, the cards, the sound
 * and the clock that drives a game.
 *
 * Its row of switches stands in for the house's bar and settings, which a
 * build would use instead.
 *
 * @import { SoundOptions } from './view.mjs'
 */

import { FELT, MIDNIGHT } from "../../art/fuzz.mjs";
import { canShake, waiting } from "../../sketch/engine.mjs";
import { LADDER, SOUNDS } from "../../sound/sounds.mjs";
import { RATE } from "../../sound/synth.mjs";
import { Play } from "./play.mjs";
import { drawPreview, drawWaiting } from "./view.mjs";

const NAME = "Fuzz Dump";
const query = new URLSearchParams(location.search);
const manual = query.has("manual");

/**
 * Returns an element of the page by its id.
 *
 * @param {string} id
 * @returns {HTMLElement}
 */
function el(id) {
  return /** @type {HTMLElement} */ (document.getElementById(id));
}

const settings = {
  sound: !query.has("quiet"),
  lessMotion:
    query.has("less-motion") ||
    (!manual && matchMedia("(prefers-reduced-motion: reduce)").matches),
  light: query.get("palette") === "felt",
  relaxed: query.has("relaxed"),
  flickDrops: true,
  touch: /** @type {'swipe' | 'tap' | 'buttons'} */ (
    query.get("touch") ?? "swipe"
  ),
};

/** @type {AudioContext | null} */
let audio = null;
/** @type {Record<string, AudioBuffer>} */
const buffers = {};
/** @type {{ name: string, at: number, rate: number, gain: number }[]} */
const soundLog = [];

/** Makes the sounds ready, on the first press the browser lets them play after. */
function wakeSound() {
  if (manual) return;
  if (!audio) {
    audio = new AudioContext();
    for (const [name, recipe] of Object.entries(SOUNDS)) {
      const samples = recipe.make();
      const buffer = audio.createBuffer(1, samples.length, RATE);
      buffer.copyToChannel(samples, 0);
      buffers[name] = buffer;
    }
  }
  if (audio.state === "suspended") void audio.resume();
}

/**
 * Plays a sound.
 *
 * @param {string} name
 * @param {SoundOptions} [options]
 */
function sound(name, options = {}) {
  const rate =
    LADDER[Math.min(LADDER.length - 1, Math.floor(options.rate ?? 0))];
  const gain = options.gain ?? 1;
  const at = Math.max(0, options.at ?? 0);
  if (manual) {
    soundLog.push({ name, at: play.clock + at, rate, gain });
    return;
  }
  if (!settings.sound || !audio || !buffers[name]) return;
  const source = audio.createBufferSource();
  source.buffer = buffers[name];
  source.playbackRate.value = rate;
  const level = audio.createGain();
  level.gain.value = gain;
  source.connect(level).connect(audio.destination);
  source.start(audio.currentTime + at / 1000);
}

let sayUntil = 0;

/**
 * Shows a line under the board for a few seconds.
 *
 * @param {string} text
 */
function say(text) {
  el("say").textContent = text;
  el("say").classList.add("on");
  sayUntil = play.clock + 3200;
}

const canvas = /** @type {HTMLCanvasElement} */ (el("board"));
const play = new Play({
  canvas,
  palette: settings.light ? FELT : MIDNIGHT,
  settings,
  sound,
  changed: () => hud(),
  say,
});

/**
 * Returns a number with commas, as scores are written.
 *
 * @param {number} n
 * @returns {string}
 */
function withCommas(n) {
  return n.toLocaleString("en-US");
}

/**
 * Returns the best score kept on this device.
 *
 * @returns {number}
 */
function best() {
  try {
    return Number(localStorage.getItem(bestKey()) ?? 0);
  } catch {
    return 0;
  }
}

/** Whether this game was relaxed at any point, which sets where its score is kept. */
let relaxedGame = settings.relaxed;

/**
 * Returns the name the best score is kept under, apart for relaxed games.
 *
 * @returns {string}
 */
function bestKey() {
  return relaxedGame ? "fuzz-sketch-best-relaxed" : "fuzz-sketch-best";
}

let shown = "";

/** Brings the numbers, the meter and the small pictures up to date. */
function hud() {
  const { game, view } = play;
  const ratio = devicePixelRatio || 1;
  const key = [
    game.score,
    game.level,
    game.rows,
    view.staticShown,
    waiting(game)
      .map((s) => s.id)
      .join(),
    game.pocket?.id,
    game.pocketUsed,
    play.phase,
    settings.light,
  ].join("|");
  if (key === shown) return;
  shown = key;
  el("score").textContent = withCommas(game.score);
  el("level").textContent = String(game.level);
  el("rows").textContent = String(game.rows);
  drawWaiting(
    /** @type {HTMLCanvasElement} */ (el("waiting")),
    view.palette,
    waiting(game),
    ratio,
  );
  drawPreview(
    /** @type {HTMLCanvasElement} */ (el("pocketView")),
    view.palette,
    game.pocket,
    ratio,
    game.pocketUsed,
  );
  const full = canShake(game);
  const share = Math.min(1, view.staticShown / game.rules.shakeCost);
  el("meterFill").style.width = `${Math.round(share * 100)}%`;
  el("shake").classList.toggle("full", full);
  el("shake").setAttribute("aria-disabled", String(!full));
  el("pocket").setAttribute("aria-disabled", String(game.pocketUsed));
  el("pause").textContent = play.phase === "paused" ? "Resume" : "Pause";
}

/**
 * Shows a card over the board, or takes it away.
 *
 * @param {'start' | 'paused' | 'over' | 'help' | ''} which
 */
function card(which) {
  const box = el("card");
  box.hidden = which === "";
  box.dataset.card = which;
  const { game } = play;
  const title = el("cardTitle");
  const body = el("cardBody");
  const main = el("cardMain");
  const other = el("cardOther");
  other.hidden = true;
  el("help").hidden = which !== "help";
  body.hidden = which === "help";
  if (which === "start") {
    title.textContent = NAME;
    body.textContent = "Fill a row from wall to wall to clear it.";
    main.textContent = "Play";
    other.textContent = "How to play";
    other.hidden = false;
  } else if (which === "paused") {
    title.textContent = "Paused";
    body.textContent = "";
    main.textContent = "Resume";
    other.textContent = "New game";
    other.hidden = false;
  } else if (which === "over") {
    const record = game.score > best();
    const rows = game.rows === 1 ? "1 row" : `${game.rows} rows`;
    const line = `Score ${withCommas(game.score)}. ${rows}, level ${game.level}.`;
    title.textContent = record ? "New best" : "Game over";
    body.textContent = record ? line : `${line} Best ${withCommas(best())}.`;
    main.textContent = "New game";
    if (record) {
      sound("best", { at: 200 });
      try {
        localStorage.setItem(bestKey(), String(game.score));
      } catch {
        // A page opened from a file may have nowhere to keep a best.
      }
    }
  } else if (which === "help") {
    title.textContent = "How to play";
    main.textContent = "Close";
  }
}

let cardShown = "start";

/** Starts a fresh game and takes any card away. */
function newGame() {
  wakeSound();
  const seed = Number(query.get("seed") ?? Date.now() % 1000000);
  relaxedGame = settings.relaxed;
  play.start(seed);
  cardShown = "";
  card("");
  fit();
}

/** Fits the board to its part of the page. */
function fit() {
  const stage = el("stage");
  play.view.resize(
    stage.clientWidth,
    stage.clientHeight,
    devicePixelRatio || 1,
  );
  shown = "";
  hud();
  play.view.draw();
}

/** Brings the switches up to date with the settings. */
function switches() {
  document.body.dataset.palette = settings.light ? "felt" : "midnight";
  document.body.dataset.touch = settings.touch;
  play.view.palette = settings.light ? FELT : MIDNIGHT;
  play.view.options.lessMotion = settings.lessMotion;
  el("swSound").setAttribute("aria-pressed", String(settings.sound));
  el("swMotion").setAttribute("aria-pressed", String(settings.lessMotion));
  el("swLight").setAttribute("aria-pressed", String(settings.light));
  el("swRelaxed").setAttribute("aria-pressed", String(settings.relaxed));
  el("swFlick").setAttribute("aria-pressed", String(settings.flickDrops));
  el("swTouch").textContent = {
    swipe: "Touch: swipe",
    tap: "Touch: tap a column",
    buttons: "Touch: buttons",
  }[settings.touch];
  shown = "";
  fit();
}

/**
 * Runs something when a button is pressed.
 *
 * @param {string} id
 * @param {() => void} run
 */
function press(id, run) {
  el(id).addEventListener("click", () => {
    wakeSound();
    run();
  });
}

press("cardMain", () => {
  sound("button");
  if (cardShown === "paused") {
    play.pause();
    cardShown = "";
    card("");
  } else if (cardShown === "help") {
    cardShown =
      play.phase === "ready"
        ? "start"
        : play.phase === "paused"
          ? "paused"
          : "";
    card(/** @type {'start' | 'paused' | ''} */ (cardShown));
  } else {
    newGame();
  }
});
press("cardOther", () => {
  sound("button");
  if (cardShown === "start") {
    cardShown = "help";
    card("help");
  } else {
    newGame();
  }
});
press("pause", () => {
  if (play.phase === "ready" || play.phase === "over") return;
  play.pause();
  cardShown = play.phase === "paused" ? "paused" : "";
  card(/** @type {'paused' | ''} */ (cardShown));
});
press("menu", () => {
  const chips = el("chips");
  chips.hidden = !chips.hidden;
  el("menu").setAttribute("aria-expanded", String(!chips.hidden));
  fit();
});
press("pocket", () => play.pocket());
press("shake", () => play.shakeNow());
press("swSound", () => {
  settings.sound = !settings.sound;
  switches();
});
press("swMotion", () => {
  settings.lessMotion = !settings.lessMotion;
  switches();
});
press("swLight", () => {
  settings.light = !settings.light;
  switches();
});
press("swRelaxed", () => {
  settings.relaxed = !settings.relaxed;
  if (settings.relaxed) relaxedGame = true;
  switches();
});
press("swFlick", () => {
  settings.flickDrops = !settings.flickDrops;
  switches();
});
press("swTouch", () => {
  settings.touch = /** @type {const} */ ({
    swipe: "tap",
    tap: "buttons",
    buttons: "swipe",
  })[settings.touch];
  switches();
});
press("swHelp", () => {
  if (play.phase === "play" || play.phase === "busy") play.pause();
  cardShown = "help";
  card("help");
});

/** @type {Record<string, () => void>} */
const padActions = {
  padLeft: () => play.slide(-1),
  padRight: () => play.slide(1),
  padTurn: () => play.turn(1),
  padBack: () => play.turn(-1),
  padDown: () => play.down(),
  padDrop: () => play.dropNow(),
};
for (const [id, run] of Object.entries(padActions)) {
  const button = el(id);
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    wakeSound();
    run();
    if (id === "padLeft") play.held.left = 0;
    if (id === "padRight") play.held.right = 0;
    if (id === "padDown") play.held.down = true;
  });
  for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
    button.addEventListener(type, () => {
      if (id === "padLeft") play.held.left = -1;
      if (id === "padRight") play.held.right = -1;
      if (id === "padDown") play.held.down = false;
    });
  }
}

addEventListener("keydown", (event) => {
  if (event.target instanceof HTMLButtonElement && event.key === " ") return;
  wakeSound();
  if (cardShown !== "" && event.key === "Enter") {
    el("cardMain").click();
    event.preventDefault();
    return;
  }
  if (cardShown === "paused" && (event.key === "p" || event.key === "Escape")) {
    el("cardMain").click();
    return;
  }
  if (cardShown !== "") return;
  if (play.keyDown(event.key, event.repeat)) {
    event.preventDefault();
    if (play.phase === "paused") {
      cardShown = "paused";
      card("paused");
    }
  }
});
addEventListener("keyup", (event) => play.keyUp(event.key));

const stage = el("stage");
/**
 * Returns where a pointer is, from the canvas's top left, in CSS px.
 *
 * @param {PointerEvent} event
 * @returns {[number, number]}
 */
function where(event) {
  const box = canvas.getBoundingClientRect();
  return [event.clientX - box.left, event.clientY - box.top];
}
stage.addEventListener("pointerdown", (event) => {
  if (event.target !== canvas) return;
  wakeSound();
  canvas.setPointerCapture(event.pointerId);
  play.touchStart(event.pointerId, ...where(event));
});
stage.addEventListener("pointermove", (event) => {
  play.touchMove(event.pointerId, ...where(event));
});
stage.addEventListener("pointerup", (event) => {
  play.touchEnd(event.pointerId, ...where(event));
});
stage.addEventListener("pointercancel", () => {
  play.touch = null;
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && (play.phase === "play" || play.phase === "busy")) {
    play.pause();
    cardShown = "paused";
    card("paused");
  }
});

/**
 * Moves the page on by some time and draws it.
 *
 * @param {number} ms
 */
function advance(ms) {
  let left = ms;
  while (left > 0) {
    const step = Math.min(left, 1000 / 60);
    play.step(step);
    left -= step;
  }
  if (sayUntil && play.clock > sayUntil) {
    el("say").classList.remove("on");
    sayUntil = 0;
  }
  if (play.ended() && cardShown === "") {
    cardShown = "over";
    card("over");
  }
  hud();
  play.view.draw();
}

new ResizeObserver(fit).observe(stage);
switches();
card("start");

if (manual) {
  Object.assign(window, {
    sketch: {
      play,
      settings,
      soundLog,
      advance,
      newGame,
      switches,
      /**
       * Shows a card, for a picture of it.
       *
       * @param {'start' | 'paused' | 'over' | 'help' | ''} which
       */
      card: (which) => {
        cardShown = which;
        card(which);
      },
      /**
       * Sets a game up as a picture says and takes any card away.
       *
       * @param {Parameters<Play['setUp']>[0]} spec
       */
      setUp: (spec) => {
        play.setUp(spec);
        cardShown = "";
        card("");
        fit();
      },
    },
  });
} else {
  let last = performance.now();
  /**
   * Draws a frame and asks for the next.
   *
   * @param {number} at
   */
  const frame = (at) => {
    advance(Math.min(50, at - last));
    last = at;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
