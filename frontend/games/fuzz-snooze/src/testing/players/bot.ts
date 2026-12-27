import { clamp } from "@fz/core/math";
import type { Field, FieldView } from "../../rules/field/field";
import { SKY_HEIGHT, SKY_WIDTH } from "../../rules/field/sky";
import type { Sleeper } from "../../rules/flock/flock";
import { joltReaches } from "../../rules/jolt/reaches";
import { STEP_S, stepsIn } from "../../rules/stepper";
import { isStaticFull } from "../../rules/you/static";
import { STILL, type Steer } from "../../rules/you/steer";
import type { Player } from "./players";
import {
  type Threat,
  clearOf,
  openSleepers,
  swingOf,
  threatsTo,
} from "./sight";

/** What draws a player to one sleeper over another, each as the seconds longer it would slide for it. */
const DRAWS = {
  /** That it is in the lowest row a spark can reach. */
  lowest: 0.3,
  /** That it rocks, and so is about to roll out. */
  rocking: 0.4,
  /** That it is a sinker, to a player who goes for those first. */
  sinker: 1.5,
} as const;

/** How many nappers have a player fire its jolt, whomever of the flock it wakes. */
const NAPPERS_TO_JOLT = 2;

/** The height under which a flock has a player fire its jolt for any one of it. */
const JOLTS_UNDER_Y = 4;

/**
 * Plays a game as one of the players would, a step at a time, by its steering
 * alone: it reads the field and never writes it.
 *
 * It rolls dice of its own, apart from the field's draws, so its luck isn't
 * the game's. What it rolls for, and in which order, is part of how it plays:
 * a roll more or fewer, or out of its turn, plays another game.
 */
export class Bot {
  /** The step of the field it looks at the sky again in. */
  private looksAt = 0;

  /** Where it slides to, in widths. */
  private goesTo = SKY_WIDTH / 2;

  /** Whether it stands still until its next look. */
  private isIdle = false;

  /** Whether it slides clear of something, as fast as it can. */
  private isDodging = false;

  /** Whether it noticed each thing that has come at it, which it rolls for once. */
  private readonly noticed = new WeakMap<Threat["thing"], boolean>();

  /** @param roll Rolls a number from 0 up to 1. */
  constructor(
    private readonly player: Player,
    private readonly roll: () => number,
  ) {}

  /** Returns what it does in the field's next step, which on a field that waits is a spark, to start it. */
  steer(field: Field): Steer {
    if (field.waiting) return { ...STILL, sparks: true };
    if (field.steps >= this.looksAt) this.look(field);
    return {
      ...STILL,
      to: this.isIdle ? null : this.nextPlace(field),
      sparks: this.wantsSpark(field),
      jolt: isStaticFull(field) && this.wantsJolt(field),
    };
  }

  /** Looks at the sky, and settles where to slide until it looks again: clear of the last thing it notices, or else under the sleeper that draws it most. */
  private look(field: Field): void {
    const waitMs = this.player.lookMs * (0.8 + 0.4 * this.roll());
    this.looksAt = field.steps + stepsIn(waitMs);
    const wouldIdle = this.roll() < this.player.idles;
    const threat = threatsTo(field, this.player.noticeMs)
      .filter(({ thing }) => this.notices(thing))
      .at(-1);
    this.isDodging = threat !== undefined;
    this.isIdle = wouldIdle && !this.isDodging;
    if (threat !== undefined) this.goesTo = clearOf(threat.x, field);
    else if (!this.isIdle) this.lineUp(field);
  }

  /** Returns whether it notices something that comes at it, for good or not at all from the first look it could. */
  private notices(thing: Threat["thing"]): boolean {
    const isNoticed =
      this.noticed.get(thing) ?? this.roll() < this.player.notices;
    this.noticed.set(thing, isNoticed);
    return isNoticed;
  }

  /**
   * Slides under the sleeper that draws it most, a little off.
   *
   * It goes through them in the flock's order, and rolls anew how far off it
   * is for each that draws it more than all before.
   */
  private lineUp(field: Field): void {
    const open = openSleepers(field);
    const lowestRow = Math.min(...open.map(({ row }) => row));
    let least = Infinity;
    for (const sleeper of open) {
      const cost = this.costOf(sleeper, field, lowestRow);
      if (cost >= least) continue;
      least = cost;
      this.goesTo = this.lineOf(sleeper, field) + this.rollOff();
    }
  }

  /** Returns the seconds it takes to slide under a sleeper, less what draws it there. */
  private costOf(
    { x, row, rocking, kind }: Readonly<Sleeper>,
    { you, tuning }: FieldView,
    lowestRow: number,
  ): number {
    let cost = Math.abs(x - you.x) / tuning.slideSpeed;
    if (row === lowestRow) cost -= DRAWS.lowest;
    if (rocking >= 0) cost -= DRAWS.rocking;
    if (this.player.sinkersFirst && kind === "sinker") cost -= DRAWS.sinker;
    return cost;
  }

  /** Returns the place across it takes a sleeper to be at as a spark gets there. */
  private lineOf(sleeper: Readonly<Sleeper>, field: Field): number {
    return sleeper.x + this.player.lead * swingOf(field, sleeper);
  }

  /** Rolls how far off it lines up, in widths, to the left below 0. */
  private rollOff(): number {
    const { roll } = this;
    return this.player.aimOff * (roll() + roll() + roll() + roll() - 2);
  }

  /** Returns where it slides to in a step, on its way to where it goes. */
  private nextPlace({ you, tuning }: FieldView): number {
    const pace = this.isDodging ? 1 : this.player.pace;
    const most = tuning.slideSpeed * STEP_S * pace;
    return you.x + clamp(this.goesTo - you.x, -most, most);
  }

  /** Returns whether it sends up a spark, for a sleeper near enough to its line or for anyone at all. */
  private wantsSpark(field: Field): boolean {
    const { sparksWithin } = this.player;
    if (sparksWithin === null) return true;
    return openSleepers(field).some(
      (sleeper) =>
        Math.abs(this.lineOf(sleeper, field) - field.you.x) < sparksWithin,
    );
  }

  /** Returns whether it fires the jolt it has: at enough of the flock, at any one of a flock come low, or to clear the rug. */
  private wantsJolt(field: Field): boolean {
    if (field.rug.length >= NAPPERS_TO_JOLT) return true;
    const height = field.flock?.y ?? Infinity;
    // It fires at no one it can't see: a flock comes in from over the sky.
    if (height > SKY_HEIGHT) return false;
    const enough = height < JOLTS_UNDER_Y ? 1 : this.player.joltsAt;
    return joltReaches(field).size >= enough;
  }
}
