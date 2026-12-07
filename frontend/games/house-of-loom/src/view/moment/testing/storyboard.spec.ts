import { FEEL } from "../feel";
import {
  type Story,
  TILE,
  flyer,
  hat,
  lastTap,
  showing,
  tap,
} from "./storyboard";

/** Returns a minimal storyboard with the given tap times for harness checks. */
function storyAt(times: readonly number[]): Story {
  return {
    id: "sample-story",
    taps: times.map((atMs, index) =>
      tap(
        atMs,
        `tap-${String(index)}`,
        hat(undefined, "beanie"),
        {},
        { hat: "beanie" },
        { tile: TILE },
      ),
    ),
    shots: [],
  };
}

describe("lastTap", () => {
  it("returns the latest tap at or before the requested time", () => {
    const story = storyAt([100, 300, 500]);

    expect(lastTap(story, 350).script).toBe("tap-1");
    expect(lastTap(story, 500).script).toBe("tap-2");
  });

  it("throws when taps are not strictly ascending", () => {
    expect(() => lastTap(storyAt([200, 200]), 250)).toThrow(
      new RangeError('sample-story has non-ascending tap "tap-1" at 200.'),
    );
    expect(() => lastTap(storyAt([300, 100]), 350)).toThrow(
      new RangeError('sample-story has non-ascending tap "tap-1" at 100.'),
    );
  });

  it("throws when no tap precedes the requested time", () => {
    expect(() => lastTap(storyAt([200]), 150)).toThrow(
      new RangeError("sample-story has no tap by 150."),
    );
  });
});

describe("showing", () => {
  it("samples the frame and effects at the elapsed time since the active tap", () => {
    const story = storyAt([100, 1000]);
    const midFlightMs = FEEL.pressMs + FEEL.flyMs / 2;
    const landedMs = FEEL.pressMs + FEEL.flyMs + 10;

    const [flyingFrame, , flyingPlayed] = showing(story, 1000 + midFlightMs);
    const [landedFrame, landedEffects, landedPlayed] = showing(
      story,
      1000 + landedMs,
    );

    expect({
      ms: flyingPlayed.ms,
      flying: flyer(flyingFrame)?.id,
      hat: flyingFrame.look.hat,
    }).toEqual({ ms: midFlightMs, flying: "beanie", hat: undefined });
    expect({
      ms: landedPlayed.ms,
      hat: landedFrame.look.hat?.id,
      tufts: landedEffects.tuftsDrawn > 0,
    }).toEqual({ ms: landedMs, hat: "beanie", tufts: true });
  });
});
