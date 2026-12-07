import { type Signal, computed, signal } from "@angular/core";
import { hasEnded } from "@fz/core/run";
import type { BrickKindId } from "../../rules/catalog/bricks";
import type { CapsuleId } from "../../rules/catalog/capsules";
import type { Field } from "../../rules/field/field";
import { multiplier } from "../../rules/field/scoring";
import { type LevelEntry, parseLevel } from "../../rules/levels/levels";
import { type Run, isInProgress } from "../../rules/run/run";
import type { StarId } from "../../rules/run/stars";
import type { Speed } from "../../rules/speed";
import { FIELD_HEIGHT } from "../../rules/tuning";
import {
  type EffectInPlay,
  type KindHere,
  capsulesHere,
  effectsInPlay,
  firstLevels,
  kindsHere,
  nextLifeOf,
  showsEffects,
} from "../panels/panels";
import type { Settings } from "../settings/settings.service";

/** Supplies the reactive inputs needed to project run and level state for the shell's HUD and panels. */
export interface HudSources {
  readonly run: Signal<Run>;
  readonly levels: readonly LevelEntry[];
  readonly settings: Signal<Settings>;
  readonly bestForSpeed: (speed: Speed) => number;
  readonly starsHeldBy: (levelId: string) => readonly StarId[];
}

/** Returns a level from the catalog by its 1-based number. */
export function levelEntry(
  levels: readonly LevelEntry[],
  level: number,
): LevelEntry {
  const entry = levels[level - 1];
  if (!entry) throw new Error(`No level ${String(level)}.`);
  return entry;
}

/**
 * Projects a run and its high-frequency field into low-frequency Angular
 * signals for the bar, board, and side panels.
 *
 * The field steps 120 times a second, so no signal holds it directly; this
 * copies only the values the shell displays when they change.
 */
export class HudProjection {
  private readonly levels: readonly LevelEntry[];
  /** The first level, by number, that holds each kind of brick. */
  private readonly firsts: ReadonlyMap<BrickKindId, number>;

  private readonly servingState = signal(true);
  private readonly multiplierState = signal(1);
  private readonly streakState = signal(0);
  private readonly bestStreakState = signal(0);
  private readonly effectsState = signal<readonly EffectInPlay[]>([]);
  private readonly aimingState = signal(false);
  private readonly fieldHeightState = signal(FIELD_HEIGHT);

  /** The level in play, or the last one cleared. */
  readonly level: Signal<LevelEntry>;
  /** The level after the one in play, or null after the last, for the bench to show coming. */
  readonly levelAfter: Signal<LevelEntry | null>;
  /** The kinds of brick the level holds, in How to play's order, each marked where the level is the first to hold it. */
  readonly kindsHere: Signal<readonly KindHere[]>;
  /** The streak the level's third star asks for, its mark. */
  readonly mark: Signal<number>;
  /** The stars the level in play, or the last one cleared, holds, in the order they are shown. */
  readonly starsHeld: Signal<readonly StarId[]>;
  /** The capsules that can fall in the level at the run's speed, in How to play's order. */
  readonly capsulesHere: Signal<readonly CapsuleId[]>;
  /** The run's speed, which changes only as a new run begins. */
  readonly speed: Signal<Speed>;
  /** How fast the ball goes at Custom, as a percent of Normal's, while the run is at Custom; else null. */
  readonly customPercent: Signal<number | null>;
  /** The run's points so far. */
  readonly score: Signal<number>;
  /** The lives the run has left. */
  readonly lives: Signal<number>;
  /** The lives that wait for the one in play, or on the paddle, to be lost. */
  readonly livesWaiting: Signal<number>;
  /** The score the run's next life comes at, or null while it holds the most lives it may. */
  readonly nextLifeAt: Signal<number | null>;
  /** The best score at the run's speed, as of the last run that ended. */
  readonly best: Signal<number>;
  /** Where the run stands. */
  readonly outcome: Signal<Run["outcome"]>;
  /** Whether the run has ended, lost or won. */
  readonly ended: Signal<boolean>;
  /** Whether a run is in progress, which a new game would lose: a level in play, paused or just cleared. */
  readonly inProgress: Signal<boolean>;

  /** Whether a ball waits on the paddle to be served, for the card that says how. */
  readonly serving = this.servingState.asReadonly();
  /** How many times a hit now scores, by the streak, for the bar while it is more than one. */
  readonly multiplier = this.multiplierState.asReadonly();
  /** The bricks broken since the paddle last met a ball, or the last ball was lost. */
  readonly streak = this.streakState.asReadonly();
  /** The longest streak of the level's play so far, across its lives, which its third star asks to reach its mark. */
  readonly bestStreak = this.bestStreakState.asReadonly();
  /**
   * The effects in play, in the order the field's tags show them, each
   * with its share and whole seconds left, written as one starts, ends or
   * ticks down a whole second, so nothing that shows them moves between.
   */
  readonly effectsInPlay = this.effectsState.asReadonly();
  /** Whether the serve's guide shows, as the player holds the serve to aim it, for the board. */
  readonly aiming = this.aimingState.asReadonly();
  /** How tall the field in play is, in field units. */
  readonly fieldHeight = this.fieldHeightState.asReadonly();

  constructor({
    run,
    levels,
    settings,
    bestForSpeed,
    starsHeldBy,
  }: HudSources) {
    this.levels = levels;
    this.firsts = firstLevels(levels);

    this.level = computed(() => levelEntry(this.levels, run().level));
    const levelLaid = computed(() => parseLevel(this.level()));
    this.levelAfter = computed(() => this.levels[this.level().number] ?? null);
    this.kindsHere = computed(() =>
      kindsHere(levelLaid(), this.level().number, this.firsts),
    );
    this.mark = computed(() => this.level().data.mark);
    this.starsHeld = computed(() => starsHeldBy(this.level().data.id));
    this.speed = computed(() => run().speed);
    this.capsulesHere = computed(() => capsulesHere(levelLaid(), this.speed()));
    this.customPercent = computed(() =>
      this.speed() === "custom" ? settings().customPercent : null,
    );
    this.score = computed(() => run().score);
    this.lives = computed(() => run().lives);
    this.livesWaiting = computed(() => Math.max(0, this.lives() - 1));
    this.nextLifeAt = computed(() => nextLifeOf(run()));
    this.best = computed(() => bestForSpeed(this.speed()));
    this.outcome = computed(() => run().outcome);
    this.ended = computed(() => hasEnded(run().outcome));
    this.inProgress = computed(() => isInProgress(run()));
  }

  /** Copies serving, streak, multiplier, best streak, and active effects from a field. */
  syncField(field: Readonly<Field>): void {
    this.servingState.set(field.state === "serve");
    this.multiplierState.set(multiplier(field.streak));
    this.streakState.set(field.streak);
    this.bestStreakState.set(field.bestStreak);
    this.followEffects(field);
  }

  /** Updates whether a ball is waiting on the paddle to be served. */
  setServing(serving: boolean): void {
    this.servingState.set(serving);
  }

  /** Updates whether the serve's guide is showing. */
  setAiming(aiming: boolean): void {
    this.aimingState.set(aiming);
  }

  /** Updates the longest streak recorded on the current level. */
  setBestStreak(streak: number): void {
    this.bestStreakState.set(streak);
  }

  /** Updates the current field height, in field units. */
  setFieldHeight(height: number): void {
    this.fieldHeightState.set(height);
  }

  /** Copies the effects in play on a field, if they are no longer those shown. */
  private followEffects(field: Readonly<Field>): void {
    if (!showsEffects(this.effectsState(), field)) {
      this.effectsState.set(effectsInPlay(field));
    }
  }
}
