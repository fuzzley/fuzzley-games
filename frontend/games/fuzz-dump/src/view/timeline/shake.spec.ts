import { itemAt } from "@fz/core/records";
import { beatsOf, groupFallMsOf } from "../../rules/beats/beats";
import type { ShakeRecord } from "../../rules/game/records";
import { shake } from "../../rules/game/shake";
import { PINNED_TIMING } from "../../rules/timing";
import { gameOfScene } from "../../testing/scenes";
import { feelFor, PINNED_FEEL, type Feel } from "./feel";
import { sampleAt } from "./sample";
import { type Pressed, pressedOn, timelineFor } from "./testing/moments";
import type { Timeline } from "./timeline";

/** Returns what the shake on the-shake did, and the tray it left. */
function theShake(): Pressed<ShakeRecord> {
  return pressedOn("the-shake", shake);
}

/** Returns the timeline of the shake on the-shake, in a feel, the design's unless given. */
function shakeTimeline(feel: Feel = PINNED_FEEL): Timeline {
  const { record, tray } = theShake();
  return timelineFor(record, feel, tray);
}

/** Returns when each fuzzball that tumbled on the-shake lets go, from its turn's first key, by the order of its fall. */
function letGosOf(timeline: Timeline, record: ShakeRecord): readonly number[] {
  return record.falls.map(
    ({ cells }) =>
      timeline.tracks.get(itemAt(cells, 0).cell.id)?.keys.turn?.[0]?.atMs ?? 0,
  );
}

// On the-shake, 26 fuzzballs tumble, each alone, 1 or 2 rows; the last
// may land by 639 ms; then rows 13, 14 and 15 fill, a wave from 759 ms.
describe("a shake", () => {
  it("stands every fuzzball of the pile on end, wide-eyed, until the 260 ms rattle is over", () => {
    const timeline = shakeTimeline();
    const pile = gameOfScene("the-shake").tray.filter((cell) => cell !== null);

    const rattling = [...sampleAt(timeline, 100).tracks.values()];
    const after = [...sampleAt(timeline, 260).tracks.values()];

    expect({
      rattling: rattling.length,
      standing: new Set(
        rattling.map(({ look, face }) => `${look.lift} ${face}`),
      ),
      after: new Set(after.map(({ look, face }) => `${look.lift} ${face}`)),
    }).toEqual({
      rattling: pile.length,
      standing: new Set(["1 eep"]),
      after: new Set(["0 rest"]),
    });
  });

  it("shakes the board 7 CSS pixels wide through the rattle, then halving every 80 ms, and 2.5 more as its 3 rows clear", () => {
    const timeline = shakeTimeline();

    expect(timeline.effects.filter(({ what }) => what === "shake")).toEqual([
      {
        what: "shake",
        atMs: 0,
        ms: 260 + 80 * Math.log2(7 / 0.05),
        holdMs: 260,
        px: 3.5,
      },
      {
        what: "shake",
        atMs: 839,
        ms: 80 * Math.log2(2.5 / 0.05),
        holdMs: 0,
        px: 1.25,
      },
    ]);
  });

  it("lets each tumbling fuzzball go at a moment of its own within 220 ms of the rattle's end", () => {
    const { record, tray } = theShake();
    const timeline = timelineFor(record, PINNED_FEEL, tray);

    const letGos = letGosOf(timeline, record);

    expect({
      within: letGos.every((ms) => ms >= 260 && ms < 260 + 220),
      own: new Set(letGos).size,
    }).toEqual({ within: true, own: record.falls.length });
  });

  it("turns a tumbling fuzzball a quarter a row as it lets go and back as it falls, landing it straight below by its rows", () => {
    const { record, tray } = theShake();
    const timeline = timelineFor(record, PINNED_FEEL, tray);
    const { cells, by } = itemAt(record.falls, 0);
    const { at, cell } = itemAt(cells, 0);
    const letGo = itemAt(letGosOf(timeline, record), 0);

    const going = sampleAt(timeline, letGo).tracks.get(cell.id)?.look;
    const landed = sampleAt(
      timeline,
      letGo + groupFallMsOf(by, PINNED_TIMING),
    ).tracks.get(cell.id)?.look;

    expect({
      turn: Math.abs(going?.turn ?? 0),
      landed: [landed?.x, landed?.y, landed?.turn],
    }).toEqual({
      turn: (Math.PI / 2) * by,
      landed: [at.x + 0.5, at.y + by + 0.5, 0],
    });
  });

  it("rattles the pile and lets each tumbling fuzzball go by the timing the timeline is built by", () => {
    const timing = { ...PINNED_TIMING, rattleMs: 2000, letGoWithinMs: 3000 };
    const { record, tray } = theShake();

    const timeline = timelineFor(record, PINNED_FEEL, tray, timing);

    const rattling = [...sampleAt(timeline, 1999).tracks.values()];
    expect({
      lifts: new Set(rattling.map(({ look }) => look.lift)),
      within: letGosOf(timeline, record).every(
        (ms) => ms >= 2000 && ms < 2000 + 3000,
      ),
    }).toEqual({ lifts: new Set([1]), within: true });
  });

  it("drops a tumbling fuzzball its rows by the timing the timeline is built by", () => {
    const timing = {
      ...PINNED_TIMING,
      groupFallMsByRows: PINNED_TIMING.groupFallMsByRows.map((ms) => ms * 7),
    };
    const { record, tray } = theShake();
    const { cells, by } = itemAt(record.falls, 0);

    const timeline = timelineFor(record, PINNED_FEEL, tray, timing);

    // A tumbler's first y key is its fall.
    const fall = timeline.tracks.get(itemAt(cells, 0).cell.id)?.keys.y?.[0];
    expect(fall?.ms).toBe(groupFallMsOf(by, timing));
  });

  it("lands every tumbling fuzzball by the latest its beats allow", () => {
    const { record, tray } = theShake();
    const timeline = timelineFor(record, PINNED_FEEL, tray);

    // A tumbler's first y key is its fall, which ends as it lands.
    const landings = record.falls.map(({ cells }) => {
      const fall = timeline.tracks.get(itemAt(cells, 0).cell.id)?.keys.y?.[0];
      return (fall?.atMs ?? 0) + (fall?.ms ?? 0);
    });

    expect(Math.max(...landings)).toBeLessThanOrEqual(
      beatsOf(record, PINNED_TIMING).tumble?.landMs ?? 0,
    );
  });

  it("cues the first 6 tumbles as they land, then every 3rd more quietly, on one of 3 rungs", () => {
    const timeline = shakeTimeline();

    const tumbles = timeline.cues.filter(({ sound }) => sound === "tumble");

    // Of the 26 falls, the first 6, then the 7th, 10th and so on to the 25th.
    expect({
      gains: tumbles.map(({ gain }) => gain).sort(),
      rungsWithin: tumbles.every(
        ({ rung = 0 }) => Number.isInteger(rung) && rung >= 1 && rung <= 3,
      ),
    }).toEqual({
      gains: [
        ...Array.from({ length: 7 }, () => 0.6),
        ...Array.from({ length: 6 }, () => 0.8),
      ],
      rungsWithin: true,
    });
  });

  it("clears the rows that fill as one wave, by its beats, scoring the shake's points", () => {
    const timeline = shakeTimeline();

    expect({
      bolts: timeline.effects
        .filter((effect) => effect.what === "bolt")
        .map((effect) => [effect.atMs, effect.row]),
      score: timeline.effects
        .filter((effect) => effect.what === "score")
        .map((effect) => [effect.atMs, effect.points]),
      endMs: timeline.endMs,
    }).toEqual({
      bolts: [
        [759, 13],
        [759, 14],
        [759, 15],
      ],
      score: [[839, 600]],
      endMs: 1378,
    });
  });

  it("tumbles the same way each time it is played", () => {
    expect(letGosOf(shakeTimeline(), theShake().record)).toEqual(
      letGosOf(shakeTimeline(), theShake().record),
    );
  });

  describe("with Less motion", () => {
    const lessMotion = feelFor(PINNED_FEEL, false);

    it("doesn't shake the board or turn what tumbles", () => {
      const timeline = shakeTimeline(lessMotion);

      expect({
        shakes: timeline.effects.filter(({ what }) => what === "shake"),
        turns: new Set(
          [...timeline.tracks.values()].flatMap(({ keys }) =>
            (keys.turn ?? []).map(({ to }) => to),
          ),
        ),
      }).toEqual({ shakes: [], turns: new Set([0]) });
    });
  });
});
