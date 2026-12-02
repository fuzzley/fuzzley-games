import { InjectionToken } from "@angular/core";
import type { RoomArt } from "../view/stage/stage_drawing";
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

/** Loads the house's drawings, as the house card or a room is first wanted: a chunk of their own, or a spec's. */
export const LOAD_HOUSE_ART = new InjectionToken<() => Promise<RoomArt>>(
  "LOAD_HOUSE_ART",
  {
    providedIn: "root",
    factory: () => () =>
      import("../view/art/room/room_art").then(({ ROOM_ART }) => ROOM_ART),
  },
);
