import type { RestRecord } from "../../rules/game/records";
import type { Placed } from "../../rules/tray/tray";
import { feelFor, PINNED_FEEL } from "./feel";
import { fuzzballAt, timelineFor } from "./testing/moments";

/** A clump's three fuzzballs, numbered 16 to 18, where they come to rest. */
const PLACED: readonly Placed[] = [
  { at: { x: 3, y: 13 }, cell: { kind: "red", id: 16 } },
  { at: { x: 2, y: 13 }, cell: { kind: "red", id: 17 } },
  { at: { x: 2, y: 14 }, cell: { kind: "red", id: 18 } },
];

/** Returns the record of the clump's rest, dropped so many rows, clearing nothing. */
function restDropped(dropped: number): RestRecord {
  return {
    placed: PLACED,
    dropped,
    waves: [],
    levelBefore: 1,
    levelAfter: 1,
    over: false,
  };
}

/** How long a landing takes to squash most: 27% of its 220 ms. */
const SQUASHED_MS = 0.27 * 220;

describe("a rest's timeline", () => {
  it("squashes a dropped clump's fuzzballs 20% as they land, widening and sinking each, then springs them back past their size", () => {
    const timeline = timelineFor(restDropped(5));

    const squashed = fuzzballAt(timeline, 16, SQUASHED_MS)?.look;
    const sprung = fuzzballAt(timeline, 16, 140)?.look;
    const back = fuzzballAt(timeline, 16, 219)?.look;

    expect(squashed).toMatchObject({
      scaleY: 0.8,
      scaleX: 1.12,
      y: 13.5 + 0.2 * 0.4,
    });
    expect(
      [sprung?.scaleY, sprung?.scaleX].map((number) => number?.toFixed(2)),
    ).toEqual(["1.07", "0.96"]);
    expect(
      [back?.scaleY, back?.scaleX, back?.y].map((number) => number?.toFixed(2)),
    ).toEqual(["1.00", "1.00", "13.50"]);
  });

  it("squashes a clump that fell by itself less, 12%", () => {
    const timeline = timelineFor(restDropped(0));

    expect(fuzzballAt(timeline, 16, SQUASHED_MS)?.look.scaleY).toBe(0.88);
  });

  it("blinks each fuzzball 40 ms after it lands, for 120 ms", () => {
    const timeline = timelineFor(restDropped(0));

    const faces = [39, 40, 159, 160].map(
      (ms) => fuzzballAt(timeline, 17, ms)?.face,
    );

    expect(faces).toEqual(["rest", "blink", "blink", "rest"]);
  });

  it("is over as the clump lands, and done with each fuzzball once its squash is", () => {
    const timeline = timelineFor(restDropped(5));

    expect({
      endMs: timeline.endMs,
      done: [...timeline.tracks.values()].map(({ id, doneMs }) => [id, doneMs]),
    }).toEqual({
      endMs: 0,
      done: [
        [16, 220],
        [17, 220],
        [18, 220],
      ],
    });
  });

  it("throws a tuft from below the middle of each fuzzball of a clump dropped 3 rows", () => {
    const timeline = timelineFor(restDropped(3));

    expect(timeline.effects).toEqual(
      PLACED.map(({ at, cell }) => ({
        what: "tufts",
        atMs: 0,
        at: { x: at.x + 0.5, y: at.y + 0.9 },
        kind: cell.kind,
        id: cell.id,
        count: 1,
      })),
    );
  });

  it("throws no tuft from a clump dropped 2 rows", () => {
    expect(timelineFor(restDropped(2)).effects).toEqual([]);
  });

  it("still throws a tuft from each with Less motion", () => {
    const timeline = timelineFor(restDropped(3), feelFor(PINNED_FEEL, false));

    expect(
      timeline.effects.map((effect) => effect.what === "tufts" && effect.count),
    ).toEqual([1, 1, 1]);
  });

  // One of the six things kept out: no fuzzball that changes its look as it
  // comes to rest. Once its squash is over, the moment is done with it, and
  // it is drawn as the tray has it.
  it("keeps each landed fuzzball's opacity, fur and turn as it squashes", () => {
    const timeline = timelineFor(restDropped(5));
    const times = Array.from({ length: 44 }, (_, step) => step * 5);

    const looks = times.flatMap((ms) =>
      PLACED.map(({ cell }) => fuzzballAt(timeline, cell.id, ms)?.look),
    );

    expect(
      new Set(
        looks.map((look) => [look?.alpha, look?.lift, look?.turn].join()),
      ),
    ).toEqual(new Set(["1,0,0"]));
  });
});
