import type { Span } from "../rules/tuning";

/** Returns how much each of a list's numbers differs from the one before. */
export function stepsBetween(values: readonly number[]): number[] {
  return values.slice(1).map((value, at) => value - (values[at] ?? value));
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
