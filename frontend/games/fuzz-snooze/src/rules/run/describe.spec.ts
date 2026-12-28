import type { FieldEvent, FieldEventKind } from "../field/events";
import { FIELD_EVENT_KINDS } from "../field/events";
import { type FieldView, layOut } from "../field/field";
import { PINNED_TUNING } from "../tuning";
import {
  JOLT_READY,
  clearedLine,
  describeEvents,
  describePause,
  waveLine,
} from "./describe";

/** Returns an event of a kind, counting what is given. */
function eventOf(kind: FieldEventKind, count = 0): FieldEvent {
  return {
    serial: 1,
    kind,
    x: 0,
    y: 0,
    sleeper: null,
    count,
    by: null,
    fromX: 0,
    fromY: 0,
  };
}

/** Returns a field well under way, on wave 12, 16,200 scored. */
function fieldUnderWay(): FieldView {
  return {
    ...layOut(1, "normal", PINNED_TUNING),
    wave: 12,
    score: 16_200,
  };
}

/** The kinds of event a screen reader says something of. */
const TOLD: ReadonlySet<FieldEventKind> = new Set([
  "wave",
  "ready",
  "drowsy",
  "low",
  "cleared",
  "over",
]);

describe("the line", () => {
  it("names a wave and its flock", () => {
    expect(waveLine(4, "Rolling over")).toBe("Wave 4: Rolling over");
  });

  it("says a wave is cleared", () => {
    expect(clearedLine(4)).toBe("Wave 4 cleared!");
  });

  it("says Jolt is ready", () => {
    expect(JOLT_READY).toBe("Jolt ready");
  });
});

describe("describeEvents", () => {
  it("names a wave's flock as it comes, and counts its sleepyheads", () => {
    const field = layOut(1, "normal", PINNED_TUNING);

    expect(describeEvents([eventOf("wave", 1)], field)).toBe(
      "Wave 1, Two pillows. 14 sleepyheads.",
    );
  });

  it.each([
    ["ready", 0, "Jolt ready."],
    ["drowsy", 0, "Drowsy. Static lost."],
    ["low", 0, "The flock is low."],
    ["cleared", 12, "Wave 12 cleared. Score 16,200."],
    [
      "over",
      16_200,
      "Game over. A sleepyhead landed on wave 12. Score 16,200.",
    ],
  ] as const)("says of %s, counting %i: %s", (kind, count, words) => {
    expect(describeEvents([eventOf(kind, count)], fieldUnderWay())).toBe(words);
  });

  it.each(FIELD_EVENT_KINDS.filter((kind) => !TOLD.has(kind)))(
    "says nothing of %s, which comes too often or is seen to matter less",
    (kind) => {
      expect(describeEvents([eventOf(kind, 1)], fieldUnderWay())).toBeNull();
    },
  );

  it("says all of several at once, in order, passing over those it says nothing of", () => {
    const together = [
      eventOf("cleared", 12),
      eventOf("wake"),
      eventOf("ready"),
    ];

    expect(describeEvents(together, fieldUnderWay())).toBe(
      "Wave 12 cleared. Score 16,200. Jolt ready.",
    );
  });

  it("says nothing where nothing happened", () => {
    expect(describeEvents([], fieldUnderWay())).toBeNull();
  });
});

describe("describePause", () => {
  it("says where the game stands, and the key that resumes it", () => {
    expect(describePause(fieldUnderWay())).toBe(
      "Paused on wave 12. Score 16,200. Press Enter to resume.",
    );
  });
});
