import { viewport } from "@fz/phaser/testing/pure";
import { layoutOf } from "../board/layout";
import { columnTap } from "./taps";

describe("columnTap()", () => {
  it("asks nothing of a tap beside every lane", () => {
    const layout = layoutOf(viewport(400, 300, 1));

    expect(columnTap(layout.board.x - 1, layout)).toBeNull();
  });
});
