import { SwipeReader } from "./swipe";
import { TOUCH_FEEL } from "./touch";

describe("SwipeReader", () => {
  it("asks nothing of a finger it let go of as the player looked away", () => {
    const reader = new SwipeReader(TOUCH_FEEL);
    reader.press({ x: 0, y: 0, atMs: 0 }, 20);

    reader.letGo();

    expect([
      ...reader.drag({ x: 60, y: 0, atMs: 50 }, 20),
      ...reader.lift({ x: 120, y: 0, atMs: 100 }, 20),
    ]).toEqual([]);
  });
});
