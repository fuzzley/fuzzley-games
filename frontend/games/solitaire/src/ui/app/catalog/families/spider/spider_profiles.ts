import { SpideretteVariant } from "@/games/spiderette/spiderette_rules";
import { ScorpionVariant } from "@/games/scorpion/scorpion_rules";
import { Difficulty, type GameProfile } from "../../game_profile.model";
import { type GameId, storedValues } from "../../game_catalog";

/** The profiles of the Spider family's games. */
export const SPIDER_FAMILY_PROFILES = {
  spider: {
    family: "spider",
    tagline: "Build King-to-Ace runs by suit across 10 columns.",
    difficulty: {
      optionId: "suitCount",
      byChoice: {
        1: Difficulty.EASY,
        2: Difficulty.MEDIUM,
        4: Difficulty.HARD,
      },
    },
    decks: 2,
    allCardsVisible: false,
  },
  scorpion: {
    family: "spider",
    tagline:
      "Move any face-up card to build King-to-Ace runs by suit, like Spider.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: false,
    variants: [
      {
        name: "Wasp",
        values: storedValues("scorpion", { variant: ScorpionVariant.WASP }),
        tagline: "Scorpion, but any card can fill an empty column.",
        difficulty: Difficulty.EASY,
      },
      {
        name: "Scorpion II",
        values: storedValues("scorpion", {
          variant: ScorpionVariant.SCORPION_II,
        }),
        tagline: "Scorpion, but only 3 columns start with cards face down.",
        difficulty: Difficulty.MEDIUM,
      },
    ],
  },
  simplesimon: {
    family: "spider",
    tagline: "Spider with 1 deck, every card face up and no stock.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: true,
  },
  mrsmop: {
    family: "spider",
    tagline: "2 decks dealt face up across 13 columns, with no stock.",
    difficulty: Difficulty.MEDIUM,
    decks: 2,
    allCardsVisible: true,
  },
  spiderette: {
    family: "spider",
    tagline: "Spider with 1 deck, on 7 columns.",
    difficulty: Difficulty.HARD,
    decks: 1,
    allCardsVisible: false,
    variants: [
      {
        name: "Will o' the Wisp",
        values: storedValues("spiderette", {
          variant: SpideretteVariant.WILL_O_THE_WISP,
        }),
        tagline: "Spiderette, but each column is dealt 3 cards.",
        difficulty: Difficulty.MEDIUM,
      },
    ],
  },
} satisfies Partial<Record<GameId, GameProfile>>;
