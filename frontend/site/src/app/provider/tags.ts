/**
 * The tags a game can carry, in the order a game's page lists them after
 * those a row shows.
 */
export const TAGS = [
  { id: "originals", name: "Originals" },
  { id: "solitaire", name: "Solitaire" },
  { id: "cards", name: "Cards" },
  { id: "puzzle", name: "Puzzle" },
  { id: "logic", name: "Logic" },
  { id: "match-3", name: "Match-3" },
  { id: "board", name: "Board" },
  { id: "arcade", name: "Arcade" },
  { id: "brick-breaker", name: "Brick breaker" },
  { id: "falling-blocks", name: "Falling blocks" },
  { id: "dress-up", name: "Dress-up" },
  { id: "decorating", name: "Decorating" },
  { id: "klondike", name: "Klondike" },
  { id: "spider", name: "Spider" },
  { id: "freecell", name: "FreeCell" },
  { id: "forty-thieves", name: "Forty Thieves" },
  { id: "fans-and-open-rows", name: "Fans and open rows" },
  { id: "pairs", name: "Pairs" },
  { id: "one-pile", name: "One pile" },
  { id: "sorting-and-counting", name: "Sorting and counting" },
] as const satisfies readonly { id: string; name: string }[];

/** A tag's id, such as "puzzle". */
export type TagId = (typeof TAGS)[number]["id"];

/** Describes a word a game is listed under, for search, rows and pages. */
export interface Tag {
  readonly id: TagId;
  readonly name: string;
}
