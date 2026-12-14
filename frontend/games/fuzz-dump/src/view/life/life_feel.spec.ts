import { PINNED_LIFE_FEEL } from "./life_feel";

describe("PINNED_LIFE_FEEL", () => {
  // Pinned: a number here changes only at the owner's word, never to let a
  // spec pass.
  it("holds the life's numbers as the design and its sketch pin them", () => {
    expect(PINNED_LIFE_FEEL).toEqual({
      glance: 0.7,
      glanceMs: 220,
    });
  });
});
