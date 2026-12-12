import type { GameDocumentation } from "../../game_documentation.model";
import type { GameId } from "../../game_catalog";

/** The rules pages of the Castle family's games. */
export const CASTLE_FAMILY_DOCS = {
  beleagueredcastle: {
    title: "Beleaguered Castle",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Beleaguered_Castle",
    screenshot: {
      url: "./docs/screenshots/beleagueredcastle/preview.webp",
      caption: "A new deal, with the 4 Aces in a column between 8 rows.",
      altText:
        "A new game of Beleaguered Castle, with 48 cards face up in 8 rows.",
    },
    summary: {
      facts: "1 deck, all dealt face up. No stock.",
      goal: "Move all 52 cards to the 4 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Foundations: 4 piles, each started with an Ace.",
        "Tableau: 8 rows of 6 cards, fanned sideways.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down in any suit. Any 9 goes on any 10.",
        "You can only move the top card of a row, the one you can see whole.",
        "Any card can fill an empty row.",
      ],
      goodToKnow: [
        "There are no free cells, so an empty row is the only place to park a card.",
        "You can take a card back from a foundation.",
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
              "Beleaguered Castle with the Aces shuffled into the rows. 4 rows get 7 cards instead of 6.",
          },
          {
            value: 2,
            effect:
              "Beleaguered Castle, but any card that fits a foundation goes there while the cards are dealt.",
          },
        ],
      },
    ],
  },
  fortress: {
    title: "Fortress",
    screenshot: {
      url: "./docs/screenshots/fortress/preview.webp",
      caption: "A new deal, with 4 empty foundations and 5 rows on each side.",
      altText: "A new game of Fortress, with every card face up in 10 rows.",
    },
    summary: {
      facts: "1 deck, all dealt face up. No stock.",
      goal: "Move all 52 cards to the 4 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Foundations: 4 empty piles.",
        "Tableau: 10 rows, fanned sideways. 2 have 6 cards and the rest have 5.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build up or down by suit. The 9 of hearts goes on the 8 or the 10 of hearts.",
        "A row can change direction as often as you like.",
        "You can only move the top card of a row, the one you can see whole.",
        "Any card can fill an empty row.",
      ],
      goodToKnow: [
        "There are no free cells, so an empty row is the only place to park a card.",
        "You can take a card back from a foundation.",
      ],
    },
    settingsAndVariants: [],
  },
} satisfies Partial<Record<GameId, GameDocumentation>>;
