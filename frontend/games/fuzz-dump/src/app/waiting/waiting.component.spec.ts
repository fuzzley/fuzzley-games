import { TestBed } from "@angular/core/testing";
import { recordOf } from "@fz/core/records";
import { render, screen } from "@testing-library/angular";
import { SHAPE_IDS, type ShapeId } from "../../rules/clumps/shapes";
import type { WaitingCounts } from "../../rules/crowd/counts";
import { newGame } from "../../rules/game/game";
import { type ShownGame, shownGame } from "../../rules/game/shown";
import { paintArt } from "../../testing/art_roles";
import { BarComponent } from "../bar/bar.component";
import { ClumpPicturesService } from "../clump_pictures/clump_pictures.service";
import { WaitingComponent } from "./waiting.component";

/** Returns counts with none of any shape but those given. */
function countsOf(some: Partial<Record<ShapeId, number>>): WaitingCounts {
  return { ...recordOf(SHAPE_IDS, () => 0), ...some };
}

/** Renders Waiting over counts, and returns the pictures it shows, each by its address. */
async function renderWaiting(counts: WaitingCounts): Promise<string[]> {
  await render(WaitingComponent, { inputs: { counts } });
  const waiting = screen.getByRole("img", { name: /^Waiting: / });
  return [...waiting.querySelectorAll("img")].map((image) => image.src);
}

/** Returns how many squares across Waiting reckons its crowd takes, in 1 row, in 2 and in 3, the gaps counted. */
function crowdSquares(): {
  oneRow: number;
  twoRows: number;
  threeRows: number;
} {
  const { style } = screen.getByRole("img", { name: /^Waiting: / });
  return {
    oneRow: Number(style.getPropertyValue("--one-row")),
    twoRows: Number(style.getPropertyValue("--two-rows")),
    threeRows: Number(style.getPropertyValue("--three-rows")),
  };
}

/** Returns the address of each shape's picture, as the shell draws it. */
function picturesOf(...shapes: ShapeId[]): string[] {
  const pictures = TestBed.inject(ClumpPicturesService).pictures();
  return shapes.map((shape) => pictures?.[shape].src ?? "");
}

describe("WaitingComponent", () => {
  it("is a picture named for the counts", async () => {
    await render(WaitingComponent, {
      inputs: { counts: countsOf({ "stick-3": 2, elbow: 1, square: 1 }) },
    });

    expect(
      screen.getByRole("img", {
        name: "Waiting: 2 sticks of 3, 1 elbow, 1 square",
      }),
    ).toBeInTheDocument();
  });

  it("draws each clump still to come in the shapes' fixed order", async () => {
    paintArt();

    const shown = await renderWaiting(
      countsOf({ "zigzag-left": 1, tee: 2, "stick-3": 1 }),
    );

    expect(shown).toEqual(picturesOf("stick-3", "tee", "tee", "zigzag-left"));
  });

  it("draws no clump while the page has no palette", async () => {
    const shown = await renderWaiting(countsOf({ tee: 2 }));

    expect(shown).toEqual([]);
  });

  it("still says the clumps while the page has no palette", async () => {
    await renderWaiting(countsOf({ tee: 2 }));

    expect(
      screen.getByRole("img", { name: "Waiting: 2 tees" }),
    ).toBeInTheDocument();
  });

  it("reckons the crowd's width in 1 row, the gaps counted", async () => {
    paintArt();

    await renderWaiting(countsOf({ "stick-3": 1, tee: 2 }));

    // 3 clumps of 3 squares, and 2 gaps of 2/3.
    expect(crowdSquares().oneRow).toBeCloseTo(9 + 4 / 3);
  });

  it("reckons the narrowest row that holds the crowd in 2", async () => {
    paintArt();

    await renderWaiting(countsOf({ "stick-3": 1, tee: 2 }));

    // 3 squares, a gap and 3 squares; then 3 squares.
    expect(crowdSquares().twoRows).toBeCloseTo(20 / 3);
  });

  it("reckons the narrowest row that holds the crowd in 3, for a holder with the height", async () => {
    paintArt();

    await renderWaiting(recordOf(SHAPE_IDS, () => 1));

    // 3, 4 and 2 squares; 2, 3 and 3; then 3, 3 and 3, each with 2 gaps.
    expect(crowdSquares().threeRows).toBeCloseTo(9 + 2 * (2 / 3));
  });

  it("reckons no row narrower than its widest clump", async () => {
    paintArt();

    await renderWaiting(countsOf({ "stick-4": 1, elbow: 1 }));

    expect(crowdSquares().twoRows).toBeCloseTo(4);
  });

  it("breaks the crowd's rows only between whole clumps", async () => {
    paintArt();

    await renderWaiting(countsOf({ "stick-4": 9 }));

    // 5 sticks of 4 and their 4 gaps over 4 sticks, not half of 9.
    expect(crowdSquares().twoRows).toBeCloseTo(20 + 4 * (2 / 3));
  });

  it("splits the whole set of shapes after its first 5", async () => {
    paintArt();

    await renderWaiting(recordOf(SHAPE_IDS, () => 1));

    // 3, 4, 2, 2 and 3 squares and their 4 gaps, over 4 clumps of 3.
    expect(crowdSquares().twoRows).toBeCloseTo(14 + 4 * (2 / 3));
  });
});

describe("WaitingComponent in the bar", () => {
  /** Returns a new game whose next shape is `next`, the rest of its crowd `rest`. */
  function gameComing(next: ShapeId, ...rest: ShapeId[]): ShownGame {
    return shownGame({ ...newGame(1), next, crowd: rest });
  }

  // No display of the clump to come, one of the six things kept out.
  it("shows the same bar for two games that differ only in which shape comes next", async () => {
    paintArt();
    const { container, rerender } = await render(BarComponent, {
      inputs: { shown: gameComing("tee", "elbow", "square") },
    });
    const before = container.innerHTML;

    await rerender({
      inputs: { shown: gameComing("elbow", "tee", "square") },
      partialUpdate: true,
    });

    expect(container.innerHTML).toBe(before);
  });

  it("draws the crowd there, the next shape in its fixed place among the rest", async () => {
    paintArt();
    await render(BarComponent, {
      inputs: { shown: gameComing("tee", "elbow", "square") },
    });

    const waiting = screen.getByRole("img", { name: /^Waiting: / });

    expect(
      [...waiting.querySelectorAll("img")].map((image) => image.src),
    ).toEqual(picturesOf("elbow", "square", "tee"));
  });
});
