import { itemAt } from "@fz/core/records";
import type { Span } from "../rules/tuning";

/** How far a size may stray from what it should be and still pass, for a rounding. */
export const SLACK = 1e-9;

/** Returns a number rounded to four places, as the kit's numbers are copied. */
export function fourPlaces(value: number): number {
  return Math.round(value * 1e4) / 1e4;
}

/** Returns how much each of a list's numbers differs from the one before. */
export function stepsBetween(values: readonly number[]): number[] {
  return values.slice(1).map((value, at) => value - (values[at] ?? value));
}

/** Returns whether a run of at least two numbers is strictly increasing. */
export function rising(values: readonly number[]): boolean {
  return (
    values.length > 1 &&
    values.every((value, i) => i === 0 || value > itemAt(values, i - 1))
  );
}

/** Returns whether a run of at least two numbers is strictly decreasing. */
export function falling(values: readonly number[]): boolean {
  return rising(values.map((value) => -value));
}

/** Returns the numbers of a list that fall outside a span, times a factor. */
export function outside(
  values: readonly number[],
  span: Span,
  times = 1,
): number[] {
  return values.filter(
    (value) => !(value >= span.least * times && value <= span.most * times),
  );
}

/** Returns how much of a span a list's numbers cover, from the least of them to the most. */
export function coverOf(values: readonly number[], span: Span): number {
  const covered = Math.max(...values) - Math.min(...values);
  return covered / (span.most - span.least);
}
