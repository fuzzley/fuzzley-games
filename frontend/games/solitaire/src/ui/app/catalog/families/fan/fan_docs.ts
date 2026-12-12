import type { GameDocumentation } from "../../game_documentation.model";
import type { GameId } from "../../game_catalog";

/** The rules pages of the Fan family's games. */
export const FAN_FAMILY_DOCS = {
  bristol: {
    title: "Bristol",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Bristol_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/bristol/preview.webp",
      caption:
        "A new deal, with the stock, 3 reserves, 4 foundations and 8 columns.",
      altText:
        "A new game of Bristol, with 3 face-up cards on each of 8 columns.",
    },
    summary: {
      facts: "1 deck. No redeal.",
      goal: "Move all 52 cards to the 4 foundations, building each up from Ace to King in any suit.",
    },
    detailedRules: {
      layout: [
        "Stock: the 25 cards left over, face down.",
        "Reserves: 3 piles the stock deals onto. You can play the top card of each.",
        "Foundations: 4 empty piles.",
        "Tableau: 8 columns of 3 cards, all face up.",
      ],
      moves: [
        "Foundations: any Ace starts one. Then build up in any suit.",
        "Tableau: build down in any suit. Any 9 goes on any 10.",
        "You can only move the top card of a column or a reserve.",
        "Click the stock to deal 1 card onto each reserve.",
      ],
      goodToKnow: [
        "An empty column stays empty.",
        "Kings are dealt to the bottom of their columns, since a King can only go to a foundation.",
        "Dealing covers the reserve cards, so play what you can first.",
        "You can take a card back from a foundation.",
      ],
    },
    settingsAndVariants: [
      {
        optionId: "variant",
        choicesExplanation: [
          {
            value: 0,
            effect: "The usual game. Every foundation starts empty.",
          },
          {
            value: 1,
            effect:
              "Bristol with 1 Ace already on a foundation, and 24 cards in the stock.",
          },
        ],
      },
    ],
  },
  labellelucie: {
    title: "La Belle Lucie",
    wikipediaUrl: "https://en.wikipedia.org/wiki/La_Belle_Lucie",
    screenshot: {
      url: "./docs/screenshots/labellelucie/preview.webp",
      caption:
        "A new deal, with the redeal space at the top left and 18 fans below.",
      altText:
        "A new game of La Belle Lucie, with every card face up in 18 fans.",
    },
    summary: {
      facts: "1 deck, all dealt face up. No stock. 2 redeals.",
      goal: "Move all 52 cards to the 4 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Foundations: 4 empty piles.",
        "Tableau: 17 fans of 3 cards and 1 fan of 1 card.",
        "Redeal: the space you click to redeal. Its dots show the redeals left.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down by suit. The 9 of hearts goes on the 10 of hearts.",
        "You can only move the top card of a fan.",
        "An empty fan stays empty.",
        "When you redeal, the cards left in the fans are shuffled and dealt out again in fans of 3.",
      ],
      goodToKnow: [
        "A King can only go to a foundation. If it covers lower cards of the same suit, they are stuck until you redeal.",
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
              "La Belle Lucie with no redeal, but a King can fill an empty fan.",
          },
          {
            value: 2,
            effect:
              "La Belle Lucie with no redeal. Fans build up or down in any suit, and hold 3 cards at most.",
          },
        ],
      },
    ],
  },
  trefoil: {
    title: "Trefoil",
    wikipediaUrl: "https://en.wikipedia.org/wiki/La_Belle_Lucie",
    screenshot: {
      url: "./docs/screenshots/trefoil/preview.webp",
      caption:
        "A new deal, with the 4 Aces on the foundations and 16 fans below.",
      altText:
        "A new game of Trefoil, with the 4 Aces on the foundations and 16 fans.",
    },
    summary: {
      facts:
        "La Belle Lucie with the Aces already on the foundations. 1 deck, all face up. 2 redeals.",
      goal: "Move all 52 cards to the 4 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Foundations: 4 piles, each started with an Ace.",
        "Tableau: 16 fans of 3 cards.",
        "Redeal: the space you click to redeal. Its dots show the redeals left.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down by suit. The 9 of hearts goes on the 10 of hearts.",
        "You can only move the top card of a fan.",
        "An empty fan stays empty.",
        "When you redeal, the cards left in the fans are shuffled and dealt out again in fans of 3.",
      ],
      goodToKnow: [
        "A King can only go to a foundation. If it covers lower cards of the same suit, they are stuck until you redeal.",
        "You can take a card back from a foundation.",
      ],
    },
    settingsAndVariants: [],
  },
} satisfies Partial<Record<GameId, GameDocumentation>>;
