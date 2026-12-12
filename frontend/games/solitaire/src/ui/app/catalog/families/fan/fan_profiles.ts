import { BristolVariant } from "@/games/bristol/bristol_rules";
import { LaBelleLucieVariant } from "@/games/la_belle_lucie/la_belle_lucie_rules";
import { Difficulty, type GameProfile } from "../../game_profile.model";
import { type GameId, storedValues } from "../../game_catalog";

/** The profiles of the Fan family's games. */
export const FAN_FAMILY_PROFILES = {
  bristol: {
    family: "fan",
    tagline: "8 fans, and 3 reserves that the stock deals onto.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: false,
    variants: [
      {
        name: "Belvedere",
        values: storedValues("bristol", {
          variant: BristolVariant.BELVEDERE,
        }),
        tagline: "Bristol, but 1 Ace starts on a foundation.",
        difficulty: Difficulty.MEDIUM,
      },
    ],
  },
  labellelucie: {
    family: "fan",
    tagline: "18 fans built down by suit, with 2 redeals.",
    difficulty: Difficulty.HARD,
    decks: 1,
    allCardsVisible: true,
    aliases: ["Fair Lucy", "Midnight Oil"],
    variants: [
      {
        name: "The Fan",
        values: storedValues("labellelucie", {
          variant: LaBelleLucieVariant.THE_FAN,
        }),
        tagline:
          "La Belle Lucie with no redeals, and Kings can fill empty fans.",
        difficulty: Difficulty.HARD,
      },
      {
        name: "Shamrocks",
        values: storedValues("labellelucie", {
          variant: LaBelleLucieVariant.SHAMROCKS,
        }),
        tagline:
          "La Belle Lucie, but you build up or down in any suit, with no redeals.",
        difficulty: Difficulty.MEDIUM,
      },
    ],
  },
  trefoil: {
    family: "fan",
    tagline: "La Belle Lucie with the Aces already on the foundations.",
    difficulty: Difficulty.MEDIUM,
    decks: 1,
    allCardsVisible: true,
  },
} satisfies Partial<Record<GameId, GameProfile>>;
