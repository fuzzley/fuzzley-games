import { BakersDozenGame } from "@/games/bakers_dozen/bakers_dozen_game";
import {
  BAKERS_DOZEN_ARRANGED_LAYOUTS,
  BAKERS_DOZEN_LAYOUT,
} from "@/games/bakers_dozen/bakers_dozen_layout";
import { MontanaGame } from "@/games/montana/montana_game";
import {
  BLUE_MOON_LAYOUT,
  MONTANA_LAYOUT,
} from "@/games/montana/montana_layout";
import {
  DEFAULT_MAX_REDEALS,
  type MaxRedeals,
  MontanaVariant,
} from "@/games/montana/montana_rules";
import { BisleyGame } from "@/games/bisley/bisley_game";
import { BISLEY_LAYOUT } from "@/games/bisley/bisley_layout";
import { AcesUpGame } from "@/games/aces_up/aces_up_game";
import {
  ACES_UP_ARRANGED_LAYOUTS,
  ACES_UP_LAYOUT,
} from "@/games/aces_up/aces_up_layout";
import {
  AcesUpSpaces,
  DEFAULT_ACES_UP_SPACES,
} from "@/games/aces_up/aces_up_rules";
import { CalculationGame } from "@/games/calculation/calculation_game";
import {
  CALCULATION_ARRANGED_LAYOUTS,
  CALCULATION_LAYOUT,
} from "@/games/calculation/calculation_layout";
import {
  CalculationVariant,
  DEFAULT_CALCULATION_VARIANT,
} from "@/games/calculation/calculation_rules";
import { FlowerGardenGame } from "@/games/flower_garden/flower_garden_game";
import {
  FLOWER_GARDEN_ARRANGED_LAYOUTS,
  FLOWER_GARDEN_LAYOUT,
} from "@/games/flower_garden/flower_garden_layout";
import { GrandfathersClockGame } from "@/games/grandfathers_clock/grandfathers_clock_game";
import { GRANDFATHERS_CLOCK_LAYOUT } from "@/games/grandfathers_clock/grandfathers_clock_layout";
import { PokerSquaresGame } from "@/games/poker_squares/poker_squares_game";
import {
  POKER_SQUARES_ARRANGED_LAYOUTS,
  POKER_SQUARES_LAYOUT,
} from "@/games/poker_squares/poker_squares_layout";
import {
  DEFAULT_POKER_SQUARES_SCORING,
  PokerSquaresScoring,
} from "@/games/poker_squares/poker_squares_rules";
import {
  type GameOptionValues,
  type CatalogEntry,
  optionRule,
  gameOption,
  dealt,
} from "../../catalog_entry";

/*
 * The catalog entries of the games that fit no family, and the rules they let a
 * player choose. Each entry is declared with `satisfies`, so it keeps the
 * literal id and game type the board registry is checked against.
 */

/** How many redeals a Montana game allows. */
const MONTANA_REDEALS = gameOption<MaxRedeals>({
  id: "redeals",
  label: "Redeals",
  description: "3 redeals is the game called Addiction.",
  choices: [
    { value: 2, rule: 2, label: "2 redeals" },
    { value: 3, rule: 3, label: "3 redeals" },
  ],
  defaultRule: DEFAULT_MAX_REDEALS,
});

/** Which of the Moons to deal, which share a grid and differ in the deal. */
const MOON_DEAL = gameOption<MontanaVariant>({
  id: "variant",
  label: "Deal",
  description: "Where the 4 gaps are when the game starts.",
  choices: [
    {
      value: 1,
      rule: MontanaVariant.BLUE_MOON,
      label: "Blue Moon",
      description: "Each gap is where an Ace was dealt.",
    },
    {
      value: 2,
      rule: MontanaVariant.RED_MOON,
      label: "Red Moon",
      description:
        "Each gap is next to an Ace, so you can start building every row. Easier.",
    },
  ],
  control: "list",
  defaultRule: MontanaVariant.BLUE_MOON,
});

/** What may fill an empty column in Aces Up. */
const ACES_UP_SPACES = gameOption<AcesUpSpaces>({
  id: "emptyColumns",
  label: "Empty columns",
  description:
    "You can move a top card into an empty column. With Aces only, it must be an Ace.",
  choices: [
    { value: 0, rule: AcesUpSpaces.ANY_CARD, label: "Any card" },
    { value: 1, rule: AcesUpSpaces.ACES_ONLY, label: "Aces only" },
  ],
  defaultRule: DEFAULT_ACES_UP_SPACES,
});

/** Which of the games on Calculation's board to deal. */
const CALCULATION_VARIANT = gameOption<CalculationVariant>({
  id: "variant",
  label: "Variant",
  description: "How you build the 4 foundations.",
  choices: [
    {
      value: 0,
      rule: CalculationVariant.CALCULATION,
      label: "Calculation",
      description:
        "The foundations start on Ace, 2, 3 and 4, and go up by 1s, 2s, 3s and 4s.",
    },
    {
      value: 1,
      rule: CalculationVariant.SIR_TOMMY,
      label: "Sir Tommy",
      description: "Every foundation starts on an Ace and goes up by 1.",
    },
  ],
  control: "list",
  defaultRule: DEFAULT_CALCULATION_VARIANT,
});

/** Which scoring Poker Squares counts its lines by. */
const POKER_SQUARES_SCORING = gameOption<PokerSquaresScoring>({
  id: "scoring",
  label: "Scoring",
  description:
    "In American scoring, a flush beats a straight and you win at 200. In English scoring, a straight beats a flush and you win at 70.",
  choices: [
    {
      value: 0,
      rule: PokerSquaresScoring.AMERICAN,
      label: "American",
    },
    { value: 1, rule: PokerSquaresScoring.ENGLISH, label: "English" },
  ],
  defaultRule: DEFAULT_POKER_SQUARES_SCORING,
});

export const BAKERS_DOZEN = {
  id: "bakersdozen" as const,
  name: "Baker's Dozen",
  options: [],
  layout: BAKERS_DOZEN_LAYOUT,
  arrangement: {
    layouts: BAKERS_DOZEN_ARRANGED_LAYOUTS,
    pilesName: "foundations",
  },
  create: () => dealt(new BakersDozenGame()),
} satisfies CatalogEntry<BakersDozenGame>;

export const MONTANA = {
  id: "montana" as const,
  name: "Montana",
  options: [MONTANA_REDEALS],
  layout: MONTANA_LAYOUT,
  create: (values: GameOptionValues) =>
    dealt(new MontanaGame({ maxRedeals: optionRule(values, MONTANA_REDEALS) })),
} satisfies CatalogEntry<MontanaGame>;

/*
 * Blue Moon is an entry of its own because its grid is fourteen wide, not
 * Montana's thirteen. Red Moon shares its grid, so it is an option on it.
 */

export const BLUE_MOON = {
  id: "bluemoon" as const,
  name: "Blue Moon",
  options: [MOON_DEAL],
  layout: BLUE_MOON_LAYOUT,
  create: (values: GameOptionValues) =>
    dealt(new MontanaGame({ variant: optionRule(values, MOON_DEAL) })),
} satisfies CatalogEntry<MontanaGame>;

export const BISLEY = {
  id: "bisley" as const,
  name: "Bisley",
  options: [],
  layout: BISLEY_LAYOUT,
  create: () => dealt(new BisleyGame()),
} satisfies CatalogEntry<BisleyGame>;

export const ACES_UP = {
  id: "acesup" as const,
  name: "Aces Up",
  options: [ACES_UP_SPACES],
  layout: ACES_UP_LAYOUT,
  arrangement: {
    layouts: ACES_UP_ARRANGED_LAYOUTS,
    pilesName: "stock and discard",
    sideName: "stock",
  },
  create: (values: GameOptionValues) =>
    dealt(new AcesUpGame({ spaces: optionRule(values, ACES_UP_SPACES) })),
} satisfies CatalogEntry<AcesUpGame>;

export const CALCULATION = {
  id: "calculation" as const,
  name: "Calculation",
  options: [CALCULATION_VARIANT],
  layout: CALCULATION_LAYOUT,
  arrangement: {
    layouts: CALCULATION_ARRANGED_LAYOUTS,
    pilesName: "stock, hand and foundations",
    sideName: "stock",
  },
  create: (values: GameOptionValues) =>
    dealt(
      new CalculationGame({
        variant: optionRule(values, CALCULATION_VARIANT),
      }),
    ),
} satisfies CatalogEntry<CalculationGame>;

export const FLOWER_GARDEN = {
  id: "flowergarden" as const,
  name: "Flower Garden",
  options: [],
  layout: FLOWER_GARDEN_LAYOUT,
  arrangement: {
    layouts: FLOWER_GARDEN_ARRANGED_LAYOUTS,
    pilesName: "bouquet and foundations",
  },
  create: () => dealt(new FlowerGardenGame()),
} satisfies CatalogEntry<FlowerGardenGame>;

export const GRANDFATHERS_CLOCK = {
  id: "grandfathersclock" as const,
  name: "Grandfather's Clock",
  options: [],
  layout: GRANDFATHERS_CLOCK_LAYOUT,
  create: () => dealt(new GrandfathersClockGame()),
} satisfies CatalogEntry<GrandfathersClockGame>;

export const POKER_SQUARES = {
  id: "pokersquares" as const,
  name: "Poker Squares",
  options: [POKER_SQUARES_SCORING],
  layout: POKER_SQUARES_LAYOUT,
  arrangement: {
    layouts: POKER_SQUARES_ARRANGED_LAYOUTS,
    pilesName: "stock and the card to place",
    sideName: "stock",
  },
  create: (values: GameOptionValues) =>
    dealt(
      new PokerSquaresGame({
        scoring: optionRule(values, POKER_SQUARES_SCORING),
      }),
    ),
} satisfies CatalogEntry<PokerSquaresGame>;
