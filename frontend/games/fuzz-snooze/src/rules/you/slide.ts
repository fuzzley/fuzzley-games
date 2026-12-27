import type { Field, FieldView } from "../field/field";
import { NEAREST_NEIGHBOR, NEAREST_WALL, SKY_WIDTH } from "../field/sky";
import { STEP_S } from "../stepper";
import type { Steer } from "./steer";

/** Describes the room you have to slide in: the farthest places to each side your middle may be, in widths. */
export interface Room {
  readonly left: number;
  readonly right: number;
}

/** Returns the room you have to slide in, between the walls and the nappers nearest you. */
export function roomFor({ you, rug }: Pick<FieldView, "you" | "rug">): Room {
  let left = NEAREST_WALL;
  let right = SKY_WIDTH - NEAREST_WALL;
  for (const { x } of rug) {
    if (x < you.x) left = Math.max(left, x + NEAREST_NEIGHBOR);
    else right = Math.min(right, x - NEAREST_NEIGHBOR);
  }
  return { left, right };
}

/**
 * Slides you by a step as the frame steers you, slower while you are drowsy,
 * and returns the way you would have gone on but for a wall or a napper: left
 * (-1), right (1), or 0 where nothing stopped you.
 */
export function slideYou(field: Field, isDrowsy: boolean): -1 | 0 | 1 {
  const { you, tuning } = field;
  const speed = tuning.slideSpeed * (isDrowsy ? tuning.drowsySlide : 1);
  const share = shareAsked(field.steer, you.x, speed * STEP_S);
  const asked = you.x + share * speed * STEP_S;
  const { left, right } = roomFor(field);
  // Between two nappers the room may be a last bit less than none, where
  // clamp() would settle on the other end.
  you.x = Math.max(left, Math.min(right, asked));
  field.tally.slid += Math.abs(you.x - you.lastX);
  if (share === 0 || you.x === asked) return 0;
  return share < 0 ? -1 : 1;
}

/** Returns how much of a full step's slide the steering asks for, to the left below 0: all of it for a way held, which wins over a place, and only what is left to a place nearer than that. */
function shareAsked(
  { way, to }: Readonly<Steer>,
  x: number,
  fullSlide: number,
): number {
  if (way !== 0 || to === null) return way;
  const gap = to - x;
  return Math.abs(gap) < fullSlide ? gap / fullSlide : Math.sign(gap);
}
