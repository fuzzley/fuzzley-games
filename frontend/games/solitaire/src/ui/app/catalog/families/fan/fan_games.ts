import { BristolGame } from "@/games/bristol/bristol_game";
import {
  BRISTOL_ARRANGED_LAYOUTS,
  BRISTOL_LAYOUT,
} from "@/games/bristol/bristol_layout";
import {
  BristolVariant,
  DEFAULT_BRISTOL_VARIANT,
} from "@/games/bristol/bristol_rules";
import { LaBelleLucieGame } from "@/games/la_belle_lucie/la_belle_lucie_game";
import {
  LA_BELLE_LUCIE_LAYOUT,
  TREFOIL_LAYOUT,
} from "@/games/la_belle_lucie/la_belle_lucie_layout";
import {
  DEFAULT_LA_BELLE_LUCIE_VARIANT,
  LaBelleLucieVariant,
} from "@/games/la_belle_lucie/la_belle_lucie_rules";
import {
  type GameOptionValues,
  type CatalogEntry,
  optionRule,
  gameOption,
  dealt,
} from "../../catalog_entry";

/*
 * The catalog entries of the Fan family, and the rules they let a player
 * choose. Each entry is declared with `satisfies`, so it keeps the literal id
 * and game type the board registry is checked against.
 */

/** Which of the games on Bristol's board to deal. */
const BRISTOL_VARIANT = gameOption<BristolVariant>({
  id: "variant",
  label: "Variant",
  description: "Whether the deal starts 1 foundation for you.",
  choices: [
    {
      value: 0,
      rule: BristolVariant.BRISTOL,
      label: "Bristol",
      description: "Start each foundation with an Ace when you find one.",
    },
    {
      value: 1,
      rule: BristolVariant.BELVEDERE,
      label: "Belvedere",
      description: "The deal puts 1 Ace on a foundation for you.",
    },
  ],
  control: "list",
  defaultRule: DEFAULT_BRISTOL_VARIANT,
});

/** Which of the games on La Belle Lucie's eighteen fans to deal. */
const LA_BELLE_LUCIE_VARIANT = gameOption<LaBelleLucieVariant>({
  id: "variant",
  label: "Variant",
  description: "All 3 are played on the same 18 fans.",
  choices: [
    {
      value: 0,
      rule: LaBelleLucieVariant.LA_BELLE_LUCIE,
      label: "La Belle Lucie",
      description: "Build down by suit, with 2 redeals. Empty fans stay empty.",
    },
    {
      value: 1,
      rule: LaBelleLucieVariant.THE_FAN,
      label: "The Fan",
      description: "Only a King can fill an empty fan. No redeals.",
    },
    {
      value: 2,
      rule: LaBelleLucieVariant.SHAMROCKS,
      label: "Shamrocks",
      description:
        "Build up or down in any suit, up to 3 cards a fan, with no redeals. Easier.",
    },
  ],
  control: "list",
  defaultRule: DEFAULT_LA_BELLE_LUCIE_VARIANT,
});

export const BRISTOL = {
  id: "bristol" as const,
  name: "Bristol",
  options: [BRISTOL_VARIANT],
  layout: BRISTOL_LAYOUT,
  arrangement: {
    layouts: BRISTOL_ARRANGED_LAYOUTS,
    pilesName: "stock, reserves and foundations",
    sideName: "stock",
  },
  create: (values: GameOptionValues) =>
    dealt(new BristolGame({ variant: optionRule(values, BRISTOL_VARIANT) })),
} satisfies CatalogEntry<BristolGame>;

export const LA_BELLE_LUCIE = {
  id: "labellelucie" as const,
  name: "La Belle Lucie",
  options: [LA_BELLE_LUCIE_VARIANT],
  layout: LA_BELLE_LUCIE_LAYOUT,
  create: (values: GameOptionValues) =>
    dealt(
      new LaBelleLucieGame({
        variant: optionRule(values, LA_BELLE_LUCIE_VARIANT),
      }),
    ),
} satisfies CatalogEntry<LaBelleLucieGame>;

/*
 * Trefoil plays by La Belle Lucie's rules on sixteen fans, a grid of its own,
 * so it is an entry of its own.
 */
export const TREFOIL = {
  id: "trefoil" as const,
  name: "Trefoil",
  options: [],
  layout: TREFOIL_LAYOUT,
  create: () =>
    dealt(new LaBelleLucieGame({ variant: LaBelleLucieVariant.TREFOIL })),
} satisfies CatalogEntry<LaBelleLucieGame>;
