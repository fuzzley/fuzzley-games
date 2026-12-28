/**
 * The rules of the design as plain functions, with no drawing and no clock of
 * their own.
 *
 * Lengths are in widths: 1 is the distance between 2 neighbors in a flock.
 * Heights are measured up from the foot of the rug. The rules' times are in
 * seconds, and a game counts its own in whole steps.
 */

/** @import { Flock, Kind } from "../levels/flocks.mjs" */
import { flockOfWave } from "../levels/flocks.mjs";
import { drawAt, isWithin, powerOf, sineOf, stepsIn } from "./exact.mjs";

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

/** How near landing a flock comes before it is low. */
const LOW = 2;

/**
 * @typedef {object} Sleeper A sleepyhead in the flock.
 * @property {number} id
 * @property {number} c Its column in the flock, from 0 at the left.
 * @property {number} r Its row in the flock, from 0 at the bottom.
 * @property {Kind} kind
 * @property {number} sparks How many more sparks it takes to wake.
 * @property {boolean} stirring Whether a spark has reached it and it sleeps on.
 * @property {number} yawnIn The steps until its next yawn, for a yawner.
 * @property {boolean} telling Whether it is stretching, which always ends in a yawn.
 * @property {number} rocking The steps it has rocked before rolling out, or -1.
 * @property {number} wakeIn The steps until a jolt's static reaches it, or -1.
 * @property {Place | null} from The place static on its way to it comes from, or null where
 *   that is you.
 */

/**
 * @typedef {object} Place A place in the flock, which its sleepyhead may have left.
 * @property {number} c Its column.
 * @property {number} r Its row.
 */

/**
 * @typedef {object} Tumbler A sleepyhead that has rolled out of the flock.
 * @property {number} id
 * @property {Kind} kind
 * @property {number} x0 Where it left the flock.
 * @property {number} y0
 * @property {number} x1 Where on the rug it is heading.
 * @property {number} t The steps it has been falling.
 * @property {number} time The steps its fall takes.
 * @property {number} side Which way its fall swings: -1 or 1.
 * @property {number} x
 * @property {number} y
 */

/**
 * @typedef {"wave" | "wake" | "stir" | "drowsy" | "wide" | "ready" | "jolt"
 *   | "arc" | "spark" | "yawn" | "pop" | "push" | "rock" | "roll" | "land"
 *   | "low" | "cleared" | "over"} EventKind
 *   What happened. An `arc` is static setting out for a sleepyhead of the
 *   flock, a `push` your starting on one on the rug, and `low` the flock
 *   coming near landing, once a flock.
 */

/**
 * @typedef {object} Event Something that happened, for sound and drawing.
 * @property {EventKind} kind
 * @property {number} step The step it happened in, 0 for what a game starts with.
 * @property {number} x Where it happened, or 0 with `y` where it has no place.
 * @property {number} y
 * @property {Kind | null} sleeper The kind of sleepyhead it happened to, if to one.
 * @property {number} count The points of a `wake` and of a game that is `over`, the number of
 *   a `wave` that comes or is `cleared`, how many of the flock a `jolt` will wake, or 0.
 * @property {"spark" | "static" | "jolt" | "push" | "yawn" | "tumbler" | null} by What brought
 *   on a `wake` or a `drowsy`. Static wakes the flock, and the jolt itself those on the rug and
 *   in the air. A sleepyhead that wakes with its flock, or for want of room on the rug, has null.
 * @property {number} fromX Where an `arc` sets out from, or 0.
 * @property {number} fromY
 */

/**
 * @typedef {object} Game
 * @property {Rules} rules
 * @property {number} seed What the dice are rolled from.
 * @property {number} draws How many times the dice have been rolled.
 * @property {number} steps How many steps it has played.
 * @property {number} wave
 * @property {number} score
 * @property {boolean} over
 * @property {boolean} started Whether you have made your first move.
 * @property {{x: number, v: number, drowsy: number, wide: number, static: number,
 *   sparkIn: number, pushing: number}} you
 *   `static` is the steps of sliding it holds, `v` your slide a second, and `pushing` the side
 *   you push toward, or 0.
 * @property {{name: string, sway: Flock["sway"], amp: number, period: number,
 *   columns: number, y: number, t: number, coming: boolean, low: boolean, sink: number,
 *   whole: number, tumbleIn: number, lastIn: number,
 *   sleepers: Sleeper[]} | null} flock
 *   `sink` is how fast it sinks a second, and `low` whether it was said to be low.
 * @property {number} gap The steps left before the next flock comes.
 * @property {{x: number, y: number}[]} sparks
 * @property {{x0: number, x: number, y: number, t: number}[]} yawns
 * @property {Tumbler[]} tumblers
 * @property {{x: number, kind: Kind, pushed: number}[]} rug
 * @property {Event[]} events What has happened since the game began, oldest first, which each
 *   reader reads on from the last it saw.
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
 * Returns how many whole steps a time takes, to the nearest.
 *
 * @param {Rules} rules
 * @param {number} seconds
 * @returns {number}
 */
export function stepsOf(rules, seconds) {
  return stepsIn(seconds * 1000, rules.step * 1000);
}

/**
 * Returns how many steps of sliding fill your static.
 *
 * @param {Rules} rules
 * @returns {number}
 */
export function fullStatic(rules) {
  return stepsOf(rules, rules.staticTime);
}

/**
 * Rolls the game's dice, returning a number from 0 up to 1.
 *
 * @param {Game} game
 * @returns {number}
 */
function roll(game) {
  game.draws += 1;
  return drawAt(game.seed, game.draws);
}

/**
 * Adds an event of this step to the game's log.
 *
 * @param {Game} game
 * @param {Partial<Event> & {kind: EventKind}} event What it says; the rest it leaves empty.
 */
function log(game, event) {
  game.events.push({
    step: game.steps,
    x: 0,
    y: 0,
    sleeper: null,
    count: 0,
    by: null,
    fromX: 0,
    fromY: 0,
    ...event,
  });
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
    draws: 0,
    steps: 0,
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
    (sparks + rules.landSpare) *
    rules.landTime *
    powerOf(rules.landShrink, waves);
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
  return Math.max(0.55, powerOf(0.96, Math.max(0, Math.min(wave, 20) - from)));
}

/**
 * Returns how many steps a yawner waits for its next yawn.
 *
 * @param {Game} game
 * @returns {number}
 */
function yawnWait(game) {
  const { yawnMin, yawnMax, speed } = game.rules;
  const pace = hurry(game.wave, 2) / speed;
  const wait = yawnMin + roll(game) * (yawnMax - yawnMin);
  return stepsOf(game.rules, wait * pace);
}

/**
 * Brings the next wave's flock in above the screen.
 *
 * @param {Game} game
 */
function bringFlock(game) {
  game.wave += 1;
  const rules = game.rules;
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
        yawnIn: stepsOf(
          rules,
          (1.5 + roll(game) * rules.yawnMax) / rules.speed,
        ),
        telling: false,
        rocking: -1,
        wakeIn: -1,
        from: null,
      });
    });
  });
  game.flock = {
    name: plan.name,
    sway: plan.sway,
    amp: plan.amp,
    period: stepsOf(rules, plan.period / rules.speed),
    columns: plan.rows[0]?.length ?? 0,
    y: rules.fieldH + 0.6,
    t: 0,
    coming: true,
    low: false,
    sink: sinkOfFlock(
      rules,
      game.wave,
      sleepers.reduce((sum, sleeper) => sum + sleeper.sparks, 0),
    ),
    whole: sleepers.length,
    tumbleIn: stepsOf(
      rules,
      (rules.tumbleEvery * hurry(game.wave, 4) * 0.6) / rules.speed,
    ),
    lastIn: 0,
    sleepers,
  };
  log(game, { kind: "wave", count: game.wave });
}

/**
 * Returns where a place in the flock is on the screen.
 *
 * @param {Game} game
 * @param {Place} place
 * @returns {{x: number, y: number}}
 */
export function whereIs(game, place) {
  const flock = game.flock;
  if (!flock) return { x: 0, y: 0 };
  const lag =
    flock.sway === "ripple"
      ? place.r / 8
      : flock.sway === "counter"
        ? place.r / 2
        : 0;
  const x =
    game.rules.fieldW / 2 +
    (place.c - (flock.columns - 1) / 2) +
    flock.amp * sineOf(flock.t / flock.period - lag);
  return { x, y: flock.y + place.r };
}

/**
 * Returns the points a sleepyhead scores for waking at a height.
 *
 * @param {Rules} rules
 * @param {number} y
 * @returns {number}
 */
export function pointsAt(rules, y) {
  const band = 1 + Math.floor((y - rules.landY) / 1.7);
  return 10 * Math.max(1, Math.min(5, band));
}

/**
 * Wakes a sleepyhead of the flock, which then floats off.
 *
 * @param {Game} game
 * @param {Sleeper} sleeper
 * @param {number} times How many times over it scores.
 * @param {"spark" | "static"} by
 */
function wake(game, sleeper, times, by) {
  const flock = game.flock;
  if (!flock) return;
  const at = whereIs(game, sleeper);
  flock.sleepers = flock.sleepers.filter((other) => other !== sleeper);
  const worth =
    pointsAt(game.rules, at.y) * (sleeper.kind === "d" ? 2 : 1) * times;
  game.score += worth;
  game.tally.woken += 1;
  log(game, { kind: "wake", ...at, sleeper: sleeper.kind, count: worth, by });
}

/**
 * Sends a spark into a sleepyhead of the flock.
 *
 * One that static is on its way to is left for the static to wake, so a jolt
 * wakes as many as it says it will.
 *
 * @param {Game} game
 * @param {Sleeper} sleeper
 */
function sparkInto(game, sleeper) {
  if (sleeper.wakeIn >= 0) return;
  sleeper.sparks -= 1;
  if (sleeper.sparks <= 0) {
    wake(game, sleeper, 1, "spark");
  } else {
    sleeper.stirring = true;
    log(game, {
      kind: "stir",
      ...whereIs(game, sleeper),
      sleeper: sleeper.kind,
    });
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
 * @param {"yawn" | "tumbler"} by What reached you.
 */
function drowse(game, by) {
  const you = game.you;
  if (you.drowsy > 0 || you.wide > 0) return;
  you.drowsy = stepsOf(game.rules, game.rules.drowsyTime);
  you.static = Math.round(you.static * (1 - game.rules.drowsyLoss));
  game.tally.drowsy += 1;
  log(game, { kind: "drowsy", x: you.x, y: 0.5, by });
  if (game.rules.lives > 0 && game.tally.drowsy >= game.rules.lives) {
    game.over = true;
    log(game, { kind: "over", count: game.score });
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
    log(game, {
      kind: "wake",
      x: tumbler.x1,
      y: 0.5,
      sleeper: tumbler.kind,
    });
    return;
  }
  game.rug.push({ x: place, kind: tumbler.kind, pushed: 0 });
  game.tally.landed += 1;
  log(game, { kind: "land", x: place, y: 0.5, sleeper: tumbler.kind });
}

/**
 * Returns the sleepyhead of the flock that a jolt fired from where you are
 * strikes first: the lowest within its reach, and of 2 level with each other
 * the nearest to straight above you.
 *
 * @param {Game} game
 * @returns {Sleeper | null}
 */
function firstAbove(game) {
  /** @type {Sleeper | null} */
  let first = null;
  let lowest = Infinity;
  let nearest = Infinity;
  for (const sleeper of game.flock?.sleepers ?? []) {
    const at = whereIs(game, sleeper);
    const off = Math.abs(at.x - game.you.x);
    if (off > game.rules.joltReach) continue;
    if (at.y < lowest || (at.y === lowest && off < nearest)) {
      first = sleeper;
      lowest = at.y;
      nearest = off;
    }
  }
  return first;
}

/**
 * Returns every sleepyhead of the flock that a jolt fired from where you are
 * wakes, each with how static comes to it.
 *
 * Static runs on through every one of the first one's kind that touches. Two
 * touch when their middles are within 1.2 widths, as they are drawn, so rows
 * that have swung out of line pass less on.
 *
 * @param {Game} game
 * @returns {Map<Sleeper, {links: number, from: Sleeper | null}>} How many it runs through
 *   before each, and the last of them, or null where it comes from you.
 */
export function joltReaches(game) {
  /** @type {Map<Sleeper, {links: number, from: Sleeper | null}>} */
  const reached = new Map();
  const first = firstAbove(game);
  if (!first) return reached;
  reached.set(first, { links: 0, from: null });
  const places = new Map(
    (game.flock?.sleepers ?? [])
      .filter((sleeper) => sleeper.kind === first.kind)
      .map((sleeper) => [sleeper, whereIs(game, sleeper)]),
  );
  // A map is read on through what is added to it on the way.
  for (const [from, { links }] of reached) {
    const here = /** @type {{x: number, y: number}} */ (places.get(from));
    for (const [other, there] of places) {
      if (!reached.has(other) && isWithin(here, there, 1.2)) {
        reached.set(other, { links: links + 1, from });
      }
    }
  }
  return reached;
}

/**
 * Logs static setting out for a sleepyhead of the flock.
 *
 * @param {Game} game
 * @param {Sleeper} sleeper
 */
function logArc(game, sleeper) {
  const from = sleeper.from
    ? whereIs(game, sleeper.from)
    : { x: game.you.x, y: 1 };
  log(game, {
    kind: "arc",
    ...whereIs(game, sleeper),
    sleeper: sleeper.kind,
    fromX: from.x,
    fromY: from.y,
  });
}

/**
 * Fires your jolt: static runs along the rug, and up into the first sleepyhead
 * above you and every one of its kind that touches it.
 *
 * @param {Game} game
 */
function jolt(game) {
  const you = game.you;
  const rules = game.rules;
  const reached = joltReaches(game);
  you.static = 0;
  game.tally.jolts += 1;
  log(game, { kind: "jolt", x: you.x, y: 1, count: reached.size });
  for (const [sleeper, { links, from }] of reached) {
    // The first wakes in this very step.
    sleeper.wakeIn = 1 + links * stepsOf(rules, rules.joltStep);
    sleeper.from = from && { c: from.c, r: from.r };
    if (!from) logArc(game, sleeper);
  }
  for (const sleeper of game.rug) {
    game.score += 10;
    game.tally.woken += 1;
    game.tally.joltWakes += 1;
    log(game, {
      kind: "wake",
      x: sleeper.x,
      y: 0.5,
      sleeper: sleeper.kind,
      count: 10,
      by: "jolt",
    });
  }
  game.rug = [];
  game.yawns = game.yawns.filter(
    (yawn) => Math.abs(yawn.x - you.x) > rules.joltReach,
  );
  for (const tumbler of [...game.tumblers]) {
    if (Math.abs(tumbler.x - you.x) <= rules.joltReach) {
      game.tumblers = game.tumblers.filter((other) => other !== tumbler);
      game.score += 200;
      game.tally.woken += 1;
      game.tally.joltWakes += 1;
      log(game, {
        kind: "wake",
        x: tumbler.x,
        y: tumbler.y,
        sleeper: tumbler.kind,
        count: 200,
        by: "jolt",
      });
    }
  }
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
  game.steps += 1;

  // You.
  you.sparkIn = Math.max(0, you.sparkIn - 1);
  const drowsy = you.drowsy > 0;
  if (drowsy) {
    you.drowsy -= 1;
    if (you.drowsy === 0) {
      you.wide = stepsOf(rules, rules.wideTime);
      log(game, { kind: "wide", x: you.x, y: 0.5 });
    }
  } else {
    you.wide = Math.max(0, you.wide - 1);
  }
  {
    const full = fullStatic(rules);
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
    if (!drowsy && moved > 0.3 * rules.slide * dt && you.static < full) {
      you.static += 1;
      if (you.static >= full) log(game, { kind: "ready", x: you.x, y: 0.5 });
    }
    // Pushing a sleepyhead that is in your way wakes it.
    const pushed = you.pushing;
    you.pushing = 0;
    if (wanted !== x && move !== 0) {
      const side = Math.sign(move);
      const blocker = game.rug.find(
        (sleeper) => Math.abs(sleeper.x - (you.x + side)) < 0.02,
      );
      if (blocker) {
        blocker.pushed += 1;
        you.pushing = side;
        if (side !== pushed) {
          log(game, {
            kind: "push",
            x: blocker.x,
            y: 0.5,
            sleeper: blocker.kind,
          });
        }
        if (blocker.pushed >= stepsOf(rules, rules.pushTime)) {
          game.rug = game.rug.filter((sleeper) => sleeper !== blocker);
          game.score += 10;
          game.tally.pushed += 1;
          game.tally.woken += 1;
          log(game, {
            kind: "wake",
            x: blocker.x,
            y: 0.5,
            sleeper: blocker.kind,
            count: 10,
            by: "push",
          });
        }
      }
    }
    for (const sleeper of game.rug) {
      if (you.pushing === 0) sleeper.pushed = Math.max(0, sleeper.pushed - 1);
    }
    if (input.jolt && you.static >= full && !drowsy) jolt(game);
    if (
      input.spark &&
      !drowsy &&
      you.sparkIn <= 0 &&
      game.sparks.length < rules.sparksUp
    ) {
      game.sparks.push({ x: you.x, y: 1 });
      you.sparkIn = stepsOf(rules, rules.sparkEvery);
      game.tally.sparks += 1;
      log(game, { kind: "spark", x: you.x, y: 1 });
    }
  }

  // The flock.
  const flock = game.flock;
  if (flock) {
    flock.t += 1;
    const coming = flock.coming;
    if (coming) {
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
    }

    // Static from a jolt, running from one sleepyhead to the next. One that
    // static is on its way to stays where it is: it neither yawns nor rolls.
    const link = stepsOf(rules, rules.joltStep);
    for (const sleeper of [...flock.sleepers]) {
      if (sleeper.wakeIn < 0) continue;
      sleeper.wakeIn -= 1;
      if (sleeper.wakeIn === 0) {
        game.tally.joltWakes += 1;
        wake(game, sleeper, 2, "static");
      } else if (sleeper.wakeIn === link) {
        logArc(game, sleeper);
      }
    }

    if (!coming) {
      // Yawns.
      const yawnsUp = Math.min(4, 2 + Math.floor(game.wave / 4));
      for (const sleeper of flock.sleepers) {
        if (sleeper.kind !== "y" || sleeper.wakeIn >= 0 || rules.calm) continue;
        sleeper.yawnIn -= 1;
        if (
          !sleeper.telling &&
          sleeper.yawnIn <= stepsOf(rules, rules.yawnTell / rules.speed)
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
          log(game, { kind: "yawn", ...at, sleeper: sleeper.kind });
        }
      }

      // Tumblers rocking, then rolling out.
      flock.tumbleIn -= 1;
      const rockers = flock.sleepers.filter((sleeper) => sleeper.kind === "t");
      if (flock.tumbleIn <= 0 && rockers.length > 0 && !rules.calm) {
        flock.tumbleIn = stepsOf(
          rules,
          (rules.tumbleEvery * hurry(game.wave, 4)) / rules.speed,
        );
        const still = rockers.filter(
          (sleeper) => sleeper.rocking < 0 && sleeper.wakeIn < 0,
        );
        const pick = still[Math.floor(roll(game) * still.length)];
        if (pick) {
          pick.rocking = 0;
          log(game, {
            kind: "rock",
            ...whereIs(game, pick),
            sleeper: pick.kind,
          });
        }
      }
      // A flock's last few roll out one after another, whatever their kind.
      const few = flock.sleepers.length <= rules.lastFew;
      if (
        few &&
        !rules.calm &&
        flock.sleepers.every((sleeper) => sleeper.wakeIn < 0)
      ) {
        flock.lastIn -= 1;
        const next = flock.sleepers.find((sleeper) => sleeper.rocking < 0);
        if (next && flock.lastIn <= 0) {
          next.rocking = 0;
          flock.lastIn = stepsOf(rules, rules.lastGap / rules.speed);
          log(game, {
            kind: "rock",
            ...whereIs(game, next),
            sleeper: next.kind,
          });
        }
      }
      for (const sleeper of flock.sleepers) {
        if (sleeper.rocking < 0 || sleeper.wakeIn >= 0) continue;
        sleeper.rocking += 1;
        if (sleeper.rocking >= stepsOf(rules, rules.tumbleTell / rules.speed)) {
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
            time: stepsOf(rules, (at.y - 0.5) / fall),
            side: roll(game) < 0.5 ? -1 : 1,
            x: at.x,
            y: at.y,
          });
          log(game, { kind: "roll", ...at, sleeper: sleeper.kind });
        }
      }

      // Landing.
      const foot = Math.min(
        ...flock.sleepers.map((sleeper) => flock.y + sleeper.r),
      );
      if (!flock.low && foot < rules.landY + LOW) {
        flock.low = true;
        log(game, { kind: "low" });
      }
      if (foot <= rules.landY) {
        game.over = true;
        log(game, { kind: "over", count: game.score });
        return;
      }
    }
    if (flock.sleepers.length === 0 && game.tumblers.length === 0) {
      game.score += 100 * game.wave;
      log(game, { kind: "cleared", count: game.wave });
      game.flock = null;
      game.gap = stepsOf(rules, rules.waveGap);
      if (!rules.rugCarries) {
        for (const sleeper of game.rug) {
          log(game, {
            kind: "wake",
            x: sleeper.x,
            y: 0.5,
            sleeper: sleeper.kind,
          });
        }
        game.rug = [];
      }
    }
  } else {
    game.gap -= 1;
    if (game.gap <= 0) bringFlock(game);
  }

  // Tumblers falling.
  for (const tumbler of [...game.tumblers]) {
    tumbler.t += 1;
    const s = Math.min(1, tumbler.t / tumbler.time);
    const ease = s * s * (3 - 2 * s);
    tumbler.x =
      tumbler.x0 +
      (tumbler.x1 - tumbler.x0) * ease +
      tumbler.side * 1.1 * sineOf(s / 2);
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
    yawn.t += 1;
    yawn.y -= yawnSpeed * dt;
    yawn.x = yawn.x0 + 0.35 * sineOf(yawn.t / stepsOf(rules, 2.4));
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
      const yawn = game.yawns.find((other) => isWithin(other, spark, 0.4));
      if (yawn) {
        game.yawns = game.yawns.filter((other) => other !== yawn);
        log(game, { kind: "pop", x: yawn.x, y: yawn.y });
        spent = true;
      }
    }
    if (!spent) {
      const tumbler = game.tumblers.find((other) =>
        isWithin(other, spark, HIT),
      );
      if (tumbler) {
        game.tumblers = game.tumblers.filter((other) => other !== tumbler);
        game.score += 100;
        game.tally.woken += 1;
        game.tally.met += 1;
        log(game, {
          kind: "wake",
          x: tumbler.x,
          y: tumbler.y,
          sleeper: tumbler.kind,
          count: 100,
          by: "spark",
        });
        spent = true;
      }
    }
    if (!spent && game.flock) {
      for (const sleeper of game.flock.sleepers) {
        if (isWithin(whereIs(game, sleeper), spark, HIT)) {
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
