import type { GameDocumentation } from "../../game_documentation.model";
import type { GameId } from "../../game_catalog";

/** The rules pages of the Klondike family's games. */
export const KLONDIKE_FAMILY_DOCS = {
  klondike: {
    title: "Klondike Solitaire",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Klondike_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/klondike/preview.webp",
      caption:
        "A new deal, with the stock at the top left and 7 columns below.",
      altText:
        "A new game of Klondike, with 1 card face up on each of 7 columns.",
    },
    summary: {
      facts: "1 deck. Draw 1 or Draw 3.",
      goal: "Move all 52 cards to the 4 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Stock: the cards left over, face down.",
        "Waste: the cards you turn over. You can play the top one.",
        "Foundations: 4 empty piles.",
        "Tableau: 7 columns of 1 to 7 cards. Only the top card is face up.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down in alternating colors. A red 9 goes on a black 10.",
        "Click the stock to turn over 1 card, or 3 in Draw 3.",
        "You can move a face-up run as one.",
        "Only a King can fill an empty column.",
        "When the stock runs out, click it to turn the waste over and go through it again.",
      ],
      goodToKnow: ["You can take a card back from a foundation."],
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
              "Every card in the columns is dealt face up. Columns build down in the same color. Any card can fill an empty column.",
          },
          {
            value: 2,
            effect:
              "A 9 of hearts goes on any 10 except the 10 of hearts. Any card can fill an empty column.",
          },
          {
            value: 3,
            effect:
              "Every card in the columns is dealt face up. The other rules are the same as Klondike.",
          },
        ],
      },
      {
        optionId: "drawCount",
        choicesExplanation: [
          {
            value: 1,
            effect:
              "You turn over 1 card at a time, so you can reach every card in the stock.",
          },
          {
            value: 3,
            effect:
              "You turn over 3 cards at a time, and you can only play the top one.",
          },
        ],
      },
      {
        optionId: "scoring",
        choicesExplanation: [
          {
            value: 0,
            effect:
              "You score 10 points for each card you put on a foundation. Going through the stock again can cost points.",
          },
          {
            value: 1,
            effect:
              "You pay $52 for the deck and win $5 for each card on a foundation. 1 pass through the stock in Draw 1, 3 in Draw 3.",
          },
        ],
      },
    ],
  },
  easthaven: {
    title: "Easthaven",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Easthaven_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/easthaven/preview.webp",
      caption:
        "A new deal, with the stock at the top left and 7 columns below.",
      altText:
        "A new game of Easthaven, with 1 card face up on each of 7 columns.",
    },
    summary: {
      facts: "1 deck. The stock deals a row at a time. No redeal.",
      goal: "Move all 52 cards to the 4 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Stock: the 31 cards left over, face down.",
        "Foundations: 4 empty piles.",
        "Tableau: 7 columns of 3 cards. Only the top card is face up.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down in alternating colors. A red 9 goes on a black 10.",
        "You can move several cards at once only if they run down in alternating colors.",
        "Only a King can fill an empty column.",
        "Click the stock to deal 1 card face up onto every column.",
      ],
      goodToKnow: [
        "You can't deal from the stock while a column is empty.",
        "You can take a card back from a foundation.",
      ],
    },
    settingsAndVariants: [],
  },
  doubleklondike: {
    title: "Double Klondike",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Klondike_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/doubleklondike/preview.webp",
      caption: "A new deal, with the stock and 8 foundations above 9 columns.",
      altText: "A new game of Double Klondike, with 9 columns of 1 to 9 cards.",
    },
    summary: {
      facts: "2 decks. Draw 3. No limit on redeals.",
      goal: "Move all 104 cards to the 8 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Stock: the cards left over, face down.",
        "Waste: the cards you turn over. You can play the top one.",
        "Foundations: 8 empty piles.",
        "Tableau: 9 columns of 1 to 9 cards. Only the top card is face up.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down in alternating colors. A red 9 goes on a black 10.",
        "You can move a face-up run as one.",
        "Only a King can fill an empty column.",
        "Click the stock to turn over 3 cards.",
        "When the stock runs out, click it to turn the waste over and go through it again.",
      ],
      goodToKnow: [
        "After the 3rd redeal, each one costs 20 points.",
        "You can take a card back from a foundation.",
      ],
    },
    settingsAndVariants: [],
  },
} satisfies Partial<Record<GameId, GameDocumentation>>;
