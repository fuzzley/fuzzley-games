import { InjectionToken } from "@angular/core";
import type { ComponentLoad } from "@fz/ui/on_demand";

/**
 * Loads Your picture, its chunk fetched as the first picture is taken:
 * but in specs, which load it slowly or fail to.
 */
export const LOAD_YOUR_PICTURE = new InjectionToken<ComponentLoad>(
  "LOAD_YOUR_PICTURE",
  {
    providedIn: "root",
    factory: () => () =>
      import("./your_picture.component").then(
        (chunk) => chunk.YourPictureComponent,
      ),
  },
);
