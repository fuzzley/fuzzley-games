import { moveStartOf } from "../../testing/shown_board";
import { TIMELINE_MOVES } from "../../testing/timeline_moves";
import type { MoveFixture } from "../../testing/fixtures/move_fixtures/shared";
import { timelineOf } from "./build";
import { FEEL } from "./config/feel";

/** How long a frame of the pinned storyboard clips lasts, at 30 a second. */
const FRAME_MS = 1000 / 30;

/**
 * How many framing frames a 30 fps storyboard clip holds besides the move's
 * own: 8 frames of rest before the tap, 3 frames for the swipe until the swap,
 * and 16 frames of rest once the board takes a move again.
 */
const AROUND_FRAMES = 8 + 3 + 16;

/** Returns on which frame from the swap a pinned move comes to rest, at 30 frames a second. */
function restFrameOf(fixture: MoveFixture): number {
  const timeline = timelineOf(
    fixture.record,
    moveStartOf(fixture),
    FEEL,
    { speed: "normal", motion: "full" },
    null,
  );
  return Math.ceil(timeline.restMs / FRAME_MS);
}

describe("the design's measures", () => {
  it("brings the storyboard's bunch of 3 back to rest on the frame its clip of 49 does", () => {
    expect(restFrameOf(TIMELINE_MOVES.bunchOfThree)).toBe(49 - AROUND_FRAMES);
  });

  it("plays the storyboard's five waves to rest on the frame its clip of 146 does", () => {
    expect(restFrameOf(TIMELINE_MOVES.fiveWaves)).toBe(146 - AROUND_FRAMES);
  });
});
