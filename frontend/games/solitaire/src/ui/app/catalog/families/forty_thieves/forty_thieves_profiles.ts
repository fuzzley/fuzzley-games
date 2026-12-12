import { FortyThievesVariant } from "@/games/forty_thieves/forty_thieves_rules";
import { Difficulty, type GameProfile } from "../../game_profile.model";
import { type GameId, storedValues } from "../../game_catalog";

/** The profiles of the Forty Thieves family's games. */
export const FORTY_THIEVES_FAMILY_PROFILES = {
  fortythieves: {
    family: "fortythieves",
    tagline: "Build down by suit across 10 columns. Move 1 card at a time.",
    difficulty: Difficulty.HARD,
    decks: 2,
    allCardsVisible: false,
    variants: [
      {
        name: "Josephine",
        values: storedValues("fortythieves", {
          variant: FortyThievesVariant.JOSEPHINE,
        }),
        tagline: "Forty Thieves, but you can move runs of the same suit.",
        difficulty: Difficulty.MEDIUM,
        aliases: ["Streets"],
      },
      {
        name: "Rank and File",
        values: storedValues("fortythieves", {
          variant: FortyThievesVariant.RANK_AND_FILE,
        }),
        tagline:
          "Forty Thieves, but you build in alternating colors and can move runs.",
        difficulty: Difficulty.HARD,
      },
      {
        name: "Indian",
        values: storedValues("fortythieves", {
          variant: FortyThievesVariant.INDIAN,
        }),
        tagline:
          "Forty Thieves on columns of 3, and you build down on a different suit.",
        difficulty: Difficulty.MEDIUM,
      },
      {
        name: "Number Ten",
        values: storedValues("fortythieves", {
          variant: FortyThievesVariant.NUMBER_TEN,
        }),
        tagline:
          "Like Rank and File, but only 2 cards in each column start face down.",
        difficulty: Difficulty.MEDIUM,
      },
    ],
  },
  maria: {
    family: "fortythieves",
    tagline: "Forty Thieves on 9 columns, in alternating colors.",
    difficulty: Difficulty.MEDIUM,
    decks: 2,
    allCardsVisible: false,
  },
  limited: {
    family: "fortythieves",
    tagline: "Forty Thieves spread over 12 shallow columns.",
    difficulty: Difficulty.MEDIUM,
    decks: 2,
    allCardsVisible: false,
  },
  lucas: {
    family: "fortythieves",
    tagline: "13 columns of 3, with the Aces already on the foundations.",
    difficulty: Difficulty.MEDIUM,
    decks: 2,
    allCardsVisible: false,
  },
} satisfies Partial<Record<GameId, GameProfile>>;
