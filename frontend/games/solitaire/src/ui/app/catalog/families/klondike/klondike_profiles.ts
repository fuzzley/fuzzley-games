import { KlondikeVariant } from "@/games/klondike/klondike_rules";
import { Difficulty, type GameProfile } from "../../game_profile.model";
import { type GameId, storedValues } from "../../game_catalog";

/** The profiles of the Klondike family's games. */
export const KLONDIKE_FAMILY_PROFILES = {
  klondike: {
    family: "klondike",
    tagline:
      "Build down in alternating colors. Draw 3, or Draw 1 for an easier game.",
    difficulty: {
      optionId: "drawCount",
      byChoice: { 1: Difficulty.EASY, 3: Difficulty.MEDIUM },
    },
    decks: 1,
    allCardsVisible: false,
    variants: [
      {
        name: "Whitehead",
        values: storedValues("klondike", {
          variant: KlondikeVariant.WHITEHEAD,
        }),
        tagline:
          "Klondike, but dealt face up, and you build down in the same color.",
        difficulty: Difficulty.MEDIUM,
      },
      {
        name: "Thumb and Pouch",
        values: storedValues("klondike", {
          variant: KlondikeVariant.THUMB_AND_POUCH,
        }),
        tagline: "Klondike, but you build down on a different suit.",
        difficulty: Difficulty.EASY,
      },
      {
        name: "Saratoga",
        values: storedValues("klondike", {
          variant: KlondikeVariant.SARATOGA,
        }),
        tagline: "Klondike, but the columns are dealt face up.",
        difficulty: Difficulty.EASY,
      },
    ],
  },
  easthaven: {
    family: "klondike",
    tagline: "Like Klondike, but the stock deals a card onto every column.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: false,
  },
  doubleklondike: {
    family: "klondike",
    tagline: "Klondike from 2 decks, on 9 columns.",
    difficulty: Difficulty.EASY,
    decks: 2,
    allCardsVisible: false,
  },
} satisfies Partial<Record<GameId, GameProfile>>;
