import type { GameDocumentation } from "../../game_documentation.model";
import type { GameId } from "../../game_catalog";

/** The rules pages of the pairing games. */
export const PAIRING_FAMILY_DOCS = {
  nestor: {
    title: "Nestor",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Nestor_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/nestor/preview.webp",
      caption:
        "A new deal, with 4 reserve cards above 8 columns and the empty discard.",
      altText:
        "A new game of Nestor, with 6 face-up cards on each of 8 columns.",
    },
    summary: {
      facts: "1 deck, all dealt face up. No stock.",
      goal: "Discard all 52 cards in pairs of the same rank.",
    },
    detailedRules: {
      layout: [
        "Reserve: 4 cards. You can play any of them.",
        "Discard: where the pairs go.",
        "Tableau: 8 columns of 6 cards.",
      ],
      moves: [
        "You can pair 2 cards of the same rank, in any suit. A 7 pairs with any 7.",
        "You can only use the top card of a column, or any reserve card.",
        "Drag one card onto the other, and both go to the discard.",
      ],
      goodToKnow: [
        "No column is dealt 2 cards of the same rank, unless the deal can't avoid it.",
      ],
    },
    settingsAndVariants: [],
  },
  montecarlo: {
    title: "Monte Carlo",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Monte_Carlo_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/montecarlo/preview.webp",
      caption: "A new deal, with the stock beside 25 cards in a 5 by 5 grid.",
      altText:
        "A new game of Monte Carlo, with 25 face-up cards in 5 rows of 5.",
    },
    summary: {
      facts: "1 deck. No redeal.",
      goal: "Discard all 52 cards in pairs of the same rank that touch.",
    },
    detailedRules: {
      layout: [
        "Stock: the 27 cards left over, face down.",
        "Grid: 5 rows of 5 cards, all face up.",
        "Discard: where the pairs go.",
      ],
      moves: [
        "You can pair 2 cards of the same rank if they touch, even at a corner.",
        "Drag one card onto the other, and both go to the discard.",
        "Click the stock to close the gaps. The cards left slide along in reading order to fill them. Then the stock fills the spaces at the end.",
      ],
      goodToKnow: [
        "Closing the gaps changes which cards touch, so choose your pairs with that in mind.",
        "When the stock is empty, click its place to close the gaps.",
      ],
    },
    settingsAndVariants: [
      {
        optionId: "variant",
        choicesExplanation: [
          {
            value: 0,
            effect: "The usual game. Pair touching cards of the same rank.",
          },
          {
            value: 1,
            effect:
              "Pair touching cards that add up to 13, with Jack 11 and Queen 12. Drag a King to the discard.",
          },
        ],
      },
    ],
  },
  pyramid: {
    title: "Pyramid",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Pyramid_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/pyramid/preview.webp",
      caption:
        "A new deal, with the stock face down beside a pyramid of 7 rows.",
      altText: "A new game of Pyramid, with 28 cards face up in 7 rows.",
    },
    summary: {
      facts: "1 deck. 1 or 3 passes.",
      goal: "Discard all 52 cards, in pairs that add up to 13 and Kings on their own.",
    },
    detailedRules: {
      layout: [
        "Pyramid: 28 cards in 7 rows, each row overlapping the one above.",
        "Stock: the other 24 cards.",
        "Hand: the card just turned over.",
        "Waste: the cards you turned over before.",
        "Discard: where pairs and Kings go.",
      ],
      moves: [
        "Aces count as 1, Jacks 11, Queens 12 and Kings 13.",
        "You can only use free cards. They are the uncovered cards in the pyramid, the card in the hand and the top card of the waste.",
        "To pair 2 free cards that add up to 13, drag one onto the other. A 6 pairs with a 7, and a Jack with a 2.",
        "A King needs no pair. Drag it to the discard.",
        "Click the stock to turn a card into the hand. The card already there goes to the waste.",
      ],
    },
    settingsAndVariants: [
      {
        optionId: "goal",
        choicesExplanation: [
          {
            value: 0,
            effect:
              "You win only when every card is discarded, the stock and waste too.",
          },
          {
            value: 1,
            effect:
              "Pyramid, but you win once the pyramid is clear, even with cards left in the stock and waste.",
          },
        ],
      },
      {
        optionId: "passes",
        choicesExplanation: [
          {
            value: 1,
            effect: "You go through the stock once.",
          },
          {
            value: 3,
            effect:
              "When the stock runs out, click it to turn the waste back over. You can do this twice.",
          },
        ],
      },
    ],
  },
} satisfies Partial<Record<GameId, GameDocumentation>>;
