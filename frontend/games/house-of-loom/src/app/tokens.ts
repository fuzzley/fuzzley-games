import { InjectionToken } from "@angular/core";
import type { RoomPictures } from "../scene/parts";
import type { ViewKit } from "./play/view_kit";

/** Loads the view's parts the shell plays the game with: a chunk of their own, or a spec's. */
export const LOAD_VIEW_KIT = new InjectionToken<() => Promise<ViewKit>>(
  "LOAD_VIEW_KIT",
  {
    providedIn: "root",
    factory: () => () =>
      import("./play/view_kit").then(({ VIEW_KIT }) => VIEW_KIT),
  },
);

/** Loads the house's drawings, as a room first shows: a chunk of their own, or a spec's. */
export const LOAD_HOUSE_ART = new InjectionToken<() => Promise<RoomPictures>>(
  "LOAD_HOUSE_ART",
  {
    providedIn: "root",
    factory: () => () =>
      import("./pictures/house_art").then(({ HOUSE_ART }) => HOUSE_ART),
  },
);
