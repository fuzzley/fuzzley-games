import type { GameDocumentation } from "../../game_documentation.model";
import type { GameId } from "../../game_catalog";

/** The rules pages of the Canfield family's games. */
export const CANFIELD_FAMILY_DOCS = {
  canfield: {
    title: "Canfield",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Canfield_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/canfield/preview.webp",
      caption:
        "A new deal, with the reserve under the stock and 4 columns of 1 card.",
      altText: "A new game of Canfield, with a King on the first foundation.",
    },
    summary: {
      facts: "1 deck. Draw 3. Unlimited redeals.",
      goal: "Move all 52 cards to the 4 foundations, building each suit up from the rank the deal turns over.",
    },
    detailedRules: {
      layout: [
        "Stock: the cards left over.",
        "Waste: the cards you turn over.",
        "Reserve: 13 cards. You can play the top one.",
        "Foundations: 4 piles, 1 started by the deal.",
        "Tableau: 4 columns of 1 card.",
      ],
      moves: [
        "Foundations: build up by suit. If the first card is a 7, each suit goes 7 to King, then Ace to 6.",
        "Tableau: build down in alternating colors, and a King can go on an Ace.",
        "You can move a run as one.",
        "Click the stock to turn over 3 cards, and the empty stock to turn the waste back over.",
      ],
      goodToKnow: [
        "The top card of the reserve fills an empty column at once. Once the reserve is gone, only the top card of the waste can fill it.",
      ],
    },
    settingsAndVariants: [
      {
        optionId: "variant",
        choicesExplanation: [
          {
            value: 0,
            effect: "The usual game.",
          },
          {
            value: 1,
            effect:
              "Canfield with the 4 Twos dealt to the foundations. Columns build down by suit. Draw 1, with 2 redeals.",
          },
          {
            value: 2,
            effect:
              "Canfield with the reserve face up. You fill empty columns yourself, with any card or run.",
          },
          {
            value: 3,
            effect:
              "Canfield with columns that build down in any suit. Draw 1, and no redeal.",
          },
        ],
      },
    ],
  },
} satisfies Partial<Record<GameId, GameDocumentation>>;
