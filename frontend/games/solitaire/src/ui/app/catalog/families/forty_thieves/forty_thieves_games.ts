import { FortyThievesGame } from "@/games/forty_thieves/forty_thieves_game";
import { FortyThievesVariant } from "@/games/forty_thieves/forty_thieves_rules";
import {
  FORTY_THIEVES_ARRANGED_LAYOUTS,
  FORTY_THIEVES_LAYOUT,
  LIMITED_ARRANGED_LAYOUTS,
  LIMITED_LAYOUT,
  LUCAS_ARRANGED_LAYOUTS,
  LUCAS_LAYOUT,
  MARIA_ARRANGED_LAYOUTS,
  MARIA_LAYOUT,
} from "@/games/forty_thieves/forty_thieves_layout";
import {
  type GameOptionValues,
  type CatalogEntry,
  optionRule,
  gameOption,
  dealt,
} from "../../catalog_entry";

/*
 * The catalog entries of the Forty Thieves family, and the rules they let a
 * player choose. Each entry is declared with `satisfies`, so it keeps the
 * literal id and game type the board registry is checked against.
 */

/** Which of the Forty Thieves family to deal. */
const FORTY_THIEVES_VARIANT = gameOption<FortyThievesVariant>({
  id: "variant",
  label: "Variant",
  description:
    "All 5 are played on 10 columns from 2 decks. The rules for the columns differ.",
  choices: [
    {
      value: 0,
      rule: FortyThievesVariant.FORTY_THIEVES,
      label: "Forty Thieves",
      description: "Build down by suit. Move 1 card at a time.",
    },
    {
      value: 1,
      rule: FortyThievesVariant.JOSEPHINE,
      label: "Josephine",
      description: "Build down by suit, and you can move runs. Easier.",
    },
    {
      value: 2,
      rule: FortyThievesVariant.RANK_AND_FILE,
      label: "Rank and File",
      description:
        "Build down in alternating colors, and you can move runs. 3 cards in each column start face down.",
    },
    {
      value: 5,
      rule: FortyThievesVariant.INDIAN,
      label: "Indian",
      description:
        "Build down on a different suit. Each column has 3 cards, and 1 starts face down. Easier.",
    },
    {
      value: 6,
      rule: FortyThievesVariant.NUMBER_TEN,
      label: "Number Ten",
      description:
        "Like Rank and File, but 2 cards in each column start face down. Easier.",
    },
  ],
  control: "list",
  defaultRule: FortyThievesVariant.FORTY_THIEVES,
});

export const FORTY_THIEVES = {
  id: "fortythieves" as const,
  name: "Forty Thieves",
  options: [FORTY_THIEVES_VARIANT],
  layout: FORTY_THIEVES_LAYOUT,
  arrangement: {
    layouts: FORTY_THIEVES_ARRANGED_LAYOUTS,
    pilesName: "stock, waste and foundations",
    sideName: "stock",
  },
  create: (values: GameOptionValues) =>
    dealt(
      new FortyThievesGame({
        variant: optionRule(values, FORTY_THIEVES_VARIANT),
      }),
    ),
} satisfies CatalogEntry<FortyThievesGame>;

/*
 * Maria, Limited and Lucas are entries of their own rather than Forty Thieves
 * variants because they change the grid, not just the rules on it.
 */

export const MARIA = {
  id: "maria" as const,
  name: "Maria",
  options: [],
  layout: MARIA_LAYOUT,
  arrangement: {
    layouts: MARIA_ARRANGED_LAYOUTS,
    pilesName: "stock, waste and foundations",
    sideName: "stock",
  },
  create: () =>
    dealt(new FortyThievesGame({ variant: FortyThievesVariant.MARIA })),
} satisfies CatalogEntry<FortyThievesGame>;

export const LIMITED = {
  id: "limited" as const,
  name: "Limited",
  options: [],
  layout: LIMITED_LAYOUT,
  arrangement: {
    layouts: LIMITED_ARRANGED_LAYOUTS,
    pilesName: "stock, waste and foundations",
    sideName: "stock",
  },
  create: () =>
    dealt(new FortyThievesGame({ variant: FortyThievesVariant.LIMITED })),
} satisfies CatalogEntry<FortyThievesGame>;

export const LUCAS = {
  id: "lucas" as const,
  name: "Lucas",
  options: [],
  layout: LUCAS_LAYOUT,
  arrangement: {
    layouts: LUCAS_ARRANGED_LAYOUTS,
    pilesName: "stock, waste and foundations",
    sideName: "stock",
  },
  create: () =>
    dealt(new FortyThievesGame({ variant: FortyThievesVariant.LUCAS })),
} satisfies CatalogEntry<FortyThievesGame>;
