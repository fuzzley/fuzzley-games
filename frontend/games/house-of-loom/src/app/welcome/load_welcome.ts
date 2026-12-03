import { InjectionToken } from "@angular/core";
import type { ComponentLoad } from "@fz/ui/on_demand";

/**
 * Loads Liana's welcome, its chunk fetched only for a game whose welcome
 * waits on the player: but in specs, which load it slowly or fail to.
 */
export const LOAD_WELCOME = new InjectionToken<ComponentLoad>("LOAD_WELCOME", {
  providedIn: "root",
  factory: () => () =>
    import("./welcome.component").then((chunk) => chunk.WelcomeComponent),
});
