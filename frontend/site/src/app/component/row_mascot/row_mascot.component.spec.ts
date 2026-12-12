import { fuzzballDrawing } from "@fz/style/fuzzball";
import { render } from "@testing-library/angular";
import type { RowId } from "../../provider/rows";
import { TEST_CATALOG } from "../../testing/catalog";
import { RowMascotComponent } from "./row_mascot.component";

describe("RowMascotComponent", () => {
  /** Renders a row's fuzzball, or the plain one for null, and returns its host. */
  async function renderMascot(id: RowId | null): Promise<HTMLElement> {
    const row = TEST_CATALOG.rows.find((candidate) => candidate.id === id);
    if (id !== null && !row) throw new Error(`No row "${id}".`);
    const { container } = await render(RowMascotComponent, {
      inputs: { row: row ?? null },
    });
    return container;
  }

  /** Returns the heights of a fuzzball's eyes, in its grid. */
  function eyeHeights(host: HTMLElement): number[] {
    return Array.from(host.querySelectorAll(".body ellipse"), (eye) => {
      const cy = eye.getAttribute("cy");
      if (cy === null) throw new Error("An eye has no height.");
      return Number(cy);
    });
  }

  /** Returns the height of the resting face's eyes, in the fuzzball's grid. */
  function restingEyeHeight(): number {
    const eye = fuzzballDrawing().eyes.find((mark) => mark.kind === "ellipse");
    if (eye?.kind !== "ellipse") {
      throw new Error("The resting face has no eye.");
    }
    return eye.cy;
  }

  it("hides itself from assistive technology", async () => {
    const host = await renderMascot("arcade");

    expect(host).toHaveAttribute("aria-hidden", "true");
  });

  it("takes its row's hue", async () => {
    const host = await renderMascot("puzzles");

    expect(host).toHaveAttribute("data-hue", "blue");
  });

  it.each([
    ["originals", 3],
    ["solitaire", 1],
  ] as const)("draws %s with %d fuzzballs", async (id, count) => {
    const host = await renderMascot(id);

    expect(host.querySelectorAll("fz-fuzzball")).toHaveLength(count);
  });

  it.each([
    ["originals", ".gold", 1],
    ["solitaire", ".card", 2],
    ["puzzles", ".gold, .sky", 3],
    ["arcade", ".speed", 1],
  ] as const)("draws %s's props", async (id, props, count) => {
    const host = await renderMascot(id);

    expect(host.querySelectorAll(`.props ${props}`)).toHaveLength(count);
  });

  it("draws the plain fuzzball alone, in no hue and holding nothing, for no row", async () => {
    const host = await renderMascot(null);

    expect({
      hue: host.dataset["hue"],
      fuzzballs: host.querySelectorAll("fz-fuzzball").length,
      props: host.querySelector(".props")?.childElementCount,
    }).toEqual({ hue: undefined, fuzzballs: 1, props: 0 });
  });

  it("has Puzzles' fuzzball look up, its eyes higher than at rest", async () => {
    const [eye] = eyeHeights(await renderMascot("puzzles"));

    expect(eye).toBeLessThan(restingEyeHeight());
  });
});
