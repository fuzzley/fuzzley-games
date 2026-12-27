import { viewport } from "@fz/phaser/testing/pure";
import { STEP_MS } from "../../rules/stepper";
import { AS_STEPPED } from "../../testing/built_field";
import { addSpark, addYawn } from "./air";
import { type SpriteDraw, createFrame } from "./frame";
import { layoutOf } from "./layout";

/** A sky of 20 device pixels a width. */
const LAYOUT = layoutOf(viewport(440, 284, 1));

/** Returns a yawn as it is drawn so many milliseconds after it set out. */
function yawnAt(ms: number): Readonly<SpriteDraw> {
  const { yawns } = createFrame();
  const steps = Math.ceil(ms / STEP_MS);
  const yawn = { fromX: 4, steps, x: 4, y: 5, lastX: 4, lastY: 5 };
  addYawn(yawns, LAYOUT, yawn, {
    ...AS_STEPPED,
    share: ms / STEP_MS - steps + 1,
  });
  return yawns.at(0);
}

describe("addSpark", () => {
  it("draws a spark at 0.9 of its size, between its last place and its place", () => {
    const { sparks } = createFrame();
    const spark = { x: 4, y: 5, lastX: 4, lastY: 4 };

    addSpark(sparks, LAYOUT, spark, { ...AS_STEPPED, share: 0.5 });

    expect(sparks.at(0)).toMatchObject({
      frame: "spark",
      x: LAYOUT.x + 4 * 20,
      y: LAYOUT.y + (14 - 4.5) * 20,
      scaleX: 0.9,
      scaleY: 0.9,
    });
  });
});

describe("addYawn", () => {
  it("draws a yawn between its last place and its place", () => {
    const { yawns } = createFrame();
    const yawn = { fromX: 4, steps: 9, x: 5, y: 5, lastX: 4, lastY: 6 };

    addYawn(yawns, LAYOUT, yawn, { ...AS_STEPPED, share: 0.5 });

    expect(yawns.at(0)).toMatchObject({
      frame: "yawn",
      x: LAYOUT.x + 4.5 * 20,
      y: LAYOUT.y + (14 - 5.5) * 20,
    });
  });

  it("wobbles 0.15 of its size, wide then tall, there and back in 900 ms", () => {
    const quarters = [0, 225, 450, 675, 900].map(yawnAt);

    const wides = quarters.map(({ scaleX }) => Number(scaleX.toFixed(9)));
    const talls = quarters.map(({ scaleY }) => Number(scaleY.toFixed(9)));
    expect(wides).toEqual([1, 1.15, 1, 0.85, 1]);
    expect(talls).toEqual([1, 0.85, 1, 1.15, 1]);
  });
});
