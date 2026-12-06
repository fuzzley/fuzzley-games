import { STAGE_LAYERS } from "./stage_layers";

describe("STAGE_LAYERS", () => {
  it("lays the stage back to front in pinned drawing order", () => {
    expect(STAGE_LAYERS).toEqual([
      "behind",
      "roomEffects",
      "shadow",
      "seatBehind",
      "neckBehind",
      "fur",
      "neck",
      "eyes",
      "face",
      "glasses",
      "hat",
      "clingers",
      "sparks",
      "seat",
      "soak",
      "effects",
      "flash",
      "flying",
    ]);
  });
});
