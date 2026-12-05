import { floorGames } from "@fz/brick-wall/testing/holders";
import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import { LEVELS } from "../../rules/levels/levels";
import { levelPlayOf } from "../line_play";
import { rallyMarkFrom } from "../rally_mark";

/** The first level, First bounce, whose best rallies the sketch measured too. */
const FIRST_BOUNCE = LEVELS[0]!;

// First bounce's floor games on two depths take half a second alone,
// which coverage would slow two or three times over in pure, so they run in
// sim; ../rally_mark.spec.ts reaches every line of rally_mark.ts in pure.
describe(
  "rallyMarkFrom, beside the sketch",
  { timeout: SIM_TIMEOUT_MS },
  () => {
    it("sets First bounce's marks on fields 11 and 16 deep from its floor games where the sketch's games did", () => {
      // docs/rickashay/sketch/results.md: a game's best rally, at the middle,
      // 18 on a field 11 deep and 24 on one 16 deep.
      const marks = [11, 16].map(
        (depth) =>
          rallyMarkFrom(
            levelPlayOf(FIRST_BOUNCE, depth),
            floorGames(levelPlayOf, FIRST_BOUNCE, depth),
          ).mark,
      );

      expect(marks).toEqual([18, 24]);
    });
  },
);
