import { PINNED_LIFE_FEEL, lifeFor } from "./life_feel";

describe("PINNED_LIFE_FEEL", () => {
  // Pinned: a number here changes only at the owner's word, never to let a
  // spec pass.
  it("holds the life's numbers as the design and its sketch pin them", () => {
    expect(PINNED_LIFE_FEEL).toEqual({
      glance: 0.7,
      glanceMs: 220,
      tellStretch: 0.12,
      tellBob: 0.04,
      tellBobRadianMs: 130,
      worriedRows: 2,
      worryLook: 0.6,
      dozeUnder: 2,
      dozeAfterMs: 18000,
      shakeSettlesMs: 4000,
      landingBlinkMs: 40,
    });
  });
});

describe("lifeFor()", () => {
  it("keeps the life's numbers as they are where the player welcomes motion", () => {
    expect(lifeFor(PINNED_LIFE_FEEL, true)).toBe(PINNED_LIFE_FEEL);
  });

  it("stands a fuzzball the clump will land on no taller, and bobs it not, with Less motion, keeping every other number", () => {
    expect(lifeFor(PINNED_LIFE_FEEL, false)).toEqual({
      ...PINNED_LIFE_FEEL,
      tellStretch: 0,
      tellBob: 0,
    });
  });
});
