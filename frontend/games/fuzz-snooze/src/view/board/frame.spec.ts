import { keysOf, recordOf } from "@fz/core/records";
import { type Frame, clearFrame, createFrame } from "./frame";

/** Returns how many of each thing a frame draws, and how far it shakes the sky. */
function drawnOf({ shift, ...lists }: Frame): object {
  const counts = recordOf(keysOf(lists), (name) => lists[name].count);
  return { ...counts, shift: { ...shift } };
}

/** What a frame that draws nothing holds. */
const NOTHING = {
  fuzzballs: 0,
  yawns: 0,
  sparks: 0,
  tufts: 0,
  rings: 0,
  bolts: 0,
  shift: { x: 0, y: 0 },
};

/** Adds one of everything to a frame, a bolt of one corner among it, and shakes its sky. */
function fill(frame: Frame): void {
  frame.fuzzballs.add();
  frame.yawns.add();
  frame.sparks.add();
  frame.tufts.add();
  frame.rings.add();
  frame.bolts.add().corners.add();
  Object.assign(frame.shift, { x: 2, y: -1 });
}

describe("createFrame", () => {
  it("draws nothing", () => {
    expect(drawnOf(createFrame())).toEqual(NOTHING);
  });
});

describe("clearFrame", () => {
  it("leaves nothing of what the frame drew, nor its shake", () => {
    const frame = createFrame();
    fill(frame);

    clearFrame(frame);

    expect(drawnOf(frame)).toEqual(NOTHING);
  });

  it("leaves a bolt none of the last one's corners", () => {
    const frame = createFrame();
    fill(frame);

    clearFrame(frame);

    expect(frame.bolts.add().corners.count).toBe(0);
  });
});
