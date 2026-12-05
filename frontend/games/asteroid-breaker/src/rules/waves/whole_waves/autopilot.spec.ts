import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import { WIDEST, autoplay } from "../../../testing/autopilot";
import { specWave } from "../../../testing/spec_waves";

/** The seeds a spec plays from, to judge the autopilot by more than one game. */
const SEEDS = Array.from({ length: 8 }, (_, i) => i + 1);

// Each case plays whole waves, two of them from every seed, which on a busy
// machine can take longer than a test is given. They reach nothing of the
// rules or the autopilot that `pure`'s specs don't, so they run here,
// without coverage.
describe("the autopilot, over whole waves", { timeout: SIM_TIMEOUT_MS }, () => {
  it("plays a wave alike from the same seed", () => {
    const wave = specWave({ drops: 0.5, comets: { every: [3, 4] } });

    const [first, second] = [1, 1].map((seed) =>
      autoplay(wave, "fast", seed, { torus: WIDEST }),
    );

    expect(first).toEqual(second);
  });

  // Twenty large iron rocks, and all they break into, outlast both strays'
  // coming, the second 8 s after the first has gone.
  it("brings most of the strays that cross home", () => {
    const wave = specWave({
      rocks: [{ kind: "iron", size: "large", count: 20 }],
      strays: 2,
    });

    const plays = SEEDS.map((seed) =>
      autoplay(wave, "normal", seed, { invulnerable: true }),
    );

    const sent = plays.reduce((sum, play) => sum + play.straysSent, 0);
    const home = plays.reduce((sum, play) => sum + play.straysHome, 0);
    expect(sent).toBeGreaterThan(SEEDS.length);
    expect(home).toBeGreaterThan(sent / 2);
  });

  it("catches pickups it has time for", () => {
    const wave = specWave({ drops: 1 });

    const caught = SEEDS.reduce(
      (sum, seed) => sum + autoplay(wave, "normal", seed).caught,
      0,
    );

    expect(caught).toBeGreaterThan(SEEDS.length);
  });
});
