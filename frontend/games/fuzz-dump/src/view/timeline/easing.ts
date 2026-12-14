// How far through its way a timeline's key has moved its number a share
// through its time, by the easing it names, as sampling takes it.

import { SHARED_EASE } from "@fz/core/easing";
import type { Feel } from "./feel";
import type { Easing } from "./timeline";

/** Returns how far through its way an easing has moved a number a share through its time, a landing's spring swinging as the feel has it. */
export function eased(easing: Easing, done: number, feel: Feel): number {
  switch (easing) {
    case "linear":
    case "out":
      return SHARED_EASE[easing](done);
    case "in":
      return done * done;
    case "arch":
      return Math.sin(Math.PI * done);
    case "spring":
      return (
        1 - Math.cos(feel.squashSpringHalfTurns * Math.PI * done) * (1 - done)
      );
  }
}
