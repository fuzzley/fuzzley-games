import { SIM_TIMEOUT_MS, described } from "@fz/core/testing";
import type { Change } from "../../../rules/game/change";
import { type ShortLook, lookOf } from "../../../testing/looks";
import { NO_WISHES, tapOn } from "../../../testing/taps";
import type { StageAtTap } from "../build";
import { FEEL } from "../feel";
import { momentOf } from "../moment_of";

/** How many times a round each moment is built. */
const BUILDS = 50;

/** How many rounds are timed, after one that warms the code up. */
const ROUNDS = 5;

/** A look in every slot. */
const DRESSED: ShortLook = {
  hat: "crown",
  glasses: "goggles",
  neck: "scarf",
  face: "cheeks",
  seat: "cushion",
};

/** A look in every slot with 8 clingers, as many as the fur holds. */
const EIGHT_CLINGERS: ShortLook = {
  ...DRESSED,
  clingers: ["daisy", "leaf", "star", "moon", "bow", "heart", "shell", "bolt"],
};

/** Returns the times, in milliseconds, momentOf() takes to build a tap's moment, each round's after one that warms the code up. */
function timesOf(change: Change, stage: StageAtTap): readonly number[] {
  const times: number[] = [];
  for (let round = 0; round <= ROUNDS; round++) {
    for (let build = 0; build < BUILDS; build++) {
      const before = performance.now();
      momentOf(change, stage, FEEL, "full");
      if (round > 0) {
        times.push(performance.now() - before);
      }
    }
  }
  return times;
}

// Printed, not held to a number, since a runner times nothing alike twice:
// the plan asks for 2 ms or less for the busiest moment, Surprise me into
// 8 clingers. A hold, which writes a minute's trembling, is timed beside it.
describe("momentOf's time", { timeout: SIM_TIMEOUT_MS }, () => {
  it("is printed at its median and 99th percentile for Surprise me into 8 clingers", () => {
    const times = timesOf(
      {
        kind: "look",
        how: "surprise",
        was: lookOf(DRESSED),
        is: lookOf(EIGHT_CLINGERS),
        wishes: NO_WISHES,
      },
      tapOn(DRESSED, EIGHT_CLINGERS),
    );
    console.log(
      `momentOf(): ${described(times)} over ${String(times.length)} builds of Surprise me into 8 clingers`,
    );

    expect(times).toHaveLength(BUILDS * ROUNDS);
  });

  it("is printed at its median and 99th percentile for a hold from Sleek", () => {
    const times = timesOf(
      { kind: "hold", from: 0 },
      tapOn({ charge: 0 }, { charge: 0 }),
    );
    console.log(
      `momentOf(): ${described(times)} over ${String(times.length)} builds of a hold from Sleek`,
    );

    expect(times).toHaveLength(BUILDS * ROUNDS);
  });
});
