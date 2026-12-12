import { GolfVariant } from "@/games/golf/golf_rules";
import { Difficulty, type GameProfile } from "../../game_profile.model";
import { type GameId, storedValues } from "../../game_catalog";

/** The profiles of the Golf family's games. */
export const GOLF_FAMILY_PROFILES = {
  golf: {
    family: "golf",
    tagline: "Clear 7 columns by playing cards 1 rank up or down onto 1 pile.",
    difficulty: Difficulty.HARD,
    decks: 1,
    allCardsVisible: false,
    variants: [
      {
        name: "Queens on Kings",
        values: storedValues("golf", {
          variant: GolfVariant.QUEENS_ON_KINGS,
        }),
        tagline: "Golf, but you can play a Queen on a King.",
        difficulty: Difficulty.HARD,
      },
      {
        name: "Putt Putt",
        values: storedValues("golf", { variant: GolfVariant.PUTT_PUTT }),
        tagline: "Golf, but the ranks wrap around from King to Ace.",
        difficulty: Difficulty.MEDIUM,
      },
    ],
  },
  blackhole: {
    family: "golf",
    tagline: "Play every card into the hole, 1 rank up or down.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: true,
  },
  allinarow: {
    family: "golf",
    tagline:
      "13 columns of 4. Play every card onto 1 pile, starting with any card.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: true,
  },
  tripeaks: {
    family: "golf",
    tagline: "Clear 3 peaks by playing cards 1 rank up or down onto the waste.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: false,
    aliases: ["Three Peaks", "Tri Towers"],
  },
} satisfies Partial<Record<GameId, GameProfile>>;
