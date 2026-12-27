import { lerp } from "@fz/core/math";
import { type Draws, nextDraw } from "@fz/core/random";
import type { Span } from "./tuning";

/** Returns a number drawn from a span, from its least up to its most. */
export function drawIn(field: Draws, span: Span): number {
  return lerp(span.least, span.most, nextDraw(field));
}
