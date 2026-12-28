import { fieldWhere } from "../../testing/replay";
import { type Field, layOut } from "../field/field";
import { PINNED_TUNING } from "../tuning";
import { readReportedGame, reportedGameOf } from "./reported_game";
import type { Stage } from "./run";
import { savedFieldOf } from "./saved_field";
import type { KeptGame } from "./saved_game";
import { busyField, throughJson, withParts } from "./testing/kept_fields";

/** A game under way as a bug report carries it. */
const REPORTED = reported("playing", busyField());

/** Returns a game as a bug report carries it, written out as JSON and read back. */
function reported(stage: Stage, field: Field, tuned = false): unknown {
  return throughJson(reportedGameOf({ stage, tuned, reported: false }, field));
}

/** Returns a game read back by the design's numbers. */
function read(value: unknown): KeptGame {
  return readReportedGame(value, PINNED_TUNING);
}

describe("readReportedGame", () => {
  it.each<[stage: Stage, field: () => Field]>([
    ["ready", () => layOut(7, "slow", PINNED_TUNING)],
    ["playing", busyField],
    ["over", () => fieldWhere(({ over }) => over)],
  ])("reads back the field of a game that is %s", (stage, field) => {
    const stood = field();

    const { field: back } = read(reported(stage, stood));

    expect(savedFieldOf(back)).toEqual(savedFieldOf(stood));
  });

  it.each([true, false])(
    "marks a game as brought by a report, and as tuned where it was: %s",
    (tuned) => {
      const { marks } = read(reported("playing", busyField(), tuned));

      expect(marks).toEqual({ tuned, reported: true });
    },
  );

  it("works its numbers out from those handed in", () => {
    const normal = { ...PINNED_TUNING, slideSpeed: 5 };

    expect(readReportedGame(REPORTED, normal).field.tuning).toEqual(normal);
  });

  it.each<[part: string, value: unknown]>([
    ["game", null],
    ["game.score", withParts(REPORTED, { score: 10 })],
    ["game.tuned", withParts(REPORTED, { tuned: "no" })],
    ["game.field", withParts(REPORTED, { field: [] })],
    ["game.field.you.x", withParts(REPORTED, { "field.you.x": 9 })],
    ["game.field.draws", withParts(REPORTED, { "field.draws": 0 })],
  ])("names %s where it can't be trusted", (part, value) => {
    expect(() => read(value)).toThrow(
      `The game state's ${part} doesn't fit this build.`,
    );
  });
});
