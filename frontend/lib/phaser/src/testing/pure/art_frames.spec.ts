import { type ArtFrame, circle, rect } from "../../shapes";
import {
  colorsIn,
  drawnIn,
  drawsWithin,
  frameNamed,
  reachOf,
} from "./art_frames";

const RED = 0xff0000;
const BLUE = 0x0000ff;

const BACK = rect({ x: 0, y: 0, width: 8, height: 8 }, { color: RED });
const FACE = circle({ x: 4, y: 4 }, 3, { color: RED });
const EYE = circle({ x: 4, y: 4 }, 1, { color: BLUE });

const BALL: ArtFrame = {
  name: "ball",
  width: 8,
  height: 8,
  commands: [BACK, FACE, EYE],
};
const TILE: ArtFrame = { name: "tile", width: 8, height: 8, commands: [BACK] };

describe("frameNamed", () => {
  it("finds the frame that has the name", () => {
    expect(frameNamed([BALL, TILE], "tile")).toBe(TILE);
  });

  it("throws, naming it, when no frame has the name", () => {
    expect(() => frameNamed([BALL, TILE], "brick")).toThrow('No frame "brick"');
  });
});

describe("drawnIn", () => {
  it("keeps the commands of the kind that draw in the color", () => {
    expect({
      redCircles: drawnIn(BALL, "circle", RED),
      blueCircles: drawnIn(BALL, "circle", BLUE),
      redRects: drawnIn(BALL, "rect", RED),
      blueRects: drawnIn(BALL, "rect", BLUE),
    }).toEqual({
      redCircles: [FACE],
      blueCircles: [EYE],
      redRects: [BACK],
      blueRects: [],
    });
  });
});

describe("colorsIn", () => {
  it("gives each color the commands draw in once, first drawn first", () => {
    expect([...colorsIn(BALL.commands)]).toEqual([RED, BLUE]);
  });
});

describe("reachOf", () => {
  it("measures how far the commands together reach each way from their origin", () => {
    const drawing = [
      rect({ x: -3, y: 1, width: 4, height: 5 }, { color: RED }),
      circle({ x: 2, y: 0 }, 2, { color: BLUE }),
    ];

    expect(reachOf(drawing)).toEqual({ up: 2, down: 6, left: 3, right: 4 });
  });

  it("is below 0 the way a drawing stops short of its origin", () => {
    const drawing = [rect({ x: 2, y: 3, width: 4, height: 5 }, { color: RED })];

    expect(reachOf(drawing)).toEqual({ up: -3, down: 8, left: -2, right: 6 });
  });

  it("is 0, not -0, the way a drawing starts at its origin", () => {
    expect(reachOf(TILE.commands)).toEqual({
      up: 0,
      down: 8,
      left: 0,
      right: 8,
    });
  });
});

describe("drawsWithin", () => {
  it("passes a frame drawn up to its edges, or past them by a rounding", () => {
    const rounded: ArtFrame = {
      ...TILE,
      commands: [
        rect({ x: -1e-10, y: 0, width: 8 + 2e-10, height: 8 }, { color: RED }),
      ],
    };

    expect([TILE, rounded].map(drawsWithin)).toEqual([true, true]);
  });

  it.each([
    ["left", { x: -0.1, y: 0 }],
    ["right", { x: 0.1, y: 0 }],
    ["top", { x: 0, y: -0.1 }],
    ["bottom", { x: 0, y: 0.1 }],
  ])("fails a frame one of whose commands draws past its %s", (_, from) => {
    const frame: ArtFrame = {
      ...TILE,
      commands: [BACK, rect({ ...from, width: 8, height: 8 }, { color: BLUE })],
    };

    expect(drawsWithin(frame)).toBe(false);
  });
});
