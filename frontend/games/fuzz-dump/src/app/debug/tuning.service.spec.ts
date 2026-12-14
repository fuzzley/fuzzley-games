import { TestBed } from "@angular/core/testing";
import { PINNED_TIMING } from "../../rules/timing";
import { TOUCH_FEEL } from "../../view/input/touch";
import { PINNED_LIFE_FEEL } from "../../view/life/life_feel";
import { PINNED_FEEL } from "../../view/timeline/feel";
import { TuningService } from "./tuning.service";

/** Returns the numbers the game plays by. */
function tuning(): TuningService {
  return TestBed.inject(TuningService);
}

describe("TuningService", () => {
  it.each([
    ["clock", () => tuning().timing(), PINNED_TIMING],
    ["feel", () => tuning().feel(), PINNED_FEEL],
    ["finger's numbers", () => tuning().touch(), TOUCH_FEEL],
    ["life", () => tuning().life(), PINNED_LIFE_FEEL],
  ] as const)(
    "plays the pinned %s until a number is tuned",
    (_, read, pinned) => {
      expect(read()).toBe(pinned);
    },
  );

  it("plays a beat as tuned", () => {
    tuning().tuning.tune("hopMs", 200);

    expect(tuning().timing().hopMs).toBe(200);
  });

  it("plays the clock's fall as tuned, level by level", () => {
    tuning().tuning.tune("fallFirstMs", 800);

    expect(tuning().timing().fallMsByLevel[0]).toBe(800);
  });

  it.each([
    ["feel", "glideMs", () => tuning().feel().glideMs],
    ["finger's numbers", "flickMs", () => tuning().touch().flickMs],
    ["life", "glanceMs", () => tuning().life().glanceMs],
  ] as const)("plays the %s as tuned", (_, id, read) => {
    tuning().tuning.tune(id, 77);

    expect(read()).toBe(77);
  });

  it("keeps the records of the numbers not tuned as they are", () => {
    const { timing, touch } = tuning();
    tuning().tuning.tune("hopMs", 200);
    const tunedTiming = timing();

    tuning().tuning.tune("glideMs", 50);

    expect(timing()).toBe(tunedTiming);
    expect(touch()).toBe(TOUCH_FEEL);
  });

  it("goes back to the pinned records as the numbers are reset", () => {
    tuning().tuning.tune("glideMs", 50);

    tuning().tuning.reset();

    expect(tuning().feel()).toBe(PINNED_FEEL);
  });

  it("never writes a pinned record", () => {
    tuning().tuning.tune("settleMs", 300);
    tuning().tuning.tune("squash", 0.5);

    expect([PINNED_TIMING.settleMs, PINNED_FEEL.squash]).toEqual([500, 0.2]);
  });
});
