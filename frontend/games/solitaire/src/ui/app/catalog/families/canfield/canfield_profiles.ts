import { CanfieldVariant } from "@/games/canfield/canfield_rules";
import { Difficulty, type GameProfile } from "../../game_profile.model";
import { type GameId, storedValues } from "../../game_catalog";

/** The profiles of the Canfield family's games. */
export const CANFIELD_FAMILY_PROFILES = {
  canfield: {
    family: "canfield",
    tagline:
      "Clear a 13-card reserve. Foundations start at the rank the deal turns up.",
    difficulty: Difficulty.HARD,
    decks: 1,
    allCardsVisible: false,
    aliases: ["Demon", "Fascination"],
    variants: [
      {
        name: "Storehouse",
        values: storedValues("canfield", {
          variant: CanfieldVariant.STOREHOUSE,
        }),
        tagline:
          "Canfield, but the Twos start the foundations and you build by suit.",
        difficulty: Difficulty.MEDIUM,
        aliases: ["Thirteen Up", "Reserve"],
      },
      {
        name: "Superior Canfield",
        values: storedValues("canfield", {
          variant: CanfieldVariant.SUPERIOR,
        }),
        tagline:
          "Canfield with the reserve face up, and any card can fill an empty column.",
        difficulty: Difficulty.MEDIUM,
      },
      {
        name: "Rainbow",
        values: storedValues("canfield", {
          variant: CanfieldVariant.RAINBOW,
        }),
        tagline:
          "Canfield, but you build down in any suit. Draw 1, with no redeals.",
        difficulty: Difficulty.HARD,
      },
    ],
  },
} satisfies Partial<Record<GameId, GameProfile>>;
