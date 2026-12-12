import type { GameDocumentation } from "../../game_documentation.model";
import type { GameId } from "../../game_catalog";

/** The rules pages of the Golf family's games. */
export const GOLF_FAMILY_DOCS = {
  golf: {
    title: "Golf",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Golf_(patience)",
    screenshot: {
      url: "./docs/screenshots/golf/preview.webp",
      caption:
        "A new deal, with the stock, 1 card on the foundation and 7 columns.",
      altText: "A new game of Golf, with 5 face-up cards on each of 7 columns.",
    },
    summary: {
      facts: "1 deck. No redeal.",
      goal: "Clear all 7 columns by playing their cards onto the foundation.",
    },
    detailedRules: {
      layout: [
        "Stock: the 16 cards left over, face down.",
        "Foundation: 1 pile, started with a card from the deal.",
        "Tableau: 7 columns of 5 cards, all face up.",
      ],
      moves: [
        "You can play the top card of a column on the foundation if it is 1 rank higher or lower, in any suit. A 9 or a Jack goes on a 10.",
        "Click a card to play it, or drag it.",
        "Nothing goes on a King, and only a 2 goes on an Ace.",
        "Click the stock to turn its top card onto the foundation, whatever its rank.",
      ],
      goodToKnow: [
        "You win when the columns are empty, even with cards left in the stock.",
        "You can't take a card back from the foundation.",
      ],
    },
    settingsAndVariants: [
      {
        optionId: "variant",
        choicesExplanation: [
          {
            value: 0,
            effect:
              "The usual game. Nothing goes on a King, so a King blocks play until you turn the next card.",
          },
          {
            value: 1,
            effect:
              "Golf where a Queen can go on a King, so a King no longer blocks the foundation.",
          },
          {
            value: 2,
            effect:
              "Golf where Ace and King count as 1 rank apart, so no card blocks the foundation.",
          },
        ],
      },
    ],
  },
  blackhole: {
    title: "Black Hole",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Black_Hole_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/blackhole/preview.webp",
      caption: "A new deal, with the Ace of spades in the hole and 17 fans.",
      altText: "A new game of Black Hole, with the Ace of spades in the hole.",
    },
    summary: {
      facts: "1 deck, all dealt face up. No stock.",
      goal: "Play every card into the hole.",
    },
    detailedRules: {
      layout: [
        "Hole: 1 pile, started with the Ace of spades.",
        "Tableau: 17 fans of 3 cards.",
      ],
      moves: [
        "You can play the top card of a fan into the hole if it is 1 rank above or below the top card there. Suits don't matter, so any 5 goes on any 4 or 6.",
        "A King and an Ace count as 1 rank apart, so either can go on the other.",
        "Click a top card to play it, or drag it.",
        "Nothing goes on a fan. Cards only leave it.",
      ],
      goodToKnow: ["You can't take a card back out of the hole."],
    },
    settingsAndVariants: [],
  },
  allinarow: {
    title: "All in a Row",
    screenshot: {
      url: "./docs/screenshots/allinarow/preview.webp",
      caption:
        "A new deal, with the empty foundation above 13 columns of 4 cards.",
      altText: "A new game of All in a Row, with 13 columns of face-up cards.",
    },
    summary: {
      facts:
        "Black Hole with 13 columns and nothing on the foundation. 1 deck, all dealt face up. No stock.",
      goal: "Play every card onto the foundation.",
    },
    detailedRules: {
      layout: ["Foundation: 1 empty pile.", "Tableau: 13 columns of 4 cards."],
      moves: [
        "You can start the foundation with the top card of any column.",
        "After that, you can play a top card onto the foundation if it is 1 rank above or below the top card there. Suits don't matter, so any 5 goes on any 4 or 6.",
        "A King and an Ace count as 1 rank apart, so either can go on the other.",
        "Click a top card to play it, or drag it.",
        "Nothing goes on a column. Cards only leave it.",
      ],
      goodToKnow: [
        "The card you start with matters most. Look ahead before you play it.",
        "You can't take a card back off the foundation.",
      ],
    },
    settingsAndVariants: [],
  },
  tripeaks: {
    title: "TriPeaks",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Tri_Peaks_(game)",
    screenshot: {
      url: "./docs/screenshots/tripeaks/preview.webp",
      caption: "A new deal, with 3 peaks of face-down cards over a row of 10.",
      altText: "A new game of TriPeaks, with 10 cards face up under 3 peaks.",
    },
    summary: {
      facts: "1 deck. Draw 1. No redeal.",
      goal: "Clear all 3 peaks by playing their cards onto the waste.",
    },
    detailedRules: {
      layout: [
        "Peaks: 28 cards in 4 rows. Only the bottom 10 are face up.",
        "Stock: the cards left over.",
        "Waste: the pile you play onto, started with 1 card.",
      ],
      moves: [
        "You can play a card from the peaks onto the waste if it is 1 rank above or below the top card there. Suits don't matter, so any 5 goes on any 4 or 6.",
        "A King and an Ace count as 1 rank apart, so either can go on the other.",
        "You can only play a card with nothing over it.",
        "Click a card to play it, or drag it.",
        "Click the stock to turn a card onto the waste.",
      ],
      goodToKnow: [
        "You win when the peaks are clear, even with cards left in the stock.",
      ],
    },
    settingsAndVariants: [],
  },
} satisfies Partial<Record<GameId, GameDocumentation>>;
