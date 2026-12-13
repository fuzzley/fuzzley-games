/**
 * Runs a game by the clock: how a clump falls and settles, what each key and
 * touch does, and which sound goes with it.
 */

/**
 * @import { Palette } from '../../art/fuzz.mjs'
 * @import { PlaySound } from './view.mjs'
 */

import {
  canShake,
  drop,
  entry,
  fall,
  fallRoom,
  fallTime,
  move,
  newGame,
  rest,
  shake,
  shapeById,
  shapesAt,
  squares,
  turn,
  usePocket,
} from "../../sketch/engine.mjs";
import { FEEL } from "./feel.mjs";
import { BoardView } from "./view.mjs";

/**
 * @typedef {'ready' | 'play' | 'busy' | 'paused' | 'over'} Phase Where a
 *   game stands. It is `busy` while what a rest or a shake set off still
 *   plays: the clump can be moved, and waits to fall.
 */

/**
 * @typedef {object} PlaySettings
 * @property {boolean} lessMotion
 * @property {boolean} relaxed Clumps wait for the player and never fall on
 *   their own.
 * @property {boolean} flickDrops Whether a flick down drops the clump.
 * @property {'swipe' | 'tap' | 'buttons'} touch
 */

/**
 * @typedef {object} PlayOptions
 * @property {HTMLCanvasElement} canvas
 * @property {Palette} palette
 * @property {PlaySettings} settings
 * @property {PlaySound} sound
 * @property {() => void} changed Called when anything the page shows may
 *   have changed.
 * @property {(text: string) => void} say Called with a line worth telling
 *   the player.
 */

export class Play {
  /**
   * @param {PlayOptions} options
   */
  constructor(options) {
    this.options = options;
    this.settings = options.settings;
    /** @type {Phase} */
    this.phase = "ready";
    /** @type {Phase} */
    this.phaseBeforePause = "play";
    this.game = newGame({}, 1);
    this.view = new BoardView(options.canvas, this.game, options.palette, {
      lessMotion: options.settings.lessMotion,
      sound: options.sound,
    });
    this.settledAt = 0;
    this.fallClock = 0;
    this.settleClock = 0;
    this.settleMoves = 0;
    this.dropWaiting = false;
    this.overAt = -1;
    this.nearRim = false;
    /** @type {{ left: number, right: number, down: boolean }} */
    this.held = { left: -1, right: -1, down: false };
    /** @type {{ id: number, x: number, y: number, at: number, lastX: number, lastY: number, axis: '' | 'x' | 'down' | 'up' | 'done', trail: { at: number, y: number }[] } | null} */
    this.touch = null;
    this.clock = 0;
  }

  /**
   * Starts a new game.
   *
   * @param {number} seed
   */
  start(seed) {
    this.game = newGame({}, seed);
    this.view.game = this.game;
    this.view.sync();
    this.phase = "play";
    this.fallClock = 0;
    this.settleClock = 0;
    this.settleMoves = 0;
    this.dropWaiting = false;
    this.overAt = -1;
    this.nearRim = false;
    this.options.sound("start");
    this.options.changed();
  }

  /** Stops the clock, or starts it again. */
  pause() {
    if (this.phase === "play" || this.phase === "busy") {
      this.phaseBeforePause = this.phase;
      this.phase = "paused";
      this.held = { left: -1, right: -1, down: false };
      this.options.sound("pause");
    } else if (this.phase === "paused") {
      this.phase = this.phaseBeforePause;
      this.options.sound("resume");
    }
    this.options.changed();
  }

  /**
   * Moves the game on by some time.
   *
   * @param {number} ms
   */
  step(ms) {
    if (this.phase === "paused" || this.phase === "ready") return;
    this.clock += ms;
    this.view.aiming = this.phase === "play";
    this.view.advance(ms);
    if (this.phase === "over") return;
    if (this.phase === "busy" && this.view.now >= this.settledAt) {
      if (this.game.over) {
        this.phase = "over";
        this.overAt = this.clock + this.view.nodOff();
        this.options.changed();
        return;
      }
      this.phase = "play";
      this.fallClock = 0;
      if (this.dropWaiting) {
        this.dropWaiting = false;
        this.dropNow();
        return;
      }
    }
    this.keys(ms);
    if (this.phase === "play") this.gravity(ms);
  }

  /**
   * Lets the clump fall and settle as time passes.
   *
   * @param {number} ms
   */
  gravity(ms) {
    const { game, settings } = this;
    if (!game.active) return;
    if (fallRoom(game) === 0) {
      if (settings.relaxed) {
        this.view.settling = false;
        return;
      }
      this.view.settling = true;
      this.settleClock += ms;
      if (this.settleClock >= FEEL.settle) this.comeToRest(false);
      return;
    }
    this.view.settling = false;
    this.settleClock = 0;
    const every = this.held.down
      ? FEEL.softRow
      : settings.relaxed
        ? Infinity
        : fallTime(game.rules, game.level);
    this.fallClock += ms;
    while (this.fallClock >= every) {
      this.fallClock -= every;
      if (!fall(game)) break;
      if (this.held.down) this.options.sound("step");
    }
  }

  /**
   * Repeats a held arrow key.
   *
   * @param {number} ms
   */
  keys(ms) {
    for (const side of /** @type {const} */ (["left", "right"])) {
      if (this.held[side] < 0) continue;
      const before = this.held[side];
      this.held[side] += ms;
      const after = this.held[side];
      if (after < FEEL.keyDelay) continue;
      const repeats =
        Math.floor((after - FEEL.keyDelay) / FEEL.keyRepeat) -
        Math.floor(Math.max(-1, (before - FEEL.keyDelay) / FEEL.keyRepeat));
      for (let i = 0; i < repeats; i++) this.slide(side === "left" ? -1 : 1);
    }
  }

  /**
   * Returns whether the clump can be moved, turned or pocketed now.
   *
   * @returns {boolean}
   */
  movable() {
    return (this.phase === "play" || this.phase === "busy") && !this.game.over;
  }

  /**
   * Puts the settling off after a move, a few times for each clump.
   *
   * @param {boolean} onPile Whether the clump was on the pile before it
   *   moved. One in the air has no settling to put off.
   */
  stirred(onPile) {
    if (!onPile) return;
    if (this.settleMoves < FEEL.settleMoves) {
      this.settleMoves++;
      this.settleClock = 0;
    }
  }

  /**
   * Moves the clump a column.
   *
   * @param {number} way -1 for left.
   * @returns {boolean} Whether it moved.
   */
  slide(way) {
    if (!this.movable()) return false;
    const onPile = fallRoom(this.game) === 0;
    if (!move(this.game, way)) return false;
    this.view.slid(way);
    this.options.sound("move");
    this.stirred(onPile);
    return true;
  }

  /**
   * Turns the clump a quarter.
   *
   * @param {1 | -1} way 1 for clockwise.
   */
  turn(way) {
    if (!this.movable()) return;
    const onPile = fallRoom(this.game) === 0;
    const nudge = turn(this.game, way);
    if (!nudge) {
      this.options.sound("refuse");
      return;
    }
    const squeezed = nudge[0] !== 0 || nudge[1] !== 0;
    this.view.turned(squeezed);
    this.options.sound(squeezed ? "squeeze" : "turn");
    this.stirred(onPile);
  }

  /** Moves the clump down a row, or sets it down if it is on the pile. */
  down() {
    if (this.phase !== "play") return;
    if (fall(this.game)) {
      this.fallClock = 0;
      this.options.sound("step");
    } else if (this.settings.relaxed) {
      this.comeToRest(false);
    }
  }

  /** Drops the clump onto the pile. */
  dropNow() {
    if (this.phase === "busy") {
      this.dropWaiting = true;
      return;
    }
    if (this.phase !== "play") return;
    this.comeToRest(true);
  }

  /** Tucks the clump in the pocket, or swaps it with the one there. */
  pocket() {
    if (!this.movable()) return;
    if (!usePocket(this.game)) {
      this.options.sound("refuse");
      return;
    }
    this.options.sound("pocket");
    this.fallClock = 0;
    this.settleClock = 0;
    this.settleMoves = 0;
    if (this.game.over) this.end();
    this.options.changed();
  }

  /** Shakes the board, if the meter is full. */
  shakeNow() {
    if (this.phase !== "play" || !canShake(this.game)) return;
    const record = shake(this.game);
    if (!record) return;
    const ms = this.view.shake(record);
    this.phase = "busy";
    this.settledAt = this.view.now + ms + FEEL.entry;
    this.checkRim(ms);
    this.options.changed();
  }

  /**
   * Brings the clump to rest and plays what follows.
   *
   * @param {boolean} dropped
   */
  comeToRest(dropped) {
    const { game, options } = this;
    const fullBefore = canShake(game);
    const shapesBefore = shapesAt(game.rules, game.level).length;
    const record = dropped ? drop(game) : rest(game);
    if (!record) return;
    // A clump with no room to rest has not landed: it stays as the pile nods off.
    if (record.placed.length > 0) options.sound(dropped ? "drop" : "land");
    const ms = this.view.lock(record, dropped);
    this.view.settling = false;
    this.phase = "busy";
    this.settledAt = this.view.now + ms + FEEL.entry;
    this.fallClock = 0;
    this.settleClock = 0;
    this.settleMoves = 0;
    if (!fullBefore && canShake(game)) {
      options.sound("static-full", { at: ms });
      options.say("Shake ready");
    }
    if (record.levelAfter > record.levelBefore) {
      const arrived = shapesAt(game.rules, game.level).length > shapesBefore;
      options.sound(arrived ? "arrive" : "level", { at: ms });
      options.say(
        arrived ? `Level ${game.level}, new shapes` : `Level ${game.level}`,
      );
    }
    this.checkRim(ms);
    options.changed();
  }

  /**
   * Plays a sound once as the pile comes near the rim, and once as it gets
   * clear again.
   *
   * @param {number} after
   */
  checkRim(after) {
    const { game } = this;
    const top = game.grid.findIndex((row) => row.some((c) => c !== null));
    const near = top >= 0 && top <= game.rules.sky + FEEL.nearRim - 1;
    if (near !== this.nearRim && !game.over) {
      this.options.sound(near ? "worry" : "relief", { at: after });
    }
    this.nearRim = near;
  }

  /** Ends the game at once, as when a pocketed clump has no room to come in. */
  end() {
    this.phase = "busy";
    this.settledAt = this.view.now;
  }

  /**
   * Returns whether the end of the game has finished playing.
   *
   * @returns {boolean}
   */
  ended() {
    return this.phase === "over" && this.clock >= this.overAt;
  }

  /**
   * Handles a key going down.
   *
   * @param {string} key The key's name, as `KeyboardEvent.key` gives it.
   * @param {boolean} repeat
   * @returns {boolean} Whether the key was the game's.
   */
  keyDown(key, repeat) {
    const k = key.length === 1 ? key.toLowerCase() : key;
    switch (k) {
      case "ArrowLeft":
        if (!repeat) {
          this.held.left = 0;
          this.held.right = -1;
          this.slide(-1);
        }
        return true;
      case "ArrowRight":
        if (!repeat) {
          this.held.right = 0;
          this.held.left = -1;
          this.slide(1);
        }
        return true;
      case "ArrowDown":
        if (!repeat) {
          this.held.down = true;
          this.down();
        }
        return true;
      case "ArrowUp":
      case "x":
        if (!repeat) this.turn(1);
        return true;
      case "z":
      case "Control":
        if (!repeat) this.turn(-1);
        return true;
      case " ":
        if (!repeat) this.dropNow();
        return true;
      case "c":
      case "Shift":
        if (!repeat) this.pocket();
        return true;
      case "s":
        if (!repeat) this.shakeNow();
        return true;
      case "p":
      case "Escape":
        if (!repeat) this.pause();
        return true;
      default:
        return false;
    }
  }

  /**
   * Handles a key coming up.
   *
   * @param {string} key
   */
  keyUp(key) {
    if (key === "ArrowLeft") this.held.left = -1;
    if (key === "ArrowRight") this.held.right = -1;
    if (key === "ArrowDown") this.held.down = false;
  }

  /**
   * Handles a finger or a mouse going down on the board.
   *
   * @param {number} id
   * @param {number} x In CSS px, from the canvas's left.
   * @param {number} y
   */
  touchStart(id, x, y) {
    if (this.touch) return;
    this.touch = {
      id,
      x,
      y,
      at: this.clock,
      lastX: x,
      lastY: y,
      axis: "",
      trail: [{ at: this.clock, y }],
    };
  }

  /**
   * Handles a finger moving.
   *
   * @param {number} id
   * @param {number} x
   * @param {number} y
   */
  touchMove(id, x, y) {
    const t = this.touch;
    if (!t || t.id !== id || t.axis === "done") return;
    if (this.settings.touch !== "swipe") return;
    const cell = this.view.cell;
    const dx = x - t.x;
    const dy = y - t.y;
    if (t.axis === "") {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < FEEL.tapTravel) return;
      t.axis = Math.abs(dx) > Math.abs(dy) ? "x" : dy > 0 ? "down" : "up";
    }
    if (t.axis === "x") {
      let steps = Math.trunc((x - t.lastX) / cell);
      t.lastX += steps * cell;
      while (steps !== 0) {
        this.slide(Math.sign(steps));
        steps -= Math.sign(steps);
      }
      return;
    }
    if (t.axis === "up") {
      if (dy < -1.5 * cell) {
        this.pocket();
        t.axis = "done";
      }
      return;
    }
    t.trail.push({ at: this.clock, y });
    while (t.trail.length > 1 && this.clock - t.trail[0].at > FEEL.flickTime) {
      t.trail.shift();
    }
    const quick = y - t.trail[0].y;
    if (this.settings.flickDrops && quick >= FEEL.flickRows * cell) {
      this.dropNow();
      t.axis = "done";
      return;
    }
    let rows = Math.trunc((y - t.lastY) / cell);
    t.lastY += rows * cell;
    while (rows > 0) {
      this.down();
      rows--;
    }
  }

  /**
   * Handles a finger lifting.
   *
   * @param {number} id
   * @param {number} x
   * @param {number} y
   */
  touchEnd(id, x, y) {
    const t = this.touch;
    if (!t || t.id !== id) return;
    this.touch = null;
    if (t.axis !== "" || this.clock - t.at > FEEL.tapTime) return;
    if (this.settings.touch === "tap") {
      this.tapColumn(Math.floor((x - this.view.ox) / this.view.cell));
    } else if (this.settings.touch === "swipe") {
      this.turn(1);
    }
  }

  /**
   * Sends the clump to a column, or drops it if it is there already.
   *
   * @param {number} column
   */
  tapColumn(column) {
    const { game } = this;
    if (!game.active) return;
    const xs = squares(game.active).map(([x]) => x);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    if (column >= left && column <= right) {
      this.dropNow();
      return;
    }
    const wide = right - left + 1;
    const target = Math.max(
      0,
      Math.min(game.rules.width - wide, column - Math.floor((wide - 1) / 2)),
    );
    let steps = target - left;
    while (steps !== 0 && this.slide(Math.sign(steps))) {
      steps -= Math.sign(steps);
    }
  }

  /**
   * Sets the game up as a picture says, for the mocks.
   *
   * @param {object} spec
   * @param {string[]} spec.rows The board's rows, top first: a digit for a
   *   fuzzball's kind, a dot for an empty square.
   * @param {string[]} [spec.queue] Shape ids in the order they come, the
   *   first in play. The crowd shows the rest of them among the waiting.
   * @param {string[]} [spec.waiting] The others waiting, instead of what is
   *   left of a set.
   * @param {{ turn: number, x: number }} [spec.active] How the clump in
   *   play is turned, and its box's left column.
   * @param {string | null} [spec.pocket]
   * @param {number} [spec.score]
   * @param {number} [spec.cleared]
   * @param {number} [spec.level]
   * @param {number} [spec.static]
   * @param {number} [spec.seed]
   */
  setUp(spec) {
    this.start(spec.seed ?? 1);
    const { game } = this;
    const total = game.grid.length;
    spec.rows.forEach((row, i) => {
      const y = total - spec.rows.length + i;
      [...row].forEach((ch, x) => {
        game.grid[y][x] = ch === "." ? null : { kind: Number(ch) };
      });
    });
    if (spec.queue) {
      const shapes = spec.queue.map(shapeById);
      game.active = entry(game.rules, shapes[0]);
      game.queue = shapes.slice(1);
      game.bag = spec.waiting
        ? spec.waiting.map(shapeById)
        : shapesAt(game.rules, spec.level ?? 1).filter(
            (shape) => !shapes.includes(shape),
          );
    }
    if (spec.active && game.active) {
      game.active = { ...game.active, ...spec.active };
    }
    game.pocket = spec.pocket ? shapeById(spec.pocket) : null;
    game.score = spec.score ?? 0;
    game.rows = spec.cleared ?? 0;
    game.level = spec.level ?? 1;
    game.static = spec.static ?? 0;
    this.view.sync();
    this.options.changed();
  }
}
