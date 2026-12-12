import type { GameDocumentation } from "../../game_documentation.model";
import type { GameId } from "../../game_catalog";

/** The rules pages of the games that fit no family. */
export const OTHER_FAMILY_DOCS = {
  bakersdozen: {
    title: "Baker's Dozen",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Baker's_Dozen_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/bakersdozen/preview.webp",
      caption:
        "A new deal, with the foundations at the top right and 13 columns below.",
      altText:
        "A new game of Baker's Dozen, with 13 columns of 4 cards face up.",
    },
    summary: {
      facts: "1 deck, all dealt face up. No stock.",
      goal: "Move all 52 cards to the 4 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Foundations: 4 empty piles.",
        "Tableau: 13 columns of 4 cards.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down in any suit. Any 9 goes on any 10.",
        "You can only move the top card of a column, 1 card at a time.",
        "Nothing can fill an empty column, so once a column is empty it stays empty.",
      ],
      goodToKnow: [
        "A King can never move to another column. So the deal puts every King under the other cards in its column.",
        "You can take a card back from a foundation.",
      ],
    },
    settingsAndVariants: [],
  },
  montana: {
    title: "Montana",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Montana_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/montana/preview.webp",
      caption:
        "A new deal, with 4 rows of cards, 4 gaps and the redeal button.",
      altText: "A new game of Montana, with 48 cards in 4 rows and 4 gaps.",
    },
    summary: {
      facts: "1 deck without the Aces, all dealt face up. 2 or 3 redeals.",
      goal: "Put each row in order in one suit, from 2 at the left to King.",
    },
    detailedRules: {
      layout: [
        "Grid: 4 rows of 13 spaces, with 48 cards and 4 gaps.",
        "Redeal: a button that shuffles the cards out of place. Its dots show the redeals you have left.",
      ],
      moves: [
        "You can fill a gap with the card 1 rank higher than the card left of the gap, in the same suit. The 7 of hearts goes after the 6 of hearts.",
        "Any 2 can go in a gap at the left end of a row.",
        "Nothing can go in a gap after a King.",
      ],
      goodToKnow: [
        "When you redeal, the cards already in order at the left of a row stay put. The rest are shuffled and dealt again. Each row gets 1 gap, just after the cards that stayed.",
      ],
    },
    settingsAndVariants: [
      {
        optionId: "redeals",
        choicesExplanation: [
          {
            value: 2,
            effect: "The usual game.",
          },
          {
            value: 3,
            effect: "Montana with 3 redeals instead of 2.",
          },
        ],
      },
    ],
  },
  bluemoon: {
    title: "Blue Moon",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Gaps",
    screenshot: {
      url: "./docs/screenshots/bluemoon/preview.webp",
      caption: "A new deal, with an Ace at the start of each row and 4 gaps.",
      altText: "A new game of Blue Moon, with 52 cards in 4 rows and 4 gaps.",
    },
    summary: {
      facts: "1 deck, all dealt face up. 2 redeals.",
      goal: "Put each row in order in one suit, from the Ace at the left to King.",
    },
    detailedRules: {
      layout: [
        "Grid: 4 rows of 14 spaces. Each row starts with an Ace, and there are 4 gaps.",
        "Redeal: a button that shuffles the cards out of place. Its dots show the redeals you have left.",
      ],
      moves: [
        "You can fill a gap with the card 1 rank higher than the card left of the gap, in the same suit. The 7 of hearts goes after the 6 of hearts.",
        "Nothing can go in a gap after a King.",
        "The Aces never move.",
      ],
      goodToKnow: [
        "It is Montana with the Aces in play.",
        "When you redeal, the cards already in order at the left of a row stay put. The rest are shuffled and dealt again. Each row gets 1 gap, just after the cards that stayed.",
      ],
    },
    settingsAndVariants: [
      {
        optionId: "variant",
        choicesExplanation: [
          {
            value: 1,
            effect:
              "The Aces move to the start of the rows, and the gaps are left where the Aces were dealt.",
          },
          {
            value: 2,
            effect:
              "Each Ace starts a row with a gap right after it, so every row can take its 2 at once.",
          },
        ],
      },
    ],
  },
  bisley: {
    title: "Bisley",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Bisley_(card_game)",
    screenshot: {
      url: "./docs/screenshots/bisley/preview.webp",
      caption:
        "A new deal, with the Aces and the empty King foundations above 13 columns.",
      altText: "A new game of Bisley, with 4 Aces above 13 face-up columns.",
    },
    summary: {
      facts: "1 deck, all dealt face up. No stock.",
      goal: "Move all 52 cards to the foundations, building each suit up from its Ace and down from its King.",
    },
    detailedRules: {
      layout: [
        "Ace foundations: 4 piles, each started with an Ace.",
        "King foundations: 4 empty piles.",
        "Tableau: 13 columns, 4 of them with 3 cards and 9 with 4.",
      ],
      moves: [
        "Ace foundations: build up by suit.",
        "King foundations: the Kings go in the same suit order as the Aces. Then build down by suit.",
        "Tableau: build up or down by suit. The 7 of clubs goes on the 6 or the 8 of clubs.",
        "You can only move the top card of a column.",
        "An empty column stays empty.",
      ],
      goodToKnow: [
        "The 2 foundations of a suit can meet at any rank. When they hold all 13 cards, that suit is done.",
        "You can take a card back from a foundation.",
      ],
    },
    settingsAndVariants: [],
  },
  acesup: {
    title: "Aces Up",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Aces_Up",
    screenshot: {
      url: "./docs/screenshots/acesup/preview.webp",
      caption:
        "A new deal, with the stock, 4 columns of 1 card and the empty discard.",
      altText:
        "A new game of Aces Up, with 1 face-up card on each of 4 columns.",
    },
    summary: {
      facts: "1 deck. No redeal.",
      goal: "Discard every card except the 4 Aces.",
    },
    detailedRules: {
      layout: [
        "Stock: the 48 cards left over, face down.",
        "Tableau: 4 columns, each dealt 1 card to start.",
        "Discard: where the cards you discard go.",
      ],
      moves: [
        "You can discard the top card of a column if another column has a higher card of the same suit on top.",
        "Aces are high, so you can never discard one.",
        "You can move the top card of a column into an empty column.",
        "Click the stock to deal 1 card onto each column.",
      ],
      goodToKnow: [
        "You can deal whenever you like, even with moves left.",
        "Each deal covers the cards below. To reach them, discard the top card or move it into an empty column.",
      ],
    },
    settingsAndVariants: [
      {
        optionId: "emptyColumns",
        choicesExplanation: [
          {
            value: 0,
            effect: "The usual game. Any top card can fill an empty column.",
          },
          {
            value: 1,
            effect:
              "Only an Ace can fill an empty column, which makes the game much harder.",
          },
        ],
      },
    ],
  },
  calculation: {
    title: "Calculation",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Calculation_(card_game)",
    screenshot: {
      url: "./docs/screenshots/calculation/preview.webp",
      caption: "A new deal, with an Ace, 2, 3 and 4 starting the foundations.",
      altText:
        "A new game of Calculation, with 4 foundations started and 4 empty waste piles.",
    },
    summary: {
      facts: "1 deck. No redeal.",
      goal: "Build all 4 foundations up to King, each counting by its own step, in any suit.",
    },
    detailedRules: {
      layout: [
        "Stock: the cards left over, face down.",
        "Hand: the card you just turned over.",
        "Foundations: 4 piles, started with an Ace, 2, 3 and 4.",
        "Waste: 4 empty piles, for cards you can't play yet.",
      ],
      moves: [
        "Foundations: build up in any suit, each by the rank it started on.",
        "The foundation started on a 2 goes 2 4 6 8 10 Q A 3 5 7 9 J K.",
        "Click the stock to turn a card into your hand. Place it before you turn the next.",
        "You can put the card in your hand on a foundation or on any waste pile.",
        "You can only move the top card of a waste pile, and only to a foundation.",
      ],
      goodToKnow: ["You can't take a card back from a foundation."],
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
              "Calculation with empty foundations. Any Ace starts one, and each builds up by 1 in any suit.",
          },
        ],
      },
    ],
  },
  flowergarden: {
    title: "Flower Garden",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Flower_Garden_(solitaire)",
    screenshot: {
      url: "./docs/screenshots/flowergarden/preview.webp",
      caption: "A new deal, with the bouquet fanned out above 6 columns.",
      altText:
        "A new game of Flower Garden, with a 16-card bouquet and 6 columns of 6.",
    },
    summary: {
      facts: "1 deck, all dealt face up. No stock.",
      goal: "Move all 52 cards to the 4 foundations, building each suit up from Ace to King.",
    },
    detailedRules: {
      layout: [
        "Bouquet: 16 cards. You can play any of them.",
        "Foundations: 4 empty piles.",
        "Tableau: 6 columns of 6 cards.",
      ],
      moves: [
        "Foundations: build up by suit, from Ace to King.",
        "Tableau: build down in any suit. Any 9 goes on any 10.",
        "You can play any card in the bouquet on a foundation or a column.",
        "You can only move the top card of a column.",
        "Any card can fill an empty column.",
        "Nothing goes back into the bouquet.",
      ],
      goodToKnow: ["You can take a card back from a foundation."],
    },
    settingsAndVariants: [],
  },
  grandfathersclock: {
    title: "Grandfather's Clock",
    screenshot: {
      url: "./docs/screenshots/grandfathersclock/preview.webp",
      caption:
        "A new deal, with 12 foundations in a circle and 8 columns of 5 cards.",
      altText:
        "A new game of Grandfather's Clock, with 12 cards laid out like a clock face.",
    },
    summary: {
      facts: "1 deck, all dealt face up. No stock.",
      goal: "Build each of the 12 foundations up by suit until its top card matches its hour on the clock.",
    },
    detailedRules: {
      layout: [
        "Foundations: 12 piles laid out like a clock face. Each hour starts 1 rank higher, from the 2 of spades at 5 o'clock to the King of diamonds at 4.",
        "Tableau: 8 columns of 5 cards.",
      ],
      moves: [
        "Foundations: build up by suit. After the King comes the Ace.",
        "A Jack counts as 11, a Queen 12 and an Ace 1. The foundation at 3 o'clock goes from the Queen of clubs to the 3.",
        "Tableau: build down in any suit. Any 9 goes on any 10.",
        "You can only move the top card of a column.",
        "Any card can fill an empty column.",
      ],
      goodToKnow: ["You can't take a card back off a foundation."],
    },
    settingsAndVariants: [],
  },
  pokersquares: {
    title: "Poker Squares",
    wikipediaUrl: "https://en.wikipedia.org/wiki/Poker_squares",
    screenshot: {
      url: "./docs/screenshots/pokersquares/preview.webp",
      caption: "A new deal, with the first card face up beside an empty grid.",
      altText: "A new game of Poker Squares, with an empty grid of 25 squares.",
    },
    summary: {
      facts: "1 deck. Only 25 cards are played.",
      goal: "Fill the 5 by 5 grid so its rows and columns make poker hands worth 200 points or more, or 70 in English scoring.",
    },
    detailedRules: {
      layout: [
        "Stock: the cards still to come, face down.",
        "Next card: the card you place now.",
        "Grid: 25 empty squares, in 5 rows of 5.",
      ],
      moves: [
        "Drag the next card into any empty square. Once a card is placed, it stays there.",
        "Each row and column scores for the poker hand it makes. A straight can run from Ace to 5 or from 10 to Ace.",
        "A pair, two pair, three of a kind or four of a kind scores as soon as it is in a line. Straights and flushes score when the line is full.",
        "Royal flush: 100 American, 30 English.",
        "Straight flush: 75 American, 30 English.",
        "Four of a kind: 50 American, 16 English.",
        "Full house: 25 American, 10 English.",
        "Flush: 20 American, 5 English.",
        "Straight: 15 American, 12 English.",
        "Three of a kind: 10 American, 6 English.",
        "Two pair: 5 American, 3 English.",
        "One pair: 2 American, 1 English.",
      ],
      goodToKnow: [
        "Each card counts in a row and in a column. Try to build flushes or straights one way and pairs the other.",
      ],
    },
    settingsAndVariants: [
      {
        optionId: "scoring",
        choicesExplanation: [
          {
            value: 0,
            effect:
              "Flushes score more than straights. You need 200 points to win.",
          },
          {
            value: 1,
            effect:
              "Straights score more than flushes and full houses. You need 70 points to win.",
          },
        ],
      },
    ],
  },
} satisfies Partial<Record<GameId, GameDocumentation>>;
