import { itemAt } from "@fz/core/records";
import { PINNED_TIMING } from "../../rules/timing";
import { emptyTray } from "../../rules/tray/tray";
import { feelFor, PINNED_FEEL } from "./feel";
import { droppedOn, fuzzballAt, timelineFor } from "./testing/moments";
import type { Timeline, TimelineEffect } from "./timeline";

/** Returns a timeline's effects of one kind. */
function effectsOf<W extends TimelineEffect["what"]>(
  timeline: Timeline,
  what: W,
): readonly Extract<TimelineEffect, { what: W }>[] {
  return timeline.effects.filter(
    (effect): effect is Extract<TimelineEffect, { what: W }> =>
      effect.what === what,
  );
}

// On a-row the drop fills row 14, whose wave starts 50 ms in and whose
// first fuzzball hops off at 130 ms; the green fuzzball 4 sits on its
// fourth square, 60 ms of static from the left wall.
const A_ROW_GREEN = 4;

describe("a wave's rows clearing", () => {
  it("runs the static and hops each fuzzball off by the timing the timeline is built by", () => {
    const timing = { ...PINNED_TIMING, sparkSquareMs: 100, hopMs: 700 };

    const timeline = timelineFor(
      droppedOn("a-row"),
      PINNED_FEEL,
      emptyTray(),
      timing,
    );

    // The static crosses the row's 8 squares in 800 ms. The first fuzzball
    // hops off at 130 ms; the green one, 3 squares in, 300 ms later, and is
    // gone 700 ms after that.
    expect({
      bolt: effectsOf(timeline, "bolt")[0]?.ms,
      gone: timeline.tracks.get(A_ROW_GREEN)?.untilMs,
    }).toEqual({ bolt: 800, gone: 1130 });
  });

  it("runs a bolt of static along each row from beyond the left wall to beyond the right as the wave starts, over 160 ms", () => {
    const timeline = timelineFor(droppedOn("a-row"));

    expect(effectsOf(timeline, "bolt")).toEqual([
      {
        what: "bolt",
        atMs: 50,
        ms: 160,
        wave: 0,
        row: 14,
        from: { x: -0.4, y: 14.5 },
        to: { x: 8.4, y: 14.5 },
      },
    ]);
  });

  it("stands each fuzzball on end, wide-eyed, as the static reaches it, then has it hop off happy 80 ms later", () => {
    const timeline = timelineFor(droppedOn("a-row"));

    const looks = [109, 110, 189, 190].map((ms) => {
      const fuzzball = fuzzballAt(timeline, A_ROW_GREEN, ms);
      return [fuzzball?.look.lift, fuzzball?.face];
    });

    expect(looks).toEqual([
      [0, "rest"],
      [1, "eep"],
      [1, "eep"],
      [1, "happy"],
    ]);
  });

  it("hops a fuzzball of the clump off happy, though its landing's blink would have it back at rest by then", () => {
    const record = droppedOn("a-chain");
    const timeline = timelineFor(record);
    const { id } = itemAt(record.placed, 2).cell;

    // The clump's lowest fuzzball, on the first square of row 13, is reached at
    // 50 ms and hops off at 130 ms, while its landing's blink, from 40 ms
    // to 160 ms, would have it back at rest from 160 ms.
    const faces = [60, 140, 200].map(
      (ms) => fuzzballAt(timeline, id, ms)?.face,
    );

    expect(faces).toEqual(["eep", "happy", "happy"]);
  });

  it("swells, lifts and fades a fuzzball as it hops, holding it opaque for 30% of its 150 ms, and has it gone at the end", () => {
    const timeline = timelineFor(droppedOn("a-row"));

    const halfway = fuzzballAt(timeline, A_ROW_GREEN, 190 + 75)?.look;
    const gone = fuzzballAt(timeline, A_ROW_GREEN, 190 + 150);

    // Halfway, the cubic ease out has gone 7/8 of the way.
    expect({
      scale: [halfway?.scaleX, halfway?.scaleY],
      y: halfway?.y,
      alpha: halfway?.alpha.toFixed(3),
      gone,
    }).toEqual({
      scale: [1 + 0.28 * 0.875, 1 + 0.28 * 0.875],
      y: 14.5 - 0.5 * 0.875,
      alpha: (1 - 30 / 105).toFixed(3),
      gone: undefined,
    });
  });

  it("throws 4 tufts from each fuzzball's square as it hops off", () => {
    const timeline = timelineFor(droppedOn("a-row"));

    const tufts = effectsOf(timeline, "tufts").filter(({ atMs }) => atMs > 0);

    expect(tufts.map(({ atMs, at, count }) => [atMs, at, count])).toEqual(
      Array.from({ length: 8 }, (_, x) => [
        130 + 20 * x,
        { x: x + 0.5, y: 14.5 },
        4,
      ]),
    );
  });

  it("cues the crackle as the static starts, the row as the first hops, and a hop a step higher for each square of the top row, louder to the right", () => {
    const timeline = timelineFor(droppedOn("a-row"));

    expect(timeline.cues.filter(({ sound }) => sound !== "land")).toEqual([
      { atMs: 50, sound: "crackle" },
      { atMs: 130, sound: "row-1", rung: 1 },
      ...Array.from({ length: 8 }, (_, x) => ({
        atMs: 130 + 20 * x,
        sound: "hop",
        rung: x + 1,
        gain: 0.7 + 0.04 * x,
      })),
    ]);
  });

  it("hops only the top row's fuzzballs to a note, and cues the 4 rows' strum, for 4 rows at once", () => {
    const timeline = timelineFor(droppedOn("four-rows"));

    expect(
      timeline.cues
        .map(({ sound }) => sound)
        .filter((sound) => sound !== "hop" && sound !== "land"),
    ).toEqual(["crackle", "row-4"]);
    expect(timeline.cues.filter(({ sound }) => sound === "hop")).toHaveLength(
      8,
    );
  });

  it("shakes the board 5 CSS pixels wide for 4 rows, halving every 80 ms until under 0.05, and not at all for 1", () => {
    const four = timelineFor(droppedOn("four-rows"));
    const one = timelineFor(droppedOn("a-row"));

    expect({
      four: effectsOf(four, "shake"),
      one: effectsOf(one, "shake"),
    }).toEqual({
      four: [
        {
          what: "shake",
          atMs: 130,
          ms: 80 * Math.log2(5 / 0.05),
          holdMs: 0,
          px: 2.5,
        },
      ],
      one: [],
    });
  });

  it("shows the points a wave scored over its top row for 800 ms from its first hop", () => {
    const timeline = timelineFor(droppedOn("a-row"));

    expect(effectsOf(timeline, "score")).toEqual([
      {
        what: "score",
        atMs: 130,
        ms: 800,
        at: { x: 4, y: 14.5 - 0.2 },
        points: 100,
      },
    ]);
  });

  it("marks a chain's second wave ×2 above its points from its start, with the chain's sound, and plays its row a rung higher", () => {
    const timeline = timelineFor(droppedOn("a-chain"));

    // The second wave starts at 729 ms and clears row 14 80 ms later.
    expect({
      chain: effectsOf(timeline, "chain"),
      cues: timeline.cues.filter(({ atMs }) => atMs === 729 || atMs === 809),
    }).toEqual({
      chain: [
        {
          what: "chain",
          atMs: 729,
          ms: 80 + 800,
          at: { x: 4, y: 14.5 - 0.2 - 0.9 },
          times: 2,
        },
      ],
      cues: [
        { atMs: 729, sound: "crackle" },
        { atMs: 729, sound: "chain" },
        { atMs: 809, sound: "row-1", rung: 2 },
        { atMs: 809, sound: "hop", rung: 1, gain: 0.7 },
      ],
    });
  });

  it("is over once the last fuzzball of its rows has hopped off", () => {
    const timeline = timelineFor(droppedOn("four-rows"));

    // The last column hops 140 ms after the first, and a hop takes 150 ms.
    expect(timeline.endMs).toBeGreaterThanOrEqual(130 + 140 + 150);
  });

  describe("with Less motion", () => {
    const lessMotion = feelFor(PINNED_FEEL, false);

    it("doesn't shake the board", () => {
      const timeline = timelineFor(droppedOn("four-rows"), lessMotion);

      expect(effectsOf(timeline, "shake")).toEqual([]);
    });

    it("fades a fuzzball off where it stood, at its size", () => {
      const timeline = timelineFor(droppedOn("a-row"), lessMotion);

      const halfway = fuzzballAt(timeline, A_ROW_GREEN, 190 + 75)?.look;

      expect([halfway?.scaleX, halfway?.scaleY, halfway?.y]).toEqual([
        1, 1, 14.5,
      ]);
    });

    it("throws a quarter of the tufts, rounded up", () => {
      const timeline = timelineFor(droppedOn("a-row"), lessMotion);

      const counts = effectsOf(timeline, "tufts")
        .filter(({ atMs }) => atMs > 0)
        .map(({ count }) => count);

      expect(new Set(counts)).toEqual(new Set([1]));
    });
  });
});
