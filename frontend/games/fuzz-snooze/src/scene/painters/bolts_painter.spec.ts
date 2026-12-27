import { bandAlong } from "@fz/phaser/shapes";
import { commandsOf } from "@fz/phaser/testing";
import type { Drawn } from "../../view/board/drawn";
import {
  type BoltCorner,
  type BoltDraw,
  createFrame,
} from "../../view/board/frame";
import { runArtScene } from "../testing/art_scene";
import { BoltsPainter } from "./bolts_painter";

/** A color for static that nothing else takes. */
const STATIC = 0xfee267;

/** A bolt that goes straight across, 10 pixels long. */
const ACROSS: readonly BoltCorner[] = [
  { x: 20, y: 30 },
  { x: 30, y: 30 },
];

/** A bolt of two corners between its ends. */
const ZIGZAG: readonly BoltCorner[] = [
  { x: 0, y: 0 },
  { x: 10, y: 10 },
  { x: 0, y: 20 },
  { x: 10, y: 30 },
];

/** Returns a painter in a scene of its own, till the test finishes. */
async function barePainter(): Promise<BoltsPainter> {
  const { scene, layer } = await runArtScene();
  return new BoltsPainter(scene, layer);
}

/** Returns a frame's bolts, each through its corners, 4 pixels wide and half faded. */
function boltsOf(
  ...lines: readonly (readonly BoltCorner[])[]
): Drawn<BoltDraw> {
  const { bolts } = createFrame();
  for (const corners of lines) {
    const bolt = bolts.add();
    bolt.width = 4;
    bolt.alpha = 0.5;
    for (const corner of corners) Object.assign(bolt.corners.add(), corner);
  }
  return bolts;
}

describe("BoltsPainter", () => {
  it("draws a bolt from end to end, as wide as the frame has it", async () => {
    const painter = await barePainter();

    painter.draw(boltsOf(ACROSS), STATIC);

    const outline = commandsOf(painter.graphics).flatMap((command) =>
      command.kind === "moveTo" || command.kind === "lineTo"
        ? [`${command.x}, ${command.y}`]
        : [],
    );
    expect(outline).toEqual(["20, 32", "30, 32", "30, 28", "20, 28"]);
  });

  it("fills a bolt in one piece through all its corners, in static's color and as faded as the frame has it, so none of it lies over itself", async () => {
    const painter = await barePainter();

    painter.draw(boltsOf(ZIGZAG), STATIC);

    const [first, ...rest] = bandAlong(ZIGZAG, 4);
    expect(commandsOf(painter.graphics)).toEqual([
      { kind: "fillStyle", color: STATIC, alpha: 0.5 },
      { kind: "beginPath" },
      { kind: "moveTo", ...first },
      ...rest.map((point) => ({ kind: "lineTo", ...point })),
      { kind: "closePath" },
      { kind: "fillPath" },
    ]);
  });

  it("draws a frame's bolts in place of the last frame's", async () => {
    const painter = await barePainter();
    painter.draw(boltsOf(ACROSS, ZIGZAG), STATIC);

    painter.draw(boltsOf(ACROSS), STATIC);

    expect(
      commandsOf(painter.graphics).filter(({ kind }) => kind === "fillPath"),
    ).toHaveLength(1);
  });

  it("clears the last bolts away once none shows", async () => {
    const painter = await barePainter();
    painter.draw(boltsOf(ACROSS), STATIC);

    painter.draw(boltsOf(), STATIC);

    expect(commandsOf(painter.graphics)).toEqual([]);
  });
});
