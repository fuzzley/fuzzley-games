import { describe, expect, it } from "vitest";
import { sectorSpans } from "../../rules/run/progress";
import { createRun } from "../../rules/run/run";
import { STILL } from "../../rules/ship/ship";
import { WAVES } from "../../rules/waves/waves";
import { TUNED } from "../../view/debug_tuning";
import { WaveFactory } from "./wave_factory";

const TORUS = { width: 1000, height: 1000 };

describe("WaveFactory", () => {
  it("returns the same waiting WavePlay when reshapePlay receives its current shape", () => {
    const factory = new WaveFactory(WAVES, sectorSpans(WAVES), () => TUNED);
    const run = createRun({ id: 1, seed: 7, speed: "normal", wave: 1 });
    const waiting = factory.playOf(run, TORUS, STILL);

    expect(factory.reshapePlay(waiting, run, { ...TORUS }, STILL)).toBe(
      waiting,
    );
  });

  it("wraps a prebuilt field without laying out a fresh one", () => {
    const factory = new WaveFactory(WAVES, sectorSpans(WAVES), () => TUNED);
    const run = createRun({ id: 1, seed: 7, speed: "normal", wave: 1 });
    const built = factory.playOf(run, TORUS, STILL);

    const wrapped = factory.playForField(run, built.field);

    expect(wrapped.field).toBe(built.field);
    expect(wrapped.frame().place).toBe(built.frame().place);
  });
});
