/**
 * The sketch's page: draws the game's room, turns taps and keys into its
 * acts, plays the sounds it cues and keeps the game on this device.
 */

/**
 * @import { Cue, Game } from "./game.mjs"
 * @import { Hit } from "./screen.mjs"
 */

import { group, svg } from "../../art/kit.mjs";
import { stageSvg } from "../../art/look.mjs";
import { PALETTES } from "../../art/palette.mjs";
import { SOUND_NAMES, render } from "../../sound/sounds.mjs";
import { act, busy, cancel, newGame, release, roomOf } from "./game.mjs";
import { drawScreen } from "./screen.mjs";
import { TRIMS, TRIM_NAMES } from "./trim.mjs";

const KEY = "house-of-loom-sketch";

/**
 * Finds an element the page is built with.
 *
 * @param {string} id
 * @returns {HTMLElement}
 */
function part(id) {
  const found = document.getElementById(id);
  if (!found) throw new Error(`The page has no #${id}`);
  return found;
}

const picture = part("picture");
const taps = part("taps");
const help = /** @type {HTMLDialogElement} */ (part("help"));
const fresh = /** @type {HTMLDialogElement} */ (part("fresh"));

/**
 * Reads the game an earlier visit left on this device.
 *
 * @returns {Partial<Game>}
 */
function saved() {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

/** @type {Game} */
const game = newGame({
  palette: matchMedia("(prefers-color-scheme: light)").matches
    ? "felt"
    : "midnight",
  lessMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
  ...saved(),
});
// The house is the game's home, so a visit begins there.
act(game, "house", 0);

/**
 * Keeps what should outlast the page on this device: no visit in play, but
 * the look and the house the player left at home for it.
 *
 * @returns {void}
 */
function save() {
  const { palette, stars, looks, sound, lessMotion, rolls } = game;
  const { guestStars, trim } = game;
  const { look, house } = game.home ?? game;
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        palette,
        look,
        stars,
        looks,
        sound,
        lessMotion,
        rolls,
        house,
        guestStars,
        trim,
      }),
    );
  } catch {
    // A full or private store only means the game starts afresh next time.
  }
}

/** @type {AudioContext | undefined} */
let audio;
/** @type {Map<string, AudioBuffer>} */
const sounds = new Map();
/** @type {Map<string, {source: AudioBufferSourceNode, level: GainNode}>} */
const sounding = new Map();

/**
 * Returns a sound ready to play, rendering it the first time it is asked for.
 *
 * @param {AudioContext} context
 * @param {string} name
 * @returns {AudioBuffer}
 */
function soundOf(context, name) {
  let buffer = sounds.get(name);
  if (!buffer) {
    const samples = render(name, context.sampleRate);
    buffer = context.createBuffer(1, samples.length, context.sampleRate);
    buffer.copyToChannel(new Float32Array(samples), 0);
    sounds.set(name, buffer);
  }
  return buffer;
}

/**
 * Starts the sound on the first tap, as browsers ask, and renders the sounds
 * a few at a time so none is late.
 *
 * @returns {AudioContext}
 */
function wake() {
  if (!audio) {
    audio = new AudioContext();
    const context = audio;
    const waiting = [...SOUND_NAMES];
    const more = () => {
      const name = waiting.shift();
      if (!name) return;
      soundOf(context, name);
      setTimeout(more, 30);
    };
    setTimeout(more, 200);
  }
  if (audio.state === "suspended") void audio.resume();
  return audio;
}

/**
 * Plays the sounds an act cued, each at its moment.
 *
 * @param {Cue[]} cues
 * @param {number} now The time on the game's clock the act was played at.
 * @returns {void}
 */
function play(cues, now) {
  if (!game.sound) return;
  const context = wake();
  for (const cue of cues) {
    const when = context.currentTime + Math.max(0, cue.at - now) / 1000;
    if ("stop" in cue) {
      const held = sounding.get(cue.stop);
      if (held) {
        held.level.gain.setTargetAtTime(0, when, 0.02);
        held.source.stop(when + 0.12);
        sounding.delete(cue.stop);
      }
      continue;
    }
    const source = context.createBufferSource();
    const level = context.createGain();
    source.buffer = soundOf(context, cue.name);
    source.connect(level).connect(context.destination);
    source.start(when);
    sounding.set(cue.name, { source, level });
  }
}

/**
 * Saves or shares the look, or the room being decorated, as a picture 600
 * pixels square.
 *
 * @param {boolean} share Whether to offer it to another app.
 * @returns {Promise<void>}
 */
async function takePicture(share) {
  const drawing = svg(
    600,
    600,
    group(
      "translate(300 300) scale(1.5)",
      stageSvg(
        game.look,
        PALETTES[game.palette],
        { face: "happy" },
        {
          corner: 0,
          house: game.house,
          ...(game.den ? { room: game.house[game.den], small: true } : {}),
        },
      ),
    ),
  );
  const image = new Image();
  image.src = URL.createObjectURL(
    new Blob([drawing], { type: "image/svg+xml" }),
  );
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 600;
  canvas.getContext("2d")?.drawImage(image, 0, 0, 600, 600);
  URL.revokeObjectURL(image.src);
  /** @type {Blob | null} */
  const blob = await new Promise((done) => canvas.toBlob(done, "image/png"));
  if (!blob) return;
  const file = new File([blob], "house-of-loom.png", { type: "image/png" });
  if (share && navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] }).catch(() => undefined);
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/** @type {Hit[]} */
let hits = [];
let laid = "";
let dirty = true;
let drawnAt = 0;

/**
 * Plays an act on the game and everything that follows from it.
 *
 * @param {string} name
 * @returns {void}
 */
function tap(name) {
  const now = performance.now();
  if (name === "help" || name === "settings") {
    help.showModal();
    return;
  }
  if (name === "card:save" || name === "card:share") {
    void takePicture(name === "card:share");
  }
  play(act(game, name, now), now);
  dirty = true;
  save();
}

/**
 * Lays an unseen button over every place a tap can land, so the picture can
 * be played by touch, by mouse, by keyboard and by a screen reader alike.
 *
 * @param {number} width The screen's width in its own units.
 * @param {number} height
 * @returns {void}
 */
function layTaps(width, height) {
  const key = hits
    .map(
      (hit) =>
        `${hit.act}@${hit.x},${hit.y},${hit.w},${hit.h}:${hit.name}:${hit.on}`,
    )
    .join("|");
  if (key === laid) return;
  laid = key;
  const focused = document.activeElement?.getAttribute("data-act");
  taps.replaceChildren(
    ...hits.toReversed().map((hit) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.act = hit.act;
      button.setAttribute("aria-label", hit.name);
      if (hit.on !== undefined) {
        button.setAttribute("aria-pressed", String(hit.on));
      }
      button.style.left = `${(hit.x / width) * 100}%`;
      button.style.top = `${(hit.y / height) * 100}%`;
      button.style.width = `${(hit.w / width) * 100}%`;
      button.style.height = `${(hit.h / height) * 100}%`;
      return button;
    }),
  );
  if (focused) {
    /** @type {HTMLElement | null} */ (
      taps.querySelector(`[data-act="${CSS.escape(focused)}"]`)
    )?.focus();
  }
}

/**
 * Draws the room as it is now.
 *
 * @param {number} now
 * @returns {void}
 */
function draw(now) {
  game.shape =
    innerWidth > innerHeight * 1.25 && innerWidth >= 900 ? "wide" : "phone";
  const screen = drawScreen(roomOf(game, now));
  hits = screen.hits;
  picture.replaceChildren(
    new DOMParser().parseFromString(screen.svg, "image/svg+xml")
      .documentElement,
  );
  const stage = part("stage");
  stage.style.aspectRatio = `${screen.width} / ${screen.height}`;
  document.body.style.background = PALETTES[game.palette].page;
  layTaps(screen.width, screen.height);
  drawnAt = now;
}

/**
 * Draws a frame when something moves: every frame through a moment, and a
 * few times a second while the fuzzball only breathes.
 *
 * @param {number} now
 * @returns {void}
 */
function frame(now) {
  const moving = busy(game, now) || game.held !== undefined;
  const resting = !game.lessMotion && !document.hidden && now - drawnAt > 66;
  if (dirty || moving || resting) {
    dirty = false;
    draw(now);
  }
  requestAnimationFrame(frame);
}

taps.addEventListener("pointerdown", (event) => {
  const name = /** @type {HTMLElement} */ (event.target).dataset?.act;
  if (name === "doll") tap(name);
});
addEventListener("pointerup", () => {
  if (game.held === undefined) return;
  const now = performance.now();
  play(release(game, now), now);
  dirty = true;
  save();
});
addEventListener("pointercancel", () => {
  const now = performance.now();
  play(cancel(game, now), now);
  dirty = true;
});
taps.addEventListener("click", (event) => {
  const name = /** @type {HTMLElement} */ (event.target).dataset?.act;
  if (!name) return;
  // A finger's press on the fuzzball was played as it went down. A click
  // with no pointer behind it is a key, which steps the static instead.
  if (name !== "doll") tap(name);
  else if (event.detail === 0) tap("step");
});
addEventListener("resize", () => {
  dirty = true;
});

part("palette").addEventListener("click", () => {
  game.palette = game.palette === "midnight" ? "felt" : "midnight";
  dirty = true;
  save();
});
part("motion").addEventListener("click", () => {
  game.lessMotion = !game.lessMotion;
  part("motion").textContent = game.lessMotion
    ? "Less motion: on"
    : "Less motion: off";
  dirty = true;
  save();
});
part("motion").textContent = game.lessMotion
  ? "Less motion: on"
  : "Less motion: off";
part("trim").addEventListener("click", () => {
  game.trim = TRIMS[(TRIMS.indexOf(game.trim) + 1) % TRIMS.length];
  part("trim").textContent = `Decoration: ${TRIM_NAMES[game.trim]}`;
  dirty = true;
  save();
});
part("trim").textContent = `Decoration: ${TRIM_NAMES[game.trim]}`;
part("fresh-open").addEventListener("click", () => {
  fresh.showModal();
});
part("forget").addEventListener("click", () => {
  localStorage.removeItem(KEY);
  location.reload();
});

requestAnimationFrame(frame);
