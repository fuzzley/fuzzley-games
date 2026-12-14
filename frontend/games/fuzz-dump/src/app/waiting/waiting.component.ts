import { Component, computed, inject, input } from "@angular/core";
import { SHAPE_IDS } from "../../rules/clumps/shapes";
import type { WaitingCounts } from "../../rules/crowd/counts";
import {
  type ClumpPicture,
  ClumpPicturesService,
} from "../clump_pictures/clump_pictures.service";
import { crowdWords } from "./crowd_words";

/** The room between two clumps of the crowd across, in squares. */
const GAP_SQUARES = 2 / 3;

/** How far apart two sums of the same widths, in squares, may come out when taken in another order. */
const SUM_SLACK = 1e-9;

/** Describes the crowd as Waiting draws it: each clump's picture, and the rows its fuzzballs are sized for, in squares, the gaps counted. */
interface CrowdShown {
  readonly clumps: readonly ClumpPicture[];
  /** How many squares across the crowd takes in 1 row. */
  readonly oneRow: number;
  /** How many squares across the narrowest row is that holds the crowd in 2 rows. */
  readonly twoRows: number;
  /** How many squares across the narrowest row is that holds the crowd in 3 rows, for a holder with the height for them. */
  readonly threeRows: number;
}

/**
 * Shows Waiting: the clumps still to come, each as its picture, small, in
 * the shapes' fixed order, so nothing says which comes next (C11), in 1 row
 * where they fit and 2 where they don't, or 3 where its holder has the
 * height, in the bar where it has room and under the board or beside it
 * where it hasn't.
 *
 * It is drawn from the counts alone, and is a picture to assistive
 * technology, named for them: "Waiting: 2 sticks of 3, 1 elbow, 1 square".
 */
@Component({
  selector: "app-waiting",
  host: {
    role: "img",
    "[attr.aria-label]": "label()",
    "[style.--one-row]": "crowd().oneRow",
    "[style.--two-rows]": "crowd().twoRows",
    "[style.--three-rows]": "crowd().threeRows",
    "[style.--gap-squares]": "gapSquares",
  },
  templateUrl: "./waiting.component.html",
  styleUrl: "./waiting.component.scss",
})
export class WaitingComponent {
  private readonly pictures = inject(ClumpPicturesService).pictures;

  /** How many of each shape are still to come. */
  readonly counts = input.required<WaitingCounts>();

  protected readonly gapSquares = GAP_SQUARES;

  /** Each clump still to come, as its picture, in the shapes' fixed order; none until there are pictures. */
  protected readonly crowd = computed<CrowdShown>(() => {
    const pictures = this.pictures();
    if (pictures === null) {
      return { clumps: [], oneRow: 0, twoRows: 0, threeRows: 0 };
    }
    const counts = this.counts();
    const clumps = SHAPE_IDS.flatMap((shape) =>
      Array.from({ length: counts[shape] }, () => pictures[shape]),
    );
    const widths = clumps.map(({ across }) => across);
    return {
      clumps,
      oneRow: widthOf(widths),
      twoRows: narrowestRow(widths, 2),
      threeRows: narrowestRow(widths, 3),
    };
  });

  protected readonly label = computed(
    () => `Waiting: ${crowdWords(this.counts())}`,
  );
}

/**
 * Returns how many squares across the narrowest row is in which clumps of
 * these widths, wrapped as a flex row wraps them, take `rows` rows at most.
 *
 * Only a run of whole clumps can end a row, so the answer is the width of
 * one such run: the narrowest that holds them all.
 */
function narrowestRow(widths: readonly number[], rows: number): number {
  const runs = widths.flatMap((_, start) =>
    widths
      .slice(start)
      .map((_, last) => widthOf(widths.slice(start, start + last + 1))),
  );
  return Math.min(...runs.filter((room) => rowsIn(widths, room) <= rows));
}

/** Returns how many squares across clumps of these widths take in one row, the gaps between them counted. */
function widthOf(widths: readonly number[]): number {
  return widths.reduce((sum, width) => sum + width + GAP_SQUARES, -GAP_SQUARES);
}

/**
 * Returns how many rows clumps of these widths take, wrapped as a flex row
 * wraps them, in a row `room` squares across, or `Infinity` where one is
 * wider than the row.
 */
function rowsIn(widths: readonly number[], room: number): number {
  let rows = 0;
  let row = Infinity;
  for (const width of widths) {
    if (width > room + SUM_SLACK) return Infinity;
    if (row + GAP_SQUARES + width > room + SUM_SLACK) {
      rows += 1;
      row = width;
    } else {
      row += GAP_SQUARES + width;
    }
  }
  return rows;
}
