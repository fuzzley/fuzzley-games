import type { GameDocumentation } from "../../game_documentation.model";
import type { GameId } from "../../game_catalog";

/** The rules pages of the Forty Thieves family's games. */
export const FORTY_THIEVES_FAMILY_DOCS = {
  fortythieves: {
    title: "Forty Thieves",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Forty_Thieves_(card_game)",
    screenshot: {
      url: "./docs/screenshots/fortythieves/preview.webp",
      caption:
        "A new deal, with the stock at the top left and 8 foundations beside it.",
      altText:
        "A new game of Forty Thieves, with 10 columns of 4 cards face up.",
    },
    summary: {
      facts: "2 decks. Draw 1. No redeal.",
      goal: "Move all 104 cards to the 8 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Stock: the 64 cards left over, face down.",
        "Waste: the cards you turn over. You can play the top one.",
        "Foundations: 8 empty piles.",
        "Tableau: 10 columns of 4 cards, all face up.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down by suit. The 9 of spades goes on the 10 of spades.",
        "You can only move 1 card at a time, from the top of a column or the waste.",
        "Any card can fill an empty column.",
        "Click the stock to turn over 1 card.",
      ],
      goodToKnow: ["You can take a card back from a foundation."],
    },
    settingsAndVariants: [
      {
        optionId: "variant",
        choicesExplanation: [
          {
            value: 0,
            effect:
              "The usual game. Columns build down by suit, and you move 1 card at a time.",
          },
          {
            value: 1,
            effect:
              "Forty Thieves, but you can move a run of cards in the same suit as one.",
          },
          {
            value: 2,
            effect:
              "Build down in alternating colors and move runs as one. Each column has 3 face-down cards under 1 face-up card.",
          },
          {
            value: 5,
            effect:
              "Columns of 3 cards, 1 face down. Build down in any other suit, 1 card at a time.",
          },
          {
            value: 6,
            effect:
              "Build down in alternating colors and move runs as one. Each column has 2 face-down cards under 2 face-up ones.",
          },
        ],
      },
    ],
  },
  maria: {
    title: "Maria",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Forty_Thieves_(card_game)",
    screenshot: {
      url: "./docs/screenshots/maria/preview.webp",
      caption:
        "A new deal, with the stock at the top left and 9 columns below.",
      altText: "A new game of Maria, with 9 columns of 4 cards face up.",
    },
    summary: {
      facts:
        "Forty Thieves on 9 columns, in alternating colors. 2 decks. Draw 1. No redeal.",
      goal: "Move all 104 cards to the 8 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Stock: the 68 cards left over, face down.",
        "Waste: the cards you turn over. You can play the top one.",
        "Foundations: 8 empty piles.",
        "Tableau: 9 columns of 4 cards, all face up.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down in alternating colors. A red 9 goes on a black 10.",
        "You can move several cards at once only if they run down in alternating colors.",
        "Any card can fill an empty column.",
        "Click the stock to turn over 1 card.",
      ],
      goodToKnow: ["You can take a card back from a foundation."],
    },
    settingsAndVariants: [],
  },
  limited: {
    title: "Limited",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Forty_Thieves_(card_game)",
    screenshot: {
      url: "./docs/screenshots/limited/preview.webp",
      caption:
        "A new deal, with the stock and 8 foundations above 12 short columns.",
      altText:
        "A new game of Limited, with 3 face-up cards on each of 12 columns.",
    },
    summary: {
      facts: "2 decks. Draw 1. No redeal.",
      goal: "Move all 104 cards to the 8 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Stock: the 68 cards left over, face down.",
        "Waste: the cards you turn over. You can play the top one.",
        "Foundations: 8 empty piles.",
        "Tableau: 12 columns of 3 cards, all face up.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down by suit. A 9 of spades goes on a 10 of spades.",
        "You can move several cards at once if they run down in the same suit.",
        "Any card can fill an empty column.",
        "Click the stock to turn over 1 card.",
      ],
      goodToKnow: [
        "It is Forty Thieves on 12 columns of 3, except that you can move runs.",
        "You can take a card back from a foundation.",
      ],
    },
    settingsAndVariants: [],
  },
  lucas: {
    title: "Lucas",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Forty_Thieves_(card_game)",
    screenshot: {
      url: "./docs/screenshots/lucas/preview.webp",
      caption:
        "A new deal, with all 8 Aces on the foundations and 13 short columns.",
      altText: "A new game of Lucas, with 8 Aces above 13 columns of 3 cards.",
    },
    summary: {
      facts: "2 decks. Draw 1. No redeal.",
      goal: "Move all 104 cards to the 8 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Stock: the 57 cards left over, face down.",
        "Waste: the cards you turn over. You can play the top one.",
        "Foundations: 8 piles, each started with an Ace.",
        "Tableau: 13 columns of 3 cards, all face up.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down by suit. A 9 of spades goes on a 10 of spades.",
        "You can move several cards at once if they run down in the same suit.",
        "Any card can fill an empty column.",
        "Click the stock to turn over 1 card.",
      ],
      goodToKnow: [
        "It is Forty Thieves on 13 columns of 3, with the Aces dealt first. Here you can move runs.",
        "You can take a card back from a foundation.",
      ],
    },
    settingsAndVariants: [],
  },
} satisfies Partial<Record<GameId, GameDocumentation>>;
