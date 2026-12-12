import { FreeCellGame } from "@/games/freecell/freecell_game";
import { FreeCellVariant } from "@/games/freecell/freecell_rules";
import {
  FREECELL_ARRANGED_LAYOUTS,
  FREECELL_LAYOUT,
} from "@/games/freecell/freecell_layout";
import { EightOffGame } from "@/games/eight_off/eight_off_game";
import {
  EIGHT_OFF_ARRANGED_LAYOUTS,
  EIGHT_OFF_LAYOUT,
} from "@/games/eight_off/eight_off_layout";
import { SeahavenGame } from "@/games/seahaven/seahaven_game";
import {
  SEAHAVEN_ARRANGED_LAYOUTS,
  SEAHAVEN_LAYOUT,
} from "@/games/seahaven/seahaven_layout";
import { PenguinGame } from "@/games/penguin/penguin_game";
import {
  PENGUIN_ARRANGED_LAYOUTS,
  PENGUIN_LAYOUT,
} from "@/games/penguin/penguin_layout";
import {
  type GameOptionValues,
  type CatalogEntry,
  type CatalogArrangement,
  optionRule,
  gameOption,
  dealt,
} from "../../catalog_entry";

/*
 * The catalog entries of the FreeCell family, and the rules they let a player
 * choose. Each entry is declared with `satisfies`, so it keeps the literal id
 * and game type the board registry is checked against.
 */

const BAKERS_EMPTY_COLUMNS = gameOption<number>({
  id: "emptyColumns",
  label: "Empty columns",
  description: "Kings only also limits how many cards you can move at once.",
  choices: [
    { value: 0, rule: 0, label: "Any card" },
    { value: 1, rule: 1, label: "Kings only" },
  ],
  defaultRule: 0,
});

const CHALLENGE_EMPTY_COLUMNS = gameOption<number>({
  id: "emptyColumns",
  label: "Empty columns",
  description:
    "Kings only is Super Challenge FreeCell. Kings only also limits how many cards you can move at once.",
  choices: [
    { value: 0, rule: 0, label: "Any card" },
    { value: 1, rule: 1, label: "Kings only" },
  ],
  defaultRule: 0,
});

/** How FreeCell, Baker's Game and Challenge FreeCell may be arranged. */
const FREECELL_ARRANGEMENT: CatalogArrangement = {
  layouts: FREECELL_ARRANGED_LAYOUTS,
  pilesName: "free cells and foundations",
  sideName: "free cells",
};

export const FREECELL = {
  id: "freecell" as const,
  name: "FreeCell",
  options: [],
  layout: FREECELL_LAYOUT,
  arrangement: FREECELL_ARRANGEMENT,
  create: () => dealt(new FreeCellGame()),
} satisfies CatalogEntry<FreeCellGame>;

export const BAKERS = {
  id: "bakers" as const,
  name: "Baker's Game",
  options: [BAKERS_EMPTY_COLUMNS],
  layout: FREECELL_LAYOUT,
  arrangement: FREECELL_ARRANGEMENT,
  // FreeCell's class, playing by Baker's Game's column rules.
  create: (values: GameOptionValues) =>
    dealt(
      new FreeCellGame({
        variant:
          optionRule(values, BAKERS_EMPTY_COLUMNS) === 1
            ? FreeCellVariant.BAKERS_KINGS_ONLY
            : FreeCellVariant.BAKERS,
      }),
    ),
} satisfies CatalogEntry<FreeCellGame>;

/*
 * Challenge FreeCell is an entry of its own, as Baker's Game is, so that
 * FreeCell's entry can stay optionless.
 */

export const CHALLENGE_FREECELL = {
  id: "challengefreecell" as const,
  name: "Challenge FreeCell",
  options: [CHALLENGE_EMPTY_COLUMNS],
  layout: FREECELL_LAYOUT,
  arrangement: FREECELL_ARRANGEMENT,
  create: (values: GameOptionValues) =>
    dealt(
      new FreeCellGame({
        variant:
          optionRule(values, CHALLENGE_EMPTY_COLUMNS) === 1
            ? FreeCellVariant.SUPER_CHALLENGE
            : FreeCellVariant.CHALLENGE,
      }),
    ),
} satisfies CatalogEntry<FreeCellGame>;

export const EIGHT_OFF = {
  id: "eightoff" as const,
  name: "Eight Off",
  options: [],
  layout: EIGHT_OFF_LAYOUT,
  arrangement: {
    layouts: EIGHT_OFF_ARRANGED_LAYOUTS,
    pilesName: "cells and foundations",
    sideName: "cells",
  },
  create: () => dealt(new EightOffGame()),
} satisfies CatalogEntry<EightOffGame>;

export const SEAHAVEN = {
  id: "seahaven" as const,
  name: "Seahaven Towers",
  options: [],
  layout: SEAHAVEN_LAYOUT,
  arrangement: {
    layouts: SEAHAVEN_ARRANGED_LAYOUTS,
    pilesName: "cells and foundations",
    sideName: "cells",
  },
  create: () => dealt(new SeahavenGame()),
} satisfies CatalogEntry<SeahavenGame>;

export const PENGUIN = {
  id: "penguin" as const,
  name: "Penguin",
  options: [],
  layout: PENGUIN_LAYOUT,
  arrangement: {
    layouts: PENGUIN_ARRANGED_LAYOUTS,
    pilesName: "free cells and foundations",
    sideName: "free cells",
  },
  create: () => dealt(new PenguinGame()),
} satisfies CatalogEntry<PenguinGame>;
