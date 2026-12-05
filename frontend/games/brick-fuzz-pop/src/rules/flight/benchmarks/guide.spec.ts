import { AIM_COUNT } from "@fz/brick-wall/rules/aims";
import { DEPTHS } from "@fz/brick-wall/rules/field";
import { SIM_TIMEOUT_MS, described } from "@fz/core/testing";
import { LEVELS, levelStart, parseLevel } from "../../levels/levels";
import type { RoundStart } from "../../round/round";
import type { Charge } from "../../shot";
import { GUIDE_PAST_TURN } from "../../tuning";
import { guideOf } from "../guide";

/** How many rounds of guides are timed, after one that warms the code up. */
const ROUNDS = 3;

/** How many aims apart the timed shots are. */
const AIM_STEP = 8;

/** The charges the timed shots take in turn. */
const CHARGES: readonly Charge[] = [0, 1, 2, 3, 4, 5];

/** How a round may start: plainly, or with a hot shot, whose charge nothing spends. */
const STARTS = {
  plain: (start: RoundStart): RoundStart => start,
  hot: (start: RoundStart): RoundStart => ({ ...start, boon: "hot" }),
} as const;

// Printed, not held to a number, since a runner times nothing alike twice:
// the game's plan asked for 0.2 ms or less at the 99th percentile.
describe("guideOf's time", { timeout: SIM_TIMEOUT_MS }, () => {
  it("is printed at its median and 99th percentile over the levels' opening walls, plain or hot", () => {
    const openings = LEVELS.flatMap(({ data }) => {
      const level = parseLevel(data);
      return DEPTHS.map((depth) => levelStart(level, depth));
    });
    const guides = ROUNDS * openings.length * Math.ceil(AIM_COUNT / AIM_STEP);
    const times = { plain: [], hot: [] } as Record<
      keyof typeof STARTS,
      number[]
    >;

    for (let round = 0; round <= ROUNDS; round++) {
      for (const [name, startOf] of Object.entries(STARTS)) {
        for (const opening of openings) {
          const start = startOf(opening);
          for (let aim = 0; aim < AIM_COUNT; aim += AIM_STEP) {
            const charge = CHARGES[(aim / AIM_STEP) % CHARGES.length]!;
            const before = performance.now();
            guideOf(start, { aim, charge }, GUIDE_PAST_TURN);
            const time = performance.now() - before;
            if (round > 0) {
              times[name as keyof typeof STARTS].push(time);
            }
          }
        }
      }
    }
    console.log(
      `guideOf(): plain ${described(times.plain)}, hot ${described(times.hot)}, over ${String(times.plain.length)} guides each`,
    );

    expect([times.plain.length, times.hot.length]).toEqual([guides, guides]);
  });
});
