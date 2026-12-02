// Restart: the things a look wears taken off and its clingers shaken off,
// its fur and its backdrop left as they are, or, in a request, the
// fuzzball put back as it arrived.

import { keysOf } from "@fz/core/records";
import type { Clung, Look } from "./look";
import type { Restyled } from "./restyled";

/** Every key a look and a clinger in it have, so two looks alike write the same text whatever order their keys were set in. */
const KEYS = keysOf({
  cut: true,
  dye: true,
  pattern: true,
  second: true,
  charge: true,
  hat: true,
  glasses: true,
  neck: true,
  face: true,
  seat: true,
  clingers: true,
  backdrop: true,
  id: true,
  at: true,
  out: true,
  turn: true,
} as const satisfies Readonly<Record<keyof Look | keyof Clung, true>>);

/**
 * Returns a look started again, as Restart does: wearing nothing, its fur
 * and its backdrop as they were, or, in a request, as it arrived; or null
 * where that is the look as it is.
 */
export function restart(
  look: Look,
  arrived: Look | undefined,
): Restyled | null {
  const { cut, dye, pattern, second, charge, backdrop } = look;
  const is = arrived ?? {
    cut,
    dye,
    pattern,
    ...(second === undefined ? {} : { second }),
    charge,
    clingers: [],
    backdrop,
  };
  if (textOf(is) === textOf(look)) return null;
  return { look: is, change: { kind: "look", how: "restart", was: look, is } };
}

/** Returns a look as text, its keys in one order, so two looks alike write the same. */
function textOf(look: Look): string {
  return JSON.stringify(look, [...KEYS]);
}
