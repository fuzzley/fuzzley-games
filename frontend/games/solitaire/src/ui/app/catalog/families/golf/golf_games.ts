import { GolfGame } from "@/games/golf/golf_game";
import { GOLF_ARRANGED_LAYOUTS, GOLF_LAYOUT } from "@/games/golf/golf_layout";
import { DEFAULT_GOLF_VARIANT, GolfVariant } from "@/games/golf/golf_rules";
import { BlackHoleGame } from "@/games/black_hole/black_hole_game";
import {
  ALL_IN_A_ROW_LAYOUT,
  BLACK_HOLE_LAYOUT,
} from "@/games/black_hole/black_hole_layout";
import { BlackHoleVariant } from "@/games/black_hole/black_hole_rules";
import { TriPeaksGame } from "@/games/tri_peaks/tri_peaks_game";
import { TRI_PEAKS_LAYOUT } from "@/games/tri_peaks/tri_peaks_layout";
import {
  type GameOptionValues,
  type CatalogEntry,
  optionRule,
  gameOption,
  dealt,
} from "../../catalog_entry";

/*
 * The catalog entries of the Golf family, and the rules they let a player
 * choose. Each entry is declared with `satisfies`, so it keeps the literal id
 * and game type the board registry is checked against.
 */

/** Which of the Golf family to deal. */
const GOLF_VARIANT = gameOption<GolfVariant>({
  id: "variant",
  label: "Variant",
  description: "What you can play on a King.",
  choices: [
    {
      value: 0,
      rule: GolfVariant.GOLF,
      label: "Golf",
      description: "Nothing can go on a King, so you turn the next stock card.",
    },
    {
      value: 1,
      rule: GolfVariant.QUEENS_ON_KINGS,
      label: "Queens on Kings",
      description: "A Queen can go on a King.",
    },
    {
      value: 2,
      rule: GolfVariant.PUTT_PUTT,
      label: "Putt Putt",
      description:
        "The ranks wrap around, so an Ace or a Queen can go on a King. Easier.",
    },
  ],
  control: "list",
  defaultRule: DEFAULT_GOLF_VARIANT,
});

export const GOLF = {
  id: "golf" as const,
  name: "Golf",
  options: [GOLF_VARIANT],
  layout: GOLF_LAYOUT,
  arrangement: {
    layouts: GOLF_ARRANGED_LAYOUTS,
    pilesName: "stock and foundation",
    sideName: "stock",
  },
  create: (values: GameOptionValues) =>
    dealt(new GolfGame({ variant: optionRule(values, GOLF_VARIANT) })),
} satisfies CatalogEntry<GolfGame>;

export const BLACK_HOLE = {
  id: "blackhole" as const,
  name: "Black Hole",
  options: [],
  layout: BLACK_HOLE_LAYOUT,
  create: () => dealt(new BlackHoleGame()),
} satisfies CatalogEntry<BlackHoleGame>;

/*
 * All in a Row plays by Black Hole's rules on thirteen columns, a grid of its
 * own, so it is an entry of its own.
 */
export const ALL_IN_A_ROW = {
  id: "allinarow" as const,
  name: "All in a Row",
  options: [],
  layout: ALL_IN_A_ROW_LAYOUT,
  create: () =>
    dealt(new BlackHoleGame({ variant: BlackHoleVariant.ALL_IN_A_ROW })),
} satisfies CatalogEntry<BlackHoleGame>;

export const TRI_PEAKS = {
  id: "tripeaks" as const,
  name: "TriPeaks",
  options: [],
  layout: TRI_PEAKS_LAYOUT,
  create: () => dealt(new TriPeaksGame()),
} satisfies CatalogEntry<TriPeaksGame>;
