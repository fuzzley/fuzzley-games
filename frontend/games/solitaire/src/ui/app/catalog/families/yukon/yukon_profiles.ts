import { YukonVariant } from "@/games/yukon/yukon_rules";
import { Difficulty, type GameProfile } from "../../game_profile.model";
import { type GameId, storedValues } from "../../game_catalog";

/** The profiles of the Yukon family's games. */
export const YUKON_FAMILY_PROFILES = {
  yukon: {
    family: "yukon",
    tagline:
      "No stock. Move any face-up card, along with everything on top of it.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: false,
    variants: [
      {
        name: "Alaska",
        values: storedValues("yukon", { variant: YukonVariant.ALASKA }),
        tagline: "Yukon, but you build up or down by suit.",
        difficulty: Difficulty.MEDIUM,
      },
      {
        name: "Russian Solitaire",
        values: storedValues("yukon", { variant: YukonVariant.RUSSIAN }),
        tagline: "Yukon, but you build down by suit.",
        difficulty: Difficulty.HARD,
      },
      {
        name: "Moosehide",
        values: storedValues("yukon", { variant: YukonVariant.MOOSEHIDE }),
        tagline: "Yukon, but you build down on a different suit.",
        difficulty: Difficulty.EASY,
      },
    ],
  },
} satisfies Partial<Record<GameId, GameProfile>>;
