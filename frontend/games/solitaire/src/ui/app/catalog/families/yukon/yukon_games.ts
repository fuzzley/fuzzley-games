import { YukonGame } from "@/games/yukon/yukon_game";
import { YukonVariant } from "@/games/yukon/yukon_rules";
import {
  YUKON_ARRANGED_LAYOUTS,
  YUKON_LAYOUT,
} from "@/games/yukon/yukon_layout";
import {
  type GameOptionValues,
  type CatalogEntry,
  optionRule,
  gameOption,
  dealt,
} from "../../catalog_entry";

/*
 * The catalog entries of the Yukon family, and the rules they let a player
 * choose. Each entry is declared with `satisfies`, so it keeps the literal id
 * and game type the board registry is checked against.
 */

/** Which of the Yukon family to deal. */
const YUKON_VARIANT = gameOption<YukonVariant>({
  id: "variant",
  label: "Variant",
  description:
    "All 4 deal like Yukon. They differ in how you build the columns.",
  choices: [
    {
      value: 0,
      rule: YukonVariant.YUKON,
      label: "Yukon",
      description: "Build down in alternating colors.",
    },
    {
      value: 1,
      rule: YukonVariant.ALASKA,
      label: "Alaska",
      description: "Build up or down by suit.",
    },
    {
      value: 2,
      rule: YukonVariant.RUSSIAN,
      label: "Russian Solitaire",
      description: "Build down by suit. Harder.",
    },
    {
      value: 3,
      rule: YukonVariant.MOOSEHIDE,
      label: "Moosehide",
      description: "Build down on a different suit. Easier.",
    },
  ],
  control: "list",
  defaultRule: YukonVariant.YUKON,
});

export const YUKON = {
  id: "yukon" as const,
  name: "Yukon",
  options: [YUKON_VARIANT],
  layout: YUKON_LAYOUT,
  arrangement: { layouts: YUKON_ARRANGED_LAYOUTS, pilesName: "foundations" },
  create: (values: GameOptionValues) =>
    dealt(new YukonGame({ variant: optionRule(values, YUKON_VARIANT) })),
} satisfies CatalogEntry<YukonGame>;
