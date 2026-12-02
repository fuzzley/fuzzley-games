import { InjectionToken } from "@angular/core";
import type { ComponentLoad } from "@fz/ui/on_demand";

/**
 * Loads the house card, its chunk fetched as the player first comes to it:
 * but in specs, which load it slowly or fail to.
 */
export const LOAD_HOUSE_CARD = new InjectionToken<ComponentLoad>(
  "LOAD_HOUSE_CARD",
  {
    providedIn: "root",
    factory: () => () =>
      import("./house_card.component").then(
        (chunk) => chunk.HouseCardComponent,
      ),
  },
);
