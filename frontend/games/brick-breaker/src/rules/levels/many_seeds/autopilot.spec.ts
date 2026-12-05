import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import { SEEDS, autoplay } from "../../../testing/autopilot";
import { levelOf } from "../../../testing/drawn_level";
import { stepsIn } from "../../stepper";

// Each test plays a drawn level from all twenty seeds: near half a second
// alone on CI's four cores, and a second behind steel, where each play runs
// to minutes of the game's time.
describe("the autopilot", { timeout: SIM_TIMEOUT_MS }, () => {
  // Sent straight at the brick, the ball would meet the shelf under it time
  // after time; sent about, it finds the gap.
  it("aims only at a brick it can see, so one behind steel holds it up no longer than chance", () => {
    const level = levelOf(["", "", "o", "", "", "############."]);

    const steps = SEEDS.reduce(
      (sum, seed) => sum + autoplay(level, "normal", seed).steps,
      0,
    );

    expect(steps).toBeLessThan(stepsIn(30 * 60_000));
  });

  it("catches most of the good capsules that fall", () => {
    // Each gift lets one fall, six a play.
    const level = levelOf(["", "", "??????", "oooooo"], ["wide", "multi"]);

    const caught = SEEDS.reduce(
      (sum, seed) => sum + autoplay(level, "normal", seed).caught,
      0,
    );

    expect(caught).toBeGreaterThan((SEEDS.length * 6) / 2);
  });
});
