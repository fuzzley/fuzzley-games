import type { Game, PlayerCount } from "../model/game";
import type { TagId } from "./tags";

const SOLO: PlayerCount = { min: 1, max: 1 };

/**
 * Returns a game from the Solitaire Collection, served at /play/solitaire/,
 * in the solitaire family it belongs to.
 */
function solitaire(
  id: string,
  family: TagId,
  game: Pick<Game, "slug" | "name" | "blurb" | "aliases" | "minutes">,
): Game {
  return {
    ...game,
    tags: ["solitaire", "cards", family],
    players: SOLO,
    play: { build: "solitaire", id },
  };
}

/** Every game the site lists, hosted or still to come, in the order shown. */
export const GAMES: readonly Game[] = [
  solitaire("klondike", "klondike", {
    slug: "klondike",
    name: "Klondike",
    blurb:
      "Build down in alternating colors. Draw 3, or Draw 1 for an easier game.",
    aliases: ["Whitehead", "Thumb and Pouch", "Saratoga"],
    minutes: 5,
  }),
  solitaire("spider", "spider", {
    slug: "spider",
    name: "Spider",
    blurb: "Build King-to-Ace runs by suit across 10 columns.",
    minutes: 15,
  }),
  solitaire("freecell", "freecell", {
    slug: "freecell",
    name: "FreeCell",
    blurb:
      "Build down in alternating colors, with 4 free cells to park cards in.",
    minutes: 8,
  }),
  solitaire("pyramid", "pairs", {
    slug: "pyramid",
    name: "Pyramid",
    blurb: "Pair free cards that add up to 13 to take the pyramid apart.",
    aliases: ["Relaxed Pyramid"],
    minutes: 4,
  }),
  solitaire("tripeaks", "one-pile", {
    slug: "tripeaks",
    name: "TriPeaks",
    blurb: "Clear 3 peaks by playing cards 1 rank up or down onto the waste.",
    aliases: ["Three Peaks", "Tri Towers"],
    minutes: 3,
  }),
  solitaire("golf", "one-pile", {
    slug: "golf",
    name: "Golf",
    blurb: "Clear 7 columns by playing cards 1 rank up or down onto 1 pile.",
    aliases: ["Queens on Kings", "Putt Putt"],
    minutes: 3,
  }),
  solitaire("yukon", "klondike", {
    slug: "yukon",
    name: "Yukon",
    blurb:
      "No stock. Move any face-up card, along with everything on top of it.",
    aliases: ["Alaska", "Russian Solitaire", "Moosehide"],
    minutes: 8,
  }),
  solitaire("bakers", "freecell", {
    slug: "bakers-game",
    name: "Baker’s Game",
    blurb: "FreeCell’s ancestor. Build the columns down by suit.",
    minutes: 8,
  }),
  solitaire("challengefreecell", "freecell", {
    slug: "challenge-freecell",
    name: "Challenge FreeCell",
    blurb: "FreeCell with every Ace and 2 dealt to the bottom.",
    aliases: ["Super Challenge FreeCell"],
    minutes: 10,
  }),
  solitaire("eightoff", "freecell", {
    slug: "eight-off",
    name: "Eight Off",
    blurb: "8 cells, 4 of them filled, and columns that build down by suit.",
    minutes: 8,
  }),
  solitaire("scorpion", "spider", {
    slug: "scorpion",
    name: "Scorpion",
    blurb:
      "Move any face-up card to build King-to-Ace runs by suit, like Spider.",
    aliases: ["Wasp", "Scorpion II"],
    minutes: 10,
  }),
  solitaire("simplesimon", "spider", {
    slug: "simple-simon",
    name: "Simple Simon",
    blurb: "Spider with 1 deck, every card face up and no stock.",
    minutes: 10,
  }),
  solitaire("mrsmop", "spider", {
    slug: "mrs-mop",
    name: "Mrs. Mop",
    blurb: "2 decks dealt face up across 13 columns, with no stock.",
    minutes: 20,
  }),
  solitaire("bakersdozen", "fans-and-open-rows", {
    slug: "bakers-dozen",
    name: "Baker’s Dozen",
    blurb: "13 columns with the Kings at the bottom. Empty columns stay empty.",
    minutes: 8,
  }),
  solitaire("seahaven", "freecell", {
    slug: "seahaven-towers",
    name: "Seahaven Towers",
    blurb:
      "10 columns and 4 cells. Build by suit. Only Kings go in empty columns.",
    minutes: 8,
  }),
  solitaire("fortythieves", "forty-thieves", {
    slug: "forty-thieves",
    name: "Forty Thieves",
    blurb: "Build down by suit across 10 columns. Move 1 card at a time.",
    aliases: ["Josephine", "Streets", "Rank and File", "Indian", "Number Ten"],
    minutes: 15,
  }),
  solitaire("maria", "forty-thieves", {
    slug: "maria",
    name: "Maria",
    blurb: "Forty Thieves on 9 columns, in alternating colors.",
    minutes: 15,
  }),
  solitaire("limited", "forty-thieves", {
    slug: "limited",
    name: "Limited",
    blurb: "Forty Thieves spread over 12 shallow columns.",
    minutes: 15,
  }),
  solitaire("lucas", "forty-thieves", {
    slug: "lucas",
    name: "Lucas",
    blurb: "13 columns of 3, with the Aces already on the foundations.",
    minutes: 15,
  }),
  solitaire("montana", "sorting-and-counting", {
    slug: "montana",
    name: "Montana",
    blurb: "Move cards into the gaps to sort each row by suit, 2 to King.",
    aliases: ["Gaps", "Addiction"],
    minutes: 10,
  }),
  solitaire("bluemoon", "sorting-and-counting", {
    slug: "blue-moon",
    name: "Blue Moon",
    blurb: "Montana with the Aces in play, at the start of each row.",
    aliases: ["Red Moon"],
    minutes: 10,
  }),
  solitaire("doubleklondike", "klondike", {
    slug: "double-klondike",
    name: "Double Klondike",
    blurb: "Klondike from 2 decks, on 9 columns.",
    minutes: 15,
  }),
  solitaire("easthaven", "klondike", {
    slug: "easthaven",
    name: "Easthaven",
    blurb: "Like Klondike, but the stock deals a card onto every column.",
    minutes: 8,
  }),
  solitaire("spiderette", "spider", {
    slug: "spiderette",
    name: "Spiderette",
    blurb: "Spider with 1 deck, on 7 columns.",
    aliases: ["Will o’ the Wisp"],
    minutes: 8,
  }),
  solitaire("bisley", "fans-and-open-rows", {
    slug: "bisley",
    name: "Bisley",
    blurb: "Build each suit up from its Ace and down from its King.",
    minutes: 8,
  }),
  solitaire("acesup", "pairs", {
    slug: "aces-up",
    name: "Aces Up",
    blurb: "Discard any card that has a higher card of its suit showing.",
    minutes: 3,
  }),
  solitaire("calculation", "sorting-and-counting", {
    slug: "calculation",
    name: "Calculation",
    blurb: "Build 4 foundations, counting up by 1s, 2s, 3s and 4s.",
    aliases: ["Broken Intervals", "Sir Tommy", "Old Patience"],
    minutes: 10,
  }),
  solitaire("flowergarden", "fans-and-open-rows", {
    slug: "flower-garden",
    name: "Flower Garden",
    blurb: "6 beds, and a bouquet of 16 cards you can play at any time.",
    aliases: ["The Garden", "Bouquet"],
    minutes: 8,
  }),
  solitaire("bristol", "fans-and-open-rows", {
    slug: "bristol",
    name: "Bristol",
    blurb: "8 fans, and 3 reserves that the stock deals onto.",
    aliases: ["Belvedere"],
    minutes: 8,
  }),
  solitaire("nestor", "pairs", {
    slug: "nestor",
    name: "Nestor",
    blurb: "Pair free cards of the same rank until the board is clear.",
    minutes: 4,
  }),
  solitaire("montecarlo", "pairs", {
    slug: "monte-carlo",
    name: "Monte Carlo",
    blurb: "Pair touching cards in a 5 by 5 grid, then close the gaps.",
    aliases: ["Weddings", "Monte Carlo Thirteens"],
    minutes: 4,
  }),
  solitaire("labellelucie", "fans-and-open-rows", {
    slug: "la-belle-lucie",
    name: "La Belle Lucie",
    blurb: "18 fans built down by suit, with 2 redeals.",
    aliases: ["Fair Lucy", "Midnight Oil", "The Fan", "Shamrocks"],
    minutes: 8,
  }),
  solitaire("trefoil", "fans-and-open-rows", {
    slug: "trefoil",
    name: "Trefoil",
    blurb: "La Belle Lucie with the Aces already on the foundations.",
    minutes: 8,
  }),
  solitaire("canfield", "klondike", {
    slug: "canfield",
    name: "Canfield",
    blurb:
      "Clear a 13-card reserve. Foundations start at the rank the deal turns up.",
    aliases: [
      "Demon",
      "Fascination",
      "Storehouse",
      "Thirteen Up",
      "Superior Canfield",
      "Rainbow",
    ],
    minutes: 6,
  }),
  solitaire("penguin", "freecell", {
    slug: "penguin",
    name: "Penguin",
    blurb:
      "7 columns, 7 cells. Foundations start at the rank of the first card dealt.",
    minutes: 8,
  }),
  solitaire("blackhole", "one-pile", {
    slug: "black-hole",
    name: "Black Hole",
    blurb: "Play every card into the hole, 1 rank up or down.",
    minutes: 4,
  }),
  solitaire("allinarow", "one-pile", {
    slug: "all-in-a-row",
    name: "All in a Row",
    blurb:
      "13 columns of 4. Play every card onto 1 pile, starting with any card.",
    minutes: 4,
  }),
  solitaire("grandfathersclock", "sorting-and-counting", {
    slug: "grandfathers-clock",
    name: "Grandfather’s Clock",
    blurb: "Build 12 foundations around a clock face, each up to its hour.",
    aliases: ["Clock"],
    minutes: 5,
  }),
  solitaire("beleagueredcastle", "fans-and-open-rows", {
    slug: "beleaguered-castle",
    name: "Beleaguered Castle",
    blurb: "8 open rows around the Aces. Move 1 card at a time.",
    aliases: ["Streets and Alleys", "Citadel"],
    minutes: 8,
  }),
  solitaire("fortress", "fans-and-open-rows", {
    slug: "fortress",
    name: "Fortress",
    blurb: "Free the Aces from 10 open rows, building up or down by suit.",
    minutes: 8,
  }),
  solitaire("pokersquares", "sorting-and-counting", {
    slug: "poker-squares",
    name: "Poker Squares",
    blurb: "Place 25 cards in a grid to make 10 poker hands.",
    aliases: ["Poker Solitaire"],
    minutes: 5,
  }),
  {
    slug: "fuzz-flux",
    name: "Fuzz Flux",
    tags: ["originals", "puzzle", "match-3"],
    blurb:
      "Line up 3 fuzzballs of a kind to meet each goal before your moves run out.",
    players: SOLO,
    minutes: 3,
    play: { build: "fuzz-flux" },
  },
  {
    slug: "fuzz-dump",
    name: "Fuzz Dump",
    tags: ["originals", "arcade", "falling-blocks"],
    blurb:
      "Fit falling clumps of fuzzballs into rows, and shake the pile flat.",
    players: SOLO,
    minutes: 7,
    play: { build: "fuzz-dump" },
    inDevelopment: true,
  },
  {
    slug: "house-of-loom",
    name: "Liana’s House of Loom",
    tags: ["originals", "dress-up", "decorating"],
    blurb:
      "Dress a fuzzball, decorate its house, and grant every visitor’s 3 wishes.",
    players: SOLO,
    minutes: 10,
    play: { build: "house-of-loom" },
  },
  {
    slug: "minesweeper",
    name: "Minesweeper",
    tags: ["puzzle", "logic"],
    blurb: "Clear the field using the numbers. Don’t hit a mine.",
    players: SOLO,
    minutes: 5,
    play: { build: "minesweeper" },
  },
  {
    slug: "sudoku",
    name: "Sudoku",
    tags: ["puzzle", "logic"],
    blurb: "Fill the grid so every row, column and box has 1 to 9.",
    players: SOLO,
    minutes: 10,
    play: { build: "sudoku" },
  },
  {
    slug: "reversi",
    name: "Reversi",
    tags: ["board"],
    blurb: "Flank your opponent’s discs to flip them to your color.",
    players: { min: 2, max: 2 },
    minutes: 10,
  },
  {
    slug: "asteroid-breaker",
    name: "Asteroid Breaker",
    tags: ["arcade"],
    blurb: "Shoot every rock before one hits your ship.",
    players: SOLO,
    minutes: 10,
    play: { build: "asteroid-breaker" },
  },
  {
    slug: "brick-fuzz-pop",
    name: "Brick Fuzz Pop",
    tags: ["originals", "arcade", "brick-breaker"],
    blurb: "Fire the fuzzball to break the bricks before they reach the floor.",
    players: SOLO,
    minutes: 10,
    play: { build: "brick-fuzz-pop" },
  },
  {
    slug: "rickashay",
    name: "Rickaashay",
    tags: ["originals", "arcade", "brick-breaker"],
    blurb: "Aim the fuzzball. The more bricks a shot hits, the more you score.",
    players: SOLO,
    minutes: 10,
    play: { build: "rickashay" },
  },
  {
    slug: "brick-breaker",
    name: "Brick Breaker",
    tags: ["arcade", "brick-breaker"],
    blurb: "Break every brick. Don’t let the ball get past your paddle.",
    players: SOLO,
    minutes: 10,
    play: { build: "brick-breaker" },
  },
  {
    slug: "snake",
    name: "Snake",
    tags: ["arcade"],
    blurb: "Eat the apples. Don’t hit the walls or your own tail.",
    players: SOLO,
    minutes: 3,
    play: { build: "snake" },
  },
];
