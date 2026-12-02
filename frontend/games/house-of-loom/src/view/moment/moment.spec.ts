import { designPart, designText } from "../../testing/design_files";
import { AT_REST, EASINGS, type Easing } from "./moment";

/** The sketch's motion, whose easings a key's are. */
const SKETCH = designText("sketch/room/motion.mjs");

/** The function of the sketch's motion each easing but a straight line is. */
const SKETCH_EASINGS = {
  out: "const easeOut = (t) =>",
  in: "const easeIn = (t) =>",
  inOut: "const easeInOut = (t) =>",
  bump: "const bump = (t) =>",
  wobble: "export function wobble(t, swings = 1.5) {",
  settle: "export function settle(t, swings = 1.25) {",
  wobbleTwice: "const w = wobble(since / FEEL.clingWobble, 2);",
} as const satisfies Readonly<Record<Exclude<Easing, "linear">, string>>;

describe("EASINGS", () => {
  it("lists a straight line and each of the sketch's easings", () => {
    expect(EASINGS).toEqual(["linear", ...Object.keys(SKETCH_EASINGS)]);
  });

  it.each(Object.entries(SKETCH_EASINGS))(
    "names %s, a function of the sketch's motion",
    (_, sketch) => {
      expect(SKETCH).toContain(sketch);
    },
  );
});

describe("AT_REST", () => {
  it("stands each number a track moves where the design's room leaves a thing's shift unset", () => {
    const shift = designPart(
      "art/room.mjs",
      "    const { dx = 0, dy = 0",
      "    const { sx = 1, sy = 1 }",
    );
    const unset = new Map(
      [...shift.matchAll(/(\w+) = ([\d.]+)/g)].map(([, name, number]) => [
        name,
        Number(number),
      ]),
    );

    expect(AT_REST).toEqual({
      x: unset.get("dx"),
      y: unset.get("dy"),
      scale: unset.get("scale"),
      squash: unset.get("sy"),
      widen: unset.get("sx"),
      turn: unset.get("turn"),
      fade: 1 - Number(unset.get("alpha")),
    });
  });
});
