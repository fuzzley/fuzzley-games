import { deckCardIds } from "@/engine/core/card/deck";
import { SpiderGame } from "@/games/spider/spider_game";
import { type SpiderSuitCount, spiderDeck } from "@/games/spider/spider_deal";
import {
  SPIDER_ARRANGED_LAYOUTS,
  SPIDER_LAYOUT,
} from "@/games/spider/spider_layout";
import { ScorpionGame } from "@/games/scorpion/scorpion_game";
import { ScorpionVariant } from "@/games/scorpion/scorpion_rules";
import {
  SCORPION_ARRANGED_LAYOUTS,
  SCORPION_LAYOUT,
} from "@/games/scorpion/scorpion_layout";
import { SimpleSimonGame } from "@/games/simple_simon/simple_simon_game";
import { SimpleSimonVariant } from "@/games/simple_simon/simple_simon_rules";
import {
  MRS_MOP_ARRANGED_LAYOUTS,
  MRS_MOP_LAYOUT,
  SIMPLE_SIMON_ARRANGED_LAYOUTS,
  SIMPLE_SIMON_LAYOUT,
} from "@/games/simple_simon/simple_simon_layout";
import { SpideretteGame } from "@/games/spiderette/spiderette_game";
import { SpideretteVariant } from "@/games/spiderette/spiderette_rules";
import {
  SPIDERETTE_ARRANGED_LAYOUTS,
  SPIDERETTE_LAYOUT,
} from "@/games/spiderette/spiderette_layout";
import {
  type GameOptionValues,
  type CatalogEntry,
  optionRule,
  gameOption,
  dealt,
} from "../../catalog_entry";

/*
 * The catalog entries of the Spider family, and the rules they let a player
 * choose. Each entry is declared with `satisfies`, so it keeps the literal id
 * and game type the board registry is checked against.
 */

const SPIDER_SUIT_COUNT = gameOption<SpiderSuitCount>({
  id: "suitCount",
  label: "Suits",
  description:
    "You always play with 104 cards. The fewer the suits, the easier the game.",
  choices: [
    { value: 1, rule: 1, label: "1 suit" },
    { value: 2, rule: 2, label: "2 suits" },
    { value: 4, rule: 4, label: "4 suits" },
  ],
  defaultRule: 4,
});

/** Which of the Scorpion family to deal. */
const SCORPION_VARIANT = gameOption<ScorpionVariant>({
  id: "variant",
  label: "Variant",
  description: "All 3 deal 7 columns of 7 and a stock of 3.",
  choices: [
    {
      value: 0,
      rule: ScorpionVariant.SCORPION,
      label: "Scorpion",
      description:
        "Only a King can fill an empty column. 4 columns start with 3 cards face down.",
    },
    {
      value: 1,
      rule: ScorpionVariant.WASP,
      label: "Wasp",
      description:
        "Any card, with the cards on top of it, can fill an empty column. Easier.",
    },
    {
      value: 2,
      rule: ScorpionVariant.SCORPION_II,
      label: "Scorpion II",
      description: "Only the first 3 columns start with cards face down.",
    },
  ],
  control: "list",
  defaultRule: ScorpionVariant.SCORPION,
});

/** Which of the Spiderette pair to deal. */
const SPIDERETTE_VARIANT = gameOption<SpideretteVariant>({
  id: "variant",
  label: "Deal",
  description: "How the cards are dealt to the 7 columns.",
  choices: [
    {
      value: 0,
      rule: SpideretteVariant.SPIDERETTE,
      label: "Spiderette",
      description:
        "Columns of 1 to 7 cards, like Klondike, with 24 in the stock.",
    },
    {
      value: 1,
      rule: SpideretteVariant.WILL_O_THE_WISP,
      label: "Will o' the Wisp",
      description: "3 cards in each column, with 31 in the stock. Easier.",
    },
  ],
  control: "list",
  defaultRule: SpideretteVariant.SPIDERETTE,
});

export const SPIDER = {
  id: "spider" as const,
  name: "Spider",
  options: [SPIDER_SUIT_COUNT],
  layout: SPIDER_LAYOUT,
  arrangement: {
    layouts: SPIDER_ARRANGED_LAYOUTS,
    pilesName: "stock and foundations",
    sideName: "stock",
  },
  create: (values: GameOptionValues) =>
    dealt(
      new SpiderGame({
        cardIds: deckCardIds(spiderDeck(optionRule(values, SPIDER_SUIT_COUNT))),
      }),
    ),
} satisfies CatalogEntry<SpiderGame>;

export const SCORPION = {
  id: "scorpion" as const,
  name: "Scorpion",
  options: [SCORPION_VARIANT],
  layout: SCORPION_LAYOUT,
  arrangement: {
    layouts: SCORPION_ARRANGED_LAYOUTS,
    pilesName: "stock and foundations",
    sideName: "stock",
  },
  create: (values: GameOptionValues) =>
    dealt(new ScorpionGame({ variant: optionRule(values, SCORPION_VARIANT) })),
} satisfies CatalogEntry<ScorpionGame>;

export const SIMPLE_SIMON = {
  id: "simplesimon" as const,
  name: "Simple Simon",
  options: [],
  layout: SIMPLE_SIMON_LAYOUT,
  arrangement: {
    layouts: SIMPLE_SIMON_ARRANGED_LAYOUTS,
    pilesName: "foundations",
  },
  create: () => dealt(new SimpleSimonGame()),
} satisfies CatalogEntry<SimpleSimonGame>;

/*
 * Mrs. Mop plays by Simple Simon's rules on a grid of its own, so it is an
 * entry of its own.
 */
export const MRS_MOP = {
  id: "mrsmop" as const,
  name: "Mrs. Mop",
  options: [],
  layout: MRS_MOP_LAYOUT,
  arrangement: { layouts: MRS_MOP_ARRANGED_LAYOUTS, pilesName: "foundations" },
  create: () =>
    dealt(new SimpleSimonGame({ variant: SimpleSimonVariant.MRS_MOP })),
} satisfies CatalogEntry<SimpleSimonGame>;

export const SPIDERETTE = {
  id: "spiderette" as const,
  name: "Spiderette",
  options: [SPIDERETTE_VARIANT],
  layout: SPIDERETTE_LAYOUT,
  arrangement: {
    layouts: SPIDERETTE_ARRANGED_LAYOUTS,
    pilesName: "stock and foundations",
    sideName: "stock",
  },
  create: (values: GameOptionValues) =>
    dealt(
      new SpideretteGame({ variant: optionRule(values, SPIDERETTE_VARIANT) }),
    ),
} satisfies CatalogEntry<SpideretteGame>;
