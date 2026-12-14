import { itemAt } from "@fz/core/records";
import type { RestRecord } from "../../rules/game/records";
import { droppedOn, fuzzballAt, timelineFor } from "./testing/moments";

// On a-row, row 14 clears and two groups fall 1 row from 480 ms, each
// taking 125 ms: the amber fuzzball 1 alone, and the dropped clump's two
// left on row 13.
const A_ROW_AMBER = 1;

/**
 * Returns a rest whose one wave clears row 15 and lets fuzzball 1 fall a
 * row onto fuzzball 3, which then falls 2 rows with it, as a group it
 * lands on is cut loose in turn.
 */
function twiceFallen(): RestRecord {
  return {
    placed: [],
    dropped: 0,
    waves: [
      {
        rows: [15],
        cleared: [],
        falls: [
          {
            cells: [{ at: { x: 1, y: 9 }, cell: { kind: "red", id: 1 } }],
            by: 1,
          },
          {
            cells: [
              { at: { x: 1, y: 10 }, cell: { kind: "red", id: 1 } },
              { at: { x: 1, y: 11 }, cell: { kind: "blue", id: 3 } },
            ],
            by: 2,
          },
        ],
        score: 100,
        static: 1,
      },
    ],
    levelBefore: 1,
    levelAfter: 1,
    over: false,
  };
}

describe("what a wave cut loose falling", () => {
  it("drops each group straight down, slow then faster, stretching it most halfway", () => {
    const timeline = timelineFor(droppedOn("a-row"));

    const before = fuzzballAt(timeline, A_ROW_AMBER, 480)?.look;
    const halfway = fuzzballAt(timeline, A_ROW_AMBER, 480 + 62.5)?.look;
    const landed = fuzzballAt(timeline, A_ROW_AMBER, 605)?.look;

    expect({
      before: [before?.x, before?.y, before?.scaleY],
      halfway: [halfway?.x, halfway?.y, halfway?.scaleY],
      landed: [landed?.x, landed?.y],
    }).toEqual({
      before: [0.5, 13.5, 1],
      halfway: [0.5, 13.5 + 0.25, 1.06],
      landed: [0.5, 14.5],
    });
  });

  it("lands each fuzzball softer than a drop, squashing 16%, and blinks it", () => {
    const timeline = timelineFor(droppedOn("a-row"));

    const squashed = fuzzballAt(timeline, A_ROW_AMBER, 605 + 0.27 * 220);
    const blinking = fuzzballAt(timeline, A_ROW_AMBER, 605 + 40);

    expect([squashed?.look.scaleY, blinking?.face]).toEqual([
      1 - 0.2 * 0.8,
      "blink",
    ]);
  });

  it("cues a thump for each group as it lands", () => {
    const timeline = timelineFor(droppedOn("a-row"));

    expect(timeline.cues.filter(({ sound }) => sound === "land")).toEqual([
      { atMs: 605, sound: "land", gain: 0.9 },
      { atMs: 605, sound: "land", gain: 0.9 },
    ]);
  });

  it("drops a group as far as the rules let it fall, the pink square on cut-loose 2 rows in 159 ms", () => {
    const record = droppedOn("cut-loose");
    const timeline = timelineFor(record);
    const { cells } = itemAt(itemAt(record.waves, 0).falls, 1);

    const landed = cells.map(({ cell }) => fuzzballAt(timeline, cell.id, 639));

    expect(landed.map((fuzzball) => fuzzball?.look.y)).toEqual(
      cells.map(({ at }) => at.y + 2 + 0.5),
    );
  });

  it("is over once the last of what fell has landed", () => {
    expect(timelineFor(droppedOn("a-row")).endMs).toBe(605);
  });

  it("carries a fuzzball that fell into a chain's next row on from where it landed", () => {
    const timeline = timelineFor(droppedOn("a-chain"));

    // The pink fuzzball 3 falls 2 rows to the fourth square of row 14,
    // landing at 639 ms, and the second wave's static reaches it 60 ms
    // after that wave starts at 729 ms, while its landing still springs:
    // a track begun afresh there would stand at its size.
    const reached = fuzzballAt(timeline, 3, 729 + 60)?.look;

    expect([
      reached?.y.toFixed(2),
      reached?.scaleY.toFixed(2),
      reached?.lift,
    ]).toEqual(["14.48", "1.06", 1]);
  });

  it("drops a fuzzball that falls again in the same wave on down without landing between, to its last square", () => {
    const timeline = timelineFor(twiceFallen());
    // Fuzzball 1's first fall, 1 row from 480 ms, lands at 605 ms, and
    // its second, 2 more rows with fuzzball 3, at 605 + 159 ms.
    const times = Array.from({ length: 29 }, (_, step) => 480 + step * 10);

    const ys = times.map((ms) => fuzzballAt(timeline, 1, ms)?.look.y ?? 0);
    const landed = fuzzballAt(timeline, 1, 764)?.look.y;

    expect({
      falling: ys.every((y, step) => y >= (ys[step - 1] ?? y)),
      landed,
      blinkBetween: fuzzballAt(timeline, 1, 605 + 40)?.face,
    }).toEqual({ falling: true, landed: 12.5, blinkBetween: "rest" });
  });

  it("is over once the last of a chain's falls has landed", () => {
    expect(timelineFor(droppedOn("a-chain")).endMs).toBe(1284);
  });
});
