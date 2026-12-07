import { itemAt } from "@fz/core/records";
import type { Gust, MoveRecord } from "../../../rules/move/record";
import { BASIC_MOVES } from "../../../testing/fixtures/move_fixtures/basic";
import { ELEMENT_MOVES } from "../../../testing/fixtures/move_fixtures/elements";
import { stillGustOf } from "../../../testing/played_parts";
import { moveStartOf } from "../../../testing/shown_board";
import type { AfterPlay } from "./after_waves";
import { FEEL } from "../config/feel";
import { cue } from "../part";
import type { Motion } from "../config/less_motion";
import { gustOwedAfter, sweepOf, sweepingWave, sweepsAtTurn } from "./sweep";

/** When a sweep sets in, as a spec plays it. */
const SWEEP_MS = 1000;

/** The move played by hand whose turn of the wind lets a fuzzball fall the new way. */
const FALLING_TURN = ELEMENT_MOVES.windTurns.record;

/** That move's gust, which lets the fuzzball fall. */
const FALLING_GUST: Gust = FALLING_TURN.gust;

/** That move's gust, its turn letting nothing fall, as on a full board. */
const STILL_GUST = stillGustOf(ELEMENT_MOVES.windTurns);

/** A gust owed from before a move, which turned the wind twice and let nothing fall. */
const OWED: Gust = { ...STILL_GUST, turns: 2 };

/** That move with its turn letting nothing fall, as on a full board. */
const STILL_TURN: MoveRecord = { ...FALLING_TURN, gust: STILL_GUST };

/** A move played by hand that turns no wind and lets fuzzballs fall. */
const FALLING = BASIC_MOVES.bunch.record;

/** That move with its one wave letting nothing fall, as a bunch whose every fuzzball stays caged would. */
const STILL: MoveRecord = {
  ...FALLING,
  waves: FALLING.waves.map((wave) => ({ ...wave, falls: [] })),
};

describe("sweepOf", () => {
  it.each<Motion>(["full", "less"])(
    "sounds the gust and sends its lines across the board the way the wind now blows, as it sets in, in %s motion",
    (motion) => {
      const play: AfterPlay = {
        atMs: SWEEP_MS,
        grid: moveStartOf(BASIC_MOVES.bunch).grid,
        feel: FEEL,
        motion,
      };

      const parts = sweepOf(STILL_GUST, play);

      expect([
        parts.filter(({ what }) => what === "sound"),
        parts.flatMap((part) =>
          part.what === "effect" && part.effect.what === "gust-line"
            ? [part.effect.blows]
            : [],
        ),
      ]).toEqual([
        [cue("gust", SWEEP_MS)],
        Array.from({ length: FEEL.gustLines }, () => "right"),
      ]);
    },
  );
});

describe("sweepsAtTurn", () => {
  it.each<[string, Gust, boolean]>([
    ["sweeps the board at a turn that lets anything fall", FALLING_GUST, true],
    [
      "leaves the sweep for later at a turn that lets nothing fall",
      STILL_GUST,
      false,
    ],
  ])("%s", (_, gust, sweeps) => {
    expect(sweepsAtTurn(gust)).toBe(sweeps);
  });
});

describe("sweepingWave", () => {
  it("is the first of a move's waves that lets anything fall, past one that lets nothing", () => {
    const still = itemAt(STILL.waves, 0);
    const [falling] = FALLING.waves;

    expect(sweepingWave([still, falling], OWED)).toBe(falling);
  });

  it("is none where no gust is owed", () => {
    expect(sweepingWave(FALLING.waves, null)).toBeUndefined();
  });

  it("is none where no wave lets anything fall", () => {
    expect(sweepingWave(STILL.waves, OWED)).toBeUndefined();
  });
});

describe("gustOwedAfter", () => {
  it.each<[string, MoveRecord, Gust | null, Gust | null]>([
    [
      "a move whose turn lets nothing fall owes its gust",
      STILL_TURN,
      null,
      STILL_GUST,
    ],
    [
      "such a move owes its gust in place of one owed before",
      STILL_TURN,
      OWED,
      STILL_GUST,
    ],
    [
      "a move whose turn lets anything fall owes none",
      FALLING_TURN,
      OWED,
      null,
    ],
    [
      "a move that lets anything fall, turning no wind, plays the one owed",
      FALLING,
      OWED,
      null,
    ],
    ["a move that lets nothing fall keeps the one owed", STILL, OWED, OWED],
    [
      "a swap refused keeps the one owed",
      BASIC_MOVES.refused.record,
      OWED,
      OWED,
    ],
    ["a move that turns no wind owes none where none was", FALLING, null, null],
  ])("says %s", (_, record, owed, owes) => {
    expect(gustOwedAfter(record, owed)).toBe(owes);
  });
});
