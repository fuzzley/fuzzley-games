/**
 * The feel of the dressing room, as numbers and as functions of time: each
 * moment says how the fuzzball, the thing in the air and the fluff around it
 * are drawn a given time after the moment began. Nothing here keeps state, so
 * the page, the storyboards and the clips all draw the same frames.
 */

import { RADIUS } from "../../art/doll.mjs";
import { disc, group, pts, r1, seeded, star, stroke } from "../../art/kit.mjs";
import { CLING_SPOTS } from "../../art/look.mjs";
import { polar } from "../../art/kit.mjs";
import { ITEM } from "../../art/wardrobe.mjs";

/** @import { Look, Pose } from "../../art/look.mjs" */
/** @import { Answer, Spot } from "../../art/room-plan.mjs" */
/** @import { Shift as RoomShift } from "../../art/room.mjs" */
/** @import { Face } from "../../art/doll.mjs" */
/** @import { Palette } from "../../art/palette.mjs" */

/** Every time the feel is made of, in ms, and every size, in the doll's units. */
export const FEEL = {
  press: 90,
  fly: 240,
  flyArc: 46,
  land: 300,
  sink: 9,
  squash: 0.07,
  blink: 140,
  happy: 560,
  lift: 110,
  flyBack: 200,
  clingFly: 210,
  clingWobble: 320,
  charge: 280,
  holdALevel: 420,
  cutIn: 120,
  cutOut: 320,
  dye: 340,
  hop: 300,
  hopHeight: 20,
  cross: 700,
  shake: 360,
  drumRoll: 300,
  jump: 420,
  jumpHeight: 48,
  cardAfter: 900,
  cardRise: 260,
  starEvery: 300,
  poof: 140,
  flash: 110,
  print: 320,
  hopIn: [260, 220, 180],
  breath: 3200,
  drop: 190,
  roomSettle: 380,
  dropHeight: 34,
};

/** @param {number} t */
const clamp01 = (t) => Math.max(0, Math.min(1, t));
/** @type {(a: number, b: number, t: number) => number} */
const lerp = (a, b, t) => a + (b - a) * t;
/** @param {number} t */
const easeOut = (t) => 1 - (1 - clamp01(t)) ** 3;
/** @param {number} t */
const easeIn = (t) => clamp01(t) ** 3;
/** @param {number} t */
const easeInOut = (t) => {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c ** 3 : 1 - (-2 * c + 2) ** 3 / 2;
};
/** Rises from 0 and falls back, over a share from 0 to 1. @param {number} t */
const bump = (t) => Math.sin(Math.PI * clamp01(t));

/**
 * Returns a wobble that starts at 0, swings out and dies away: what a soft
 * thing does after it lands.
 *
 * @param {number} t A share of the wobble's time, from 0.
 * @param {number} [swings]
 * @returns {number} From about -0.5 to 0.75.
 */
export function wobble(t, swings = 1.5) {
  if (t <= 0 || t >= 1) return 0;
  return Math.exp(-4.5 * t) * Math.sin(2 * Math.PI * swings * t) * (1 - t);
}

/**
 * Returns a value that rises from 0 past 1 and settles on it.
 *
 * @param {number} t
 * @param {number} [swings]
 * @returns {number}
 */
export function settle(t, swings = 1.25) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.exp(-5.5 * t) * Math.cos(2 * Math.PI * swings * t);
}

/**
 * @typedef {object} Flying A thing in the air, in the doll's units.
 * @property {string} id
 * @property {string} [dye]
 * @property {number} x
 * @property {number} y
 * @property {number} scale
 * @property {number} turn
 * @property {number} alpha
 */

/**
 * @typedef {object} Frame What a moment asks of one frame.
 * @property {Look} look The look to draw.
 * @property {Pose} pose
 * @property {string} [fx] Drawings over the fuzzball, in its units.
 * @property {Flying} [flying]
 * @property {{look: Look, fromY: number}} [wipe] A second look drawn over
 *   the first, below a height.
 * @property {number} [tile] How large the pressed tile is drawn, as a share.
 * @property {[number, number]} [chip] A wish's chip and how large it is drawn.
 * @property {number} [flash] How strong the camera's flash is, from 0 to 1.
 * @property {number} [card] How far a card has risen, from 0 to 1.
 * @property {number} [stars] How many stars have lit, with a share for the one lighting.
 * @property {Partial<Record<Spot, RoomShift>>} [shifts] How far a room's things have moved.
 * @property {string} [roomFx] Drawings over the room, in its units.
 */

/**
 * Draws tufts of fluff flying from a place and drifting down.
 *
 * @param {number} seed
 * @param {number} ms Time since they flew.
 * @param {[number, number]} from
 * @param {string[]} colors
 * @param {{count?: number, speed?: number, life?: number, up?: number, spread?: [number, number]}} [options]
 * @returns {string}
 */
export function fluff(seed, ms, from, colors, options = {}) {
  const {
    count = 8,
    speed = 60,
    life = 520,
    up = 0,
    spread = [0, 360],
  } = options;
  if (ms < 0 || ms > life) return "";
  const rand = seeded(seed);
  const t = ms / life;
  let out = "";
  for (let i = 0; i < count; i++) {
    const [vx, vy] = polar(
      speed * (0.55 + rand() * 0.6),
      spread[0] + rand() * (spread[1] - spread[0]),
    );
    const reach = 1 - (1 - t) ** 2.6;
    const x = from[0] + vx * reach;
    const y = from[1] + vy * reach - up * reach + 26 * t * t;
    const turn = rand() * 360 + t * 140 * (rand() - 0.5);
    const length = 7 + rand() * 7;
    const [dx, dy] = polar(length / 2, turn);
    const alpha = t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45;
    out += stroke(
      `M${pts(x - dx, y - dy)} L${pts(x + dx, y + dy)}`,
      colors[i % colors.length],
      5 + rand() * 2.5,
      `opacity="${r1(alpha * 100) / 100}"`,
    );
  }
  return out;
}

/**
 * Draws a thin ring spreading from a place.
 *
 * @param {number} ms
 * @param {[number, number]} at
 * @param {string} color
 * @param {{from?: number, to?: number, life?: number}} [options]
 * @returns {string}
 */
export function ring(ms, at, color, options = {}) {
  const { from = 90, to = 150, life = 320 } = options;
  if (ms < 0 || ms > life) return "";
  const t = ms / life;
  return `<circle cx="${r1(at[0])}" cy="${r1(at[1])}" r="${r1(lerp(from, to, easeOut(t)))}" fill="none" stroke="${color}" stroke-width="${r1(4 * (1 - t) + 1)}" opacity="${r1((1 - t) * 70) / 100}"/>`;
}

/**
 * Draws the small bolts of static where something touches the fur.
 *
 * @param {number} ms
 * @param {[number, number]} at
 * @param {string} color
 * @returns {string}
 */
export function crackle(ms, at, color) {
  if (ms < 0 || ms > 180) return "";
  const t = ms / 180;
  let d = "";
  for (const a of [-70, 30, 150]) {
    const [x1, y1] = polar(14 + 10 * t, a);
    const [x2, y2] = polar(20 + 12 * t, a + 14);
    const [x3, y3] = polar(27 + 14 * t, a - 6);
    d += `M${pts(at[0] + x1, at[1] + y1)} L${pts(at[0] + x2, at[1] + y2)} L${pts(at[0] + x3, at[1] + y3)} `;
  }
  return stroke(d.trim(), color, 3, `opacity="${r1((1 - t) * 100) / 100}"`);
}

/**
 * Returns how a fuzzball at rest breathes, blinks and glances.
 *
 * @param {number} ms Time on the room's clock.
 * @returns {Pose}
 */
export function idle(ms) {
  const since = ms % 4600;
  const glance =
    Math.floor(ms / 4600) % 3 === 1 && since > 1500 && since < 2600;
  return {
    squash: 1 + 0.012 * Math.sin((2 * Math.PI * ms) / FEEL.breath),
    face: since > 4200 && since < 4200 + FEEL.blink ? "blink" : "rest",
    gaze: glance ? { dx: 4, dy: 1 } : { dx: 0, dy: 0 },
    sparkTurn: Math.floor(ms / 120) * 37,
  };
}

/**
 * Returns where the eyes look to follow a place, in units.
 *
 * @param {number} x
 * @param {number} y
 * @returns {{dx: number, dy: number}}
 */
function gazeAt(x, y) {
  const far = Math.hypot(x, y + 6) || 1;
  const reach = Math.min(6, far / 14);
  return { dx: (x / far) * reach, dy: ((y + 6) / far) * reach };
}

/** The slots a fuzzball wears one thing in. */
const WORN = /** @type {const} */ (["hat", "glasses", "neck", "face", "seat"]);

/**
 * Plays a thing going on: pressed on its shelf, flown to the fuzzball, landed.
 *
 * @param {object} now
 * @param {Look} now.before
 * @param {Look} now.after
 * @param {"hat" | "glasses" | "neck" | "face" | "seat"} now.slot
 * @param {[number, number]} now.from The shelf's tile, in the doll's units.
 * @param {boolean} [now.liked] Whether it grants a wish.
 * @param {number} ms
 * @returns {Frame}
 */
export function wear({ before, after, slot, from, liked = false }, ms) {
  const worn = after[slot];
  if (!worn) throw new Error(`Nothing goes on the ${slot}`);
  const item = ITEM[worn.id];
  const to = /** @type {[number, number]} */ ([item.view[0], item.view[1]]);
  const flyEnd = FEEL.press + FEEL.fly;
  if (ms < FEEL.press) {
    return {
      look: before,
      pose: { gaze: gazeAt(...from) },
      tile: 1 - 0.07 * bump(ms / FEEL.press),
    };
  }
  if (ms < flyEnd) {
    const f = easeInOut((ms - FEEL.press) / FEEL.fly);
    const x = lerp(from[0], to[0], f);
    const y = lerp(from[1], to[1], f) - FEEL.flyArc * bump(f);
    return {
      look: before,
      pose: {
        gaze: gazeAt(x, y),
        face: "wide",
        ...(slot === "seat" ? { lift: 34 * bump(f) } : {}),
      },
      flying: {
        id: worn.id,
        ...(worn.dye ? { dye: worn.dye } : {}),
        x: x - to[0],
        y: y - to[1],
        scale: lerp(0.55, 1, f),
        turn: lerp(-16, 0, f),
        alpha: 1,
      },
    };
  }
  const since = ms - flyEnd;
  const t = since / FEEL.land;
  const w = wobble(t);
  const shifts = {
    hat: { dy: FEEL.sink * 1.6 * w, scale: 1 - 0.05 * w },
    glasses: { scale: 1 + 0.16 * w, dy: 3 * w },
    neck: { turn: 6 * w, scale: 1 + 0.08 * w },
    face: { scale: 1 + 0.3 * w },
    seat: { dy: 6 * w, scale: 1 + 0.04 * w },
  };
  /** @type {Face} */
  const face =
    since < FEEL.blink
      ? "blink"
      : liked && since < FEEL.blink + FEEL.happy
        ? "happy"
        : "rest";
  const puff =
    slot === "hat"
      ? fluff(worn.id.length * 97, since, [0, -78], [furColor(after)], {
          count: 6,
          speed: 62,
          spread: [-110, 110],
          up: 4,
        })
      : slot === "seat"
        ? fluff(worn.id.length * 53, since, [0, 104], [furColor(after)], {
            count: 6,
            speed: 70,
            spread: [60, 300],
          })
        : "";
  return {
    look: after,
    pose: {
      squash:
        1 -
        FEEL.squash * (slot === "hat" || slot === "seat" ? 1 : 0.4) * 1.6 * w,
      face,
      gaze:
        slot === "hat" && since < 260 ? { dx: 0, dy: -5 } : { dx: 0, dy: 0 },
      ...(t < 1 ? { worn: { [slot]: shifts[slot] } } : {}),
    },
    fx: puff,
  };
}

/** A stand-in the frames use for a fur's color until the stage dyes it. */
const FUR = "currentColor";

/**
 * Returns the color fluff from a look's fur is drawn in: the stage draws a
 * moment's drawings inside a group whose color is the fur's.
 *
 * @param {Look} _look
 * @returns {string}
 */
function furColor(_look) {
  return FUR;
}

/**
 * Plays a thing coming off: lifted, flown back to its shelf.
 *
 * @param {object} now
 * @param {Look} now.before
 * @param {Look} now.after
 * @param {"hat" | "glasses" | "neck" | "face" | "seat"} now.slot
 * @param {[number, number]} now.to The shelf's tile, in the doll's units.
 * @param {number} ms
 * @returns {Frame}
 */
export function takeOff({ before, after, slot, to }, ms) {
  const worn = before[slot];
  if (!worn) throw new Error(`Nothing is on the ${slot}`);
  const item = ITEM[worn.id];
  if (ms < FEEL.lift) {
    const f = easeOut(ms / FEEL.lift);
    return {
      look: before,
      pose: {
        worn: { [slot]: { dy: -18 * f, scale: 1 + 0.06 * f } },
        gaze: gazeAt(item.view[0], item.view[1] - 30),
        unpressed: true,
      },
    };
  }
  const since = ms - FEEL.lift;
  const f = easeIn(since / FEEL.flyBack);
  return {
    look: after,
    pose: {
      squash: 1 + 0.035 * wobble(since / 280),
      face: since < FEEL.blink ? "blink" : "rest",
    },
    ...(since < FEEL.flyBack
      ? {
          flying: {
            id: worn.id,
            ...(worn.dye ? { dye: worn.dye } : {}),
            x: lerp(0, to[0] - item.view[0], f),
            y: lerp(-18, to[1] - item.view[1], f),
            scale: lerp(1.06, 0.55, f),
            turn: lerp(0, 14, f),
            alpha: 1 - easeIn(f),
          },
        }
      : {}),
  };
}

/**
 * Plays a clinger tossed into the fur, where it sticks with a crackle.
 *
 * @param {object} now
 * @param {Look} now.before
 * @param {Look} now.after The look with the clinger last in its list.
 * @param {[number, number]} now.from
 * @param {Palette} now.palette
 * @param {boolean} [now.liked]
 * @param {number} ms
 * @returns {Frame}
 */
export function cling({ before, after, from, palette, liked = false }, ms) {
  const clingers = after.clingers ?? [];
  const last = clingers[clingers.length - 1];
  const to = polar(last.out * RADIUS, last.at);
  const flyEnd = FEEL.press + FEEL.clingFly;
  if (ms < FEEL.press) {
    return {
      look: before,
      pose: { gaze: gazeAt(...from) },
      tile: 1 - 0.07 * bump(ms / FEEL.press),
    };
  }
  if (ms < flyEnd) {
    const f = easeInOut((ms - FEEL.press) / FEEL.clingFly);
    const x = lerp(from[0], to[0], f);
    const y = lerp(from[1], to[1], f) - 38 * bump(f);
    return {
      look: before,
      pose: { gaze: gazeAt(x, y), face: "wide" },
      flying: {
        id: last.id,
        ...(last.dye ? { dye: last.dye } : {}),
        x,
        y,
        scale: lerp(0.9, 1.5, f),
        turn: lerp(-120, last.turn ?? 0, f),
        alpha: 1,
      },
    };
  }
  const since = ms - flyEnd;
  const w = wobble(since / FEEL.clingWobble, 2);
  return {
    look: after,
    pose: {
      gaze: since < 300 ? gazeAt(...to) : { dx: 0, dy: 0 },
      face: liked && since < FEEL.happy ? "happy" : "rest",
      sway: 5 * w,
      clung: clingers.map((_, i) =>
        i === clingers.length - 1 ? { turn: 26 * w, scale: 1 + 0.24 * w } : {},
      ),
    },
    fx: crackle(since, to, palette.spark),
  };
}

/**
 * Plays the fur's charge stepping from one level to another.
 *
 * @param {object} now
 * @param {Look} now.before
 * @param {Look} now.after
 * @param {number} ms
 * @returns {Frame}
 */
export function charge({ before, after }, ms) {
  const t = ms / FEEL.charge;
  const up = after.charge > before.charge;
  const level = lerp(before.charge, after.charge, settle(t));
  const frizz = after.charge === 3 && up;
  return {
    look: after,
    pose: {
      charge: Math.max(0, Math.min(3.35, level)),
      face: frizz && t < 1.6 ? "wide" : !up && t < 0.6 ? "blink" : "rest",
      tilt: frizz ? 1.6 * Math.sin(ms / 20) * Math.max(0, 1 - t / 1.4) : 0,
      squash: 1 + (up ? 0.03 : -0.03) * wobble(t),
      sparkTurn: Math.floor(ms / 60) * 37,
    },
  };
}

/**
 * Plays a finger held on the fuzzball: its fur rises a level every 420 ms
 * until the finger lifts, then springs to the nearest level.
 *
 * @param {object} now
 * @param {Look} now.before
 * @param {number} now.held How long the finger stays down, in ms.
 * @param {Palette} now.palette
 * @param {number} ms
 * @returns {Frame & {level: number}} With the level the fur has reached.
 */
export function hold({ before, held, palette }, ms) {
  const rising = Math.min(ms, held);
  const raw = Math.min(3, before.charge + rising / FEEL.holdALevel);
  const reached = Math.round(raw);
  const finger =
    ms < held
      ? `<circle cx="0" cy="14" r="${r1(24 + 3 * Math.sin(ms / 60))}" fill="${palette.text}" opacity="0.16"/><circle cx="0" cy="14" r="13" fill="${palette.text}" opacity="0.34"/>`
      : "";
  if (ms < held) {
    return {
      level: reached,
      look: before,
      pose: {
        charge: raw,
        squash: 0.965 + 0.006 * Math.sin(ms / 17),
        tilt: raw > 2 ? 1.2 * Math.sin(ms / 19) : 0,
        face: raw > 2.2 ? "wide" : "rest",
        sparkTurn: Math.floor(ms / 60) * 37,
      },
      fx:
        finger +
        (raw > 1.2 ? crackle((ms % 240) * 0.75, [0, 14], palette.spark) : ""),
    };
  }
  const since = ms - held;
  const t = since / FEEL.charge;
  return {
    level: reached,
    look: { ...before, charge: reached },
    pose: {
      charge: lerp(raw, reached, settle(t)),
      squash: 1 + 0.05 * wobble(t),
      face: reached === 3 && t < 1.4 ? "wide" : "rest",
      sparkTurn: Math.floor(ms / 60) * 37,
    },
  };
}

/**
 * Plays a new cut: the fur pulls in, the new cut springs out and the
 * trimmings fall.
 *
 * @param {object} now
 * @param {Look} now.before
 * @param {Look} now.after
 * @param {number} ms
 * @returns {Frame}
 */
export function cut({ before, after }, ms) {
  const trimmings = fluff(after.cut.length * 61, ms - 60, [0, -6], [FUR], {
    count: 12,
    speed: 118,
    life: 760,
  });
  if (ms < FEEL.cutIn) {
    const f = easeIn(ms / FEEL.cutIn);
    return {
      look: before,
      pose: {
        charge: Math.max(0, before.charge - 1.6 * f),
        squash: 1 - 0.05 * f,
        face: "blink",
      },
      fx: trimmings,
    };
  }
  const t = (ms - FEEL.cutIn) / FEEL.cutOut;
  return {
    look: after,
    pose: {
      charge: Math.max(
        0,
        lerp(Math.max(0, after.charge - 1.6), after.charge, settle(t)),
      ),
      squash: 1 + 0.05 * wobble(t),
      face: t < 0.4 ? "blink" : t < 2 ? "happy" : "rest",
    },
    fx: trimmings,
  };
}

/**
 * Plays a new dye soaking up through the fur from the bottom.
 *
 * @param {object} now
 * @param {Look} now.before
 * @param {Look} now.after
 * @param {number} ms
 * @returns {Frame}
 */
export function dye({ before, after }, ms) {
  const t = ms / FEEL.dye;
  if (t >= 1) {
    return {
      look: after,
      pose: {
        face: t < 1.5 ? "blink" : "rest",
        squash: 1 + 0.03 * wobble(t - 1),
      },
    };
  }
  return {
    look: before,
    pose: { gaze: { dx: 0, dy: lerp(6, -5, t) }, squash: 1 + 0.02 * bump(t) },
    wipe: { look: after, fromY: lerp(175, -205, easeInOut(t)) },
  };
}

/**
 * Plays a wish being granted: its chip swells and the fuzzball hops.
 *
 * @param {object} now
 * @param {Look} now.look
 * @param {number} now.index Which of the 3 wishes.
 * @param {Palette} now.palette
 * @param {number} ms
 * @returns {Frame}
 */
export function wish({ look, index, palette }, ms) {
  const t = clamp01((ms - 40) / FEEL.hop);
  return {
    look,
    pose: {
      lift: FEEL.hopHeight * 4 * t * (1 - t),
      squash:
        ms < 40
          ? 1 - 0.04 * (ms / 40)
          : 1 + 0.05 * wobble((ms - 40 - FEEL.hop) / 260),
      face: ms < FEEL.happy + 100 ? "happy" : "rest",
    },
    chip: [index, 1 + 0.14 * bump(ms / 240)],
    fx: ring(ms - 40, [0, 0], palette.good),
  };
}

/**
 * Plays a fuzzball not liking what it was given: a cross face and a shake.
 *
 * @param {object} now
 * @param {Look} now.look
 * @param {number} now.index The wish it breaks.
 * @param {number} ms
 * @returns {Frame}
 */
export function dislike({ look, index }, ms) {
  const fade = Math.max(0, 1 - ms / FEEL.shake);
  return {
    look,
    pose: {
      face: ms < FEEL.cross ? "cross" : "rest",
      tilt: 7 * Math.sin((2 * Math.PI * ms) / 180) * fade,
    },
    chip: [index, 1 - 0.06 * bump(ms / 200)],
  };
}

/**
 * Plays the look shown off as Done is pressed: a crouch, a jump with fluff,
 * then the card and its stars.
 *
 * @param {object} now
 * @param {Look} now.look
 * @param {number} now.stars
 * @param {string[]} now.colors The colors of the fluff.
 * @param {number} ms
 * @returns {Frame}
 */
export function taDa({ look, stars, colors }, ms) {
  const jumping = (ms - FEEL.drumRoll) / FEEL.jump;
  const landed = ms - FEEL.drumRoll - FEEL.jump;
  const lit =
    clamp01((ms - FEEL.cardAfter - FEEL.cardRise) / (FEEL.starEvery * 3)) * 3;
  return {
    look,
    pose: {
      squash:
        ms < FEEL.drumRoll
          ? 1 - 0.08 * easeOut(ms / FEEL.drumRoll) + 0.006 * Math.sin(ms / 14)
          : landed > 0
            ? 1 - 0.1 * 1.6 * wobble(landed / 320)
            : 1 + 0.06 * bump(jumping),
      lift:
        jumping > 0 && jumping < 1
          ? FEEL.jumpHeight * 4 * jumping * (1 - jumping)
          : 0,
      face: ms < FEEL.drumRoll ? "wide" : stars > 0 ? "happy" : "rest",
    },
    fx:
      stars > 0
        ? fluff(77, ms - FEEL.drumRoll, [0, 40], colors, {
            count: 8 + stars * 5,
            speed: 150,
            life: 900,
            up: 60,
          }) +
          fluff(91, ms - FEEL.drumRoll - 60, [0, 20], colors, {
            count: 6 + stars * 3,
            speed: 110,
            life: 800,
            up: 90,
          })
        : "",
    card: easeOut((ms - FEEL.cardAfter) / FEEL.cardRise),
    stars: Math.min(stars, lit),
  };
}

/**
 * Plays Surprise me: everything puffs away and a new look lands, a thing at a
 * time.
 *
 * @param {object} now
 * @param {Look} now.before
 * @param {Look} now.after
 * @param {number} ms
 * @returns {Frame}
 */
export function surprise({ before, after }, ms) {
  const cloud = fluff(131, ms - 40, [0, 0], [FUR], {
    count: 16,
    speed: 150,
    life: 620,
  });
  if (ms < FEEL.poof) {
    const f = easeIn(ms / FEEL.poof);
    const away = { scale: 1 - 0.5 * f, alpha: 1 - f };
    return {
      look: before,
      pose: {
        squash: 1 - 0.1 * f,
        face: "wide",
        worn: Object.fromEntries(WORN.map((slot) => [slot, away])),
        clung: (before.clingers ?? []).map(() => away),
      },
      fx: cloud,
    };
  }
  const since = ms - FEEL.poof;
  /** @param {number} order */
  const arriving = (order) => {
    const t = (since - order * 55) / 300;
    return t >= 1
      ? undefined
      : { scale: 0.4 + 0.6 * settle(t), alpha: clamp01(t * 4) };
  };
  const worn = Object.fromEntries(
    WORN.map((slot, i) => [slot, arriving(i)]).filter(([, shift]) => shift),
  );
  return {
    look: after,
    pose: {
      charge: lerp(
        Math.max(0, after.charge - 1.2),
        after.charge,
        settle(since / 300),
      ),
      squash: 1 + 0.06 * wobble(since / 320),
      face: since < 200 ? "blink" : since < 800 ? "happy" : "rest",
      ...(Object.keys(worn).length ? { worn } : {}),
      clung: (after.clingers ?? []).map((_, i) => arriving(5 + i) ?? {}),
    },
    fx: cloud,
  };
}

/**
 * Plays a picture being taken: a flash, then the print rises.
 *
 * @param {object} now
 * @param {Look} now.look
 * @param {number} ms
 * @returns {Frame}
 */
export function picture({ look }, ms) {
  return {
    look,
    pose: { face: ms < 520 ? "happy" : "rest" },
    flash: ms < FEEL.flash ? 1 - ms / FEEL.flash : 0,
    card: easeOut((ms - FEEL.flash) / FEEL.print),
  };
}

/**
 * Plays a fuzzball hopping in from the side with a request, then its card.
 *
 * @param {object} now
 * @param {Look} now.look
 * @param {number} ms
 * @returns {Frame}
 */
export function arrive({ look }, ms) {
  const far = [150, 110, 70];
  const high = [40, 28, 16];
  let x = far[0] + far[1] + far[2];
  let lift = 0;
  let landed = -1;
  let start = 0;
  for (let hop = 0; hop < 3; hop++) {
    const t = (ms - start) / FEEL.hopIn[hop];
    if (t >= 1) {
      x -= far[hop];
      landed = ms - start - FEEL.hopIn[hop];
    } else if (t >= 0) {
      x -= far[hop] * t;
      lift = high[hop] * 4 * t * (1 - t);
      landed = -1;
    }
    start += FEEL.hopIn[hop];
  }
  return {
    look,
    pose: {
      dx: x,
      lift,
      squash: landed >= 0 ? 1 - 0.09 * 1.6 * wobble(landed / 280) : 1 + 0.04,
      tilt: lift > 0 ? -5 : 0,
      face: ms > start && ms < start + 400 ? "happy" : "rest",
      sway: lift > 0 ? 10 : 0,
    },
    card: easeOut((ms - start - 200) / FEEL.cardRise),
  };
}

/**
 * Returns the place in the doll's units of the nth spot a clinger sticks.
 *
 * @param {number} index
 * @returns {[number, number]}
 */
export function spotPlace(index) {
  const spot = CLING_SPOTS[index % CLING_SPOTS.length];
  return polar(spot.out * RADIUS, spot.at);
}

/**
 * Wraps a moment's drawings so fluff written in the fur's stand-in color
 * takes a real one.
 *
 * @param {string} fx
 * @param {string} fur
 * @returns {string}
 */
export function dyedFx(fx, fur) {
  return fx ? group("", fx.replaceAll(FUR, fur)) : "";
}

/** The spots whose things hang on a wall or from the ceiling. */
const HUNG = new Set(["window", "hanging", "above"]);

/**
 * Returns how far a thing has come on its way into a spot of a room: paint
 * and floors wash in, a hung thing swings, a rug spreads, and furniture
 * drops and squashes.
 *
 * @param {Spot} spot
 * @param {number} ms Time since it set off.
 * @returns {RoomShift}
 */
function landing(spot, ms) {
  const after = (ms - FEEL.drop) / FEEL.roomSettle;
  if (spot === "walls" || spot === "floor") {
    return { alpha: 0.25 + 0.75 * easeOut(ms / (FEEL.drop + 140)) };
  }
  if (spot === "rug") {
    return {
      scale: 0.55 + 0.45 * settle(ms / (FEEL.drop + FEEL.roomSettle)),
      alpha: clamp01(ms / 70),
    };
  }
  if (HUNG.has(spot)) {
    return {
      dy: -FEEL.dropHeight * (1 - easeOut(ms / FEEL.drop)),
      turn: (spot === "above" ? 9 : 5) * wobble(after, 2),
      alpha: clamp01(ms / 90),
    };
  }
  return {
    dy: -FEEL.dropHeight * (1 - easeIn(ms / FEEL.drop)),
    scale: 1 - 0.07 * wobble(after),
    alpha: clamp01(ms / 70),
  };
}

/**
 * Plays a thing landing in its spot of a room, with a small jolt for the
 * fuzzball where furniture lands beside it.
 *
 * @param {object} now
 * @param {Look} now.look
 * @param {Spot} now.spot
 * @param {boolean} [now.liked] Whether it granted a wish.
 * @param {number} ms
 * @returns {Frame}
 */
export function furnish({ look, spot, liked = false }, ms) {
  const heavy = spot === "big" || spot === "corner";
  return {
    look,
    pose: {
      ...(heavy ? { lift: 7 * bump((ms - FEEL.drop) / 180) } : {}),
      face: liked && ms > FEEL.drop ? "happy" : "rest",
    },
    shifts: { [spot]: landing(spot, ms) },
  };
}

/**
 * Plays a whole room being done over at once, one spot after another.
 *
 * @param {object} now
 * @param {Look} now.look
 * @param {Spot[]} now.spots The spots that hold a thing, back to front.
 * @param {number} ms
 * @returns {Frame}
 */
export function furnishAll({ look, spots }, ms) {
  return {
    look,
    pose: { face: ms < 500 ? "blink" : "happy" },
    shifts: Object.fromEntries(
      spots.map((spot, i) => [spot, landing(spot, ms - i * 70)]),
    ),
  };
}

/**
 * Plays a thing in a room taking a new dye: it swells, or its paint blinks.
 *
 * @param {object} now
 * @param {Look} now.look
 * @param {Spot} now.spot
 * @param {number} ms
 * @returns {Frame}
 */
export function tint({ look, spot }, ms) {
  const flat = spot === "walls" || spot === "floor" || spot === "rug";
  return {
    look,
    pose: {},
    shifts: {
      [spot]: flat
        ? { alpha: 0.55 + 0.45 * easeOut(ms / 240) }
        : { scale: 1 + 0.1 * wobble(ms / 300) },
    },
  };
}

/** How long each way of answering a tap plays, in ms. */
export const ANSWERS_FOR = {
  swing: 1300,
  rock: 1000,
  bounce: 620,
  flutter: 560,
  pulse: 460,
};

/**
 * Draws what flies from a thing as it answers: stars that pop, drops that
 * arc from a bath, or steam that rises from a kettle.
 *
 * @param {NonNullable<Answer["fx"]>} fx
 * @param {number} ms
 * @param {[number, number, number]} view The middle and half-width of the
 *   thing's picture.
 * @param {Palette} palette
 * @returns {string}
 */
function flying(fx, ms, [cx, cy, half], palette) {
  let out = "";
  if (fx === "stars") {
    const places = [
      [-0.72, -0.62],
      [0.78, -0.34],
      [-0.4, 0.66],
      [0.56, 0.72],
    ];
    places.forEach(([x, y], i) => {
      const t = (ms - i * 90) / 420;
      if (t <= 0 || t >= 1) return;
      out += star(
        cx + x * half,
        cy + y * half,
        Math.max(0.5, half * 0.2 * bump(t)),
        palette.warning,
        20 * i + 40 * t,
      );
    });
    return out;
  }
  const color =
    fx === "drops" ? palette.dyes.blue.light : palette.dyes.cotton.main;
  for (let i = 0; i < (fx === "drops" ? 5 : 3); i++) {
    const t =
      (ms - i * (fx === "drops" ? 45 : 130)) / (fx === "drops" ? 520 : 700);
    if (t <= 0 || t >= 1) continue;
    out +=
      fx === "drops"
        ? disc(
            cx + (i - 2) * half * 0.26 * (0.4 + t),
            cy - half * (0.25 + 1.5 * t * (1 - t)),
            half * 0.06,
            color,
          )
        : disc(
            cx + half * (0.3 + 0.1 * Math.sin(i * 2 + t * 5)),
            cy - half * (0.7 + 0.7 * t),
            half * (0.08 + 0.1 * t),
            color,
            `opacity="${r1((1 - t) * 60) / 100}"`,
          );
  }
  return out;
}

/**
 * Plays a thing in a room answering a tap: it swings, rocks, bounces,
 * flutters or swells, and the fuzzball looks its way.
 *
 * @param {object} now
 * @param {Look} now.look
 * @param {Spot} now.spot
 * @param {[number, number, number]} now.view The middle and half-width of
 *   the thing's picture.
 * @param {Answer} now.how
 * @param {Palette} now.palette
 * @param {number} ms
 * @returns {Frame}
 */
export function answer({ look, spot, view, how, palette }, ms) {
  const length = ANSWERS_FOR[how.move];
  const fade = Math.max(0, 1 - ms / length);
  /** @type {RoomShift} */
  let shift;
  switch (how.move) {
    case "swing":
      shift = { pivot: "top", turn: 9 * Math.sin(ms / 150) * fade ** 1.5 };
      break;
    case "rock":
      shift = { pivot: "bottom", turn: 6 * Math.sin(ms / 130) * fade ** 1.5 };
      break;
    case "bounce": {
      const give = wobble(ms / length, 2);
      shift = { pivot: "bottom", sy: 1 - 0.16 * give, sx: 1 + 0.08 * give };
      break;
    }
    case "flutter":
      shift = {
        pivot: "top",
        turn: 3.5 * Math.sin(ms / 42) * fade,
        sx: 1 + 0.03 * Math.sin(ms / 60) * fade,
      };
      break;
    default:
      shift = { scale: 1 + 0.08 * wobble(ms / length) };
  }
  const fx = how.fx ? flying(how.fx, ms, view, palette) : "";
  return {
    look,
    pose: {
      gaze: {
        dx: Math.max(-7, Math.min(7, view[0] / 26)),
        dy: Math.max(-6, Math.min(3, (view[1] - 120) / 40)),
      },
    },
    shifts: { [spot]: shift },
    ...(fx ? { roomFx: fx } : {}),
  };
}
