import type { Field } from "../field/field";
import {
  NEAREST_NEIGHBOR,
  NEAREST_WALL,
  RUG_MIDDLE,
  SKY_WIDTH,
} from "../field/sky";
import type { SleeperKind } from "../flocks/kinds";
import { turnDrowsy } from "../you/drowsiness";
import type { Tumbler } from "./tumblers";

/** Describes a sleeper on the rug, where it came down and sleeps on in your way until it wakes. */
export interface Napper {
  /** The id it had as a sleeper of the flock. */
  readonly id: number;
  readonly kind: SleeperKind;
  /** Where its middle is across, in widths from the sky's left edge: at least a width from you and from every other napper. */
  readonly x: number;
  /** How many steps you have pushed it, which wakes it once they come to the tuning's `pushMs`, one fewer each step no one is pushed. */
  pushed: number;
}

/**
 * Lays a tumbler that has come down on the rug, in the nearest place with
 * room, and makes you drowsy where it bumps you.
 *
 * Where the rug has no room it wakes instead, for no points.
 */
export function landOnRug(field: Field, tumbler: Readonly<Tumbler>): void {
  const { you, rug, tuning, events, tally } = field;
  const { id, kind, toX } = tumbler;
  if (Math.abs(toX - you.x) < tuning.bumpReach) turnDrowsy(field, "tumbler");
  const x = placeNear(field, toX);
  if (x === null) {
    events.addWake({ x: toX, y: RUG_MIDDLE }, kind, 0, null);
    return;
  }
  rug.push({ id, kind, x, pushed: 0 });
  tally.landed += 1;
  events.addSleeper("land", { x, y: RUG_MIDDLE }, kind);
}

/** Wakes everyone on the rug, for no points, as their flock is cleared. */
export function clearRug({ rug, events }: Field): void {
  for (const { x, kind } of rug.splice(0)) {
    events.addWake({ x, y: RUG_MIDDLE }, kind, 0, null);
  }
}

/** Returns the place on the rug nearest to one that is clear of the walls, of you and of every napper, trying places at even steps to both sides, the left first; or null for a rug with no room. */
function placeNear({ you, rug, tuning }: Field, toX: number): number | null {
  const taken = [you.x, ...rug.map(({ x }) => x)];
  const hasRoom = (x: number): boolean =>
    x >= NEAREST_WALL &&
    x <= SKY_WIDTH - NEAREST_WALL &&
    taken.every((other) => Math.abs(other - x) >= NEAREST_NEIGHBOR);
  for (let far = 0; far <= SKY_WIDTH; far += tuning.landingPlaceEvery) {
    const place = [toX - far, toX + far].find(hasRoom);
    if (place !== undefined) return place;
  }
  return null;
}
