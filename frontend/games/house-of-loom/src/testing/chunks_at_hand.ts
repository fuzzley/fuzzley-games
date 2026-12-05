// Every chunk the page loads as it is first wanted, handed to a spec that
// renders the whole page at once, its own taken up with the spec's. It
// takes up the page's components with it, so only a page's spec, in the
// `dom` project, may use it.

import type { InjectionToken, Provider } from "@angular/core";
import { LOAD_LOOKS } from "../app/album/load_looks";
import { LooksComponent } from "../app/album/looks.component";
import { DebugMenuComponent } from "../app/debug/debug_menu.component";
import { LOAD_DEBUG_MENU } from "../app/debug/load_debug_menu";
import { HelpComponent } from "../app/help/help.component";
import { LOAD_HELP } from "../app/help/load_help";
import { HouseCardComponent } from "../app/house/house_card.component";
import { LOAD_HOUSE_CARD } from "../app/house/load_house_card";
import { LOAD_YOUR_PICTURE } from "../app/picture/load_your_picture";
import { YourPictureComponent } from "../app/picture/your_picture.component";
import { VIEW_KIT } from "../app/play/view_kit";
import { LOAD_SETTINGS } from "../app/settings/load_settings";
import { SettingsComponent } from "../app/settings/settings.component";
import { LOAD_HOUSE_ART, LOAD_VIEW_KIT } from "../app/tokens";
import { LOAD_VISIT_CARDS } from "../app/visit/load_visit_cards";
import { VisitCardsComponent } from "../app/visit/visit_cards.component";
import { LOAD_WELCOME } from "../app/welcome/load_welcome";
import { WelcomeComponent } from "../app/welcome/welcome.component";
import { ROOM_ART } from "../view/art/room/room_art";

/** Each chunk the page loads on demand: what it is, the token that loads it, and what it loads. */
export const CHUNKS: readonly (readonly [
  name: string,
  load: InjectionToken<() => Promise<unknown>>,
  loaded: unknown,
])[] = [
  ["the view's parts", LOAD_VIEW_KIT, VIEW_KIT],
  ["the house's drawings", LOAD_HOUSE_ART, ROOM_ART],
  ["Looks", LOAD_LOOKS, LooksComponent],
  ["the debug menu", LOAD_DEBUG_MENU, DebugMenuComponent],
  ["How to play", LOAD_HELP, HelpComponent],
  ["the house card", LOAD_HOUSE_CARD, HouseCardComponent],
  ["Your picture", LOAD_YOUR_PICTURE, YourPictureComponent],
  ["the settings", LOAD_SETTINGS, SettingsComponent],
  ["the visits' cards", LOAD_VISIT_CARDS, VisitCardsComponent],
  ["Liana's welcome", LOAD_WELCOME, WelcomeComponent],
];

/**
 * Hands every chunk the page loads as it is first wanted over as soon as
 * it is asked for, each taken up with the spec's own, so no fetch of one
 * outlasts a spec's wait on a busy machine. A spec that holds one of the
 * loads, or fails it, provides its own after these.
 */
export function provideChunksAtHand(): Provider[] {
  return CHUNKS.map(([, provide, loaded]) => ({
    provide,
    useValue: () => Promise.resolve(loaded),
  }));
}
