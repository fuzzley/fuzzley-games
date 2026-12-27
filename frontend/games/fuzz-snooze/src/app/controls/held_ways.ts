import { InjectionToken } from "@angular/core";
import { HeldWays } from "../../view/input/held_ways";

/** What the keys and the buttons ask for, which the board's scene and the shell's buttons share, so a key and a button held together act as two keys would. */
export const SHARED_HELD_WAYS = new InjectionToken<HeldWays>(
  "SHARED_HELD_WAYS",
  { providedIn: "root", factory: () => new HeldWays() },
);
