import { TestBed } from "@angular/core/testing";
import { PINNED_TUNING } from "../../rules/tuning";
import { PINNED_FEEL } from "../../view/feel";
import { TuningService } from "./tuning.service";

/** Returns the numbers the game plays by. */
function tuning(): TuningService {
  return TestBed.inject(TuningService);
}

describe("TuningService", () => {
  it("plays by the pinned numbers until one is tuned", () => {
    expect([tuning().rules(), tuning().feel()]).toEqual([
      PINNED_TUNING,
      PINNED_FEEL,
    ]);
  });

  it("plays by a number of the rules as tuned, and by the rest as pinned", () => {
    tuning().numbers.tune("slideSpeed", 7);

    expect(tuning().rules()).toEqual({ ...PINNED_TUNING, slideSpeed: 7 });
  });

  it("moves by a number of the feel as tuned, and by the rest as pinned", () => {
    tuning().numbers.tune("shake", 0.2);

    expect(tuning().feel()).toEqual({ ...PINNED_FEEL, shake: 0.2 });
  });

  it("keeps the record none of whose numbers is tuned as it is", () => {
    const { rules, feel, numbers } = tuning();
    const before = rules();

    numbers.tune("shake", 0.2);

    expect(feel().shake).toBe(0.2);
    expect(rules()).toBe(before);
  });

  it("goes back to the pinned numbers as they are reset", () => {
    tuning().numbers.tune("slideSpeed", 7);

    tuning().numbers.reset();

    expect(tuning().rules()).toEqual(PINNED_TUNING);
  });
});
