import { MonteCarloVariant } from "@/games/monte_carlo/monte_carlo_rules";
import { PyramidGoal } from "@/games/pyramid/pyramid_rules";
import { Difficulty, type GameProfile } from "../../game_profile.model";
import { type GameId, storedValues } from "../../game_catalog";

/** The profiles of the pairing games. */
export const PAIRING_FAMILY_PROFILES = {
  nestor: {
    family: "pairing",
    tagline: "Pair free cards of the same rank until the board is clear.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: true,
  },
  montecarlo: {
    family: "pairing",
    tagline: "Pair touching cards in a 5 by 5 grid, then close the gaps.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: false,
    aliases: ["Weddings"],
    variants: [
      {
        name: "Monte Carlo Thirteens",
        values: storedValues("montecarlo", {
          variant: MonteCarloVariant.THIRTEENS,
        }),
        tagline: "Monte Carlo, but the pairs add up to 13.",
        difficulty: Difficulty.MEDIUM,
      },
    ],
  },
  pyramid: {
    family: "pairing",
    tagline: "Pair free cards that add up to 13 to take the pyramid apart.",
    difficulty: Difficulty.HARD,
    decks: 1,
    allCardsVisible: false,
    variants: [
      {
        name: "Relaxed Pyramid",
        values: storedValues("pyramid", { goal: PyramidGoal.PYRAMID_ONLY }),
        tagline: "Pyramid, but you win when the pyramid is clear.",
        difficulty: Difficulty.MEDIUM,
      },
    ],
  },
} satisfies Partial<Record<GameId, GameProfile>>;
