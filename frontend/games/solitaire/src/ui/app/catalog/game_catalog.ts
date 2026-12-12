import type { BoardLayouts } from "@/engine/render/layout/board_layouts";
import type { GameOptionValues, CatalogEntry } from "./catalog_entry";
import {
  KLONDIKE,
  DOUBLE_KLONDIKE,
  EASTHAVEN,
} from "./families/klondike/klondike_games";
import {
  FREECELL,
  BAKERS,
  CHALLENGE_FREECELL,
  EIGHT_OFF,
  SEAHAVEN,
  PENGUIN,
} from "./families/freecell/freecell_games";
import {
  SPIDER,
  SCORPION,
  SIMPLE_SIMON,
  MRS_MOP,
  SPIDERETTE,
} from "./families/spider/spider_games";
import { YUKON } from "./families/yukon/yukon_games";
import {
  FORTY_THIEVES,
  MARIA,
  LIMITED,
  LUCAS,
} from "./families/forty_thieves/forty_thieves_games";
import {
  GOLF,
  BLACK_HOLE,
  ALL_IN_A_ROW,
  TRI_PEAKS,
} from "./families/golf/golf_games";
import { BRISTOL, LA_BELLE_LUCIE, TREFOIL } from "./families/fan/fan_games";
import { NESTOR, MONTE_CARLO, PYRAMID } from "./families/pairing/pairing_games";
import { CANFIELD } from "./families/canfield/canfield_games";
import { BELEAGUERED_CASTLE, FORTRESS } from "./families/castle/castle_games";
import {
  BAKERS_DOZEN,
  MONTANA,
  BLUE_MOON,
  BISLEY,
  ACES_UP,
  CALCULATION,
  FLOWER_GARDEN,
  GRANDFATHERS_CLOCK,
  POKER_SQUARES,
} from "./families/other/other_games";

/**
 * Every game the application can put on the table, in the order they are
 * offered, as a tuple so each entry keeps its id and game type.
 *
 * {@link GAME_CATALOG} is the same list under the erased type most callers
 * want.
 */
export const CATALOG_ENTRIES = [
  KLONDIKE,
  FREECELL,
  SPIDER,
  YUKON,
  BAKERS,
  CHALLENGE_FREECELL,
  EIGHT_OFF,
  SCORPION,
  SIMPLE_SIMON,
  MRS_MOP,
  BAKERS_DOZEN,
  SEAHAVEN,
  SPIDERETTE,
  EASTHAVEN,
  FORTY_THIEVES,
  MARIA,
  LIMITED,
  LUCAS,
  DOUBLE_KLONDIKE,
  MONTANA,
  BLUE_MOON,
  BISLEY,
  ACES_UP,
  GOLF,
  CALCULATION,
  FLOWER_GARDEN,
  BRISTOL,
  NESTOR,
  MONTE_CARLO,
  LA_BELLE_LUCIE,
  TREFOIL,
  CANFIELD,
  PENGUIN,
  BLACK_HOLE,
  ALL_IN_A_ROW,
  GRANDFATHERS_CLOCK,
  PYRAMID,
  TRI_PEAKS,
  BELEAGUERED_CASTLE,
  FORTRESS,
  POKER_SQUARES,
] as const;

/** Every game the application can put on the table. */
export const GAME_CATALOG: readonly CatalogEntry[] = CATALOG_ENTRIES;

/** Names one of the entries, with its id and dealt game type intact. */
export type KnownCatalogEntry = (typeof CATALOG_ENTRIES)[number];

/** Names a game in the catalog by its id. */
export type GameId = KnownCatalogEntry["id"];

/** Resolves to the game type a given entry deals. */
export type GameOf<Id extends GameId> = ReturnType<
  Extract<KnownCatalogEntry, { id: Id }>["create"]
>["game"];

/**
 * Returns the stored value of the choice that hands a game a rule, for data
 * written in the game's own terms, such as a rules page.
 *
 * @throws Error when the game offers no such option or rule.
 */
export function storedValue(
  gameId: GameId,
  optionId: string,
  rule: unknown,
): number {
  const option = catalogEntry(gameId).options.find(
    (candidate) => candidate.id === optionId,
  );
  const choice = option?.choices.find((candidate) => candidate.rule === rule);
  if (!choice) {
    throw new Error(`${gameId} offers no "${optionId}" of ${String(rule)}.`);
  }
  return choice.value;
}

/**
 * Returns the stored values that hand a game the given rules, for data written
 * in the game's own terms, such as a named variant's profile.
 *
 * @throws Error when the game offers no such option or rule.
 */
export function storedValues(
  gameId: GameId,
  rules: Readonly<Record<string, unknown>>,
): GameOptionValues {
  return Object.fromEntries(
    Object.entries(rules).map(([optionId, rule]) => [
      optionId,
      storedValue(gameId, optionId, rule),
    ]),
  );
}

/** Returns every grid a catalog entry's board may lie on. */
export function boardLayoutsOf(entry: CatalogEntry): BoardLayouts {
  const roomy = entry.layout;
  return entry.arrangement
    ? { roomy, arranged: entry.arrangement.layouts }
    : { roomy };
}

/** Returns the catalog entry with the given id, or the first one. */
export function catalogEntry(id: string | null | undefined): CatalogEntry {
  return GAME_CATALOG.find((entry) => entry.id === id) ?? CATALOG_ENTRIES[0];
}
