/**
 * Turns a game of the sketch into what is drawn: every fuzzball, spark, yawn
 * and effect as flat shapes with a place, for a picture or for a canvas.
 *
 * Places are in the sketch's own measure: widths across from the left, and
 * widths up from the foot of the rug.
 */

/** @import { Game } from "../sketch/engine.mjs" */
/** @import { Mood, Palette, Shape } from "../art/fuzz.mjs" */
import { LOOKS, bolt, fuzzball, spark, tuft, yawn } from "../art/fuzz.mjs";
import { whereIs } from "../sketch/engine.mjs";

/**
 * @typedef {object} Drawn Shapes with where they go.
 * @property {Shape[]} shapes
 * @property {number} x
 * @property {number} y
 * @property {number} [size] In widths, 1 when left out.
 * @property {number} [turn]
 * @property {number} [sx]
 * @property {number} [sy]
 * @property {number} [alpha]
 */

/**
 * @typedef {object} Effect Something drawn for a moment after it happened.
 * @property {"float" | "tuft" | "ring" | "bolt" | "pop" | "puff"} type
 * @property {number} x
 * @property {number} y
 * @property {number} t The time since it began, which is under 0 while it waits.
 * @property {keyof typeof LOOKS} [kind] The kind of fuzzball it is, where it is one.
 * @property {number} [dx]
 * @property {number} [dy]
 * @property {number} [x1]
 * @property {number} [y1]
 * @property {number} [pick]
 */

/**
 * @typedef {object} View What the drawing remembers from one step to the next.
 * @property {number} t
 * @property {Effect[]} effects
 * @property {number} shake How far the screen is shaken, in widths.
 * @property {boolean} lessMotion
 */

/**
 * Starts a view with nothing in it.
 *
 * @param {boolean} [lessMotion]
 * @returns {View}
 */
export function newView(lessMotion = false) {
  return { t: 0, effects: [], shake: 0, lessMotion };
}

/** The specks in the sky, as places across and up, each a share of the sky. */
const SPECKS = [
  [0.08, 0.93],
  [0.22, 0.82],
  [0.41, 0.95],
  [0.63, 0.88],
  [0.86, 0.94],
  [0.94, 0.74],
  [0.05, 0.62],
  [0.31, 0.58],
  [0.55, 0.69],
  [0.78, 0.55],
  [0.15, 0.4],
  [0.47, 0.37],
  [0.71, 0.33],
  [0.92, 0.42],
  [0.28, 0.22],
  [0.6, 0.18],
];

/**
 * Moves a view on by one step of its game, taking in what happened.
 *
 * @param {View} view
 * @param {Game} game
 */
export function follow(view, game) {
  const dt = game.rules.step;
  view.t += dt;
  view.shake *= 0.86;
  for (const effect of view.effects) effect.t += dt;
  view.effects = view.effects.filter((effect) => {
    const lasts =
      effect.type === "float" ? 3 : effect.type === "bolt" ? 0.16 : 0.5;
    return effect.t < lasts;
  });
  for (const event of game.events) {
    if (event.type === "wake" && event.kind) {
      view.effects.push({
        type: "float",
        x: event.x,
        y: event.y,
        t: 0,
        kind: event.kind,
        pick: view.t,
      });
      view.effects.push({ type: "ring", x: event.x, y: event.y, t: 0 });
      const tufts = view.lessMotion ? 1 : 4;
      for (let index = 0; index < tufts; index++) {
        const angle = (2 * Math.PI * (index + 0.5)) / 4 + view.t;
        view.effects.push({
          type: "tuft",
          x: event.x,
          y: event.y,
          t: 0,
          kind: event.kind,
          dx: Math.cos(angle),
          dy: Math.sin(angle),
        });
      }
    } else if (event.type === "pop") {
      view.effects.push({ type: "pop", x: event.x, y: event.y, t: 0 });
    } else if (event.type === "stir" || event.type === "land") {
      view.effects.push({ type: "ring", x: event.x, y: event.y, t: 0 });
    } else if (event.type === "drowsy") {
      view.effects.push({ type: "puff", x: event.x, y: event.y, t: 0 });
    } else if (event.type === "jolt") {
      if (!view.lessMotion) view.shake = 0.12;
      const flock = game.flock;
      const struck = flock
        ? flock.sleepers.filter((sleeper) => sleeper.wakeIn >= 0)
        : [];
      struck.sort((a, b) => a.wakeIn - b.wakeIn);
      struck.forEach((sleeper, index) => {
        const to = whereIs(game, sleeper);
        const from =
          index === 0
            ? { x: event.x, y: event.y }
            : whereIs(
                game,
                struck.find(
                  (other) =>
                    other.wakeIn < sleeper.wakeIn &&
                    Math.abs(other.c - sleeper.c) +
                      Math.abs(other.r - sleeper.r) ===
                      1,
                ) ?? sleeper,
              );
        view.effects.push({
          type: "bolt",
          x: from.x,
          y: from.y,
          x1: to.x,
          y1: to.y,
          t: -Math.max(0, sleeper.wakeIn - game.rules.joltStep),
          pick: index + 1,
        });
      });
      if (struck.length === 0) {
        view.effects.push({
          type: "bolt",
          x: event.x,
          y: event.y,
          x1: event.x,
          y1: event.y + 2.5,
          t: 0,
          pick: 9,
        });
      }
      for (const [from, to] of [
        [event.x, 0.5],
        [event.x, game.rules.fieldW - 0.5],
      ]) {
        view.effects.push({
          type: "bolt",
          x: /** @type {number} */ (from),
          y: 0.95,
          x1: /** @type {number} */ (to),
          y1: 0.95,
          t: 0,
          pick: 5,
        });
      }
    }
  }
}

/**
 * Returns everything in the sky of a game, back to front.
 *
 * @param {Game} game
 * @param {View} view
 * @param {Palette} palette
 * @returns {Drawn[]}
 */
export function draw(game, view, palette) {
  /** @type {Drawn[]} */
  const out = [];
  const inks = { eye: palette.eye, glint: palette.glint };
  const still = view.lessMotion;
  const you = game.you;
  const W = game.rules.fieldW;
  const H = game.rules.fieldH;

  // The sky's specks, and the rug with its bands and fringe.
  out.push({
    shapes: SPECKS.map(([x, y]) => ({
      c: [
        /** @type {number} */ (x) * W,
        -(/** @type {number} */ (y)) * H,
        0.045,
      ],
      f: palette.speck,
    })),
    x: 0,
    y: 0,
  });
  /** @type {Shape[]} */
  const rug = [
    {
      d: `M0.12 -0.04L${W - 0.12} -0.04L${W - 0.12} -0.9L0.12 -0.9Z`,
      f: palette.rug,
    },
  ];
  for (let x = 0.45; x < W - 0.6; x += 0.6) {
    const at = (/** @type {number} */ add) => (x + add).toFixed(2);
    rug.push({
      d: `M${at(0)} -0.4L${at(0.15)} -0.54L${at(0.3)} -0.4L${at(0.45)} -0.54`,
      s: palette.rugBand,
      w: 0.05,
    });
  }
  rug.push({ d: `M0.3 -0.2L${W - 0.3} -0.2`, s: palette.rugBand, w: 0.04 });
  rug.push({ d: `M0.3 -0.74L${W - 0.3} -0.74`, s: palette.rugBand, w: 0.04 });
  for (let up = 0.1; up < 0.9; up += 0.13) {
    rug.push({
      d: `M0.02 ${(-up).toFixed(2)}L0.12 ${(-up).toFixed(2)}`,
      s: palette.rugFringe,
      w: 0.035,
    });
    rug.push({
      d: `M${W - 0.12} ${(-up).toFixed(2)}L${W - 0.02} ${(-up).toFixed(2)}`,
      s: palette.rugFringe,
      w: 0.035,
    });
  }
  out.push({ shapes: rug, x: 0, y: 0 });

  // Sleepyheads on the rug, which are in your way.
  for (const sleeper of game.rug) {
    const lean =
      sleeper.pushed > 0
        ? Math.sign(sleeper.x - you.x) *
          8 *
          Math.min(1, sleeper.pushed / game.rules.pushTime)
        : 0;
    out.push({
      shapes: fuzzball({
        look: LOOKS[sleeper.kind],
        color: palette.fur[sleeper.kind],
        inks,
        mood: "asleep",
        frizz:
          sleeper.pushed > 0 ? 0.5 * (sleeper.pushed / game.rules.pushTime) : 0,
      }),
      x: sleeper.x,
      y: 0.47,
      sx: 1.06,
      sy: 0.9,
      turn: lean,
    });
  }

  // You.
  const drowsy = you.drowsy > 0;
  /** @type {Mood} */
  const mood = game.over
    ? "asleep"
    : drowsy
      ? "stir"
      : you.wide > 0
        ? "wide"
        : "open";
  out.push({
    shapes: fuzzball({
      look: "tufts",
      color: palette.fur.you,
      inks,
      mood,
      frizz: drowsy || game.over ? 0 : Math.min(0.99, you.static),
      gaze: drowsy
        ? [0, 0.01]
        : [Math.max(-0.02, Math.min(0.02, you.v / 300)), -0.025],
    }),
    x: you.x,
    y: 0.5,
    sx: drowsy || game.over ? 1.06 : 1,
    sy: drowsy || game.over ? 0.9 : 1,
    turn: still
      ? 0
      : Math.max(-10, Math.min(10, you.v * 1.4)) +
        (you.pushing !== 0 ? you.pushing * 8 : 0),
  });

  // The flock.
  const flock = game.flock;
  if (flock) {
    for (const sleeper of flock.sleepers) {
      const at = whereIs(game, sleeper);
      const breath = still ? 0 : 0.02 * Math.sin(view.t * 2.2 + sleeper.id);
      const struck = sleeper.wakeIn >= 0;
      const yawning = sleeper.telling;
      const rocking = sleeper.rocking >= 0;
      /** @type {Mood} */
      const face = struck
        ? "wide"
        : sleeper.stirring
          ? "stir"
          : yawning
            ? "squeeze"
            : "asleep";
      out.push({
        shapes: fuzzball({
          look: LOOKS[sleeper.kind],
          color: palette.fur[sleeper.kind],
          inks,
          mood: face,
          frizz: struck ? 0.7 : sleeper.stirring ? 0.45 : 0,
        }),
        x: at.x,
        y: at.y - (sleeper.kind === "k" ? 0.07 : 0),
        sx: yawning ? 0.95 : 1.04 - breath,
        sy: yawning ? 1.1 : 0.93 + breath,
        turn: rocking ? 16 * Math.sin(sleeper.rocking * 2 * Math.PI * 3.2) : 0,
      });
    }
  }

  // Tumblers on their way down.
  for (const tumbler of game.tumblers) {
    out.push({
      shapes: fuzzball({
        look: LOOKS[tumbler.kind],
        color: palette.fur[tumbler.kind],
        inks,
        mood: "asleep",
      }),
      x: tumbler.x,
      y: tumbler.y,
      turn: still ? 0 : tumbler.side * 400 * tumbler.t,
    });
  }

  for (const drifting of game.yawns) {
    out.push({
      shapes: yawn(palette.yawn, still ? 0 : drifting.t / 0.9),
      x: drifting.x,
      y: drifting.y,
    });
  }
  for (const flying of game.sparks) {
    out.push({
      shapes: spark(palette.static),
      x: flying.x,
      y: flying.y,
      size: 0.9,
    });
  }

  // What is left for a moment after something happened.
  for (const effect of view.effects) {
    if (effect.t < 0) continue;
    const t = effect.t;
    if (effect.type === "float" && effect.kind) {
      const start = 0.14;
      const rising = Math.max(0, t - start);
      const y = effect.y + 1.2 * rising + 3.4 * rising * rising;
      if (y > H + 0.6) continue;
      out.push({
        shapes: fuzzball({
          look: LOOKS[effect.kind],
          color: palette.fur[effect.kind],
          inks,
          mood: t < start + 0.12 ? "wide" : "smile",
          frizz: t < start + 0.3 ? 1 : 0,
        }),
        x:
          effect.x +
          (still ? 0 : 0.18 * Math.sin(rising * 5 + (effect.pick ?? 0))),
        y,
        size: t < start ? 1 + 1.6 * t : 1.12,
        alpha: Math.max(0, Math.min(1, (H + 0.3 - y) / 2)),
      });
    } else if (effect.type === "tuft" && effect.kind) {
      const far = 0.9 * (1 - Math.exp(-6 * t));
      out.push({
        shapes: tuft(palette.fur[effect.kind]),
        x: effect.x + (effect.dx ?? 0) * far,
        y: effect.y + (effect.dy ?? 0) * far - 0.6 * t * t,
        size: 0.6,
        alpha: Math.max(0, 1 - t / 0.5),
      });
    } else if (effect.type === "ring") {
      const r = 0.35 + 1.6 * t;
      out.push({
        shapes: [
          {
            d: `M${-r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 ${-r} 0Z`,
            s: palette.static,
            w: 0.035,
          },
        ],
        x: effect.x,
        y: effect.y,
        alpha: Math.max(0, 1 - t / 0.3),
      });
    } else if (effect.type === "pop") {
      const r = 0.2 + 0.9 * t;
      out.push({
        shapes: [0, 1, 2, 3].map((quarter) => {
          const a = (quarter * Math.PI) / 2 + 0.4;
          const b = a + 0.7;
          return {
            d: `M${r * Math.cos(a)} ${r * Math.sin(a)}A${r} ${r} 0 0 1 ${r * Math.cos(b)} ${r * Math.sin(b)}`,
            s: palette.yawn,
            w: 0.05,
          };
        }),
        x: effect.x,
        y: effect.y,
        alpha: Math.max(0, 1 - t / 0.3),
      });
    } else if (effect.type === "puff") {
      out.push({
        shapes: yawn(palette.yawn, 0),
        x: effect.x,
        y: effect.y + 0.5 + 1.2 * t,
        size: 1 + 1.5 * t,
        alpha: Math.max(0, 0.8 - t / 0.5),
      });
    } else if (effect.type === "bolt") {
      out.push({
        shapes: bolt(
          effect.x,
          -effect.y,
          effect.x1 ?? effect.x,
          -(effect.y1 ?? effect.y),
          palette.static,
          (effect.pick ?? 1) + Math.floor(t / 0.05),
        ),
        x: 0,
        y: 0,
        alpha: Math.max(0, 1 - t / 0.16),
      });
    }
  }
  return out;
}

/**
 * @typedef {object} Frame Where the sky sits in a picture, in its pixels.
 * @property {number} x The sky's left edge.
 * @property {number} y The sky's top edge.
 * @property {number} w One width, in pixels.
 * @property {number} H The sky's height, in widths.
 */

/**
 * Returns where a drawn thing goes in a picture: its middle and its size in
 * pixels, with y turned to grow downward.
 *
 * @param {Drawn} drawn
 * @param {Frame} frame
 * @returns {{x: number, y: number, size: number, turn: number, sx: number, sy: number, alpha: number}}
 */
export function placed(drawn, frame) {
  return {
    x: frame.x + drawn.x * frame.w,
    y: frame.y + (frame.H - drawn.y) * frame.w,
    size: (drawn.size ?? 1) * frame.w,
    turn: drawn.turn ?? 0,
    sx: drawn.sx ?? 1,
    sy: drawn.sy ?? 1,
    alpha: drawn.alpha ?? 1,
  };
}
