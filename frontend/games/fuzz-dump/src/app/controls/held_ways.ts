import { InjectionToken } from "@angular/core";
import { HeldWays } from "../../view/input/held_ways";

/**
 * The ways the player holds the clump going, one for the app, which the
 * shell's buttons and the board's keys share, so a button and a key held
 * together hold as two keys would.
 */
export const SHARED_HELD_WAYS = new InjectionToken<HeldWays>(
  "SHARED_HELD_WAYS",
  {
    providedIn: "root",
    factory: () => new HeldWays(),
  },
);
