import { Difficulty, type GameProfile } from "../../game_profile.model";
import type { GameId } from "../../game_catalog";

/** The profiles of the FreeCell family's games. */
export const FREECELL_FAMILY_PROFILES = {
  freecell: {
    family: "freecell",
    tagline:
      "Build down in alternating colors, with 4 free cells to park cards in.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: true,
  },
  bakers: {
    family: "freecell",
    tagline: "FreeCell's ancestor. Build the columns down by suit.",
    difficulty: Difficulty.HARD,
    decks: 1,
    allCardsVisible: true,
  },
  challengefreecell: {
    family: "freecell",
    tagline: "FreeCell with every Ace and 2 dealt to the bottom.",
    difficulty: Difficulty.HARD,
    decks: 1,
    allCardsVisible: true,
    variants: [
      {
        name: "Super Challenge FreeCell",
        values: { emptyColumns: 1 },
        tagline:
          "Challenge FreeCell, but only a King can fill an empty column.",
        difficulty: Difficulty.HARD,
      },
    ],
  },
  eightoff: {
    family: "freecell",
    tagline: "8 cells, 4 of them filled, and columns that build down by suit.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: true,
  },
  seahaven: {
    family: "freecell",
    tagline:
      "10 columns and 4 cells. Build by suit. Only Kings go in empty columns.",
    difficulty: Difficulty.HARD,
    decks: 1,
    allCardsVisible: true,
  },
  penguin: {
    family: "freecell",
    tagline:
      "7 columns, 7 cells. Foundations start at the rank of the first card dealt.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: true,
  },
} satisfies Partial<Record<GameId, GameProfile>>;
