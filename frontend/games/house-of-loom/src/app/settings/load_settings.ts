import { InjectionToken } from "@angular/core";
import type { ComponentLoad } from "@fz/ui/on_demand";

/**
 * Loads the settings drawer, with the Report a bug dialog it opens, its
 * chunk fetched as Settings first opens: but in specs, which load it slowly
 * or fail to.
 */
export const LOAD_SETTINGS = new InjectionToken<ComponentLoad>(
  "LOAD_SETTINGS",
  {
    providedIn: "root",
    factory: () => () =>
      import("./settings.component").then((chunk) => chunk.SettingsComponent),
  },
);
