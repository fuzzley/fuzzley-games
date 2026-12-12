import type { GameDocumentation } from "../../game_documentation.model";
import type { GameId } from "../../game_catalog";

/** The rules pages of the Spider family's games. */
export const SPIDER_FAMILY_DOCS = {
  spider: {
    title: "Spider Solitaire",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Spider_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/spider/preview.webp",
      caption:
        "A new deal, with the stock at the top left and 8 foundations beside it.",
      altText:
        "A new game of Spider, with 10 columns and 1 card face up on each.",
    },
    summary: {
      facts: "2 decks. 1, 2 or 4 suits. No redeal.",
      goal: "Clear the table by building 8 runs, each from King down to Ace in a single suit.",
    },
    detailedRules: {
      layout: [
        "Stock: the 50 cards left over, face down.",
        "Foundations: 8 empty piles, where finished runs go.",
        "Tableau: 10 columns of 5 or 6 cards. Only the top card is face up.",
      ],
      moves: [
        "Tableau: build down in any suit. Any 9 goes on any 10.",
        "You can move several cards at once only if they run down in the same suit.",
        "Any card or run can fill an empty column.",
        "Click the stock to deal 1 card face up onto every column.",
        "When you finish a run from King to Ace in a single suit, it moves to a foundation on its own.",
      ],
      goodToKnow: ["You can't deal from the stock while a column is empty."],
    },
    settingsAndVariants: [
      {
        optionId: "suitCount",
        choicesExplanation: [
          {
            value: 1,
            effect:
              "All 104 cards are spades, so any run you build can be moved and finished.",
          },
          {
            value: 2,
            effect: "Half the cards are spades and half are hearts.",
          },
          {
            value: 4,
            effect:
              "2 full decks in all 4 suits. This is the usual game, and the hardest.",
          },
        ],
      },
    ],
  },
  scorpion: {
    title: "Scorpion Solitaire",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Scorpion_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/scorpion/preview.webp",
      caption:
        "A new deal, with the stock at the top left and 7 columns below.",
      altText:
        "A new game of Scorpion, with face-down cards in the first 4 columns.",
    },
    summary: {
      facts: "1 deck. A stock of 3 cards, dealt once.",
      goal: "Clear the table by building 4 runs, each from King down to Ace in a single suit.",
    },
    detailedRules: {
      layout: [
        "Stock: the 3 cards left over, face down.",
        "Foundations: 4 empty piles, where finished runs go.",
        "Tableau: 7 columns of 7 cards. The first 4 have 3 face-down cards under 4 face-up ones.",
      ],
      moves: [
        "Tableau: build down by suit. The 9 of spades goes on the 10 of spades.",
        "You can pick up any face-up card, with all the cards on top of it.",
        "Only a King can fill an empty column.",
        "Click the stock to deal its 3 cards face up onto the first 3 columns.",
        "When you finish a run from King to Ace in a single suit, it moves to a foundation on its own.",
      ],
      goodToKnow: ["The cards on top don't need to be in order."],
    },
    settingsAndVariants: [
      {
        optionId: "variant",
        choicesExplanation: [
          {
            value: 0,
            effect:
              "The usual game. Only a King can fill an empty column, and 4 columns start with 3 face-down cards.",
          },
          {
            value: 1,
            effect:
              "Scorpion, but any card can fill an empty column, with all the cards on top of it.",
          },
          {
            value: 2,
            effect:
              "Only the first 3 columns have face-down cards, so 9 start hidden instead of 12.",
          },
        ],
      },
    ],
  },
  simplesimon: {
    title: "Simple Simon",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Simple_Simon_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/simplesimon/preview.webp",
      caption: "A new deal, with 10 columns stepping down from 8 cards to 1.",
      altText:
        "A new game of Simple Simon, with every card face up in 10 columns.",
    },
    summary: {
      facts: "1 deck, all dealt face up. No stock.",
      goal: "Clear the table by building 4 runs, each from King down to Ace in a single suit.",
    },
    detailedRules: {
      layout: [
        "Foundations: 4 empty piles, where finished runs go.",
        "Tableau: 10 columns. The first 3 have 8 cards, and the rest go down from 7 to 1.",
      ],
      moves: [
        "Tableau: build down in any suit. Any 9 goes on any 10.",
        "You can move several cards at once only if they run down in the same suit.",
        "Any card or run can fill an empty column.",
        "When you finish a run from King to Ace in a single suit, it moves to a foundation on its own.",
      ],
    },
    settingsAndVariants: [],
  },
  mrsmop: {
    title: "Mrs. Mop",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Mrs._Mop",
    screenshot: {
      url: "./docs/screenshots/mrsmop/preview.webp",
      caption:
        "A new deal, with 8 foundations at the top and 13 columns below.",
      altText: "A new game of Mrs. Mop, with 13 columns of 8 cards face up.",
    },
    summary: {
      facts: "Simple Simon with 2 decks, on 13 columns. No stock.",
      goal: "Clear the table by building 8 runs, each from King down to Ace in a single suit.",
    },
    detailedRules: {
      layout: [
        "Foundations: 8 empty piles, where finished runs go.",
        "Tableau: 13 columns of 8 cards, all face up.",
      ],
      moves: [
        "Tableau: build down in any suit. Any 9 goes on any 10.",
        "You can move several cards at once only if they run down in the same suit.",
        "Any card or run can fill an empty column.",
        "When you finish a run from King to Ace in a single suit, it moves to a foundation on its own.",
      ],
    },
    settingsAndVariants: [],
  },
  spiderette: {
    title: "Spiderette",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Spiderette",
    screenshot: {
      url: "./docs/screenshots/spiderette/preview.webp",
      caption:
        "A new deal, with the stock at the top left and 4 foundations beside it.",
      altText:
        "A new game of Spiderette, with 7 columns and 1 card face up on each.",
    },
    summary: {
      facts: "Spider with 1 deck, on 7 columns. No redeal.",
      goal: "Clear the table by building 4 runs, each from King down to Ace in a single suit.",
    },
    detailedRules: {
      layout: [
        "Stock: the 24 cards left over, face down.",
        "Foundations: 4 empty piles, where finished runs go.",
        "Tableau: 7 columns of 1 to 7 cards. Only the top card is face up.",
      ],
      moves: [
        "Tableau: build down in any suit. Any 9 goes on any 10.",
        "You can move several cards at once only if they run down in the same suit.",
        "Any card or run can fill an empty column.",
        "Click the stock to deal 1 card face up onto every column.",
        "When you finish a run from King to Ace in a single suit, it moves to a foundation on its own.",
      ],
      goodToKnow: [
        "Unlike in Spider, you can deal from the stock while a column is empty.",
      ],
    },
    settingsAndVariants: [
      {
        optionId: "variant",
        choicesExplanation: [
          {
            value: 0,
            effect:
              "Columns of 1 to 7 cards, like Klondike, with 24 cards in the stock.",
          },
          {
            value: 1,
            effect:
              "Spiderette with 3 cards in every column, 1 face up. Fewer cards start hidden, and the stock has 31.",
          },
        ],
      },
    ],
  },
} satisfies Partial<Record<GameId, GameDocumentation>>;
