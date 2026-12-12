import { CanfieldGame } from "@/games/canfield/canfield_game";
import {
  CANFIELD_ARRANGED_LAYOUTS,
  CANFIELD_LAYOUT,
} from "@/games/canfield/canfield_layout";
import {
  CanfieldVariant,
  DEFAULT_CANFIELD_VARIANT,
} from "@/games/canfield/canfield_rules";
import {
  type GameOptionValues,
  type CatalogEntry,
  optionRule,
  gameOption,
  dealt,
} from "../../catalog_entry";

/*
 * The catalog entries of the Canfield family, and the rules they let a player
 * choose. Each entry is declared with `satisfies`, so it keeps the literal id
 * and game type the board registry is checked against.
 */

/** Which of the Canfield family to deal. */
const CANFIELD_VARIANT = gameOption<CanfieldVariant>({
  id: "variant",
  label: "Variant",
  description: "All 4 have a reserve of 13 cards and 4 columns.",
  choices: [
    {
      value: 0,
      rule: CanfieldVariant.CANFIELD,
      label: "Canfield",
      description:
        "Build down in alternating colors. Draw 3, with no limit on redeals.",
    },
    {
      value: 1,
      rule: CanfieldVariant.STOREHOUSE,
      label: "Storehouse",
      description:
        "The Twos start the foundations, and you build down by suit. Draw 1, with 2 redeals. Easier.",
    },
    {
      value: 2,
      rule: CanfieldVariant.SUPERIOR,
      label: "Superior Canfield",
      description:
        "The reserve is face up, and any card can fill an empty column. Easier.",
    },
    {
      value: 3,
      rule: CanfieldVariant.RAINBOW,
      label: "Rainbow",
      description: "Build down in any suit. Draw 1, with no redeals.",
    },
  ],
  control: "list",
  defaultRule: DEFAULT_CANFIELD_VARIANT,
});

export const CANFIELD = {
  id: "canfield" as const,
  name: "Canfield",
  options: [CANFIELD_VARIANT],
  layout: CANFIELD_LAYOUT,
  arrangement: {
    layouts: CANFIELD_ARRANGED_LAYOUTS,
    pilesName: "stock, waste and foundations",
    sideName: "stock",
  },
  create: (values: GameOptionValues) =>
    dealt(new CanfieldGame({ variant: optionRule(values, CANFIELD_VARIANT) })),
} satisfies CatalogEntry<CanfieldGame>;
