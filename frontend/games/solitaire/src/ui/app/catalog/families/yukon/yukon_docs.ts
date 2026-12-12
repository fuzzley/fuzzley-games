import { YukonVariant } from "@/games/yukon/yukon_rules";
import type { GameDocumentation } from "../../game_documentation.model";
import { type GameId, storedValue } from "../../game_catalog";

/** The rules pages of the Yukon family's games. */
export const YUKON_FAMILY_DOCS = {
  yukon: {
    title: "Yukon Solitaire",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Yukon_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/yukon/preview.webp",
      caption: "A new deal, with 4 foundations at the top and 7 columns below.",
      altText:
        "A new game of Yukon, with most of the cards face up in 7 columns.",
    },
    summary: {
      facts: "1 deck, all dealt to the columns. No stock.",
      goal: "Move all 52 cards to the 4 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Foundations: 4 empty piles.",
        "Tableau: 7 columns. The first has 1 card. The others have 1 to 6 face-down cards under 5 face-up ones.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down in alternating colors. A red 9 goes on a black 10.",
        "You can pick up any face-up card, with all the cards on top of it.",
        "Only a King can fill an empty column.",
      ],
      goodToKnow: [
        "The cards on top don't need to be in order. Only the card you pick up has to fit where it goes.",
      ],
    },
    settingsAndVariants: [
      {
        optionId: "variant",
        choicesExplanation: [
          {
            value: storedValue("yukon", "variant", YukonVariant.YUKON),
            effect: "The usual game. Columns build down in alternating colors.",
          },
          {
            value: storedValue("yukon", "variant", YukonVariant.ALASKA),
            effect:
              "Columns build up or down by suit. A 9 of hearts goes on the 8 or the 10 of hearts.",
          },
          {
            value: storedValue("yukon", "variant", YukonVariant.RUSSIAN),
            effect:
              "Columns build down by suit instead of alternating colors. It is much harder than Yukon.",
          },
          {
            value: storedValue("yukon", "variant", YukonVariant.MOOSEHIDE),
            effect:
              "Columns build down in another suit. A 9 of hearts goes on any 10 except the 10 of hearts.",
          },
        ],
      },
    ],
  },
} satisfies Partial<Record<GameId, GameDocumentation>>;
