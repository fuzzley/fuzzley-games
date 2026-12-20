/**
 * Players made of dice, who play the rules so that one rule can be measured
 * against another.
 *
 * A bot looks at the screen only now and then, lines up a little off, and
 * misses some of what is coming at it. It is not a person.
 */

/** @import { Game, Input, Rules, Sleeper } from "./engine.mjs" */
import { newGame, room, step, touching, whereIs } from "./engine.mjs";

/**
 * @typedef {object} Player
 * @property {string} name
 * @property {number} think The time between 2 looks at the screen.
 * @property {number} aim How far off it lines up, as a spread in widths.
 * @property {number} lead How much of a swaying sleepyhead's travel it allows for, 0 to 1.
 * @property {number} pace The share of your full slide it moves at.
 * @property {number} sees Its chance of noticing a yawn or a tumbler coming at it.
 * @property {number} ahead How long before one reaches it that it can notice.
 * @property {number} idle Its chance of doing nothing until its next look.
 * @property {number} lines How near a sleepyhead must be to its line before it sparks, or 0
 *   to spark all the time.
 * @property {number} joltAt How many sleepyheads a jolt must reach before it fires one.
 * @property {boolean} knows Whether it goes for sinkers first.
 */

/** @type {readonly Player[]} */
export const PLAYERS = [
  {
    name: "New",
    think: 0.6,
    aim: 0.4,
    lead: 0,
    pace: 0.4,
    sees: 0.45,
    ahead: 0.9,
    idle: 0.3,
    lines: 0,
    joltAt: 1,
    knows: false,
  },
  {
    name: "Casual",
    think: 0.36,
    aim: 0.22,
    lead: 0.5,
    pace: 0.65,
    sees: 0.72,
    ahead: 1.2,
    idle: 0.12,
    lines: 0.7,
    joltAt: 3,
    knows: false,
  },
  {
    name: "Steady",
    think: 0.24,
    aim: 0.13,
    lead: 0.9,
    pace: 0.85,
    sees: 0.92,
    ahead: 1.5,
    idle: 0.03,
    lines: 0.4,
    joltAt: 4,
    knows: true,
  },
];

/**
 * Returns a roller of dice of its own, so a bot's luck is not the game's.
 *
 * @param {number} seed
 * @returns {() => number}
 */
function dice(seed) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns the sleepyheads of the flock with nothing under them, which a spark
 * can reach.
 *
 * @param {Game} game
 * @returns {Sleeper[]}
 */
function open(game) {
  const flock = game.flock;
  if (!flock) return [];
  return flock.sleepers.filter(
    (sleeper) =>
      !flock.sleepers.some(
        (other) => other.c === sleeper.c && other.r < sleeper.r,
      ),
  );
}

/**
 * Returns how far sideways a sleepyhead of the flock will have swung by the
 * time a spark sent now reaches its height.
 *
 * @param {Game} game
 * @param {Sleeper} sleeper
 * @returns {number}
 */
function drift(game, sleeper) {
  const flock = game.flock;
  if (!flock) return 0;
  const now = whereIs(game, sleeper);
  const kept = flock.t;
  flock.t += (now.y - 1) / game.rules.sparkSpeed;
  const later = whereIs(game, sleeper).x;
  flock.t = kept;
  return later - now.x;
}

/**
 * Returns how many sleepyheads a jolt fired from where you are would wake.
 *
 * @param {Game} game
 * @returns {number}
 */
export function joltWouldWake(game) {
  const flock = game.flock;
  if (!flock || flock.coming) return 0;
  /** @type {Sleeper | null} */
  let first = null;
  let lowest = Infinity;
  for (const sleeper of flock.sleepers) {
    const at = whereIs(game, sleeper);
    if (Math.abs(at.x - game.you.x) <= game.rules.joltReach && at.y < lowest) {
      lowest = at.y;
      first = sleeper;
    }
  }
  return first ? touching(game, first).size : 0;
}

/**
 * Returns a bot that plays one game: call it each step for what it does.
 *
 * @param {Player} player
 * @param {number} seed
 * @returns {(game: Game) => Input}
 */
export function bot(player, seed) {
  const roll = dice(seed);
  /** @returns {number} A number spread around 0, about 1 wide. */
  const bell = () => roll() + roll() + roll() + roll() - 2;
  let lookAt = 0;
  let goTo = 4.5;
  let waiting = false;
  let dodging = false;
  /** @type {Map<object, boolean>} */
  const judged = new Map();

  return (game) => {
    const you = game.you;
    const rules = game.rules;
    /** @type {Input} */
    const input = { move: 0, spark: false, jolt: false };
    if (!game.started) return { ...input, spark: true };

    if (game.t >= lookAt) {
      lookAt = game.t + player.think * (0.8 + 0.4 * roll());
      waiting = roll() < player.idle;

      // What is coming at it, and did it notice?
      /** @type {number | null} */
      let danger = null;
      for (const yawn of game.yawns) {
        const due = (yawn.y - 1) / rules.yawnSpeed;
        if (due < player.ahead && Math.abs(yawn.x0 - you.x) < 1.05) {
          if (!judged.has(yawn)) judged.set(yawn, roll() < player.sees);
          if (judged.get(yawn)) danger = yawn.x0;
        }
      }
      for (const tumbler of game.tumblers) {
        const due = tumbler.time - tumbler.t;
        if (due < player.ahead && Math.abs(tumbler.x1 - you.x) < 1.05) {
          if (!judged.has(tumbler)) judged.set(tumbler, roll() < player.sees);
          if (judged.get(tumbler)) danger = tumbler.x1;
        }
      }

      dodging = danger !== null;
      if (danger !== null) {
        const { left, right } = room(game);
        const toLeft = danger - 1.4;
        const toRight = danger + 1.4;
        const leftOk = toLeft >= left;
        const rightOk = toRight <= right;
        if (leftOk && rightOk) {
          goTo =
            Math.abs(toLeft - you.x) < Math.abs(toRight - you.x)
              ? toLeft
              : toRight;
        } else {
          goTo = leftOk ? toLeft : toRight;
        }
        waiting = false;
      } else if (!waiting) {
        const reach = open(game);
        const lowestRow = Math.min(...reach.map((sleeper) => sleeper.r));
        let best = Infinity;
        for (const sleeper of reach) {
          const at = whereIs(game, sleeper);
          let cost = Math.abs(at.x - you.x) / rules.slide;
          if (sleeper.r === lowestRow) cost -= 0.3;
          if (sleeper.rocking >= 0) cost -= 0.4;
          if (player.knows && sleeper.kind === "k") cost -= 1.5;
          if (cost < best) {
            best = cost;
            goTo =
              at.x + player.lead * drift(game, sleeper) + player.aim * bell();
          }
        }
      }
    }

    if (!waiting) {
      const most = rules.slide * rules.step * (dodging ? 1 : player.pace);
      const gap = goTo - you.x;
      input.goTo = you.x + Math.max(-most, Math.min(most, gap));
    }
    input.spark =
      player.lines === 0 ||
      open(game).some((sleeper) => {
        const at = whereIs(game, sleeper);
        return (
          Math.abs(at.x + player.lead * drift(game, sleeper) - you.x) <
          player.lines
        );
      });
    if (you.static >= 1) {
      const reach = joltWouldWake(game);
      const low = game.flock ? game.flock.y < 4 : false;
      if (
        reach >= player.joltAt ||
        game.rug.length >= 2 ||
        (low && reach > 0)
      ) {
        input.jolt = true;
      }
    }
    return input;
  };
}

/**
 * @typedef {object} Result What one game came to.
 * @property {number} wave The wave it ended in.
 * @property {number} minutes
 * @property {number} score
 * @property {number} drowsy
 * @property {number} jolts
 * @property {number} joltWakes
 * @property {number} landed
 * @property {number} pushed
 * @property {number} woken
 * @property {number} sparks
 * @property {number} met The sparks that reached a sleepyhead.
 * @property {boolean} ended Whether the flock landed before the time ran out.
 * @property {number} lowest How near the rug the flocks it woke came, on average, in widths.
 */

/**
 * Plays one game to its end, or to a limit of minutes.
 *
 * @param {Player} player
 * @param {number} seed
 * @param {Partial<Rules>} [rules]
 * @param {number} [limit] The most minutes to play.
 * @returns {Result}
 */
export function play(player, seed, rules = {}, limit = 30) {
  const game = newGame(seed, rules);
  const act = bot(player, seed * 7919 + 13);
  let wave = game.wave;
  let low = Infinity;
  let lowSum = 0;
  let waves = 0;
  while (!game.over && game.t < limit * 60) {
    step(game, act(game));
    const flock = game.flock;
    if (flock && !flock.coming && flock.sleepers.length > 0) {
      const foot =
        flock.y + Math.min(...flock.sleepers.map((sleeper) => sleeper.r));
      low = Math.min(low, foot - game.rules.landY);
    }
    if (game.wave !== wave) {
      wave = game.wave;
      if (low < Infinity) {
        lowSum += low;
        waves += 1;
      }
      low = Infinity;
    }
  }
  return {
    wave: game.wave,
    minutes: game.t / 60,
    score: game.score,
    ...game.tally,
    ended: game.over,
    lowest: waves > 0 ? lowSum / waves : 0,
  };
}
