import type { GameDocumentation } from "../../game_documentation.model";
import type { GameId } from "../../game_catalog";

/** The rules pages of the FreeCell family's games. */
export const FREECELL_FAMILY_DOCS = {
  freecell: {
    title: "FreeCell",
    wikipediaUrl: "https://en.wikipedia.org/wiki/FreeCell",
    screenshot: {
      url: "./docs/screenshots/freecell/preview.webp",
      caption:
        "A new deal, with the free cells at the top left and 8 columns below.",
      altText: "A new game of FreeCell, with every card face up in 8 columns.",
    },
    summary: {
      facts: "1 deck, all dealt face up. No stock.",
      goal: "Move all 52 cards to the 4 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Free cells: 4 spaces, for 1 card each.",
        "Foundations: 4 empty piles.",
        "Tableau: 8 columns of 6 or 7 cards.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down in alternating colors. A red 9 goes on a black 10.",
        "You can move the top card of a column to an empty free cell.",
        "Any card can fill an empty column.",
        "You can move several cards at once if there are enough free cells and empty columns to move them one at a time. With 2 free cells and no empty column, that is 3 cards.",
      ],
      goodToKnow: [
        "When you move cards into an empty column, that column doesn't count toward how many you can move.",
      ],
    },
    settingsAndVariants: [],
  },
  bakers: {
    title: "Baker's Game",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Baker%27s_Game",
    screenshot: {
      url: "./docs/screenshots/bakers/preview.webp",
      caption:
        "A new deal, with the free cells at the top left and 8 columns below.",
      altText:
        "A new game of Baker's Game, with every card face up in 8 columns.",
    },
    summary: {
      facts: "FreeCell, building by suit. 1 deck, all dealt face up.",
      goal: "Move all 52 cards to the 4 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Free cells: 4 spaces, for 1 card each.",
        "Foundations: 4 empty piles.",
        "Tableau: 8 columns of 6 or 7 cards.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down by suit. The 9 of spades goes on the 10 of spades.",
        "You can move the top card of a column to an empty free cell.",
        "Any card can fill an empty column, unless you choose Kings only.",
        "You can move several cards at once if there are enough free cells and empty columns to move them one at a time.",
      ],
      goodToKnow: [
        "When you move cards into an empty column, that column doesn't count toward how many you can move.",
      ],
    },
    settingsAndVariants: [
      {
        optionId: "emptyColumns",
        choicesExplanation: [
          {
            value: 0,
            effect:
              "Any card can fill an empty column. Each empty column doubles how many cards you can move at once.",
          },
          {
            value: 1,
            effect:
              "Only a King can fill an empty column, and you can't use empty columns to move more cards at once.",
          },
        ],
      },
    ],
  },
  challengefreecell: {
    title: "Challenge FreeCell",
    screenshot: {
      url: "./docs/screenshots/challengefreecell/preview.webp",
      caption: "A new deal, where every column starts with an Ace or a 2.",
      altText:
        "A new game of Challenge FreeCell, with every card face up in 8 columns.",
    },
    summary: {
      facts:
        "FreeCell with every Ace and 2 dealt to the bottom. 1 deck, all face up.",
      goal: "Move all 52 cards to the 4 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Free cells: 4 spaces, for 1 card each.",
        "Foundations: 4 empty piles.",
        "Tableau: 8 columns of 6 or 7 cards.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down in alternating colors. A red 9 goes on a black 10.",
        "You can move the top card of a column to an empty free cell.",
        "Any card can fill an empty column, unless you choose Kings only.",
        "You can move several cards at once if there are enough free cells and empty columns to move them one at a time.",
      ],
      goodToKnow: [
        "You can't start a foundation until you clear all the cards off an Ace.",
        "If you move cards into an empty column, that column doesn't count.",
      ],
    },
    settingsAndVariants: [
      {
        optionId: "emptyColumns",
        choicesExplanation: [
          {
            value: 0,
            effect:
              "Any card can fill an empty column. Each empty column doubles how many cards you can move at once.",
          },
          {
            value: 1,
            effect:
              "Only a King can fill an empty column, and you can't use empty columns to move more cards at once.",
          },
        ],
      },
    ],
  },
  eightoff: {
    title: "Eight Off",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Eight_Off",
    screenshot: {
      url: "./docs/screenshots/eightoff/preview.webp",
      caption: "A new deal, with 4 of the 8 free cells holding a card.",
      altText: "A new game of Eight Off, with 8 columns of 6 cards face up.",
    },
    summary: {
      facts: "1 deck, all dealt face up. No stock.",
      goal: "Move all 52 cards to the 4 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Free cells: 8 spaces, for 1 card each. 4 of them start with a card.",
        "Foundations: 4 empty piles.",
        "Tableau: 8 columns of 6 cards.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down by suit. The 9 of spades goes on the 10 of spades.",
        "You can move the top card of a column to an empty free cell.",
        "Only a King can fill an empty column.",
        "You can move several cards at once if there are enough empty free cells to move them one at a time. With 4 empty free cells, that is 5 cards.",
      ],
      goodToKnow: [
        "Unlike in FreeCell, you can't use an empty column to move more cards at once.",
      ],
    },
    settingsAndVariants: [],
  },
  seahaven: {
    title: "Seahaven Towers",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Seahaven_Towers",
    screenshot: {
      url: "./docs/screenshots/seahaven/preview.webp",
      caption: "A new deal, with 2 of the 4 free cells holding a card.",
      altText:
        "A new game of Seahaven Towers, with 10 columns of 5 cards face up.",
    },
    summary: {
      facts: "1 deck, all dealt face up. No stock.",
      goal: "Move all 52 cards to the 4 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Free cells: 4 spaces, for 1 card each. 2 of them start with a card.",
        "Foundations: 4 empty piles.",
        "Tableau: 10 columns of 5 cards.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down by suit. The 9 of spades goes on the 10 of spades.",
        "You can move the top card of a column to an empty free cell.",
        "Only a King can fill an empty column.",
        "You can move several cards at once if there are enough empty free cells to move them one at a time. With 2 empty free cells, that is 3 cards.",
      ],
      goodToKnow: [
        "Unlike in FreeCell, you can't use an empty column to move more cards at once.",
      ],
    },
    settingsAndVariants: [],
  },
  penguin: {
    title: "Penguin",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Penguin_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/penguin/preview.webp",
      caption:
        "A new deal, with 3 foundations started and 7 columns of 7 cards.",
      altText:
        "A new game of Penguin, with 49 cards face up in 7 columns of 7.",
    },
    summary: {
      facts: "1 deck, all face up. No stock.",
      goal: "Move all 52 cards to the 4 foundations, building up by suit from the rank of the first card dealt.",
    },
    detailedRules: {
      layout: [
        "Tableau: 7 columns of 7. The first card dealt is under 6 others in the first column.",
        "Foundations: 4 piles, 3 started by the deal.",
        "Free cells: 7 spaces, for 1 card each.",
      ],
      moves: [
        "Foundations: build up by suit. After the King comes the Ace.",
        "Tableau: build down by suit. A King goes on an Ace.",
        "You can move a run as one, however few free cells are empty.",
        "You can move the top card of a column to an empty free cell.",
        "Only a card 1 rank below the first card dealt, or a run starting with one, can fill an empty column. If it is a 5, that is a 4.",
      ],
      goodToKnow: [
        "To start the fourth foundation, dig out the first card dealt.",
      ],
    },
    settingsAndVariants: [],
  },
} satisfies Partial<Record<GameId, GameDocumentation>>;
