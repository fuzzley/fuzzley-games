import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import { beatsOf, nodOffMs } from "../../rules/beats/beats";
import type { RestRecord, ShakeRecord } from "../../rules/game/records";
import { PINNED_TIMING } from "../../rules/timing";
import { type Tray, emptyTray } from "../../rules/tray/tray";
import {
  GOLDEN_PLAYERS,
  type GoldenPlayer,
  goldenGamesOf,
  replayGolden,
} from "../../testing/golden";
import { PINNED_FEEL } from "./feel";
import { sampleAt } from "./sample";
import { timelineFor } from "./testing/moments";

/** A rest that placed nothing and cleared nothing. */
const STILL: RestRecord = {
  placed: [],
  dropped: 0,
  waves: [],
  levelBefore: 1,
  levelAfter: 1,
  over: false,
};

/**
 * Returns a record's moment written short where it ends after the next
 * clump is ready, or after the pile has nodded off where the game ended
 * with it; none where it ends in time.
 */
function lateIn(record: RestRecord | ShakeRecord, tray: Tray): string | null {
  const over = "over" in record && record.over;
  const dueMs =
    beatsOf(record, PINNED_TIMING).readyAfterMs +
    (over ? nodOffMs(PINNED_TIMING) : 0);
  const { endMs } = timelineFor(record, PINNED_FEEL, tray);
  return endMs > dueMs
    ? `ends at ${String(endMs)}, due by ${String(dueMs)}`
    : null;
}

/**
 * Returns every moment of a player's golden games that ends late. A rest
 * is played with the tray its move left, which nods off where the game
 * ended; a shake's end hangs on no tray, so it is played with none.
 */
function lateMomentsOf(player: GoldenPlayer): readonly string[] {
  const late: string[] = [];
  for (const golden of goldenGamesOf(player)) {
    replayGolden(golden, ({ game, shook, rested }) => {
      const moments = [
        shook && lateIn(shook, emptyTray()),
        rested && lateIn(rested, game.tray),
      ];
      for (const lateness of moments) {
        if (lateness) late.push(`seed ${String(golden.seed)}: ${lateness}`);
      }
    });
  }
  return late;
}

describe("timelineOf()", () => {
  it("moves no fuzzball for a rest that placed none and cleared none", () => {
    expect(timelineFor(STILL).tracks.size).toBe(0);
  });

  it.each(GOLDEN_PLAYERS)(
    "ends every moment of the %s player's golden games by the time the next clump is ready, or the pile has nodded off",
    (player) => {
      expect(lateMomentsOf(player)).toEqual([]);
    },
    SIM_TIMEOUT_MS,
  );
});

describe("sampleAt()", () => {
  it("finds nothing moving, no effect and no shake in a moment that moves nothing", () => {
    const sample = sampleAt(timelineFor(STILL), 0);

    expect({
      tracks: sample.tracks.size,
      effects: sample.effects,
      shake: sample.shake,
    }).toEqual({ tracks: 0, effects: [], shake: { x: 0, y: 0 } });
  });
});
