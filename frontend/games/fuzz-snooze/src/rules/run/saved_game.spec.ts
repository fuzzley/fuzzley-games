import {
  RECORDED_GAMES,
  type RecordedGame,
  steersOf,
} from "../../testing/replay";
import { type Field, layOut, steerField, stepField } from "../field/field";
import { PINNED_TUNING } from "../tuning";
import type { RunMarks } from "./run";
import { type SavedField, savedFieldOf } from "./saved_field";
import { type KeptGame, readSavedGame, savedGameOf } from "./saved_game";
import {
  busyField,
  fieldWhere,
  throughJson,
  withParts,
} from "./testing/kept_fields";

/** What marks a run the records may keep. */
const UNMARKED: RunMarks = { tuned: false, reported: false };

/** A game under way as storage keeps it. */
const STORED = stored(busyField());

/** Returns a game under way as storage keeps it, written out as JSON and read back. */
function stored(field: Field, marks: RunMarks = UNMARKED): unknown {
  return throughJson(savedGameOf({ ...marks, stage: "playing" }, field));
}

/** Returns a game read back by the design's numbers. */
function read(value: unknown): KeptGame | null {
  return readSavedGame(value, PINNED_TUNING);
}

/** Returns the field of a game that storage kept and gave back. */
function throughStorage(field: Field): Field {
  const game = read(stored(field));
  if (game === null) throw new Error("The game kept was dropped.");
  return game.field;
}

/** Plays a recorded game, each wave from the field that `atWave` returns for its own as it comes, and returns what is kept of the field it ends on. */
function endOf(
  { seed, speed, marks }: RecordedGame,
  atWave: (field: Field) => Field,
): SavedField {
  let field = layOut(seed, speed, PINNED_TUNING);
  for (const { presses } of marks) {
    field = atWave(field);
    for (const steer of steersOf(presses)) {
      steerField(field, steer);
      stepField(field);
    }
  }
  return savedFieldOf(field);
}

describe("savedGameOf", () => {
  it.each(["playing", "paused"] as const)(
    "keeps a game that is %s, with its marks",
    (stage) => {
      const field = busyField();
      const marks = { tuned: true, reported: false };

      expect(savedGameOf({ ...marks, stage }, field)).toEqual({
        ...marks,
        field: savedFieldOf(field),
      });
    },
  );

  it.each(["ready", "over"] as const)(
    "keeps nothing of a game that is %s",
    (stage) => {
      expect(savedGameOf({ ...UNMARKED, stage }, busyField())).toBeNull();
    },
  );
});

describe("readSavedGame", () => {
  it.each<RunMarks>([
    UNMARKED,
    { tuned: true, reported: false },
    { tuned: false, reported: true },
  ])("reads back a game marked %o", (marks) => {
    expect(read(stored(busyField(), marks))?.marks).toEqual(marks);
  });

  it("reads back its field, beside the version it was stored under", () => {
    const game = read(withParts(STORED, { version: 1 }));

    expect(game && savedFieldOf(game.field)).toEqual(savedFieldOf(busyField()));
  });

  it("works its numbers out from those handed in", () => {
    const normal = { ...PINNED_TUNING, slideSpeed: 5 };

    expect(readSavedGame(STORED, normal)?.field.tuning).toEqual(normal);
  });

  it.each<[of: string, value: unknown]>([
    ["what is no game", null],
    ["a list", [STORED]],
    ["a game not said to be tuned or not", withParts(STORED, { tuned: 0 })],
    [
      "a game not said to be reported or not",
      withParts(STORED, { reported: undefined }),
    ],
    ["a game with no field", withParts(STORED, { field: null })],
    [
      "a game with a part it can't trust",
      withParts(STORED, { "field.you.x": 9 }),
    ],
    ["a game that is over", stored(fieldWhere(({ over }) => over))],
  ])("drops %s", (_, value) => {
    expect(read(value)).toBeNull();
  });

  it.each(RECORDED_GAMES)(
    "gives back $player's recorded game at $speed as each wave comes, and it ends as it did unbroken",
    (game) => {
      const unbroken = endOf(game, (field) => field);

      expect(endOf(game, throughStorage)).toEqual(unbroken);
    },
  );
});
