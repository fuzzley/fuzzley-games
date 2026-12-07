import { itemAt } from "@fz/core/records";
import type { MoveFixture } from "../../../testing/fixtures/move_fixtures/shared";
import { BASIC_MOVES } from "../../../testing/fixtures/move_fixtures/basic";
import { ELEMENT_MOVES } from "../../../testing/fixtures/move_fixtures/elements";
import { firstWaveOf, stillGustOf } from "../../../testing/played_parts";
import { type MovePlayed, playAfterWaves } from "./after_waves";
import { afterWave } from "../board/board_after";
import { Draft } from "../draft";
import { FEEL } from "../config/feel";
import { POOLS } from "../config/limits";
import type { Effect, Timeline } from "../timeline";

/** When a move's waves let the board go on. */
const WAVES_END_MS = 1000;

/** Describes what plays after a move played by hand's waves: when the board may go on, how it is left, and the timeline. */
interface AfterWaves {
  readonly played: MovePlayed;
  readonly timeline: Timeline;
}

/** Returns what plays after a move played by hand's one wave, from when it lets the board go on. */
function afterWavesOf(fixture: MoveFixture): AfterWaves {
  const grid = afterWave(
    firstWaveOf(fixture).grid,
    itemAt(fixture.record.waves, 0),
  );
  const draft = new Draft(grid, [], "full");
  const played = playAfterWaves(
    draft,
    fixture.record,
    { endMs: WAVES_END_MS, grid },
    "down",
    FEEL,
  );
  return { played, timeline: draft.finish(played.endMs, null, FEEL, POOLS) };
}

/** The move played by hand whose turn of the wind lets a fuzzball fall the new way, its turn letting nothing fall, as on a full board: the rules' fall, wave 0, empty. */
const STILL_TURN: MoveFixture = {
  ...ELEMENT_MOVES.windTurns,
  record: {
    ...ELEMENT_MOVES.windTurns.record,
    gust: stillGustOf(ELEMENT_MOVES.windTurns),
  },
};

/** Returns a timeline's lines of wind. */
function linesOf(timeline: Timeline): readonly Effect[] {
  return timeline.effects.filter(({ what }) => what === "gust-line");
}

describe("playAfterWaves", () => {
  it("leaves the board as it was, and goes on at once, after a move with nothing more to play", () => {
    const fixture = BASIC_MOVES.bunch;

    expect(afterWavesOf(fixture).played).toEqual({
      endMs: WAVES_END_MS,
      grid: afterWave(
        firstWaveOf(fixture).grid,
        itemAt(fixture.record.waves, 0),
      ),
      blows: "down",
    });
  });

  it("sounds a burr setting out to spread as the waves let the board go on", () => {
    expect(
      afterWavesOf(ELEMENT_MOVES.burrSpreads).timeline.sounds,
    ).toContainEqual({
      atMs: WAVES_END_MS,
      sound: "burr-spread",
      cents: 0,
      volume: 1,
    });
  });

  it("sweeps the board as the waves let it go on where the wind's turn lets anything fall, the gust's sound and its lines with it", () => {
    const { timeline } = afterWavesOf(ELEMENT_MOVES.windTurns);

    expect([
      timeline.sounds.filter(({ sound }) => sound === "gust"),
      linesOf(timeline).length,
    ]).toEqual([
      [{ atMs: WAVES_END_MS, sound: "gust", cents: 0, volume: 1 }],
      FEEL.gustLines,
    ]);
  });

  it("leaves the sweep to a later fall where the wind's turn lets nothing fall, turning the wind all the same", () => {
    const { timeline } = afterWavesOf(STILL_TURN);

    expect([
      timeline.sounds.filter(({ sound }) => sound === "gust"),
      linesOf(timeline),
      timeline.windTurnsMs,
    ]).toEqual([[], [], WAVES_END_MS]);
  });

  it("puts the burr that spreads on the fuzzball it spreads to", () => {
    expect(
      afterWavesOf(ELEMENT_MOVES.burrSpreads).played.grid.squares[3]?.piece,
    ).toMatchObject({ id: 4, burred: true });
  });

  it("plays the waves the wind's turn sets off, letting fuzzballs in from the edge it now blows from", () => {
    const { played, timeline } = afterWavesOf(ELEMENT_MOVES.windTurns);

    expect([
      played.blows,
      timeline.pieces.find(({ id }) => id === 10)?.look,
    ]).toMatchObject(["right", { x: -1, y: 1 }]);
  });

  it("shuffles the board, and waits until the shuffle is done", () => {
    const { played } = afterWavesOf(BASIC_MOVES.shuffle);

    expect([played.endMs, played.grid.squares[8]?.piece?.id]).toEqual([
      WAVES_END_MS + FEEL.shuffleMs,
      12,
    ]);
  });
});
