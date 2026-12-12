import { CastleVariant } from "@/games/beleaguered_castle/castle_rules";
import { Difficulty, type GameProfile } from "../../game_profile.model";
import { type GameId, storedValues } from "../../game_catalog";

/** The profiles of the Castle family's games. */
export const CASTLE_FAMILY_PROFILES = {
  beleagueredcastle: {
    family: "castle",
    tagline: "8 open rows around the Aces. Move 1 card at a time.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: true,
    variants: [
      {
        name: "Streets and Alleys",
        values: storedValues("beleagueredcastle", {
          variant: CastleVariant.STREETS_AND_ALLEYS,
        }),
        tagline: "Beleaguered Castle, but the Aces are dealt into the rows.",
        difficulty: Difficulty.HARD,
      },
      {
        name: "Citadel",
        values: storedValues("beleagueredcastle", {
          variant: CastleVariant.CITADEL,
        }),
        tagline:
          "Beleaguered Castle, but cards go to the foundations during the deal.",
        difficulty: Difficulty.EASY,
      },
    ],
  },
  fortress: {
    family: "castle",
    tagline: "Free the Aces from 10 open rows, building up or down by suit.",
    difficulty: Difficulty.HARD,
    decks: 1,
    allCardsVisible: true,
  },
} satisfies Partial<Record<GameId, GameProfile>>;
