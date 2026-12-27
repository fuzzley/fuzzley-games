import { keysOf } from "@fz/core/records";
import { createFrame } from "../view/board/frame";
import { LAYERS } from "./layers";

describe("LAYERS", () => {
  it("lays a frame's lists over the sky in the order the frame gives them", () => {
    const { shift: _, ...lists } = createFrame();

    expect(LAYERS).toEqual(["sky", ...keysOf(lists)]);
  });
});
