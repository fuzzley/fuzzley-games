/**
 * Draws the board and plays what the rules hand back.
 *
 * The view keeps a fuzzball for every one at rest and moves it by time, so
 * the rules never wait for a picture and the picture never asks the rules
 * what happened.
 */

/**
 * @import { Game, LockRecord, ShakeRecord, Shape, Fall, Placed } from '../../sketch/engine.mjs'
 * @import { Palette, Op, Mood } from '../../art/fuzz.mjs'
 */

import { fallRoom, squares, turned } from "../../sketch/engine.mjs";
import { bolt, circle, fuzzball, paint, spark, tuft } from "../../art/fuzz.mjs";
import { FEEL } from "./feel.mjs";

/** A fuzzball's size, as a share of its square, falling or at rest. */
const SIZE = 0.96;

/** How much taller a fuzzball stands when a clump is about to touch it. */
const PERK = 1.12;

/** How far it bobs while it waits for the clump, as a share of its square. */
const BOB = 0.04;

/** Px kept free under the board for a line that tells the player something. */
const SAY_ROOM = 26;

/**
 * @typedef {object} Seen What the fuzzballs at rest can see.
 * @property {(number[] | null)[]} gaps The empty squares of each row, or
 *   null for a row with nothing in it.
 * @property {number} top The pile's highest row.
 * @property {Set<Sprite>} touched The fuzzballs the clump in play will come
 *   to rest on.
 * @property {boolean} snug Whether it will leave no gap under itself.
 */

/**
 * @typedef {object} Sprite A fuzzball the view draws.
 * @property {number} kind
 * @property {number} x
 * @property {number} y The row it belongs to.
 * @property {number} oy How far off that row it is drawn, in squares.
 * @property {number} sx
 * @property {number} sy
 * @property {number} scale
 * @property {number} alpha
 * @property {number} spin Degrees.
 * @property {boolean} onEnd
 * @property {Mood | null} mood A mood that overrides what the board suggests.
 * @property {number} restedAt When it last came to rest or was stirred.
 * @property {number} blinkAt When it next blinks.
 * @property {number} busyUntil When its last fall ends.
 */

/**
 * @typedef {object} Tween Something that changes over a stretch of time.
 * @property {number} from
 * @property {number} to
 * @property {(p: number) => void} step Called with 0 to 1.
 * @property {boolean} [started]
 */

/**
 * @typedef {object} Bit A loose bit on screen: a tuft, a spark or a ring.
 * @property {'tuft' | 'spark' | 'ring'} what
 * @property {number} x In squares.
 * @property {number} y
 * @property {number} vx Squares a second.
 * @property {number} vy
 * @property {number} born
 * @property {number} life
 * @property {string} color
 * @property {number} seed
 */

/**
 * @typedef {object} Bolt Static running along a row.
 * @property {number} y The row.
 * @property {number} from
 * @property {number} to When it has crossed.
 * @property {number} gone When it has faded.
 */

/**
 * @typedef {object} Popup A number that floats up from where it was earned.
 * @property {string} text
 * @property {number} x
 * @property {number} y
 * @property {number} from
 * @property {number} to
 */

/**
 * @typedef {object} SoundOptions How a sound is played.
 * @property {number} [rate] A step of the ladder, from 0.
 * @property {number} [gain]
 * @property {number} [at] Ms from now.
 */

/**
 * @typedef {(name: string, options?: SoundOptions) => void} PlaySound Plays
 *   a sound by its name.
 */

/**
 * @typedef {object} ViewOptions
 * @property {boolean} lessMotion
 * @property {PlaySound} sound
 */

const easeOut = (/** @type {number} */ p) => 1 - (1 - p) * (1 - p);
const easeIn = (/** @type {number} */ p) => p * p;

/**
 * Returns a number between 0 and 1 that is the same for the same seed.
 *
 * @param {number} seed
 * @returns {number}
 */
function chance(seed) {
  const s = Math.sin(seed * 91.17 + 13.7) * 43758.5453;
  return s - Math.floor(s);
}

export class BoardView {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {Game} game
   * @param {Palette} palette
   * @param {ViewOptions} options
   */
  constructor(canvas, game, palette, options) {
    this.canvas = canvas;
    this.ctx = /** @type {CanvasRenderingContext2D} */ (
      canvas.getContext("2d")
    );
    this.game = game;
    this.palette = palette;
    this.options = options;
    /** The view's clock, in ms. */
    this.now = 0;
    this.cell = 32;
    this.ox = 0;
    this.oy = 0;
    /** @type {(Sprite | null)[][]} */
    this.at = [];
    /** @type {Sprite[]} */
    this.leaving = [];
    /** @type {Tween[]} */
    this.tweens = [];
    /** @type {Bit[]} */
    this.bits = [];
    /** @type {Bolt[]} */
    this.bolts = [];
    /** @type {Popup[]} */
    this.popups = [];
    this.shakeWidth = 0;
    this.shakeAt = 0;
    /** Where the clump in play is drawn, off its square, in squares. */
    this.glide = { x: 0, y: 0 };
    this.lastActive = { x: 0, y: 0, id: "" };
    this.turnAt = -1e9;
    this.squeezeAt = -1e9;
    this.lookAside = { way: 0, at: -1e9 };
    /** Whether the clump in play is settling on the pile. */
    this.settling = false;
    /**
     * Whether the lanes under the clump are lit and the pile looks up at it:
     * only while the board is at rest.
     */
    this.aiming = true;
    this.asleepAll = -1;
    /** The static the rails show, which builds a wave of a chain at a time. */
    this.staticShown = 0;
    this.sync();
  }

  /** Rebuilds every fuzzball from the game's board, at rest. */
  sync() {
    this.at = this.game.grid.map((row, y) =>
      row.map((cell, x) => (cell ? this.sprite(cell.kind, x, y) : null)),
    );
    this.leaving = [];
    this.tweens = [];
    this.bolts = [];
    this.bits = [];
    this.popups = [];
    this.asleepAll = -1;
    this.staticShown = this.game.static;
    const active = this.game.active;
    this.lastActive = active
      ? { x: active.x, y: active.y, id: active.shape.id }
      : { x: 0, y: 0, id: "" };
    this.glide = { x: 0, y: 0 };
  }

  /**
   * Returns a new fuzzball at rest.
   *
   * @param {number} kind
   * @param {number} x
   * @param {number} y
   * @returns {Sprite}
   */
  sprite(kind, x, y) {
    return {
      kind,
      x,
      y,
      oy: 0,
      sx: 1,
      sy: 1,
      scale: 1,
      alpha: 1,
      spin: 0,
      onEnd: false,
      mood: null,
      restedAt: this.now - chance(x * 31 + y * 17) * FEEL.asleepAfter,
      blinkAt:
        this.now +
        FEEL.blinkFrom +
        chance(x * 7 + y * 13 + this.now) * (FEEL.blinkTo - FEEL.blinkFrom),
      busyUntil: 0,
    };
  }

  /**
   * Fits the board to the canvas.
   *
   * @param {number} width In CSS px.
   * @param {number} height
   * @param {number} ratio Device pixels to a CSS px.
   */
  resize(width, height, ratio) {
    const { rules } = this.game;
    const rows = rules.height + rules.sky;
    this.cell = Math.floor(
      Math.min(
        (width - 8) / (rules.width + 0.7),
        (height - 6 - SAY_ROOM) / (rows + 0.45),
      ),
    );
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.ratio = ratio;
    this.width = width;
    this.height = height;
    this.ox = Math.round((width - rules.width * this.cell) / 2);
    this.oy = Math.round(
      height - SAY_ROOM - rows * this.cell - 0.3 * this.cell,
    );
  }

  /**
   * Adds something that changes over a stretch of time.
   *
   * @param {number} from
   * @param {number} length
   * @param {(p: number) => void} step
   */
  tween(from, length, step) {
    this.tweens.push({ from, to: from + Math.max(1, length), step });
  }

  /**
   * Shakes the board.
   *
   * @param {number} width In CSS px.
   */
  shakeBoard(width) {
    if (this.options.lessMotion) return;
    this.shakeWidth = Math.max(this.currentShake(), width);
    this.shakeAt = this.now;
  }

  /**
   * Returns how wide the board's shake is now, in CSS px.
   *
   * @returns {number}
   */
  currentShake() {
    const width =
      this.shakeWidth *
      Math.pow(0.5, (this.now - this.shakeAt) / FEEL.shakeHalves);
    return width < 0.05 ? 0 : width;
  }

  /**
   * Scatters tufts of fluff from a square.
   *
   * @param {number} x
   * @param {number} y
   * @param {string} color
   * @param {number} count
   * @param {number} at When.
   */
  fluff(x, y, color, count, at) {
    const n = this.options.lessMotion ? Math.ceil(count / 4) : count;
    for (let i = 0; i < n; i++) {
      const seed = x * 97 + y * 57 + i * 13 + at;
      const a = chance(seed) * Math.PI * 2;
      const speed = 1.2 + 2.2 * chance(seed + 1);
      this.bits.push({
        what: "tuft",
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 1.2,
        born: at,
        life: 420 + 260 * chance(seed + 2),
        color,
        seed,
      });
    }
  }

  /**
   * Plays a clump coming to rest and everything it set off, and returns how
   * long until the board is at rest again.
   *
   * @param {LockRecord} record
   * @param {boolean} dropped Whether it was dropped, not set down.
   * @returns {number}
   */
  lock(record, dropped) {
    const { palette } = this;
    for (const c of record.placed) {
      const s = this.sprite(c.kind, c.x, c.y);
      s.restedAt = this.now;
      this.at[c.y][c.x] = s;
      this.land(s, this.now, dropped ? 1 : 0.6);
      if (dropped && record.dropped >= 3) {
        this.fluff(c.x, c.y + 0.4, palette.kinds[c.kind - 1], 1, this.now);
      }
    }
    this.stir(record.placed);
    let t = this.now + (record.waves.length > 0 ? 50 : 0);
    record.waves.forEach((wave, i) => {
      const rise = t + FEEL.frizzHold;
      this.popups.push({
        text: `+${wave.score.toLocaleString("en-US")}`,
        x: this.game.rules.width / 2,
        y: wave.rows[0] - 0.2,
        from: rise,
        to: rise + 800,
      });
      if (i > 0) {
        this.popups.push({
          text: `×${i + 1}`,
          x: this.game.rules.width / 2,
          y: wave.rows[0] - 1.1,
          from: t,
          to: rise + 800,
        });
        this.options.sound("chain", { at: t - this.now });
      }
      this.tween(rise, 1, () => {
        this.staticShown = Math.min(
          this.game.rules.shakeCost,
          this.staticShown + wave.static,
        );
      });
      t = this.clear(wave.rows, wave.cleared, wave.falls, t, i);
    });
    this.tween(t, 1, () => {
      this.staticShown = this.game.static;
    });
    return t - this.now;
  }

  /**
   * Plays rows clearing and what falls after, from a time, and returns when
   * the board is at rest.
   *
   * @param {number[]} rows
   * @param {Placed[]} cleared
   * @param {Fall[]} falls
   * @param {number} t
   * @param {number} step The wave's place in a chain, from 0.
   * @returns {number}
   */
  clear(rows, cleared, falls, t, step) {
    const { palette, options } = this;
    const width = this.game.rules.width;
    const crossed = t + width * FEEL.sparkSquare;
    for (const y of rows) {
      this.bolts.push({ y, from: t, to: crossed, gone: crossed + 140 });
    }
    options.sound("crackle", { at: t - this.now });
    const count = Math.min(rows.length, 4);
    const firstHop = t + FEEL.frizzHold;
    options.sound(`row-${count}`, { at: firstHop - this.now, rate: step });
    this.tween(firstHop, 1, () => this.shakeBoard(FEEL.rowShake[count - 1]));
    for (const c of cleared) {
      const s = this.at[c.y][c.x];
      if (!s) continue;
      this.at[c.y][c.x] = null;
      this.leaving.push(s);
      const reached = t + c.x * FEEL.sparkSquare;
      this.tween(reached, 1, () => {
        s.onEnd = true;
        s.mood = "wide";
      });
      const from = reached + FEEL.frizzHold;
      this.tween(from, 1, () => {
        s.mood = "happy";
        this.fluff(c.x, c.y, palette.kinds[c.kind - 1], FEEL.tufts, from);
      });
      if (c.y === rows[0]) {
        options.sound("hop", {
          at: from - this.now,
          rate: step,
          gain: 0.7 + 0.04 * c.x,
        });
      }
      this.tween(from, FEEL.hop, (p) => {
        const swell = options.lessMotion ? 1 : FEEL.hopSwell;
        s.scale = 1 + (swell - 1) * easeOut(p);
        s.oy = options.lessMotion ? 0 : -FEEL.hopRise * easeOut(p);
        s.alpha = p < 0.3 ? 1 : 1 - (p - 0.3) / 0.7;
        if (p >= 1) this.leaving = this.leaving.filter((l) => l !== s);
      });
    }
    const fallAt = crossed + FEEL.frizzHold + FEEL.hop + FEEL.beforeFall;
    const end = this.fallAll(falls, fallAt, false);
    return Math.max(end, fallAt) + FEEL.betweenWaves;
  }

  /**
   * Plays groups falling, in the order the rules moved them, and returns
   * when the last has landed.
   *
   * @param {Fall[]} falls
   * @param {number} t
   * @param {boolean} tumbling Whether each is a lone fuzzball let go by a
   *   shake.
   * @returns {number}
   */
  fallAll(falls, t, tumbling) {
    let end = t;
    let sounds = 0;
    falls.forEach((fall, i) => {
      /** @type {Sprite[]} */
      const moved = [];
      for (const c of fall.cells) {
        const s = this.at[c.y][c.x];
        if (!s) continue;
        this.at[c.y][c.x] = null;
        moved.push(s);
      }
      for (const s of moved) {
        s.y += fall.by;
        s.oy -= fall.by;
        this.at[s.y][s.x] = s;
      }
      const wait = tumbling ? chance(i * 5 + t) * FEEL.letGo : 0;
      const from = Math.max(t + wait, ...moved.map((s) => s.busyUntil));
      const length =
        FEEL.fallBase + FEEL.fallPer * Math.pow(fall.by, FEEL.fallPower);
      const way = chance(i * 11 + t) < 0.5 ? -1 : 1;
      for (const s of moved) {
        let last = 0;
        s.busyUntil = from + length;
        this.tween(from, length, (p) => {
          const now = easeIn(p);
          s.oy += fall.by * (now - last);
          last = now;
          s.sy = 1 + 0.06 * Math.sin(Math.PI * p);
          if (tumbling && !this.options.lessMotion) {
            s.spin = way * 90 * fall.by * (1 - p);
          }
          if (p >= 1) {
            s.spin = 0;
            s.restedAt = this.now;
            this.land(s, this.now, 0.8);
          }
        });
      }
      if (sounds < 6 || !tumbling) {
        this.options.sound(tumbling ? "tumble" : "land", {
          at: from + length - this.now,
          gain: tumbling ? 0.8 : 0.9,
          rate: tumbling ? chance(i) * 3 : 0,
        });
        sounds++;
      } else if (i % 3 === 0) {
        this.options.sound("tumble", {
          at: from + length - this.now,
          gain: 0.6,
          rate: chance(i) * 3,
        });
      }
      end = Math.max(end, from + length);
    });
    return end;
  }

  /**
   * Squashes a fuzzball as it lands, and lets it spring back.
   *
   * @param {Sprite} s
   * @param {number} from
   * @param {number} weight How hard it landed, 0 to 1.
   */
  land(s, from, weight) {
    const depth = FEEL.squash * weight;
    this.tween(from, FEEL.squashTime, (p) => {
      const spring =
        p < 0.27
          ? easeOut(p / 0.27)
          : Math.cos(((p - 0.27) / 0.73) * Math.PI * 1.5) *
            (1 - (p - 0.27) / 0.73);
      s.sy = 1 - depth * spring;
      s.sx = 1 + depth * 0.6 * spring;
      if (p >= 1) {
        s.sx = 1;
        s.sy = 1;
      }
    });
    s.blinkAt = from + 40;
  }

  /**
   * Wakes the fuzzballs next to some squares.
   *
   * @param {Placed[]} cells
   */
  stir(cells) {
    for (const c of cells) {
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [0, 0],
      ]) {
        const s = this.at[c.y + dy]?.[c.x + dx];
        if (s) s.restedAt = this.now;
      }
    }
  }

  /**
   * Plays a shake, and returns how long until the board is at rest again.
   *
   * @param {ShakeRecord} record
   * @returns {number}
   */
  shake(record) {
    const { options } = this;
    options.sound("shake");
    this.staticShown = 0;
    this.shakeBoard(FEEL.shakeWidth);
    const rattleEnd =
      this.now + (options.lessMotion ? 120 : FEEL.shakeTime * 0.5);
    for (const row of this.at) {
      for (const s of row) {
        if (!s) continue;
        s.onEnd = true;
        s.mood = "wide";
        s.restedAt = this.now + 4000;
        this.tween(rattleEnd, 1, () => {
          s.onEnd = false;
          s.mood = null;
        });
      }
    }
    this.tween(this.now, FEEL.shakeTime * 0.5, () => {
      this.shakeBoard(FEEL.shakeWidth);
    });
    let t = this.fallAll(record.falls, rattleEnd, true) + 120;
    if (record.rows.length > 0) {
      this.popups.push({
        text: `+${record.score.toLocaleString("en-US")}`,
        x: this.game.rules.width / 2,
        y: record.rows[0] - 0.2,
        from: t + FEEL.frizzHold,
        to: t + FEEL.frizzHold + 800,
      });
      t = this.clear(record.rows, record.cleared, record.settle, t, 0);
    }
    return t - this.now;
  }

  /**
   * Plays the end of a game: the pile nods off, the nearest to where the
   * clumps came in first.
   *
   * @returns {number} How long it takes.
   */
  nodOff() {
    this.asleepAll = this.now;
    this.options.sound("over");
    const { rules } = this.game;
    const far = Math.hypot(rules.width / 2, rules.height);
    return far * FEEL.nodOff + 500;
  }

  /**
   * Returns how far a square is from where the clumps come in, in squares.
   *
   * @param {number} x
   * @param {number} y
   * @returns {number}
   */
  fromEntry(x, y) {
    const { rules } = this.game;
    return Math.hypot(x - (rules.width - 1) / 2, y - rules.sky);
  }

  /**
   * Marks that the clump in play turned, squeezing or not.
   *
   * @param {boolean} squeezed
   */
  turned(squeezed) {
    this.turnAt = this.now;
    if (squeezed) this.squeezeAt = this.now;
  }

  /**
   * Marks that the clump in play moved sideways.
   *
   * @param {number} way
   */
  slid(way) {
    this.lookAside = { way, at: this.now };
  }

  /**
   * Moves the view's clock on.
   *
   * @param {number} ms
   */
  advance(ms) {
    this.now += ms;
    const { now } = this;
    for (const tween of this.tweens) {
      if (now < tween.from) continue;
      tween.step(Math.min(1, (now - tween.from) / (tween.to - tween.from)));
    }
    this.tweens = this.tweens.filter((tween) => now < tween.to);
    this.bits = this.bits.filter((b) => now < b.born + b.life);
    this.bolts = this.bolts.filter((b) => now < b.gone);
    this.popups = this.popups.filter((p) => now < p.to);
    const active = this.game.active;
    if (active) {
      const last = this.lastActive;
      if (last.id === active.shape.id) {
        this.glide.x += last.x - active.x;
        this.glide.y += last.y - active.y;
      } else {
        this.glide = { x: 0, y: -0.6 };
      }
      if (Math.abs(this.glide.y) > 3)
        this.glide.y = Math.sign(this.glide.y) * 3;
      this.lastActive = { x: active.x, y: active.y, id: active.shape.id };
    } else {
      this.lastActive = { x: 0, y: 0, id: "" };
    }
    const keep = Math.exp(-ms / FEEL.glide);
    this.glide.x *= keep;
    this.glide.y *= keep;
  }

  /**
   * Returns whether anything is still moving.
   *
   * @returns {boolean}
   */
  busy() {
    return this.tweens.length > 0 || this.bolts.length > 0;
  }

  /**
   * Returns how far a fuzzball has nodded off at the end of a game, if it has
   * begun to.
   *
   * @param {number} x
   * @param {number} y
   * @returns {'blink' | 'asleep' | null}
   */
  nodding(x, y) {
    if (this.asleepAll < 0) return null;
    const at = this.asleepAll + this.fromEntry(x, y) * FEEL.nodOff;
    if (this.now >= at + FEEL.blink) return "asleep";
    return this.now >= at ? "blink" : null;
  }

  /**
   * Returns the mood and gaze of a fuzzball at rest, from what is around it.
   *
   * @param {Sprite} s
   * @param {Seen} board
   * @returns {{ mood: Mood, look: [number, number] }}
   */
  moodOf(s, board) {
    const { now } = this;
    const nod = this.nodding(s.x, s.y);
    if (nod) return { mood: nod, look: [0, 0] };
    if (s.mood) return { mood: s.mood, look: [0, 0] };
    if (now >= s.blinkAt && now < s.blinkAt + FEEL.blink) {
      return { mood: "blink", look: [0, 0] };
    }
    if (now >= s.blinkAt + FEEL.blink) {
      s.blinkAt =
        now +
        FEEL.blinkFrom +
        chance(s.x * 3 + s.y * 5 + now) * (FEEL.blinkTo - FEEL.blinkFrom);
    }
    // What tells the player where a clump lands comes before worry.
    if (board.touched.has(s)) {
      return { mood: board.snug ? "happy" : "rest", look: [0, -1] };
    }
    const rim = this.game.rules.sky;
    if (board.top <= rim + FEEL.nearRim - 1 && s.y <= board.top + 1) {
      return { mood: "worried", look: [0, -0.6] };
    }
    const gaps = board.gaps[s.y];
    if (gaps && gaps.length === 1) {
      const dx = gaps[0] - s.x;
      return { mood: "rest", look: [Math.sign(dx), 0] };
    }
    const covered = this.at[s.y - 2]?.[s.x] && this.at[s.y - 1]?.[s.x];
    if (covered && now - s.restedAt > FEEL.asleepAfter) {
      return { mood: "asleep", look: [0, 0] };
    }
    return { mood: "rest", look: [0, 0] };
  }

  /** Draws a frame. */
  draw() {
    const { ctx, palette, game, cell, now } = this;
    const { rules } = game;
    const rows = rules.height + rules.sky;
    const ratio = this.ratio ?? 1;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, this.width ?? 0, this.height ?? 0);
    const wide = this.currentShake();
    const shakeX = wide
      ? (wide / 2) * Math.sin(now / 17) * (chance(Math.floor(now / 34)) + 0.5)
      : 0;
    const shakeY = wide ? (wide / 3) * Math.cos(now / 13) : 0;
    ctx.save();
    ctx.translate(this.ox + shakeX, this.oy + shakeY);
    const px = (/** @type {number} */ x) => (x + 0.5) * cell;
    const py = (/** @type {number} */ y) => (y + 0.5) * cell;

    // The board's ground: a tray open at the top, with a lane a column.
    const top = rules.sky * cell;
    const bw = rules.width * cell;
    const bh = rules.height * cell;
    const rail = Math.max(4, Math.round(cell * 0.16));
    ctx.fillStyle = palette.board;
    ctx.fillRect(0, top, bw, bh);
    ctx.fillStyle = palette.lane;
    for (let x = 1; x < rules.width; x += 2) {
      ctx.fillRect(x * cell, top, cell, bh);
    }
    const { active } = game;
    // The lanes under the clump are lit. Nothing is drawn where it will land:
    // the fuzzballs it will touch say so themselves.
    /** @type {Set<Sprite>} */
    const touched = new Set();
    let snug = false;
    if (active && this.aiming) {
      ctx.fillStyle = palette.aim;
      const cells = squares(active);
      const cols = new Set(cells.map(([x]) => x));
      for (const x of cols) ctx.fillRect(x * cell, top, cell, bh);
      const room = fallRoom(game, active);
      snug = true;
      for (const x of cols) {
        const lowest = Math.max(
          ...cells.filter((c) => c[0] === x).map((c) => c[1]),
        );
        const below = lowest + room + 1;
        const s = this.at[below]?.[x];
        if (s) touched.add(s);
        else if (below < rows) snug = false;
      }
    }
    // The rails static runs between, and the floor.
    ctx.fillStyle = palette.rim;
    this.bar(-rail, top - cell * 1.1, rail, bh + cell * 1.1 + rail, rail / 2);
    this.bar(bw, top - cell * 1.1, rail, bh + cell * 1.1 + rail, rail / 2);
    this.bar(-rail, top + bh, bw + 2 * rail, rail, rail / 2);
    // Static climbs the rails as it builds, and sparks at their tops when full.
    const share = Math.min(1, this.staticShown / rules.shakeCost);
    const railTop = top - cell * 1.1;
    const railLength = bh + cell * 1.1;
    const full = share >= 1;
    if (share > 0) {
      ctx.fillStyle = palette.spark;
      ctx.globalAlpha = full ? 1 : 0.8;
      const filled = railLength * share;
      this.bar(-rail, railTop + railLength - filled, rail, filled, rail / 2);
      this.bar(bw, railTop + railLength - filled, rail, filled, rail / 2);
      ctx.globalAlpha = 1;
    }
    const knob = [
      { d: circle(0, 0, 0.5), fill: full ? palette.spark : palette.rim },
    ];
    paint(ctx, knob, -rail / 2, railTop, rail * 1.9);
    paint(ctx, knob, bw + rail / 2, railTop, rail * 1.9);
    if (full) {
      const flick = this.options.lessMotion ? 0 : Math.floor(now / 140) % 3;
      for (const x of [-rail / 2, bw + rail / 2]) {
        const lean = x < 0 ? -1 : 1;
        paint(
          ctx,
          spark(palette, 0.2),
          x + lean * cell * (0.22 + 0.05 * flick),
          railTop - cell * (0.2 + 0.07 * flick),
          cell,
        );
      }
    }
    // The rim: the line the pile must stay under.
    ctx.strokeStyle = palette.rim;
    ctx.lineWidth = Math.max(1, cell * 0.04);
    ctx.setLineDash([cell * 0.12, cell * 0.2]);
    ctx.beginPath();
    ctx.moveTo(0, top);
    ctx.lineTo(bw, top);
    ctx.stroke();
    ctx.setLineDash([]);

    // What the fuzzballs at rest can see.
    /** @type {(number[] | null)[]} */
    const gaps = [];
    let pileTop = rows;
    for (let y = 0; y < rows; y++) {
      const empty = [];
      for (let x = 0; x < rules.width; x++) {
        if (!this.at[y][x]) empty.push(x);
      }
      gaps.push(empty.length === rules.width ? null : empty);
      if (empty.length < rules.width && y < pileTop) pileTop = y;
    }
    /** @type {Seen} */
    const board = { gaps, top: pileTop, touched, snug };

    // Fuzzballs at rest.
    for (let y = rows - 1; y >= 0; y--) {
      for (let x = 0; x < rules.width; x++) {
        const s = this.at[y][x];
        if (s) this.drawSprite(s, board, true);
      }
    }
    for (const s of this.leaving) this.drawSprite(s, board, false);

    // The clump in play.
    if (active) {
      const sinceTurn = now - this.turnAt;
      const pop =
        sinceTurn < FEEL.turnTime
          ? FEEL.turnPop +
            (1 - FEEL.turnPop) * easeOut(sinceTurn / FEEL.turnTime)
          : 1;
      const sinceSqueeze = now - this.squeezeAt;
      const squeeze =
        sinceSqueeze < 160
          ? 0.14 * Math.sin((Math.PI * sinceSqueeze) / 160)
          : 0;
      const aside =
        now - this.lookAside.at < 220 ? this.lookAside.way * 0.7 : 0;
      const breath = this.settling ? 0.03 * Math.sin(now / 60) : 0;
      for (const [x, y] of squares(active)) {
        const cx = px(x + this.glide.x);
        const cy = py(y + this.glide.y);
        // A clump the game ended on nods off with the pile.
        const nod = this.nodding(x, y);
        const ops = fuzzball(palette, active.shape.kind, {
          mood: nod ?? (this.settling ? "happy" : "rest"),
          look: nod ? [0, 0] : [aside, 1],
        });
        paint(
          ctx,
          ops,
          cx,
          cy,
          cell * SIZE * pop * (1 - squeeze),
          cell * SIZE * pop * (1 + squeeze * 0.6 + breath),
        );
      }
    }

    // Static along the rows.
    for (const b of this.bolts) {
      if (now < b.from) continue;
      const p = Math.min(1, (now - b.from) / (b.to - b.from));
      const fade = now > b.to ? 1 - (now - b.to) / (b.gone - b.to) : 1;
      const head = -0.4 + (rules.width + 0.8) * p;
      const flicker = this.options.lessMotion ? 0 : Math.floor(now / 45);
      ctx.save();
      ctx.translate(0, py(b.y));
      ctx.scale(cell, cell);
      ctx.globalAlpha = fade;
      ctx.strokeStyle = palette.spark;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 0.075;
      ctx.stroke(new Path2D(bolt(-0.1, 0, head, 0, b.y * 7 + flicker, 0.22)));
      ctx.restore();
      if (p < 1) paint(ctx, spark(palette, 0.22), head * cell, py(b.y), cell);
    }

    // Loose bits.
    for (const b of this.bits) {
      if (now < b.born) continue;
      const age = (now - b.born) / 1000;
      const p = (now - b.born) / b.life;
      const slow = 1 - Math.exp(-age * 5);
      const x = b.x + (b.vx * slow) / 5;
      const y = b.y + (b.vy * slow) / 5 + 0.9 * age * age;
      paint(ctx, tuft(b.color, b.seed), px(x), py(y), cell, cell, 1 - p * p);
    }

    // Numbers earned.
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const p of this.popups) {
      if (now < p.from) continue;
      const t = (now - p.from) / (p.to - p.from);
      ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      ctx.font = `700 ${Math.round(cell * 0.62)}px system-ui, sans-serif`;
      ctx.lineWidth = cell * 0.12;
      ctx.strokeStyle = palette.page;
      ctx.fillStyle = palette.ink;
      const y = py(p.y) - easeOut(t) * cell * 0.7;
      ctx.strokeText(p.text, p.x * cell, y);
      ctx.fillText(p.text, p.x * cell, y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /**
   * Fills a bar with rounded ends.
   *
   * @param {number} x
   * @param {number} y
   * @param {number} w
   * @param {number} h
   * @param {number} r
   */
  bar(x, y, w, h, r) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  /**
   * Draws a fuzzball of the pile.
   *
   * @param {Sprite} s
   * @param {Seen} board
   * @param {boolean} resting Whether it is on the pile, not hopping off it.
   */
  drawSprite(s, board, resting) {
    const { ctx, palette, cell } = this;
    const cx = (s.x + 0.5) * cell;
    const cy = (s.y + s.oy + 0.5) * cell;
    const { mood, look } = this.moodOf(s, board);
    const ops = fuzzball(palette, s.kind, { mood, look, onEnd: s.onEnd });
    // One the clump will touch stands a little taller, and bobs.
    const waits = board.touched.has(s) && !this.options.lessMotion;
    const perk = waits ? PERK : 1;
    const bob = waits ? BOB * cell * (1 + Math.sin(this.now / 130)) : 0;
    const size = cell * SIZE * s.scale;
    const sy = s.sy * perk;
    const foot = resting ? (1 - sy) * cell * 0.4 - bob : 0;
    if (s.spin) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((s.spin * Math.PI) / 180);
      paint(ctx, ops, 0, 0, size * s.sx, size * s.sy, s.alpha);
      ctx.restore();
    } else {
      paint(ctx, ops, cx, cy + foot, size * s.sx, size * sy, s.alpha);
    }
  }
}

/**
 * Draws the clumps still to come this round, small and in rows.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {Palette} palette
 * @param {Shape[]} shapes In an order that says nothing of who comes first.
 * @param {number} ratio Device pixels to a CSS px.
 */
export function drawWaiting(canvas, palette, shapes, ratio) {
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  const w = canvas.clientWidth || canvas.width / ratio;
  const h = canvas.clientHeight || canvas.height / ratio;
  if (canvas.width !== Math.round(w * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const boxes = shapes.map((shape) => {
    const cells = turned(shape, 0);
    const xs = cells.map((c) => c[0]);
    const ys = cells.map((c) => c[1]);
    return {
      shape,
      cells,
      left: Math.min(...xs),
      top: Math.min(...ys),
      cols: Math.max(...xs) - Math.min(...xs) + 1,
      rows: Math.max(...ys) - Math.min(...ys) + 1,
    };
  });
  const gap = 0.9;
  /**
   * Returns the clumps in rows no wider than the canvas.
   *
   * @param {number} size A square's side.
   * @returns {(typeof boxes)[]}
   */
  const rowsAt = (size) => {
    /** @type {(typeof boxes)[]} */
    const out = [[]];
    let used = 0;
    for (const box of boxes) {
      if (used > 0 && (used + box.cols) * size > w) {
        out.push([]);
        used = 0;
      }
      out[out.length - 1].push(box);
      used += box.cols + gap;
    }
    return out;
  };
  // The biggest square that lets every clump fit: in 1 row if they can, and
  // in 2 if not.
  let cell = Math.floor(h / 2.3);
  let laid = rowsAt(cell);
  while (cell > 4 && laid.length * cell * 2.2 > h) {
    cell--;
    laid = rowsAt(cell);
  }
  const lineTall = cell * 2.2;
  const topOf = (h - laid.length * lineTall) / 2;
  laid.forEach((line, i) => {
    let x = 0;
    for (const box of line) {
      const y = topOf + i * lineTall + ((2 - box.rows) * cell) / 2 + cell * 0.1;
      for (const [cx, cy] of box.cells) {
        paint(
          ctx,
          fuzzball(palette, box.shape.kind, {}),
          x + (cx - box.left + 0.5) * cell,
          y + (cy - box.top + 0.5) * cell,
          cell,
          cell,
        );
      }
      x += (box.cols + gap) * cell;
    }
  });
}

/**
 * Draws a shape small, for the pocket.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {Palette} palette
 * @param {Shape | null} shape
 * @param {number} ratio Device pixels to a CSS px.
 * @param {boolean} [dim] Whether it can't be used now.
 */
export function drawPreview(canvas, palette, shape, ratio, dim = false) {
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  const w = canvas.clientWidth || canvas.width / ratio;
  const h = canvas.clientHeight || canvas.height / ratio;
  if (canvas.width !== Math.round(w * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  if (!shape) return;
  const cells = turned(shape, 0);
  const xs = cells.map((c) => c[0]);
  const ys = cells.map((c) => c[1]);
  const cols = Math.max(...xs) - Math.min(...xs) + 1;
  const rows = Math.max(...ys) - Math.min(...ys) + 1;
  const cell = Math.min(w / 4.2, h / 2.3);
  const left = (w - cols * cell) / 2 - Math.min(...xs) * cell;
  const top = (h - rows * cell) / 2 - Math.min(...ys) * cell;
  for (const [x, y] of cells) {
    paint(
      ctx,
      fuzzball(palette, shape.kind, {}),
      left + (x + 0.5) * cell,
      top + (y + 0.5) * cell,
      cell,
      cell,
      dim ? 0.4 : 1,
    );
  }
}
