import { CastleGame } from "@/games/beleaguered_castle/castle_game";
import {
  BELEAGUERED_CASTLE_LAYOUT,
  FORTRESS_LAYOUT,
} from "@/games/beleaguered_castle/castle_layout";
import {
  CastleVariant,
  DEFAULT_CASTLE_VARIANT,
} from "@/games/beleaguered_castle/castle_rules";
import {
  type GameOptionValues,
  type CatalogEntry,
  optionRule,
  gameOption,
  dealt,
} from "../../catalog_entry";

/*
 * The catalog entries of the Castle family, and the rules they let a player
 * choose. Each entry is declared with `satisfies`, so it keeps the literal id
 * and game type the board registry is checked against.
 */

/** Which of the games on Beleaguered Castle's eight rows to deal. */
const CASTLE_VARIANT = gameOption<CastleVariant>({
  id: "variant",
  label: "Variant",
  description: "All 3 are played on the same 8 rows.",
  choices: [
    {
      value: 0,
      rule: CastleVariant.BELEAGUERED_CASTLE,
      label: "Beleaguered Castle",
      description:
        "The Aces start on the foundations, with 6 cards in each row.",
    },
    {
      value: 1,
      rule: CastleVariant.STREETS_AND_ALLEYS,
      label: "Streets and Alleys",
      description:
        "The Aces are shuffled in, so you have to dig them out. Harder.",
    },
    {
      value: 2,
      rule: CastleVariant.CITADEL,
      label: "Citadel",
      description:
        "Cards that fit a foundation go there during the deal. Easier.",
    },
  ],
  control: "list",
  defaultRule: DEFAULT_CASTLE_VARIANT,
});

export const BELEAGUERED_CASTLE = {
  id: "beleagueredcastle" as const,
  name: "Beleaguered Castle",
  options: [CASTLE_VARIANT],
  layout: BELEAGUERED_CASTLE_LAYOUT,
  create: (values: GameOptionValues) =>
    dealt(new CastleGame({ variant: optionRule(values, CASTLE_VARIANT) })),
} satisfies CatalogEntry<CastleGame>;

/*
 * Fortress deals ten rows rather than eight, a grid of its own, so it is an
 * entry of its own.
 */
export const FORTRESS = {
  id: "fortress" as const,
  name: "Fortress",
  options: [],
  layout: FORTRESS_LAYOUT,
  create: () => dealt(new CastleGame({ variant: CastleVariant.FORTRESS })),
} satisfies CatalogEntry<CastleGame>;
