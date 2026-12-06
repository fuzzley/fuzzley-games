import { SLOT_IDS, WORN_SLOTS, isWornSlot } from "./slots";

describe("SLOT_IDS", () => {
  it("lists the 8 dressing-room slots in shelf order", () => {
    expect(SLOT_IDS).toEqual([
      "fur",
      "face",
      "hat",
      "glasses",
      "neck",
      "clingers",
      "seat",
      "backdrop",
    ]);
  });
});

describe("WORN_SLOTS", () => {
  it("lists the 5 slots that hold one thing each, in order", () => {
    expect(WORN_SLOTS).toEqual(["hat", "glasses", "neck", "face", "seat"]);
  });
});

describe("isWornSlot", () => {
  it.each(WORN_SLOTS)("takes %s", (slot) => {
    expect(isWornSlot(slot)).toBe(true);
  });

  it.each(["clingers", "fur", "backdrop", "Hat", "", 1, null])(
    "refuses %j",
    (value) => {
      expect(isWornSlot(value)).toBe(false);
    },
  );
});
