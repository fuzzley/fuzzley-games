/**
 * The rules of the design as plain functions, with no drawing and no clock of
 * their own.
 *
 * Lengths are in widths: 1 is the distance between 2 neighbors in a flock.
 * Heights are measured up from the foot of the rug. Times are in seconds.
 */

/** @import { Flock, Kind } from "../levels/flocks.mjs" */
import { flockOfWave } from "../levels/flocks.mjs";

/**
 * @typedef {object} Rules
 * @property {number} fieldW The screen's width.
 * @property {number} fieldH The screen's height.
 * @property {number} step The length of one step of the game.
 * @property {number} speed The setting: 1 is Normal, less is slower.
 * @property {number} firstWave The wave a game starts at, which is 1 but for a trial.
 * @property {number} slide How fast you slide, a second.
 * @property {number} sparkSpeed How fast a spark climbs, a second.
 * @property {number} sparkEvery The least time between 2 sparks.
 * @property {number} sparksUp The most sparks in the air at once.
 * @property {number} staticTime How long you slide to fill your static.
 * @property {number} drowsyTime How long a yawn or a bump leaves you drowsy.
 * @property {number} drowsySlide The share of your slide you keep while drowsy.
 * @property {number} drowsyLoss The share of your static that being drowsy takes.
 * @property {number} wideTime How long you are wide awake afterward, when nothing makes you drowsy.
 * @property {number} pushTime How long you push a sleepyhead on the rug to wake it.
 * @property {boolean} rugCarries Whether sleepyheads on the rug stay for the next wave.
 * @property {number} startY Where a flock's bottom row starts.
 * @property {number} landY The height at which a flock has landed.
 * @property {number} landTime The time the first flock takes to land, for each spark it needs.
 * @property {number} landSpare How many sparks' worth of time every flock has on top.
 * @property {number} landShrink The share of that time each later wave's flock has.
 * @property {number} sinkCap The wave after which flocks sink no faster.
 * @property {number} sinkerBoost How much faster each sleeping sinker makes its flock sink.
 * @property {number} yawnMin The least time between a yawner's yawns, at wave 2.
 * @property {number} yawnMax The most time between a yawner's yawns, at wave 2.
 * @property {number} yawnTell How long a yawner stretches before its yawn goes.
 * @property {number} yawnSpeed How fast a yawn drifts down, a second.
 * @property {number} tumbleEvery The time between 2 tumblers rolling out, at wave 4.
 * @property {number} tumbleTell How long a tumbler rocks before it rolls out.
 * @property {number} tumbleSpeed How fast a tumbler falls, a second.
 * @property {number} lastFew How many sleepyheads are left when a flock's last ones roll out.
 * @property {number} lastGap The time between 2 of the last ones starting to rock.
 * @property {number} joltReach How far to each side a jolt finds a sleepyhead.
 * @property {number} joltStep The time static takes to run from one sleepyhead to the next.
 * @property {number} waveGap The pause between a flock waking and the next one coming.
 * @property {number} hurryWhenFew A rule tried, not the design's: how much faster a flock
 *   sinks when its last sleepyhead is left than when it was whole.
 * @property {number} lives A rule tried, not the design's: how many yawns or bumps end the game,
 *   or 0 for no such end.
 * @property {boolean} calm A rule tried, not the design's: no yawns and no tumblers.
 */

/** @type {Rules} */
export const RULES = {
  fieldW: 9,
  fieldH: 14,
  step: 1 / 60,
  speed: 1,
  firstWave: 1,
  slide: 6,
  sparkSpeed: 10,
  sparkEvery: 0.3,
  sparksUp: 1,
  staticTime: 12,
  drowsyTime: 1.2,
  drowsySlide: 0.5,
  drowsyLoss: 1,
  wideTime: 1.5,
  pushTime: 0.8,
  rugCarries: false,
  startY: 9,
  landY: 1.45,
  landTime: 1.9,
  landSpare: 6,
  landShrink: 0.94,
  sinkCap: 28,
  sinkerBoost: 0.25,
  yawnMin: 4,
  yawnMax: 8,
  yawnTell: 0.45,
  yawnSpeed: 2,
  tumbleEvery: 6,
  tumbleTell: 0.8,
  tumbleSpeed: 3,
  lastFew: 3,
  lastGap: 0.45,
  joltReach: 0.6,
  joltStep: 0.07,
  waveGap: 1.6,
  hurryWhenFew: 0,
  lives: 0,
  calm: false,
};

/** The speed the Slow setting plays at. */
export const SLOW = 0.75;

/** How near a spark comes to a sleepyhead before it wakes it. */
const HIT = 0.46;

/** How near a yawn or a tumbler comes to you before it reaches you. */
const REACH = 0.62;

/**
 * @typedef {object} Sleeper A sleepyhead in the flock.
 * @property {number} id
 * @property {number} c Its column in the flock, from 0 at the left.
 * @property {number} r Its row in the flock, from 0 at the bottom.
 * @property {Kind} kind
 * @property {number} sparks How many more sparks it takes to wake.
 * @property {boolean} stirring Whether a spark has reached it and it sleeps on.
 * @property {number} yawnIn The time until its next yawn, for a yawner.
 * @property {boolean} telling Whether it is stretching, which always ends in a yawn.
 * @property {number} rocking The time it has rocked before rolling out, or -1.
 * @property {number} wakeIn The time until a jolt's static reaches it, or -1.
 */

/**
 * @typedef {object} Tumbler A sleepyhead that has rolled out of the flock.
 * @property {number} id
 * @property {Kind} kind
 * @property {number} x0 Where it left the flock.
 * @property {number} y0
 * @property {number} x1 Where on the rug it is heading.
 * @property {number} t The time it has been falling.
 * @property {number} time The time its fall takes.
 * @property {number} side Which way its fall swings: -1 or 1.
 * @property {number} x
 * @property {number} y
 */

/**
 * @typedef {object} Event Something that happened in a step, for sound and drawing.
 * @property {string} type
 * @property {number} x
 * @property {number} y
 * @property {Kind} [kind]
 * @property {number} [n]
 */

/**
 * @typedef {object} Game
 * @property {Rules} rules
 * @property {number} seed The state of the dice.
 * @property {number} t The time played.
 * @property {number} wave
 * @property {number} score
 * @property {boolean} over
 * @property {boolean} started Whether you have made your first move.
 * @property {{x: number, v: number, drowsy: number, wide: number, static: number,
 *   sparkIn: number, pushing: number}} you
 * @property {{name: string, sway: Flock["sway"], amp: number, period: number,
 *   columns: number, y: number, t: number, coming: boolean, sink: number,
 *   whole: number, tumbleIn: number, lastIn: number,
 *   sleepers: Sleeper[]} | null} flock
 * @property {number} gap The time left before the next flock comes.
 * @property {{x: number, y: number}[]} sparks
 * @property {{x0: number, x: number, y: number, t: number}[]} yawns
 * @property {Tumbler[]} tumblers
 * @property {{x: number, kind: Kind, pushed: number}[]} rug
 * @property {Event[]} events What happened in the last step.
 * @property {{drowsy: number, jolts: number, joltWakes: number, landed: number,
 *   pushed: number, woken: number, sparks: number, met: number, slid: number}} tally
 *   Counts for the report. `met` is the sparks that reached a sleepyhead.
 * @property {number} nextId
 */

/**
 * @typedef {object} Input What the player does in one step.
 * @property {number} move -1 to slide left, 1 to slide right, 0 to stay.
 * @property {boolean} spark Whether the spark key is down.
 * @property {boolean} jolt Whether Jolt was pressed in this step.
 * @property {number} [goTo] A place to slide to, which a finger gives.
 */

/**
 * Rolls the game's dice, returning a number from 0 up to 1.
 *
 * @param {Game} game
 * @returns {number}
 */
function roll(game) {
  game.seed = (game.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(game.seed ^ (game.seed >>> 15), 1 | game.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/**
 * Starts a game, with nothing on the screen until you move.
 *
 * @param {number} seed
 * @param {Partial<Rules>} [rules] Rules to try in place of the design's.
 * @returns {Game}
 */
export function newGame(seed, rules = {}) {
  /** @type {Game} */
  const game = {
    rules: { ...RULES, ...rules },
    seed: seed | 0,
    t: 0,
    wave: 0,
    score: 0,
    over: false,
    started: false,
    you: {
      x: RULES.fieldW / 2,
      v: 0,
      drowsy: 0,
      wide: 0,
      static: 0,
      sparkIn: 0,
      pushing: 0,
    },
    flock: null,
    gap: 0,
    sparks: [],
    yawns: [],
    tumblers: [],
    rug: [],
    events: [],
    tally: {
      drowsy: 0,
      jolts: 0,
      joltWakes: 0,
      landed: 0,
      pushed: 0,
      woken: 0,
      sparks: 0,
      met: 0,
      slid: 0,
    },
    nextId: 1,
  };
  game.wave = game.rules.firstWave - 1;
  bringFlock(game);
  return game;
}

/**
 * Returns how fast a flock sinks before its sinkers are counted, which is set
 * by how many sparks it needs and by its wave.
 *
 * @param {Rules} rules
 * @param {number} wave
 * @param {number} sparks How many sparks wake the whole flock.
 * @returns {number}
 */
export function sinkOfFlock(rules, wave, sparks) {
  const waves = Math.min(wave, rules.sinkCap) - 1;
  const time =
    (sparks + rules.landSpare) * rules.landTime * rules.landShrink ** waves;
  return ((rules.startY - rules.landY) / time) * rules.speed;
}

/**
 * Returns how much sooner things happen at a wave than when they first came.
 *
 * @param {number} wave
 * @param {number} from The wave they first came at.
 * @returns {number}
 */
function hurry(wave, from) {
  return Math.max(0.55, 0.96 ** Math.max(0, Math.min(wave, 20) - from));
}

/**
 * Returns how long a yawner waits for its next yawn.
 *
 * @param {Game} game
 * @returns {number}
 */
function yawnWait(game) {
  const { yawnMin, yawnMax, speed } = game.rules;
  const pace = hurry(game.wave, 2) / speed;
  return (yawnMin + roll(game) * (yawnMax - yawnMin)) * pace;
}

/**
 * Brings the next wave's flock in above the screen.
 *
 * @param {Game} game
 */
function bringFlock(game) {
  game.wave += 1;
  const plan = flockOfWave(game.wave);
  /** @type {Sleeper[]} */
  const sleepers = [];
  const rows = plan.rows.length;
  plan.rows.forEach((row, fromTop) => {
    [...row].forEach((letter, c) => {
      if (letter === ".") return;
      const kind = /** @type {Kind} */ (letter);
      sleepers.push({
        id: game.nextId++,
        c,
        r: rows - 1 - fromTop,
        kind,
        sparks: kind === "d" ? 2 : 1,
        stirring: false,
        yawnIn: (1.5 + roll(game) * game.rules.yawnMax) / game.rules.speed,
        telling: false,
        rocking: -1,
        wakeIn: -1,
      });
    });
  });
  game.flock = {
    name: plan.name,
    sway: plan.sway,
    amp: plan.amp,
    period: plan.period / game.rules.speed,
    columns: plan.rows[0]?.length ?? 0,
    y: game.rules.fieldH + 0.6,
    t: 0,
    coming: true,
    sink: sinkOfFlock(
      game.rules,
      game.wave,
      sleepers.reduce((sum, sleeper) => sum + sleeper.sparks, 0),
    ),
    whole: sleepers.length,
    tumbleIn: game.rules.tumbleEvery * hurry(game.wave, 4) * 0.6,
    lastIn: 0,
    sleepers,
  };
  game.events.push({ type: "wave", x: 0, y: 0, n: game.wave });
}

/**
 * Returns where a sleepyhead of the flock is on the screen.
 *
 * @param {Game} game
 * @param {{c: number, r: number}} place
 * @returns {{x: number, y: number}}
 */
export function whereIs(game, place) {
  const flock = game.flock;
  if (!flock) return { x: 0, y: 0 };
  const turn = (2 * Math.PI * flock.t) / flock.period;
  const lag =
    flock.sway === "ripple"
      ? (place.r * Math.PI) / 4
      : flock.sway === "counter"
        ? place.r * Math.PI
        : 0;
  const x =
    game.rules.fieldW / 2 +
    (place.c - (flock.columns - 1) / 2) +
    flock.amp * Math.sin(turn - lag);
  return { x, y: flock.y + place.r };
}

/**
 * Returns the points a sleepyhead scores for waking at a height.
 *
 * @param {number} y
 * @returns {number}
 */
export function pointsAt(y) {
  const band = 1 + Math.floor((y - RULES.landY) / 1.7);
  return 10 * Math.max(1, Math.min(5, band));
}

/**
 * Wakes a sleepyhead of the flock, which then floats off.
 *
 * @param {Game} game
 * @param {Sleeper} sleeper
 * @param {number} times How many times over it scores.
 */
function wake(game, sleeper, times) {
  const flock = game.flock;
  if (!flock) return;
  const at = whereIs(game, sleeper);
  flock.sleepers = flock.sleepers.filter((other) => other !== sleeper);
  const worth = pointsAt(at.y) * (sleeper.kind === "d" ? 2 : 1) * times;
  game.score += worth;
  game.tally.woken += 1;
  game.events.push({ type: "wake", ...at, kind: sleeper.kind, n: worth });
}

/**
 * Sends a spark, or a jolt's static, into a sleepyhead.
 *
 * @param {Game} game
 * @param {Sleeper} sleeper
 */
function sparkInto(game, sleeper) {
  sleeper.sparks -= 1;
  if (sleeper.sparks <= 0) {
    wake(game, sleeper, 1);
  } else {
    sleeper.stirring = true;
    game.events.push({ type: "stir", ...whereIs(game, sleeper) });
  }
}

/**
 * Returns the room you have to slide in, between the sleepyheads on the rug.
 *
 * @param {Game} game
 * @returns {{left: number, right: number}}
 */
export function room(game) {
  let left = 0.5;
  let right = game.rules.fieldW - 0.5;
  for (const sleeper of game.rug) {
    if (sleeper.x < game.you.x) left = Math.max(left, sleeper.x + 1);
    else right = Math.min(right, sleeper.x - 1);
  }
  return { left, right };
}

/**
 * Makes you drowsy for a moment, unless you are wide awake.
 *
 * @param {Game} game
 * @param {string} by What reached you.
 */
function drowse(game, by) {
  const you = game.you;
  if (you.drowsy > 0 || you.wide > 0) return;
  you.drowsy = game.rules.drowsyTime;
  you.static *= 1 - game.rules.drowsyLoss;
  game.tally.drowsy += 1;
  game.events.push({
    type: "drowsy",
    x: you.x,
    y: 0.5,
    n: by === "yawn" ? 1 : 2,
  });
  if (game.rules.lives > 0 && game.tally.drowsy >= game.rules.lives) {
    game.over = true;
    game.events.push({ type: "over", x: 0, y: 0, n: game.score });
  }
}

/**
 * Sets a fallen tumbler down on the rug, in the nearest place with room.
 *
 * @param {Game} game
 * @param {Tumbler} tumbler
 */
function land(game, tumbler) {
  const you = game.you;
  if (Math.abs(tumbler.x1 - you.x) < REACH + 0.2) drowse(game, "tumbler");
  const taken = [you.x, ...game.rug.map((sleeper) => sleeper.x)];
  /** @type {number | null} */
  let place = null;
  for (let far = 0; far <= game.rules.fieldW && place === null; far += 0.25) {
    for (const x of [tumbler.x1 - far, tumbler.x1 + far]) {
      const inside = x >= 0.5 && x <= game.rules.fieldW - 0.5;
      if (inside && taken.every((other) => Math.abs(other - x) >= 1)) {
        place = x;
        break;
      }
    }
  }
  if (place === null) {
    game.events.push({
      type: "wake",
      x: tumbler.x1,
      y: 0.5,
      kind: tumbler.kind,
      n: 0,
    });
    return;
  }
  game.rug.push({ x: place, kind: tumbler.kind, pushed: 0 });
  game.tally.landed += 1;
  game.events.push({ type: "land", x: place, y: 0.5 });
}

/**
 * Fires your jolt: static runs along the rug, and up into the first sleepyhead
 * above you and every one of its kind that touches it.
 *
 * @param {Game} game
 */
function jolt(game) {
  const you = game.you;
  you.static = 0;
  game.tally.jolts += 1;
  game.events.push({ type: "jolt", x: you.x, y: 1 });
  for (const sleeper of game.rug) {
    game.score += 10;
    game.tally.woken += 1;
    game.tally.joltWakes += 1;
    game.events.push({
      type: "wake",
      x: sleeper.x,
      y: 0.5,
      kind: sleeper.kind,
      n: 10,
    });
  }
  game.rug = [];
  game.yawns = game.yawns.filter(
    (yawn) => Math.abs(yawn.x - you.x) > game.rules.joltReach,
  );
  for (const tumbler of [...game.tumblers]) {
    if (Math.abs(tumbler.x - you.x) <= game.rules.joltReach) {
      game.tumblers = game.tumblers.filter((other) => other !== tumbler);
      game.score += 200;
      game.tally.woken += 1;
      game.tally.joltWakes += 1;
      game.events.push({
        type: "wake",
        x: tumbler.x,
        y: tumbler.y,
        kind: tumbler.kind,
        n: 200,
      });
    }
  }
  const flock = game.flock;
  if (!flock || flock.coming) return;
  /** @type {Sleeper | null} */
  let first = null;
  let lowest = Infinity;
  for (const sleeper of flock.sleepers) {
    const at = whereIs(game, sleeper);
    if (Math.abs(at.x - you.x) <= game.rules.joltReach && at.y < lowest) {
      lowest = at.y;
      first = sleeper;
    }
  }
  if (!first) return;
  for (const [sleeper, steps] of touching(game, first)) {
    sleeper.wakeIn = 0.0001 + steps * game.rules.joltStep;
  }
}

/**
 * Returns a sleepyhead of the flock with every one of its kind that static
 * would run on to from it, each with how many steps away it is.
 *
 * Two touch when their middles are within 1.2 widths, as they are drawn, so
 * rows that have swung out of line pass less on.
 *
 * @param {Game} game
 * @param {Sleeper} start
 * @returns {Map<Sleeper, number>}
 */
export function touching(game, start) {
  /** @type {Map<Sleeper, number>} */
  const steps = new Map([[start, 0]]);
  const flock = game.flock;
  if (!flock) return steps;
  const same = flock.sleepers.filter((sleeper) => sleeper.kind === start.kind);
  const places = new Map(
    same.map((sleeper) => [sleeper, whereIs(game, sleeper)]),
  );
  let edge = [start];
  for (let step = 1; edge.length > 0; step++) {
    /** @type {Sleeper[]} */
    const next = [];
    for (const from of edge) {
      const here = /** @type {{x: number, y: number}} */ (places.get(from));
      for (const other of same) {
        if (steps.has(other)) continue;
        const there = /** @type {{x: number, y: number}} */ (places.get(other));
        if (Math.hypot(there.x - here.x, there.y - here.y) <= 1.2) {
          steps.set(other, step);
          next.push(other);
        }
      }
    }
    edge = next;
  }
  return steps;
}

/**
 * Plays one step of the game.
 *
 * @param {Game} game
 * @param {Input} input
 */
export function step(game, input) {
  const rules = game.rules;
  const dt = rules.step;
  const you = game.you;
  game.events = [];
  if (game.over) return;
  if (!game.started) {
    if (
      input.move === 0 &&
      !input.spark &&
      !input.jolt &&
      input.goTo === undefined
    ) {
      return;
    }
    game.started = true;
  }
  game.t += dt;

  // You.
  you.sparkIn = Math.max(0, you.sparkIn - dt);
  const drowsy = you.drowsy > 0;
  if (drowsy) {
    you.drowsy -= dt;
    if (you.drowsy <= 0) {
      you.drowsy = 0;
      you.wide = rules.wideTime;
      game.events.push({ type: "wide", x: you.x, y: 0.5 });
    }
  } else {
    you.wide = Math.max(0, you.wide - dt);
  }
  {
    const slide = rules.slide * (drowsy ? rules.drowsySlide : 1);
    let move = input.move;
    if (input.goTo !== undefined) {
      const gap = input.goTo - you.x;
      move = Math.abs(gap) < slide * dt ? gap / (slide * dt) : Math.sign(gap);
    }
    const { left, right } = room(game);
    const wanted = you.x + move * slide * dt;
    const x = Math.max(left, Math.min(right, wanted));
    const moved = Math.abs(x - you.x);
    you.v = (x - you.x) / dt;
    you.x = x;
    game.tally.slid += moved;
    if (!drowsy && moved > 0.3 * rules.slide * dt && you.static < 1) {
      you.static = Math.min(1, you.static + dt / rules.staticTime);
      if (you.static >= 1)
        game.events.push({ type: "ready", x: you.x, y: 0.5 });
    }
    // Pushing a sleepyhead that is in your way wakes it.
    you.pushing = 0;
    if (wanted !== x && move !== 0) {
      const side = Math.sign(move);
      const blocker = game.rug.find(
        (sleeper) => Math.abs(sleeper.x - (you.x + side)) < 0.02,
      );
      if (blocker) {
        blocker.pushed += dt;
        you.pushing = side;
        if (blocker.pushed >= rules.pushTime) {
          game.rug = game.rug.filter((sleeper) => sleeper !== blocker);
          game.score += 10;
          game.tally.pushed += 1;
          game.tally.woken += 1;
          game.events.push({
            type: "wake",
            x: blocker.x,
            y: 0.5,
            kind: blocker.kind,
            n: 10,
          });
        }
      }
    }
    for (const sleeper of game.rug) {
      if (you.pushing === 0) sleeper.pushed = Math.max(0, sleeper.pushed - dt);
    }
    if (input.jolt && you.static >= 1 && !drowsy) jolt(game);
    if (
      input.spark &&
      !drowsy &&
      you.sparkIn <= 0 &&
      game.sparks.length < rules.sparksUp
    ) {
      game.sparks.push({ x: you.x, y: 1 });
      you.sparkIn = rules.sparkEvery;
      game.tally.sparks += 1;
      game.events.push({ type: "spark", x: you.x, y: 1 });
    }
  }

  // The flock.
  const flock = game.flock;
  if (flock) {
    flock.t += dt;
    if (flock.coming) {
      flock.y -= 4 * dt;
      if (flock.y <= rules.startY) {
        flock.y = rules.startY;
        flock.coming = false;
      }
    } else {
      const sinkers = flock.sleepers.filter(
        (sleeper) => sleeper.kind === "k",
      ).length;
      const thin =
        1 + rules.hurryWhenFew * (1 - flock.sleepers.length / flock.whole);
      flock.y -= flock.sink * (1 + rules.sinkerBoost * sinkers) * thin * dt;

      // Static from a jolt, running from one sleepyhead to the next.
      for (const sleeper of [...flock.sleepers]) {
        if (sleeper.wakeIn < 0) continue;
        sleeper.wakeIn -= dt;
        if (sleeper.wakeIn <= 0) {
          game.tally.joltWakes += 1;
          wake(game, sleeper, 2);
        }
      }

      // Yawns.
      const yawnsUp = Math.min(4, 2 + Math.floor(game.wave / 4));
      for (const sleeper of flock.sleepers) {
        if (sleeper.kind !== "y" || rules.calm) continue;
        sleeper.yawnIn -= dt;
        if (
          !sleeper.telling &&
          sleeper.yawnIn <= rules.yawnTell / rules.speed
        ) {
          // A tell is a promise, so one starts only where its yawn may go.
          const promised = flock.sleepers.filter(
            (other) => other.telling,
          ).length;
          if (game.yawns.length + promised < yawnsUp && !drowsy) {
            sleeper.telling = true;
          } else {
            sleeper.yawnIn = yawnWait(game);
          }
        }
        if (sleeper.telling && sleeper.yawnIn <= 0) {
          sleeper.telling = false;
          sleeper.yawnIn = yawnWait(game);
          const at = whereIs(game, sleeper);
          game.yawns.push({ x0: at.x, x: at.x, y: at.y - 0.4, t: 0 });
          game.events.push({ type: "yawn", ...at });
        }
      }

      // Tumblers rocking, then rolling out.
      flock.tumbleIn -= dt;
      const rockers = flock.sleepers.filter((sleeper) => sleeper.kind === "t");
      if (flock.tumbleIn <= 0 && rockers.length > 0 && !rules.calm) {
        flock.tumbleIn =
          (rules.tumbleEvery * hurry(game.wave, 4)) / rules.speed;
        const still = rockers.filter((sleeper) => sleeper.rocking < 0);
        const pick = still[Math.floor(roll(game) * still.length)];
        if (pick) {
          pick.rocking = 0;
          game.events.push({ type: "rock", ...whereIs(game, pick) });
        }
      }
      // A flock's last few roll out one after another, whatever their kind.
      const few = flock.sleepers.length <= rules.lastFew;
      if (
        few &&
        !rules.calm &&
        flock.sleepers.every((sleeper) => sleeper.wakeIn < 0)
      ) {
        flock.lastIn -= dt;
        const next = flock.sleepers.find((sleeper) => sleeper.rocking < 0);
        if (next && flock.lastIn <= 0) {
          next.rocking = 0;
          flock.lastIn = rules.lastGap / rules.speed;
          game.events.push({ type: "rock", ...whereIs(game, next) });
        }
      }
      for (const sleeper of flock.sleepers) {
        if (sleeper.rocking < 0) continue;
        sleeper.rocking += dt;
        if (sleeper.rocking >= rules.tumbleTell / rules.speed) {
          const at = whereIs(game, sleeper);
          flock.sleepers = flock.sleepers.filter((other) => other !== sleeper);
          const fall =
            rules.tumbleSpeed *
            rules.speed *
            (1 + 0.02 * Math.min(game.wave, 20));
          game.tumblers.push({
            id: sleeper.id,
            kind: sleeper.kind,
            x0: at.x,
            y0: at.y,
            x1: Math.max(0.5, Math.min(rules.fieldW - 0.5, you.x)),
            t: 0,
            time: (at.y - 0.5) / fall,
            side: roll(game) < 0.5 ? -1 : 1,
            x: at.x,
            y: at.y,
          });
          game.events.push({ type: "roll", ...at });
        }
      }

      // Landing.
      const low = Math.min(
        ...flock.sleepers.map((sleeper) => flock.y + sleeper.r),
      );
      if (flock.sleepers.length > 0 && low <= rules.landY) {
        game.over = true;
        game.events.push({ type: "over", x: 0, y: 0, n: game.score });
        return;
      }
    }
    if (flock.sleepers.length === 0 && game.tumblers.length === 0) {
      game.score += 100 * game.wave;
      game.events.push({ type: "cleared", x: 0, y: 0, n: game.wave });
      game.flock = null;
      game.gap = rules.waveGap;
      if (!rules.rugCarries) {
        for (const sleeper of game.rug) {
          game.events.push({
            type: "wake",
            x: sleeper.x,
            y: 0.5,
            kind: sleeper.kind,
            n: 0,
          });
        }
        game.rug = [];
      }
    }
  } else {
    game.gap -= dt;
    if (game.gap <= 0) bringFlock(game);
  }

  // Tumblers falling.
  for (const tumbler of [...game.tumblers]) {
    tumbler.t += dt;
    const s = Math.min(1, tumbler.t / tumbler.time);
    const ease = s * s * (3 - 2 * s);
    tumbler.x =
      tumbler.x0 +
      (tumbler.x1 - tumbler.x0) * ease +
      tumbler.side * 1.1 * Math.sin(Math.PI * s);
    tumbler.x = Math.max(0.5, Math.min(rules.fieldW - 0.5, tumbler.x));
    tumbler.y = tumbler.y0 + (0.5 - tumbler.y0) * s;
    if (s >= 1) {
      game.tumblers = game.tumblers.filter((other) => other !== tumbler);
      land(game, tumbler);
    }
  }

  // Yawns drifting down.
  const yawnSpeed =
    rules.yawnSpeed * rules.speed * (1 + 0.025 * Math.min(game.wave, 15));
  for (const yawn of [...game.yawns]) {
    yawn.t += dt;
    yawn.y -= yawnSpeed * dt;
    yawn.x = yawn.x0 + 0.35 * Math.sin((2 * Math.PI * yawn.t) / 2.4);
    if (yawn.y < 0.2) {
      game.yawns = game.yawns.filter((other) => other !== yawn);
    } else if (yawn.y < 1.1 && Math.abs(yawn.x - you.x) < REACH) {
      game.yawns = game.yawns.filter((other) => other !== yawn);
      drowse(game, "yawn");
    }
  }

  // Sparks climbing.
  for (const spark of [...game.sparks]) {
    spark.y += rules.sparkSpeed * dt;
    let spent = spark.y > rules.fieldH + 0.5;
    if (!spent) {
      const yawn = game.yawns.find(
        (other) => Math.hypot(other.x - spark.x, other.y - spark.y) < 0.4,
      );
      if (yawn) {
        game.yawns = game.yawns.filter((other) => other !== yawn);
        game.events.push({ type: "pop", x: yawn.x, y: yawn.y });
        spent = true;
      }
    }
    if (!spent) {
      const tumbler = game.tumblers.find(
        (other) => Math.hypot(other.x - spark.x, other.y - spark.y) < HIT,
      );
      if (tumbler) {
        game.tumblers = game.tumblers.filter((other) => other !== tumbler);
        game.score += 100;
        game.tally.woken += 1;
        game.tally.met += 1;
        game.events.push({
          type: "wake",
          x: tumbler.x,
          y: tumbler.y,
          kind: tumbler.kind,
          n: 100,
        });
        spent = true;
      }
    }
    if (!spent && game.flock) {
      for (const sleeper of game.flock.sleepers) {
        const at = whereIs(game, sleeper);
        if (Math.hypot(at.x - spark.x, at.y - spark.y) < HIT) {
          game.tally.met += 1;
          sparkInto(game, sleeper);
          spent = true;
          break;
        }
      }
    }
    if (spent) game.sparks = game.sparks.filter((other) => other !== spark);
  }
}
