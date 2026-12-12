import { KlondikeGame } from "@/games/klondike/klondike_game";
import {
  DEFAULT_DRAW_COUNT,
  type DrawCount,
  KlondikeVariant,
} from "@/games/klondike/klondike_rules";
import {
  KLONDIKE_ARRANGED_LAYOUTS,
  KLONDIKE_LAYOUT,
} from "@/games/klondike/klondike_layout";
import {
  KlondikeScoring,
  klondikeScoringPolicy,
} from "@/games/klondike/scoring_policy";
import { DoubleKlondikeGame } from "@/games/double_klondike/double_klondike_game";
import {
  DOUBLE_KLONDIKE_ARRANGED_LAYOUTS,
  DOUBLE_KLONDIKE_LAYOUT,
} from "@/games/double_klondike/double_klondike_layout";
import { EasthavenGame } from "@/games/easthaven/easthaven_game";
import {
  EASTHAVEN_ARRANGED_LAYOUTS,
  EASTHAVEN_LAYOUT,
} from "@/games/easthaven/easthaven_layout";
import {
  type GameOptionValues,
  type CatalogEntry,
  optionRule,
  gameOption,
  dealt,
} from "../../catalog_entry";

/*
 * The catalog entries of the Klondike family, and the rules they let a player
 * choose. Each entry is declared with `satisfies`, so it keeps the literal id
 * and game type the board registry is checked against.
 */

const KLONDIKE_DRAW_COUNT = gameOption<DrawCount>({
  id: "drawCount",
  label: "Draw",
  description:
    "How many cards you turn over from the stock at a time. Draw 3 is harder.",
  choices: [
    { value: 1, rule: 1, label: "Draw 1" },
    { value: 3, rule: 3, label: "Draw 3" },
  ],
  defaultRule: DEFAULT_DRAW_COUNT,
});

const KLONDIKE_SCORING = gameOption<KlondikeScoring>({
  id: "scoring",
  label: "Scoring",
  description:
    "In Vegas, you pay $52 and win $5 for each card on a foundation. Vegas gives 1 pass through the stock in Draw 1, 3 in Draw 3.",
  choices: [
    { value: 0, rule: KlondikeScoring.STANDARD, label: "Standard" },
    { value: 1, rule: KlondikeScoring.VEGAS, label: "Vegas" },
  ],
  defaultRule: KlondikeScoring.STANDARD,
});

const KLONDIKE_ALMOST_WIN = gameOption<number>({
  id: "almostWin",
  label: "Almost Win Mode",
  description:
    "Pre-populates foundations so that dragging the remaining Kings will win the game.",
  choices: [
    { value: 0, rule: 0, label: "Normal" },
    { value: 1, rule: 1, label: "Almost Win" },
  ],
  defaultRule: 0,
  debugOnly: true,
});

/** Which of the Klondike family to deal. */
const KLONDIKE_VARIANT = gameOption<KlondikeVariant>({
  id: "variant",
  label: "Variant",
  description: "The other 3 change how you build, or deal the columns face up.",
  choices: [
    {
      value: 0,
      rule: KlondikeVariant.KLONDIKE,
      label: "Klondike",
      description:
        "Build down in alternating colors. Only a King can fill an empty column.",
    },
    {
      value: 1,
      rule: KlondikeVariant.WHITEHEAD,
      label: "Whitehead",
      description:
        "Build down in the same color on columns dealt face up. Any card can fill an empty column.",
    },
    {
      value: 2,
      rule: KlondikeVariant.THUMB_AND_POUCH,
      label: "Thumb and Pouch",
      description:
        "Build down on a different suit. Any card can fill an empty column.",
    },
    {
      value: 3,
      rule: KlondikeVariant.SARATOGA,
      label: "Saratoga",
      description: "The columns are dealt face up.",
    },
  ],
  control: "list",
  defaultRule: KlondikeVariant.KLONDIKE,
});

export const KLONDIKE = {
  id: "klondike" as const,
  name: "Klondike",
  options: [
    KLONDIKE_VARIANT,
    KLONDIKE_DRAW_COUNT,
    KLONDIKE_SCORING,
    KLONDIKE_ALMOST_WIN,
  ],
  layout: KLONDIKE_LAYOUT,
  arrangement: {
    layouts: KLONDIKE_ARRANGED_LAYOUTS,
    pilesName: "stock and foundations",
    sideName: "stock",
  },
  create: (values: GameOptionValues) =>
    dealt(
      new KlondikeGame({
        drawCount: optionRule(values, KLONDIKE_DRAW_COUNT),
        variant: optionRule(values, KLONDIKE_VARIANT),
        scoring: klondikeScoringPolicy(optionRule(values, KLONDIKE_SCORING)),
        almostWin: optionRule(values, KLONDIKE_ALMOST_WIN) === 1,
      }),
    ),
} satisfies CatalogEntry<KlondikeGame>;

export const DOUBLE_KLONDIKE = {
  id: "doubleklondike" as const,
  name: "Double Klondike",
  options: [],
  layout: DOUBLE_KLONDIKE_LAYOUT,
  arrangement: {
    layouts: DOUBLE_KLONDIKE_ARRANGED_LAYOUTS,
    pilesName: "stock, waste and foundations",
    sideName: "stock",
  },
  create: () => dealt(new DoubleKlondikeGame()),
} satisfies CatalogEntry<DoubleKlondikeGame>;

export const EASTHAVEN = {
  id: "easthaven" as const,
  name: "Easthaven",
  options: [],
  layout: EASTHAVEN_LAYOUT,
  arrangement: {
    layouts: EASTHAVEN_ARRANGED_LAYOUTS,
    pilesName: "stock and foundations",
    sideName: "stock",
  },
  create: () => dealt(new EasthavenGame()),
} satisfies CatalogEntry<EasthavenGame>;
