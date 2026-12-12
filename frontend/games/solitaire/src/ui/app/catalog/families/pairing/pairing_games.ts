import { NestorGame } from "@/games/nestor/nestor_game";
import {
  NESTOR_ARRANGED_LAYOUTS,
  NESTOR_LAYOUT,
} from "@/games/nestor/nestor_layout";
import { MonteCarloGame } from "@/games/monte_carlo/monte_carlo_game";
import {
  MONTE_CARLO_ARRANGED_LAYOUTS,
  MONTE_CARLO_LAYOUT,
} from "@/games/monte_carlo/monte_carlo_layout";
import {
  DEFAULT_MONTE_CARLO_VARIANT,
  MonteCarloVariant,
} from "@/games/monte_carlo/monte_carlo_rules";
import { PyramidGame } from "@/games/pyramid/pyramid_game";
import {
  PYRAMID_ARRANGED_LAYOUTS,
  PYRAMID_LAYOUT,
} from "@/games/pyramid/pyramid_layout";
import {
  DEFAULT_PYRAMID_GOAL,
  DEFAULT_PYRAMID_PASSES,
  PyramidGoal,
  type PyramidPasses,
} from "@/games/pyramid/pyramid_rules";
import {
  type GameOptionValues,
  type CatalogEntry,
  optionRule,
  gameOption,
  dealt,
} from "../../catalog_entry";

/*
 * The catalog entries of the pairing games, and the rules they let a player
 * choose. Each entry is declared with `satisfies`, so it keeps the literal id
 * and game type the board registry is checked against.
 */

/** Which of the games on Monte Carlo's grid to deal. */
const MONTE_CARLO_VARIANT = gameOption<MonteCarloVariant>({
  id: "variant",
  label: "Variant",
  description: "Which cards make a pair.",
  choices: [
    {
      value: 0,
      rule: MonteCarloVariant.MONTE_CARLO,
      label: "Monte Carlo",
      description: "Pair touching cards of the same rank.",
    },
    {
      value: 1,
      rule: MonteCarloVariant.THIRTEENS,
      label: "Thirteens",
      description:
        "Pair touching cards that add up to 13. You discard a King on its own.",
    },
  ],
  control: "list",
  defaultRule: DEFAULT_MONTE_CARLO_VARIANT,
});

/** When a game of Pyramid is won. */
const PYRAMID_GOAL = gameOption<PyramidGoal>({
  id: "goal",
  label: "Goal",
  description:
    "Pyramid only is Relaxed Pyramid. You win when the pyramid is clear, even with cards left over.",
  choices: [
    { value: 0, rule: PyramidGoal.ALL_CARDS, label: "All cards" },
    {
      value: 1,
      rule: PyramidGoal.PYRAMID_ONLY,
      label: "Pyramid only",
    },
  ],
  defaultRule: DEFAULT_PYRAMID_GOAL,
});

/** How many times Pyramid's stock may be gone through. */
const PYRAMID_PASSES = gameOption<PyramidPasses>({
  id: "passes",
  label: "Passes",
  description: "How many times you can go through the stock.",
  choices: [
    { value: 1, rule: 1, label: "1 pass" },
    { value: 3, rule: 3, label: "3 passes" },
  ],
  defaultRule: DEFAULT_PYRAMID_PASSES,
});

export const NESTOR = {
  id: "nestor" as const,
  name: "Nestor",
  options: [],
  layout: NESTOR_LAYOUT,
  arrangement: {
    layouts: NESTOR_ARRANGED_LAYOUTS,
    pilesName: "reserve and discard",
    sideName: "reserve",
  },
  create: () => dealt(new NestorGame()),
} satisfies CatalogEntry<NestorGame>;

export const MONTE_CARLO = {
  id: "montecarlo" as const,
  name: "Monte Carlo",
  options: [MONTE_CARLO_VARIANT],
  layout: MONTE_CARLO_LAYOUT,
  arrangement: {
    layouts: MONTE_CARLO_ARRANGED_LAYOUTS,
    pilesName: "stock and discard",
    sideName: "stock",
  },
  create: (values: GameOptionValues) =>
    dealt(
      new MonteCarloGame({ variant: optionRule(values, MONTE_CARLO_VARIANT) }),
    ),
} satisfies CatalogEntry<MonteCarloGame>;

export const PYRAMID = {
  id: "pyramid" as const,
  name: "Pyramid",
  options: [PYRAMID_GOAL, PYRAMID_PASSES],
  layout: PYRAMID_LAYOUT,
  arrangement: {
    layouts: PYRAMID_ARRANGED_LAYOUTS,
    pilesName: "stock, hand, waste and discard",
    sideName: "stock",
  },
  create: (values: GameOptionValues) =>
    dealt(
      new PyramidGame({
        goal: optionRule(values, PYRAMID_GOAL),
        passes: optionRule(values, PYRAMID_PASSES),
      }),
    ),
} satisfies CatalogEntry<PyramidGame>;
