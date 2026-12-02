import { InjectionToken } from "@angular/core";
import type { ComponentLoad } from "@fz/ui/on_demand";

/**
 * Loads the visits' cards, their chunk fetched as the player first nears a
 * visit: but in specs, which load them slowly or fail to.
 */
export const LOAD_VISIT_CARDS = new InjectionToken<ComponentLoad>(
  "LOAD_VISIT_CARDS",
  {
    providedIn: "root",
    factory: () => () =>
      import("./visit_cards.component").then(
        (chunk) => chunk.VisitCardsComponent,
      ),
  },
);
