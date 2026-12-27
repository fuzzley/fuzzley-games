import type { Drawn } from "../../view/board/drawn";
import { type FuzzballDraw, createFrame } from "../../view/board/frame";
import { runArtScene } from "../testing/art_scene";
import { FuzzballsPainter } from "./fuzzballs_painter";

/** Returns a painter in a scene of its own, till the test finishes. */
async function barePainter(): Promise<FuzzballsPainter> {
  const { scene, layer } = await runArtScene();
  return new FuzzballsPainter(scene, layer);
}

/** Returns a frame's fuzzballs, each at rest where nothing else is said of it, over those before it. */
function fuzzballsOf(
  ...fuzzballs: readonly Partial<FuzzballDraw>[]
): Drawn<FuzzballDraw> {
  const { fuzzballs: drawn } = createFrame();
  fuzzballs.forEach((fuzzball, depth) => {
    Object.assign(drawn.add(), { depth }, fuzzball);
  });
  return drawn;
}

describe("FuzzballsPainter", () => {
  it("shows a fuzzball in its body's frame and its eyes', where it is, stretched, turned and faded as the frame has it", async () => {
    const painter = await barePainter();

    painter.draw(
      fuzzballsOf({
        x: 30,
        y: 40,
        scaleX: 1.06,
        scaleY: 0.9,
        turn: 0.25,
        alpha: 0.5,
        body: "tumbler-woken",
        eyes: "eyes-eep",
      }),
      1,
    );

    const [fuzzball] = painter.fuzzballs;
    const body = fuzzball?.body;
    expect({
      frames: [body?.frame.name, fuzzball?.eyes.frame.name],
      at: [body?.x, body?.y],
      scale: [body?.scaleX, body?.scaleY],
      turn: body?.rotation,
      alpha: body?.alpha,
      shown: body?.visible,
    }).toEqual({
      frames: ["tumbler-woken", "eyes-eep"],
      at: [30, 40],
      scale: [1.06, 0.9],
      turn: 0.25,
      alpha: 0.5,
      shown: true,
    });
  });

  it("draws the art so many times the size it was baked at, a look still as long as the frame has it", async () => {
    const painter = await barePainter();

    painter.draw(
      fuzzballsOf({ x: 30, y: 40, scaleX: 1.5, lookX: 4, lookY: -2 }),
      2,
    );

    const [fuzzball] = painter.fuzzballs;
    expect({
      scale: [fuzzball?.body.scaleX, fuzzball?.body.scaleY],
      eyes: [fuzzball?.eyes.x, fuzzball?.eyes.y],
    }).toEqual({ scale: [3, 2], eyes: [36, 38] });
  });

  it("lays each fuzzball over those of a lesser depth, eyes and all", async () => {
    const painter = await barePainter();

    painter.draw(fuzzballsOf({ depth: 1 }, { depth: 0 }), 1);

    const [upper, lower] = painter.fuzzballs;
    const backToFront = [lower?.body, lower?.eyes, upper?.body, upper?.eyes];
    expect(backToFront.map((part) => part?.depth)).toEqual([0, 1, 2, 3]);
  });

  it("hides the fuzzballs a frame no longer draws", async () => {
    const painter = await barePainter();
    painter.draw(fuzzballsOf({}, {}, {}), 1);

    painter.draw(fuzzballsOf({}), 1);

    expect(
      painter.fuzzballs.flatMap(({ body, eyes }) =>
        body.visible || eyes.visible ? [[body.visible, eyes.visible]] : [],
      ),
    ).toEqual([[true, true]]);
  });

  it("makes more for a frame that draws more than it holds", async () => {
    const painter = await barePainter();
    const many = painter.fuzzballs.length + 2;

    painter.draw(fuzzballsOf(...Array.from({ length: many }, () => ({}))), 1);

    expect(painter.fuzzballs.filter(({ body }) => body.visible)).toHaveLength(
      many,
    );
  });
});
