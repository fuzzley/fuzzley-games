/**
 * Draws the design's mocks from the sketch itself: screens, storyboards and
 * the sheet of flocks.
 *
 * Run it as `node mocks/make-mocks.mjs`. Every sky in every picture is a game
 * of `sketch/engine.mjs` drawn by `view.mjs`, so a picture cannot show what
 * the rules do not do.
 */

/** @import { Palette } from "../art/fuzz.mjs" */
/** @import { Event, EventKind, Game, Input } from "../sketch/engine.mjs" */
/** @import { View } from "./view.mjs" */
/** @import { CardWords } from "../words.mjs" */
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PALETTES, svg } from "../art/fuzz.mjs";
import { text, webp } from "../art/picture.mjs";
import { FLOCKS } from "../levels/flocks.mjs";
import { PLAYERS, bot } from "../sketch/bots.mjs";
import {
  fullStatic,
  newGame,
  step,
  stepsOf,
  whereIs,
} from "../sketch/engine.mjs";
import {
  CARDS,
  CONTROLS,
  HELP_SCORE,
  HELP_SECTIONS,
  HELP_TOP,
  KEY_HINTS,
  KIND_WORDS,
  LABELS,
  NAME,
  PROMPTS,
  SETTINGS,
} from "../words.mjs";
import { draw, follow, newView, placed } from "./view.mjs";

const here = dirname(fileURLToPath(import.meta.url));
let ids = 0;

/**
 * Draws a game's sky: its panel, and everything in it, cut off at its edge.
 *
 * @param {Game} game
 * @param {View} view
 * @param {Palette} palette
 * @param {number} x The sky's left edge.
 * @param {number} y The sky's top edge.
 * @param {number} w One width, in pixels.
 * @returns {string}
 */
function sky(game, view, palette, x, y, w) {
  const id = `sky${ids++}`;
  const width = game.rules.fieldW * w;
  const height = game.rules.fieldH * w;
  const frame = { x, y, w, H: game.rules.fieldH };
  const things = draw(game, view, palette)
    .map((drawn) => svg(drawn.shapes, placed(drawn, frame)))
    .join("");
  return (
    `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${w * 0.35}"/></clipPath>` +
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${w * 0.35}" fill="${palette.sky}"/>` +
    `<g clip-path="url(#${id})">${things}</g>` +
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${w * 0.35}" fill="none" stroke="${palette.edge}" stroke-width="1.5"/>`
  );
}

/**
 * Draws a panel: a rounded box a shade off the page.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} width
 * @param {number} height
 * @param {Palette} palette
 * @param {number} [round]
 * @returns {string}
 */
function panel(x, y, width, height, palette, round = 18) {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${round}" fill="${palette.panel}" stroke="${palette.edge}" stroke-width="1.5"/>`;
}

/**
 * Draws a button.
 *
 * @param {number} x
 * @param {number} y
 * @param {number} width
 * @param {number} height
 * @param {string} label
 * @param {Palette} palette
 * @param {{lit?: boolean, dim?: boolean, size?: number, fill?: number}} [how]
 * @returns {string}
 */
function button(
  x,
  y,
  width,
  height,
  label,
  palette,
  { lit = false, dim = false, size = 16, fill = 0 } = {},
) {
  const id = `b${ids++}`;
  const round = Math.min(height / 2, 22);
  let out = `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${round}" fill="${lit ? palette.static : palette.panel}" stroke="${lit ? palette.static : palette.edge}" stroke-width="1.5"/>`;
  if (fill > 0 && !lit) {
    out += `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${round}"/></clipPath>`;
    out += `<rect x="${x}" y="${y + height - 7}" width="${width * fill}" height="7" fill="${palette.static}" clip-path="url(#${id})"/>`;
  }
  const ink = lit ? palette.onStatic : dim ? palette.muted : palette.text;
  out += text(x + width / 2, y + height / 2 + size * 0.35, label, ink, size, {
    weight: 600,
    anchor: "middle",
  });
  return out;
}

/**
 * Draws a number with its label over it.
 *
 * @param {number} x
 * @param {number} y
 * @param {string} label
 * @param {string} value
 * @param {Palette} palette
 * @param {number} [size]
 * @returns {string}
 */
function stat(x, y, label, value, palette, size = 22) {
  return (
    text(x, y, label, palette.muted, 13) +
    text(x, y + size + 3, value, palette.text, size, { weight: 700 })
  );
}

/**
 * Breaks words into lines of a length.
 *
 * @param {string} words
 * @param {number} most The most letters a line holds.
 * @returns {string[]}
 */
function wrap(words, most) {
  /** @type {string[]} */
  const lines = [];
  let line = "";
  for (const word of words.split(" ")) {
    if (line && (line + " " + word).length > most) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * @typedef {object} Screen What a screen shows.
 * @property {Palette} palette
 * @property {Game} game
 * @property {View} view
 * @property {string} [line] The line under the sky.
 * @property {number} [best]
 * @property {"phone" | "small" | "wide"} [layout]
 * @property {boolean} [dim] Whether the sky is dimmed behind a card.
 * @property {"drag" | "buttons"} [touch]
 * @property {(cx: number, cy: number, palette: Palette) => string} [card]
 */

/**
 * Returns how full your static is, from 0 to 1.
 *
 * @param {Game} game
 * @returns {number}
 */
function charge(game) {
  return game.you.static / fullStatic(game.rules);
}

/**
 * Fills your static to a share of full.
 *
 * @param {Game} game
 * @param {number} share From 0 to 1.
 * @returns {void}
 */
function chargeTo(game, share) {
  game.you.static = Math.round(share * fullStatic(game.rules));
}

/**
 * Returns how long a game has been played, in seconds.
 *
 * @param {Game} game
 * @returns {number}
 */
function played(game) {
  return game.steps * game.rules.step;
}

/**
 * Draws a whole screen of the game.
 *
 * @param {Screen} screen
 * @returns {{width: number, height: number, inner: string}}
 */
function screen({
  palette,
  game,
  view,
  line = "",
  best = 18450,
  layout = "phone",
  dim = false,
  touch = "drag",
  card,
}) {
  const ready = charge(game) >= 1 && game.you.drowsy <= 0;
  const score = game.score.toLocaleString("en-US");
  const high = Math.max(best, game.score).toLocaleString("en-US");
  let inner = "";
  let width = 390;
  let height = 844;
  let skyBox = { x: 15, y: 132, w: 40 };
  if (layout === "wide") {
    width = 1280;
    height = 800;
    skyBox = { x: 424, y: 96, w: 48 };
    inner += panel(24, 16, 1232, 60, palette);
    inner += text(48, 54, NAME, palette.text, 22, { weight: 700 });
    inner += button(1064, 26, 84, 40, LABELS.pause, palette, { size: 15 });
    inner += button(1158, 26, 84, 40, LABELS.menu, palette, { size: 15 });
    inner += panel(176, 96, 224, 300, palette);
    inner += stat(200, 132, LABELS.score, score, palette, 30);
    inner += stat(200, 210, LABELS.wave, String(game.wave), palette, 30);
    inner += stat(200, 288, LABELS.best, high, palette, 30);
    wrap(line, 24).forEach((words, index) => {
      inner += text(200, 432 + index * 22, words, palette.text, 16, {
        weight: 600,
      });
    });
    inner += panel(880, 96, 224, 300, palette);
    inner += button(900, 116, 184, 64, LABELS.jolt, palette, {
      lit: ready,
      dim: !ready,
      size: 20,
      fill: charge(game),
    });
    KEY_HINTS.forEach(([key, does], index) => {
      const y = 222 + index * 40;
      inner += `<rect x="900" y="${y - 20}" width="68" height="30" rx="8" fill="${palette.sky}" stroke="${palette.edge}"/>`;
      inner += text(934, y, key, palette.text, 14, {
        weight: 600,
        anchor: "middle",
      });
      inner += text(984, y, does, palette.muted, 15);
    });
  } else {
    const small = layout === "small";
    if (small) {
      width = 360;
      height = 640;
      skyBox = { x: 45, y: 104, w: 30 };
    }
    const barH = small ? 46 : 56;
    inner += panel(12, small ? 8 : 12, width - 24, barH, palette);
    inner += text(
      28,
      (small ? 8 : 12) + barH / 2 + (small ? 6 : 7),
      NAME,
      palette.text,
      small ? 18 : 20,
      { weight: 700 },
    );
    inner += button(
      width - 158,
      (small ? 8 : 12) + (barH - 38) / 2,
      68,
      38,
      LABELS.pause,
      palette,
      { size: 14 },
    );
    inner += button(
      width - 84,
      (small ? 8 : 12) + (barH - 38) / 2,
      64,
      38,
      LABELS.menu,
      palette,
      { size: 14 },
    );
    const statY = small ? 70 : 90;
    inner += stat(24, statY, LABELS.score, score, palette, small ? 18 : 22);
    inner += stat(
      width / 2 - 30,
      statY,
      LABELS.wave,
      String(game.wave),
      palette,
      small ? 18 : 22,
    );
    inner += stat(
      width - 110,
      statY,
      LABELS.best,
      high,
      palette,
      small ? 18 : 22,
    );
    const skyBottom = skyBox.y + game.rules.fieldH * skyBox.w;
    inner += text(
      width / 2,
      skyBottom + (small ? 17 : 20),
      line,
      ready ? palette.static : palette.muted,
      small ? 13 : 14,
      { weight: 600, anchor: "middle" },
    );
    const stripY = skyBottom + (small ? 26 : 32);
    const stripH = height - stripY - (small ? 8 : 12);
    const joltW = small ? 110 : 128;
    if (touch === "buttons") {
      const each = (width - 24 - joltW - 20) / 2;
      inner += button(12, stripY, each, stripH, "‹", palette, { size: 34 });
      inner += button(12 + each + 10, stripY, each, stripH, "›", palette, {
        size: 34,
      });
    } else {
      inner += `<rect x="12" y="${stripY}" width="${width - 34 - joltW}" height="${stripH}" rx="18" fill="${palette.panel}" stroke="${palette.edge}" stroke-width="1.5" stroke-dasharray="5 6"/>`;
      inner += text(
        12 + (width - 34 - joltW) / 2,
        stripY + stripH / 2 + 5,
        `‹   ${LABELS.strip}   ›`,
        palette.muted,
        14,
        { anchor: "middle" },
      );
    }
    inner += button(
      width - 12 - joltW,
      stripY,
      joltW,
      stripH,
      LABELS.jolt,
      palette,
      { lit: ready, dim: !ready, size: 20, fill: charge(game) },
    );
  }
  inner += sky(game, view, palette, skyBox.x, skyBox.y, skyBox.w);
  const skyW = game.rules.fieldW * skyBox.w;
  const skyH = game.rules.fieldH * skyBox.w;
  if (dim || card) {
    inner += `<rect x="${skyBox.x}" y="${skyBox.y}" width="${skyW}" height="${skyH}" rx="${skyBox.w * 0.35}" fill="${palette.page}" opacity="0.62"/>`;
  }
  if (card) inner += card(skyBox.x + skyW / 2, skyBox.y + skyH / 2, palette);
  return { width, height, inner };
}

/**
 * Returns a card to lay over the sky.
 *
 * @param {CardWords} words
 * @returns {(cx: number, cy: number, palette: Palette) => string}
 */
function cardOf({ title, lines, buttons }) {
  return (cx, cy, palette) => {
    const width = 300;
    const height = 76 + lines.length * 24 + buttons.length * 58;
    const x = cx - width / 2;
    const y = cy - height / 2;
    let out = panel(x, y, width, height, palette, 22);
    out += text(cx, y + 46, title, palette.text, 24, {
      weight: 700,
      anchor: "middle",
    });
    lines.forEach((words, index) => {
      out += text(cx, y + 80 + index * 24, words, palette.muted, 15, {
        anchor: "middle",
      });
    });
    buttons.forEach((label, index) => {
      out += button(
        x + 30,
        y + 72 + lines.length * 24 + index * 58,
        width - 60,
        46,
        label,
        palette,
        { lit: index === 0, size: 17 },
      );
    });
    return out;
  };
}

/**
 * Sets up a game at a moment, with its flock already in place.
 *
 * @param {number} wave
 * @param {object} [how]
 * @param {number} [how.y] The height of the flock's bottom row.
 * @param {number} [how.t] How long the flock has been swinging, in seconds.
 * @param {(sleeper: {c: number, r: number, kind: string}) => boolean} [how.keep]
 * @param {number} [how.score]
 * @returns {Game}
 */
function stage(wave, { y = 7, t = 0, keep, score = 0 } = {}) {
  const game = newGame(7, { firstWave: wave });
  game.started = true;
  game.score = score;
  const flock = game.flock;
  if (flock) {
    flock.coming = false;
    flock.y = y;
    flock.t = stepsOf(game.rules, t);
    flock.tumbleIn = Infinity;
    for (const sleeper of flock.sleepers) sleeper.yawnIn = Infinity;
    if (keep) flock.sleepers = flock.sleepers.filter(keep);
  }
  return game;
}

/**
 * Plays a game on for a time with one input held.
 *
 * @param {Game} game
 * @param {View} view
 * @param {number} seconds
 * @param {Partial<Input>} [input]
 * @param {(game: Game) => boolean} [until] Stops early once this holds.
 * @returns {boolean} Whether `until` came to hold.
 */
function run(game, view, seconds, input = {}, until) {
  const steps = stepsOf(game.rules, seconds);
  let pressed = input.jolt ?? false;
  for (let index = 0; index < steps; index++) {
    step(game, { move: 0, spark: false, ...input, jolt: pressed });
    pressed = false;
    follow(view, game);
    if (until?.(game)) return true;
  }
  return false;
}

/**
 * Returns where to stand so that a spark sent now meets a sleepyhead.
 *
 * @param {Game} game
 * @param {{c: number, r: number}} sleeper
 * @returns {number}
 */
function under(game, sleeper) {
  const flock = game.flock;
  if (!flock) return 0;
  const now = whereIs(game, sleeper);
  const kept = flock.t;
  flock.t += (now.y - 1) / game.rules.sparkSpeed / game.rules.step;
  const x = whereIs(game, sleeper).x;
  flock.t = kept;
  return x;
}

/**
 * Returns what happened in a game's last step.
 *
 * @param {Game} game
 * @returns {Event[]}
 */
function eventsNow(game) {
  return game.events.filter((event) => event.step === game.steps);
}

/**
 * Returns whether a kind of thing happened in a game's last step.
 *
 * @param {EventKind} kind
 * @returns {(game: Game) => boolean}
 */
function happened(kind) {
  return (game) => eventsNow(game).some((event) => event.kind === kind);
}

/**
 * @typedef {object} Shot One picture of a storyboard.
 * @property {string} at The time it shows.
 * @property {string} words What it shows.
 * @property {string} picture
 */

/**
 * Draws a storyboard: a moment in a few pictures, each with its time.
 *
 * @param {string} name The file's name.
 * @param {string} title
 * @param {(shoot: (game: Game, view: View, at: string, words: string) => void) => void} play
 * @returns {Promise<void>}
 */
async function storyboard(name, title, play) {
  const palette = PALETTES.midnight;
  const w = 24;
  /** @type {Shot[]} */
  const shots = [];
  play((game, view, at, words) => {
    shots.push({ at, words, picture: sky(game, view, palette, 0, 0, w) });
  });
  const skyW = 9 * w;
  const skyH = 14 * w;
  const gap = 20;
  const width = 32 * 2 + shots.length * skyW + (shots.length - 1) * gap;
  let inner = text(32, 44, title, palette.text, 24, { weight: 700 });
  shots.forEach((shot, index) => {
    const x = 32 + index * (skyW + gap);
    inner += `<g transform="translate(${x} 70)">${shot.picture}</g>`;
    inner += text(x, 70 + skyH + 26, shot.at, palette.static, 14, {
      weight: 700,
    });
    wrap(shot.words, 32).forEach((line, row) => {
      inner += text(x, 70 + skyH + 48 + row * 19, line, palette.text, 14);
    });
  });
  await webp(
    join(here, "storyboards", `${name}.webp`),
    width,
    70 + skyH + 118,
    inner,
    palette.page,
    1.5,
  );
}

/**
 * Finds a moment in a bot's game that a test picks.
 *
 * @param {number} wave
 * @param {(game: Game, view: View) => boolean} test
 * @param {number} [share] How full your static is as the wave begins, as a game that came from wave 1 would have some.
 * @returns {{game: Game, view: View}}
 */
function moment(wave, test, share = 0) {
  for (let seed = 1; seed < 200; seed++) {
    const game = newGame(seed, { firstWave: wave });
    chargeTo(game, share);
    const view = newView();
    const act = bot(/** @type {typeof PLAYERS[number]} */ (PLAYERS[1]), seed);
    while (!game.over && game.wave === wave && played(game) < 40) {
      step(game, act(game));
      follow(view, game);
      if (test(game, view)) return { game, view };
    }
  }
  throw new Error(`no such moment in wave ${wave}`);
}

// --- Screens -----------------------------------------------------------

const busy = moment(
  9,
  (game, view) =>
    game.yawns.length >= 1 &&
    (game.tumblers.length >= 1 || game.rug.length >= 1) &&
    game.sparks.length === 1 &&
    charge(game) > 0.55 &&
    charge(game) < 0.95 &&
    game.you.drowsy <= 0 &&
    (game.flock?.sleepers.length ?? 0) > 11 &&
    view.effects.some(
      (effect) => effect.type === "float" && effect.t > 0.25 && effect.t < 0.7,
    ),
  0.45,
);
busy.game.score += 11200;
const busyLine = `Wave ${busy.game.wave}: ${busy.game.flock?.name}`;

/**
 * Writes a screen as a file.
 *
 * @param {string} name
 * @param {Screen} what
 * @returns {Promise<void>}
 */
async function write(name, what) {
  const drawn = screen(what);
  await webp(
    join(here, "screens", `${name}.webp`),
    drawn.width,
    drawn.height,
    drawn.inner,
    what.palette.page,
  );
}

await write("phone", { palette: PALETTES.midnight, ...busy, line: busyLine });
await write("phone-light", { palette: PALETTES.felt, ...busy, line: busyLine });
await write("small-phone", {
  palette: PALETTES.midnight,
  ...busy,
  line: busyLine,
  layout: "small",
});
await write("wide", {
  palette: PALETTES.midnight,
  ...busy,
  line: busyLine,
  layout: "wide",
});
await write("wide-light", {
  palette: PALETTES.felt,
  ...busy,
  line: busyLine,
  layout: "wide",
});
await write("touch-buttons", {
  palette: PALETTES.midnight,
  ...busy,
  line: busyLine,
  touch: "buttons",
});
await write("paused", {
  palette: PALETTES.midnight,
  ...busy,
  line: busyLine,
  card: cardOf(CARDS.paused),
});

{
  const game = stage(1, { y: 9 });
  await write("start", {
    palette: PALETTES.midnight,
    game,
    view: newView(),
    best: 0,
    card: cardOf(CARDS.start),
  });
}

{
  const ready = moment(
    6,
    (game) =>
      charge(game) >= 1 &&
      game.you.drowsy <= 0 &&
      game.sparks.length === 1 &&
      (game.flock?.sleepers.length ?? 0) > 9,
    0.93,
  );
  ready.game.score += 6400;
  await write("jolt-ready", {
    palette: PALETTES.midnight,
    ...ready,
    line: PROMPTS.ready,
  });
}

for (const [name, words, score, best] of /** @type {const} */ ([
  ["game-over", CARDS.over, 16200, 18450],
  ["new-best", CARDS.best, 21350, 18450],
])) {
  const game = stage(12, {
    y: 1.9,
    t: 1.2,
    score,
    keep: (sleeper) => sleeper.r > 1 || sleeper.c < 2,
  });
  const view = newView();
  run(game, view, 20, {}, (now) => now.over);
  await write(name, {
    palette: PALETTES.midnight,
    game,
    view,
    best,
    line: "",
    card: cardOf(words),
  });
}

{
  // How to play, as one long card over the page.
  const palette = PALETTES.midnight;
  const width = 390;
  let y = 96;
  let inner = panel(12, 12, width - 24, 56, palette);
  inner += text(28, 47, LABELS.help, palette.text, 20, { weight: 700 });
  inner += button(width - 96, 21, 72, 38, LABELS.close, palette, { size: 14 });
  /** @param {string} words */
  const paragraph = (words) => {
    for (const line of wrap(words, 44)) {
      inner += text(24, y, line, palette.text, 15);
      y += 22;
    }
    y += 10;
  };
  paragraph(HELP_TOP);
  const rows = [["", LABELS.keys, LABELS.touch], ...CONTROLS];
  rows.forEach((row, index) => {
    if (index > 0)
      inner += `<rect x="24" y="${y - 18}" width="${width - 48}" height="1" fill="${palette.edge}"/>`;
    row.forEach((cell, column) => {
      inner += text(
        24 + ([0, 78, 216].at(column) ?? 0),
        y,
        /** @type {string} */ (cell),
        index === 0 ? palette.muted : palette.text,
        14,
        { weight: column === 0 ? 600 : 400 },
      );
    });
    y += 30;
  });
  y += 8;
  inner += text(24, y, LABELS.kinds, palette.text, 16, { weight: 700 });
  y += 30;
  const inks = { eye: palette.eye, glint: palette.glint };
  const { fuzzball, LOOKS } = await import("../art/fuzz.mjs");
  for (const { kind, name, does } of KIND_WORDS) {
    inner += svg(
      fuzzball({
        look: LOOKS[kind],
        color: palette.fur[kind],
        inks,
        mood: "asleep",
      }),
      { x: 44, y: y + 4, size: 38 },
    );
    inner += text(76, y, name, palette.text, 15, { weight: 600 });
    wrap(does, 40).forEach((line, row) => {
      inner += text(76, y + 20 + row * 19, line, palette.muted, 14);
    });
    y += 30 + wrap(does, 40).length * 19;
  }
  y += 6;
  for (const { lead, words: body } of [...HELP_SECTIONS, HELP_SCORE]) {
    const lines = wrap(`${lead} ${body}`, 44);
    lines.forEach((line, row) => {
      const words =
        row === 0
          ? `<tspan font-weight="700">${lead}</tspan>${line.slice(lead.length)}`
          : line;
      inner += text(24, y, words, palette.text, 15);
      y += 22;
    });
    y += 10;
  }
  for (const [wakes, scores] of HELP_SCORE.rows) {
    inner += `<rect x="24" y="${y - 18}" width="${width - 48}" height="1" fill="${palette.edge}"/>`;
    inner += text(24, y, wakes, palette.text, 14, { weight: 600 });
    inner += text(170, y, scores, palette.text, 14);
    y += 30;
  }
  await webp(
    join(here, "screens", "how-to-play.webp"),
    width,
    y + 16,
    inner,
    palette.page,
  );
}

{
  // Settings, as the panel the Menu button opens.
  const palette = PALETTES.midnight;
  const width = 390;
  let inner = panel(12, 12, width - 24, 56, palette);
  inner += text(28, 47, LABELS.settings, palette.text, 20, { weight: 700 });
  inner += button(width - 96, 21, 72, 38, LABELS.close, palette, { size: 14 });
  let y = 104;
  for (const { name, options, under } of SETTINGS) {
    inner += text(24, y, name, palette.text, 16, { weight: 600 });
    inner += button(
      width - 124,
      y - 24,
      100,
      36,
      /** @type {string} */ (options[0]),
      palette,
      { size: 14 },
    );
    wrap(under, 34).forEach((line, row) => {
      inner += text(24, y + 21 + row * 18, line, palette.muted, 13);
    });
    y += 46 + wrap(under, 34).length * 18;
  }
  await webp(
    join(here, "screens", "settings.webp"),
    width,
    y,
    inner,
    palette.page,
  );
}

// --- Storyboards -------------------------------------------------------

await storyboard("a-spark", "A spark wakes a sleepyhead", (shoot) => {
  const game = stage(1, { y: 7, t: 0.95 });
  const view = newView();
  const target = { c: 2, r: 0 };
  game.you.x = under(game, target);
  shoot(game, view, "0 ms", "You slide under a sleepyhead.");
  run(game, view, 0.3, { spark: true });
  shoot(
    game,
    view,
    "300 ms",
    "You send up a spark. Only 1 is in the air at a time.",
  );
  run(game, view, 2, { spark: false }, happened("wake"));
  run(game, view, 0.1);
  shoot(
    game,
    view,
    `${Math.round(played(game) * 1000)} ms`,
    "It wakes: fur on end, eyes wide.",
  );
  run(game, view, 0.45);
  shoot(
    game,
    view,
    `${Math.round(played(game) * 1000)} ms`,
    "It floats off with a smile, and leaves a little fluff.",
  );
});

await storyboard(
  "static-and-a-jolt",
  "Sliding builds static, and a jolt spends it",
  (shoot) => {
    const game = stage(1, { y: 6, t: 0.95 });
    const view = newView();
    game.you.x = 2;
    chargeTo(game, 0.4);
    run(game, view, 0.3, { move: 1 });
    shoot(
      game,
      view,
      "5 s of sliding",
      "Your fur stands up as static builds. It builds only while you slide.",
    );
    chargeTo(game, 0.999);
    game.you.x = under(game, { c: 1, r: 0 }) - 0.3;
    run(game, view, 0.05, { move: 1 });
    shoot(
      game,
      view,
      "12 s of sliding",
      "Static is full, and Jolt is ready. It stays ready until you use it.",
    );
    run(game, view, 0.07, { jolt: true });
    shoot(
      game,
      view,
      "Jolt",
      "Static leaps to the first sleepyhead above you, and runs along the rug.",
    );
    run(game, view, 0.22);
    shoot(
      game,
      view,
      "+290 ms",
      "It runs on through every one of that kind touching it, 70 ms a step.",
    );
    run(game, view, 0.6);
    shoot(
      game,
      view,
      "+890 ms",
      "All 7 float off, each for double. The other pillow sleeps on.",
    );
  },
);

await storyboard("a-yawn", "A yawn makes you drowsy", (shoot) => {
  const game = stage(2, { y: 6.5, t: 0.95 });
  const view = newView();
  const yawner = game.flock?.sleepers.find(
    (sleeper) => sleeper.kind === "y" && sleeper.c === 2,
  );
  if (!yawner) throw new Error("no yawner");
  yawner.yawnIn = stepsOf(game.rules, 0.4);
  game.you.x = whereIs(game, yawner).x + 0.3;
  chargeTo(game, 0.6);
  run(game, view, 0.2);
  shoot(
    game,
    view,
    "0 ms",
    "A yawner squeezes its eyes shut and swells for 450 ms.",
  );
  run(game, view, 1.2);
  shoot(
    game,
    view,
    "1.2 s",
    "The yawn drifts down, swaying. A spark would pop it.",
  );
  run(game, view, 6, {}, happened("drowsy"));
  run(game, view, 0.15);
  shoot(
    game,
    view,
    `${(played(game) - 0.2).toFixed(1)} s`,
    "It reaches you. For 1.2 s you slide at half speed and send no sparks, and your static is gone.",
  );
  run(game, view, 1.2);
  shoot(
    game,
    view,
    `${(played(game) - 0.2).toFixed(1)} s`,
    "Then you are wide awake for 1.5 s, and nothing can make you drowsy.",
  );
});

await storyboard(
  "a-tumbler",
  "A tumbler rolls out, and lands in your way",
  (shoot) => {
    const game = stage(4, { y: 6, t: 0.4 });
    const view = newView();
    const flock = game.flock;
    if (!flock) throw new Error("no flock");
    flock.tumbleIn = 1;
    game.you.x = 5.6;
    run(game, view, 0.45);
    shoot(
      game,
      view,
      "0 ms",
      "A tumbler rocks for 800 ms. That is your warning.",
    );
    run(game, view, 3, {}, happened("roll"));
    run(game, view, 1.1, { move: -1 });
    shoot(
      game,
      view,
      "1.9 s",
      "It rolls out and falls toward where you were when it let go. A spark wakes it in the air, for 100.",
    );
    run(game, view, 4, { move: -1 }, happened("land"));
    run(game, view, 0.3);
    shoot(
      game,
      view,
      `${(played(game) - 0.45).toFixed(1)} s`,
      "It lands on your rug and sleeps there. You can't slide past it.",
    );
    run(game, view, 0.5, { move: 1 }, (now) => now.you.pushing !== 0);
    run(game, view, 0.5, { move: 1 });
    shoot(game, view, "pushing", "Push against it for 800 ms.");
    run(game, view, 1, { move: 1 }, happened("wake"));
    run(game, view, 0.3);
    shoot(
      game,
      view,
      "+800 ms",
      "It wakes and floats off, for 10. A jolt wakes everyone on the rug at once.",
    );
  },
);

await storyboard("a-deep-sleeper", "A deep sleeper takes 2 sparks", (shoot) => {
  const game = stage(3, {
    y: 5,
    t: 0.9,
    keep: (sleeper) => !(sleeper.c === 1 && sleeper.r < 2),
  });
  const view = newView();
  const deep = { c: 1, r: 2 };
  game.you.x = under(game, deep);
  shoot(game, view, "0 ms", "A deep sleeper, yellow with a top-knot.");
  run(game, view, 2, { spark: true }, happened("stir"));
  run(game, view, 0.12);
  shoot(
    game,
    view,
    `${Math.round(played(game) * 1000)} ms`,
    "The first spark makes it stir: 1 eye opens and its fur lifts.",
  );
  game.you.x = under(game, deep);
  run(game, view, 2, { spark: true }, happened("wake"));
  run(game, view, 0.12);
  shoot(
    game,
    view,
    `${Math.round(played(game) * 1000)} ms`,
    "The second wakes it. It scores double.",
  );
});

await storyboard("the-last-3", "The last 3 of a flock roll out", (shoot) => {
  const game = stage(1, {
    y: 6.5,
    t: 0.3,
    keep: (sleeper) =>
      (sleeper.c === 1 && sleeper.r === 1) ||
      (sleeper.c === 4 && sleeper.r === 2) ||
      (sleeper.c === 5 && sleeper.r === 0),
  });
  const view = newView();
  game.you.x = 4.5;
  run(game, view, 0.6);
  shoot(
    game,
    view,
    "0 ms",
    "When 3 are left, they rock and roll out one after another, whatever their kind.",
  );
  run(game, view, 1.5, { spark: true });
  shoot(game, view, "1.5 s", "So you never hunt for a last sleepyhead.");
  const woke = run(game, view, 3, { spark: true }, (now) =>
    eventsNow(now).some(
      (event) => event.kind === "wake" && event.count === 100,
    ),
  );
  run(game, view, 0.15);
  shoot(
    game,
    view,
    `${played(game).toFixed(1)} s`,
    woke ? "Wake one in the air for 100." : "They come down toward you.",
  );
  run(game, view, 6, { spark: true }, happened("cleared"));
  run(game, view, 0.25);
  shoot(
    game,
    view,
    `${played(game).toFixed(1)} s`,
    game.you.drowsy > 0
      ? "One landed beside you, so you are drowsy. Anyone left on the rug wakes with the flock."
      : "When the flock is all awake, anyone left on the rug wakes too, and the next wave comes.",
  );
});

await storyboard("the-flock-lands", "The flock lands", (shoot) => {
  const game = stage(5, { y: 3.4, t: 1 });
  const view = newView();
  game.you.x = 3;
  shoot(
    game,
    view,
    "0 s",
    "The lower the flock, the sooner your spark gets there, so you can catch up.",
  );
  run(game, view, 30, {}, (now) => (now.flock?.y ?? 9) < 2.2);
  shoot(
    game,
    view,
    `${Math.round(played(game))} s`,
    "Nothing flashes and no alarm sounds. The flock is simply near.",
  );
  run(game, view, 30, {}, (now) => now.over);
  shoot(
    game,
    view,
    `${Math.round(played(game))} s`,
    "A sleepyhead in the flock reaches the rug. The game is over, and you nod off too.",
  );
});

await storyboard("three-ways-to-sway", "Three ways a flock sways", (shoot) => {
  /** @type {[number, string][]} */
  const ways = [
    [1, "Together: every row sways as one."],
    [4, "Ripple: each row is an eighth of a sway behind the row under it."],
    [
      7,
      "Counter: every other row sways the other way, so rows slide past each other.",
    ],
  ];
  for (const [wave, words] of ways) {
    const plan = /** @type {typeof FLOCKS[number]} */ (FLOCKS[wave - 1]);
    const game = stage(wave, { y: 7, t: plan.period / 4 });
    shoot(game, newView(), `Wave ${wave}: ${plan.name}`, words);
  }
});

// --- The sheet of flocks -----------------------------------------------

{
  const palette = PALETTES.midnight;
  const w = 15;
  const cellW = 9 * w + 26;
  const cellH = 6.2 * w + 46;
  let inner = text(32, 44, "The 20 flocks", palette.text, 24, { weight: 700 });
  FLOCKS.forEach((plan, index) => {
    const game = stage(index + 1, { y: 0.9, t: 0 });
    game.you.x = -5;
    game.rules.fieldH = 6.2;
    const x = 32 + (index % 5) * cellW;
    const y = 70 + Math.floor(index / 5) * cellH;
    const id = `f${ids++}`;
    const things = draw(game, newView(true), palette)
      .slice(2)
      .map((drawn) => svg(drawn.shapes, placed(drawn, { x, y, w, H: 6.2 })))
      .join("");
    inner += `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${9 * w}" height="${6.2 * w}" rx="6"/></clipPath>`;
    inner += `<rect x="${x}" y="${y}" width="${9 * w}" height="${6.2 * w}" rx="6" fill="${palette.sky}"/><g clip-path="url(#${id})">${things}</g>`;
    inner += text(
      x,
      y + 6.2 * w + 18,
      `${index + 1}. ${plan.name}`,
      palette.text,
      12,
      { weight: 600 },
    );
    inner += text(x, y + 6.2 * w + 34, plan.sway, palette.muted, 11);
  });
  await webp(
    join(here, "..", "levels", "flocks.webp"),
    64 + 5 * cellW - 26,
    70 + 4 * cellH,
    inner,
    palette.page,
  );
}

console.log("wrote the screens, the storyboards and the sheet of flocks");
