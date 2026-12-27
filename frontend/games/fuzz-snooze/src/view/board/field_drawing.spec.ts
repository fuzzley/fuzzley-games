import { viewport } from "@fz/phaser/testing/pure";
import { type Field, layOut } from "../../rules/field/field";
import { PINNED_TUNING } from "../../rules/tuning";
import { PINNED_FEEL } from "../feel";
import { FieldDrawing } from "./field_drawing";
import type { FuzzballDraw } from "./frame";
import { layoutOf } from "./layout";

/** A sky of 20 device pixels a width, its left edge at 60 and its top at 2. */
const LAYOUT = layoutOf(viewport(300, 284, 1));

/** Returns the fuzzballs drawn of a field, a share of the way to its next step. */
function fuzzballsOf(field: Field, alpha: number): readonly FuzzballDraw[] {
  const { fuzzballs } = new FieldDrawing().draw(
    { field, alpha, playMs: 0 },
    LAYOUT,
    PINNED_FEEL,
  );
  return Array.from({ length: fuzzballs.count }, (_, at) => fuzzballs.at(at));
}

describe("FieldDrawing", () => {
  it("draws you and every sleeper of the flock, each at a depth of its own", () => {
    const field = layOut(1, "normal", PINNED_TUNING);

    const drawn = fuzzballsOf(field, 0);

    expect(drawn).toHaveLength(1 + (field.flock?.sleepers.length ?? 0));
    expect(new Set(drawn.map(({ depth }) => depth)).size).toBe(drawn.length);
  });

  it("draws each frame over the last, not on top of it", () => {
    const field = layOut(1, "normal", PINNED_TUNING);
    const drawing = new FieldDrawing();
    const { count } = drawing.draw(
      { field, alpha: 0, playMs: 0 },
      LAYOUT,
      PINNED_FEEL,
    ).fuzzballs;

    const next = drawing.draw(
      { field, alpha: 0, playMs: 16 },
      LAYOUT,
      PINNED_FEEL,
    );

    expect(next.fuzzballs.count).toBe(count);
  });

  it("draws you awake in the middle of the rug, half a width up from the sky's foot", () => {
    const [you] = fuzzballsOf(layOut(1, "normal", PINNED_TUNING), 0);

    expect(you).toMatchObject({
      x: LAYOUT.x + LAYOUT.width / 2,
      y: LAYOUT.y + LAYOUT.height - LAYOUT.cell / 2,
      body: "you-0",
      eyes: "eyes-rest",
    });
  });

  it("draws a thing between its last place and its place", () => {
    const field = layOut(1, "normal", PINNED_TUNING);
    Object.assign(field.you, { lastX: 2, x: 4 });

    const [you] = fuzzballsOf(field, 0.25);

    expect(you?.x).toBe(LAYOUT.x + 2.5 * LAYOUT.cell);
  });
});
