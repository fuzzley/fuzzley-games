import { InjectionToken } from "@angular/core";
import type {
  GameFamilyProfile,
  GameProfile,
  GameProfileRegistry,
} from "./game_profile.model";
import type { GameId } from "./game_catalog";
import { KLONDIKE_FAMILY_PROFILES } from "./families/klondike/klondike_profiles";
import { FREECELL_FAMILY_PROFILES } from "./families/freecell/freecell_profiles";
import { SPIDER_FAMILY_PROFILES } from "./families/spider/spider_profiles";
import { YUKON_FAMILY_PROFILES } from "./families/yukon/yukon_profiles";
import { FORTY_THIEVES_FAMILY_PROFILES } from "./families/forty_thieves/forty_thieves_profiles";
import { GOLF_FAMILY_PROFILES } from "./families/golf/golf_profiles";
import { FAN_FAMILY_PROFILES } from "./families/fan/fan_profiles";
import { PAIRING_FAMILY_PROFILES } from "./families/pairing/pairing_profiles";
import { CANFIELD_FAMILY_PROFILES } from "./families/canfield/canfield_profiles";
import { CASTLE_FAMILY_PROFILES } from "./families/castle/castle_profiles";
import { OTHER_FAMILY_PROFILES } from "./families/other/other_profiles";

/**
 * Holds a profile for every game in the catalog, so a game without one does
 * not compile.
 */
export interface CompleteGameProfiles extends GameProfileRegistry {
  readonly games: Readonly<Record<GameId, GameProfile>>;
}

/** The profiles the browser shows, as a token a spec can replace. */
export const GAME_PROFILES = new InjectionToken<GameProfileRegistry>(
  "GAME_PROFILES",
  {
    providedIn: "root",
    factory: () => GAME_PROFILE_REGISTRY,
  },
);

const FAMILIES: readonly GameFamilyProfile[] = [
  {
    id: "klondike",
    name: "Klondike family",
    description:
      "Build down the columns to turn up the cards dealt face down, with more cards to come from the stock.",
  },
  {
    id: "freecell",
    name: "FreeCell family",
    description:
      "Every card is dealt face up, with free cells to park cards in while you sort the columns.",
  },
  {
    id: "spider",
    name: "Spider family",
    description:
      "Build King-to-Ace runs by suit, and each full run leaves the board.",
  },
  {
    id: "yukon",
    name: "Yukon family",
    description:
      "You can move any face-up card with everything on top of it, and there is no stock.",
  },
  {
    id: "fortythieves",
    name: "Forty Thieves family",
    description:
      "Build down on shallow columns from 2 decks, with a long stock to work through.",
  },
  {
    id: "golf",
    name: "Golf family",
    description:
      "Play cards 1 rank up or down onto a single pile until the tableau is clear.",
  },
  {
    id: "fan",
    name: "Fan family",
    description:
      "Move 1 card at a time between fans of 3, with no free cells to fall back on.",
  },
  {
    id: "pairing",
    name: "Pairing games",
    description: "Clear the board by pairing cards that match or add up to 13.",
  },
  {
    id: "canfield",
    name: "Canfield family",
    description:
      "Play off a 13-card reserve, with foundations that can start at any rank.",
  },
  {
    id: "castle",
    name: "Castle family",
    description:
      "Move 1 card at a time between open rows on either side of the foundations.",
  },
  {
    id: "other",
    name: "More games",
    description: "Games that don't fit a family.",
  },
];

/** Each family's profiles, under the id of the family they are for. */
export const FAMILY_PROFILES = {
  klondike: KLONDIKE_FAMILY_PROFILES,
  freecell: FREECELL_FAMILY_PROFILES,
  spider: SPIDER_FAMILY_PROFILES,
  yukon: YUKON_FAMILY_PROFILES,
  fortythieves: FORTY_THIEVES_FAMILY_PROFILES,
  golf: GOLF_FAMILY_PROFILES,
  fan: FAN_FAMILY_PROFILES,
  pairing: PAIRING_FAMILY_PROFILES,
  canfield: CANFIELD_FAMILY_PROFILES,
  castle: CASTLE_FAMILY_PROFILES,
  other: OTHER_FAMILY_PROFILES,
} as const satisfies Readonly<
  Record<string, Partial<Record<GameId, GameProfile>>>
>;

/** The profile of every game in the catalog, and the families they form. */
export const GAME_PROFILE_REGISTRY: CompleteGameProfiles = {
  families: FAMILIES,
  games: {
    ...FAMILY_PROFILES.klondike,
    ...FAMILY_PROFILES.freecell,
    ...FAMILY_PROFILES.spider,
    ...FAMILY_PROFILES.yukon,
    ...FAMILY_PROFILES.fortythieves,
    ...FAMILY_PROFILES.golf,
    ...FAMILY_PROFILES.fan,
    ...FAMILY_PROFILES.pairing,
    ...FAMILY_PROFILES.canfield,
    ...FAMILY_PROFILES.castle,
    ...FAMILY_PROFILES.other,
  },
};
