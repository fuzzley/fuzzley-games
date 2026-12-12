import type { Hue } from "@fz/style/themes";
import type { Game } from "../model/game";
import type { TagId } from "./tags";

/** Describes a row of the home page but for its id: a name, and the tags whose games it shows. */
interface RowFields {
  readonly name: string;
  /** Its name in the header's links. */
  readonly shortName: string;
  /** The line under its name. */
  readonly description: string;
  /** It shows every game carrying any of these. */
  readonly shows: readonly TagId[];
  /**
   * The tags that divide its games, one to each, such as the solitaire
   * families. Its page lists its games under a heading for each.
   */
  readonly groups: readonly TagId[];
  /** The palette's hue it takes as its own: its shelf's tint and its fuzzball's fur. */
  readonly hue: Hue;
  /** Whether the home page shows it larger than the rest, its top scalloped. */
  readonly featured: boolean;
}

/**
 * The rows of the home page, in the order it shows them, each with a page of
 * its own at /category/<id>.
 */
export const ROWS = [
  {
    id: "originals",
    name: "Fuzzley Originals",
    shortName: "Originals",
    description: "Fuzzball games you’ll only find here.",
    shows: ["originals"],
    groups: [],
    hue: "violet",
    featured: true,
  },
  {
    id: "solitaire",
    name: "Solitaire",
    shortName: "Solitaire",
    description: "Card games for one player.",
    shows: ["solitaire"],
    groups: [
      "klondike",
      "spider",
      "freecell",
      "forty-thieves",
      "fans-and-open-rows",
      "pairs",
      "one-pile",
      "sorting-and-counting",
    ],
    hue: "green",
    featured: false,
  },
  {
    id: "puzzles",
    name: "Puzzles",
    shortName: "Puzzles",
    description: "Puzzles and board games.",
    shows: ["puzzle", "board"],
    groups: [],
    hue: "blue",
    featured: false,
  },
  {
    id: "arcade",
    name: "Arcade",
    shortName: "Arcade",
    description: "Action games you play in real time.",
    shows: ["arcade"],
    groups: [],
    hue: "coral",
    featured: false,
  },
] as const satisfies readonly (RowFields & { readonly id: string })[];

/** A row's id, such as "puzzles". */
export type RowId = (typeof ROWS)[number]["id"];

/** Describes a row of the home page: a name, and the tags whose games it shows. */
export interface Row extends RowFields {
  readonly id: RowId;
}

/** Returns whether a row shows a game: whether the game carries any tag it shows. */
export function rowShows(
  row: Pick<Row, "shows">,
  game: Pick<Game, "tags">,
): boolean {
  return row.shows.some((tag) => game.tags.includes(tag));
}
