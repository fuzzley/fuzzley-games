import { InjectionToken } from "@angular/core";
import type { ComponentLoad } from "@fz/ui/on_demand";

/**
 * Loads Looks, its chunk fetched as it first opens: but in specs, which
 * load it slowly or fail to.
 */
export const LOAD_LOOKS = new InjectionToken<ComponentLoad>("LOAD_LOOKS", {
  providedIn: "root",
  factory: () => () =>
    import("./looks.component").then((chunk) => chunk.LooksComponent),
});
