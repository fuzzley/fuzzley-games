import { clamp } from "@fz/core/math";
import type { FieldView } from "../../rules/field/field";
import { SKY_WIDTH } from "../../rules/field/sky";
import { STEP_S } from "../../rules/stepper";

/** How near a wall your middle comes, in widths: half of you. */
const TO_WALL = 0.5;

/** How near a napper's middle yours comes, in widths: the two of you side by side. */
const TO_NAPPER = 1;

/**
 * Holds the place you are sent to slide to, in widths from the sky's left
 * edge: one named outright, or one moved on from where you stand.
 *
 * It is kept once you are there, where it holds you still, until
 * {@link stop}, which whoever reads what the player does is to call as a key
 * or a button slides you, and as all that is held is let go of.
 */
export class SlidePlace {
  private place: number | null = null;
  /** How far the place was moved on since the last {@link read}, in widths, to the left below 0. */
  private moved = 0;

  /** Sends you to a place, which may lie off the sky or past a napper: you push each napper on the way until it wakes. */
  goTo(x: number): void {
    this.place = x;
    this.moved = 0;
  }

  /**
   * Moves the place on by some widths, to the left below 0, or sends you
   * that far from where you stand where there is none.
   *
   * It moves no further than a wall, or than what has you push a napper, so
   * a move back from there slides you back, however far on you were to go.
   */
  moveBy(widths: number): void {
    this.moved += widths;
  }

  /** Sends you nowhere, so you stay where you stand. */
  stop(): void {
    this.place = null;
    this.moved = 0;
  }

  /** Returns the place as a frame begins, or null for none. */
  read(field: FieldView): number | null {
    if (this.moved !== 0) {
      const asked = this.place ?? field.you.x;
      const from = withinReach(asked, field);
      // A place past a napper, such as one that landed on the way since, is
      // kept by a move further past it, and moved back from the napper.
      const isFurtherPast = (asked - from) * this.moved > 0;
      if (!isFurtherPast) this.place = withinReach(from + this.moved, field);
      this.moved = 0;
    }
    return this.place;
  }
}

/** Returns a place, brought back to the farthest that one is moved on to where it is past that. */
function withinReach(x: number, field: FieldView): number {
  return clamp(x, farthest(field, -1), farthest(field, 1));
}

/**
 * Returns the farthest place one way that one is moved on to: where you
 * reach the wall, or a step's slide past where you reach the nearest napper,
 * so you go on sliding at it, which pushes it.
 */
function farthest({ you, rug, tuning }: FieldView, side: -1 | 1): number {
  const past = tuning.slideSpeed * STEP_S;
  let end = side < 0 ? TO_WALL : SKY_WIDTH - TO_WALL;
  for (const { x } of rug) {
    const pushing = x - side * (TO_NAPPER - past);
    const isThatWay = (x - you.x) * side > 0;
    if (isThatWay && (pushing - end) * side < 0) end = pushing;
  }
  return end;
}
