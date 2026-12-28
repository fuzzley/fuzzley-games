import { viewport } from "@fz/phaser/testing/pure";
import { allOf } from "../../testing/built_field";
import { createPose } from "../life/pose";
import { addFuzzball, addSprite } from "./draws";
import { createFrame } from "./frame";
import { layoutOf } from "./layout";

/** A sky of 20 device pixels a width. */
const LAYOUT = layoutOf(viewport(440, 284, 1));

describe("addFuzzball", () => {
  it("turns a pose into the canvas's pixels, its height measured down and its turn in radians", () => {
    const { fuzzballs } = createFrame();
    const pose = {
      ...createPose(),
      x: 2,
      y: 13,
      wide: 1.04,
      tall: 0.93,
      turnDegrees: -90,
      alpha: 0.5,
      lookAside: 0.1,
      lookUp: 0.2,
    };

    addFuzzball(fuzzballs, LAYOUT, "light", pose);

    expect(fuzzballs.at(0)).toMatchObject({
      x: LAYOUT.x + 40,
      y: LAYOUT.y + 20,
      scaleX: 1.04,
      scaleY: 0.93,
      turn: -Math.PI / 2,
      alpha: 0.5,
      lookX: 2,
      lookY: -4,
    });
  });

  it("shows the body whose fur stands nearest, and the eyes of the face", () => {
    const { fuzzballs } = createFrame();

    addFuzzball(fuzzballs, LAYOUT, "deep", {
      ...createPose(),
      lift: 0.7,
      face: "peeking",
    });

    expect(fuzzballs.at(0)).toMatchObject({
      body: "deep-raised",
      eyes: "eyes-peek",
    });
  });

  it("puts each after those added before it, which it is drawn over", () => {
    const { fuzzballs } = createFrame();

    for (const fuzzball of ["deep", "you", "light"] as const) {
      addFuzzball(fuzzballs, LAYOUT, fuzzball, createPose());
    }

    expect(allOf(fuzzballs).map(({ body }) => body)).toEqual([
      "deep-rest",
      "you-0",
      "light-rest",
    ]);
  });
});

describe("addSprite", () => {
  it("adds a frame whole and at its own size, over whatever its record held", () => {
    const { rings } = createFrame();
    Object.assign(addSprite(rings, LAYOUT, "ring", 0, 0), {
      scaleX: 2,
      scaleY: 3,
      alpha: 0.2,
    });
    rings.clear();

    addSprite(rings, LAYOUT, "pop", 4.5, 14);

    expect(rings.at(0)).toEqual({
      frame: "pop",
      x: LAYOUT.x + 90,
      y: LAYOUT.y,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
    });
  });
});
