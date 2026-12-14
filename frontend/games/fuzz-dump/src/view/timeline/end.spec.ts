import { squareOf } from "@fz/core/grid";
import { nodOffMs } from "../../rules/beats/beats";
import type { RestRecord } from "../../rules/game/records";
import { drop } from "../../rules/game/rest";
import { PINNED_TIMING } from "../../rules/timing";
import { COLUMNS, ROWS, cellAt } from "../../rules/tray/tray";
import { nodsOffAfterMs } from "./end";
import { PINNED_FEEL } from "./feel";
import { sampleAt } from "./sample";
import {
  type Pressed,
  droppedOn,
  fuzzballAt,
  pressedOn,
  timelineFor,
} from "./testing/moments";
import type { Timeline } from "./timeline";

/** Returns what the drop on game-over did, which ends the game, and the tray it left. */
function theEnd(): Pressed<RestRecord> {
  return pressedOn("game-over", drop);
}

/** Returns the timeline of the drop on game-over. */
function endTimeline(): Timeline {
  const { record, tray } = theEnd();
  return timelineFor(record, PINNED_FEEL, tray);
}

/** Returns the id of the fuzzball the tray game-over's drop left has on a square. */
function idAt(x: number, y: number): number {
  return cellAt(theEnd().tray, { x, y })?.id ?? 0;
}

// On game-over the square lands above the rim, clearing nothing, so the
// pile is at rest 90 ms after the drop, and nods off from then.
describe("the end of a game", () => {
  it("closes the pile's eyes from where the clumps come in, 45 ms a square: a blink, then asleep", () => {
    const timeline = endTimeline();
    // On the rim's first row, half a square from the middle; and in the
    // bottom left corner, 3.5 across and 13 down from it.
    const near = idAt(3, 2);
    const far = idAt(0, 15);
    const farMs = 90 + Math.hypot(3.5, 13) * 45;
    const faceOf = (id: number, ms: number): string | undefined =>
      fuzzballAt(timeline, id, ms)?.face;

    const faces = [
      faceOf(near, 112),
      faceOf(near, 113),
      faceOf(near, 233),
      faceOf(far, farMs - 1),
      faceOf(far, farMs),
      faceOf(far, farMs + 120),
    ];

    expect(faces).toEqual([
      "rest",
      "blink",
      "sleepy",
      "rest",
      "blink",
      "sleepy",
    ]);
  });

  it("starts every square of the board nodding off within the time R1's beats give the end, less its tail", () => {
    const squares = Array.from({ length: COLUMNS * ROWS }, (_, index) =>
      squareOf(index, COLUMNS),
    );

    const latest = Math.max(
      ...squares.map((square) => nodsOffAfterMs(square, PINNED_TIMING)),
    );

    expect(latest).toBeLessThan(
      nodOffMs(PINNED_TIMING) - PINNED_TIMING.nodOffTailMs,
    );
  });

  it("holds every fuzzball of the pile asleep for good, and none besides", () => {
    const { tray } = theEnd();
    const timeline = endTimeline();

    const asleep = [...sampleAt(timeline, 1_000_000).tracks.values()];

    expect({
      count: asleep.length,
      faces: new Set(asleep.map(({ face }) => face)),
    }).toEqual({
      count: tray.filter((cell) => cell !== null).length,
      faces: new Set(["sleepy"]),
    });
  });

  it("changes only the faces of the fuzzballs that were still", () => {
    const { record } = theEnd();
    const timeline = endTimeline();
    const placed = new Set(record.placed.map(({ cell }) => cell.id));

    const still = [...timeline.tracks.values()].filter(
      ({ id }) => !placed.has(id),
    );

    expect(new Set(still.map(({ keys }) => Object.keys(keys).length))).toEqual(
      new Set([0]),
    );
  });

  it("is over 1,156 ms after the pile is at rest", () => {
    expect(endTimeline().endMs).toBe(90 + 1156);
  });

  it("nods the pile off by the timing the timeline is built by, from when the pile is at rest by it", () => {
    const timing = {
      ...PINNED_TIMING,
      entryMs: 300,
      nodOffSquareMs: 200,
      nodOffTailMs: 7,
    };
    const { record, tray } = theEnd();
    const far = idAt(0, 15);
    const farMs = 300 + Math.hypot(3.5, 13) * 200;

    const timeline = timelineFor(record, PINNED_FEEL, tray, timing);

    expect({
      before: fuzzballAt(timeline, far, farMs - 1)?.face,
      at: fuzzballAt(timeline, far, farMs)?.face,
      endMs: timeline.endMs,
    }).toEqual({ before: "rest", at: "blink", endMs: 300 + nodOffMs(timing) });
  });

  it("leaves a fuzzball its rows took gone, not asleep", () => {
    const timeline = timelineFor({ ...droppedOn("a-row"), over: true });

    // The green fuzzball 4 hops off from 190 ms and is gone at 340 ms.
    expect(timeline.tracks.get(4)?.faces.map(({ face }) => face)).toEqual([
      "eep",
      "happy",
    ]);
  });
});
