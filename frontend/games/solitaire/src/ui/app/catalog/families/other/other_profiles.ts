import { MontanaVariant } from "@/games/montana/montana_rules";
import { CalculationVariant } from "@/games/calculation/calculation_rules";
import { Difficulty, type GameProfile } from "../../game_profile.model";
import { type GameId, storedValues } from "../../game_catalog";

/** The profiles of the games that fit no family. */
export const OTHER_FAMILY_PROFILES = {
  bakersdozen: {
    family: "other",
    tagline:
      "13 columns with the Kings at the bottom. Empty columns stay empty.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: true,
  },
  montana: {
    family: "other",
    tagline: "Move cards into the gaps to sort each row by suit, 2 to King.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: true,
    aliases: ["Gaps"],
    variants: [
      {
        name: "Addiction",
        values: { redeals: 3 },
        tagline: "Montana, but you get 3 redeals.",
        difficulty: Difficulty.MEDIUM,
      },
    ],
  },
  bluemoon: {
    family: "other",
    tagline: "Montana with the Aces in play, at the start of each row.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: true,
    variants: [
      {
        name: "Red Moon",
        values: storedValues("bluemoon", {
          variant: MontanaVariant.RED_MOON,
        }),
        tagline: "Blue Moon, but each gap starts next to an Ace.",
        difficulty: Difficulty.EASY,
      },
    ],
  },
  bisley: {
    family: "other",
    tagline: "Build each suit up from its Ace and down from its King.",
    difficulty: Difficulty.EASY,
    decks: 1,
    allCardsVisible: true,
  },
  acesup: {
    family: "other",
    tagline: "Discard any card that has a higher card of its suit showing.",
    difficulty: Difficulty.HARD,
    decks: 1,
    allCardsVisible: false,
  },
  calculation: {
    family: "other",
    tagline: "Build 4 foundations, counting up by 1s, 2s, 3s and 4s.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: false,
    aliases: ["Broken Intervals"],
    variants: [
      {
        name: "Sir Tommy",
        values: storedValues("calculation", {
          variant: CalculationVariant.SIR_TOMMY,
        }),
        tagline: "Calculation, but every foundation goes up by 1 from an Ace.",
        difficulty: Difficulty.MEDIUM,
        aliases: ["Old Patience"],
      },
    ],
  },
  flowergarden: {
    family: "other",
    tagline: "6 beds, and a bouquet of 16 cards you can play at any time.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: true,
    aliases: ["The Garden", "Bouquet"],
  },
  grandfathersclock: {
    family: "other",
    tagline: "Build 12 foundations around a clock face, each up to its hour.",
    difficulty: Difficulty.EASY,
    decks: 1,
    allCardsVisible: true,
    aliases: ["Clock"],
  },
  pokersquares: {
    family: "other",
    tagline: "Place 25 cards in a grid to make 10 poker hands.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: false,
    aliases: ["Poker Solitaire"],
  },
} satisfies Partial<Record<GameId, GameProfile>>;
