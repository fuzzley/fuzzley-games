import type { Change } from "../../rules/game/change";
import { lookOf } from "../../testing/looks";
import { NO_WISHES } from "../../testing/taps";
import { announcement } from "./announce";

/** A violet fuzzball in a crown and round glasses. */
const CROWNED = lookOf({ dye: "violet", hat: "crown", glasses: "roundSpecs" });

describe("announcement", () => {
  it.each([
    [0, "Static: Sleek."],
    [2, "Static: Fluffy."],
    [3, "Static: Frizzy."],
  ] as const)("says the charge the fur takes, %i, by its name", (is, words) => {
    const change: Change = { kind: "charge", was: 1, is, wishes: NO_WISHES };

    expect(announcement(change)).toBe(words);
  });

  it.each([
    ["undo", "Undone. A violet fuzzball, wearing: crown, round glasses."],
    ["restart", "Restarted. A violet fuzzball, wearing: crown, round glasses."],
    ["surprise", "A violet fuzzball, wearing: crown, round glasses."],
    ["album", "A violet fuzzball, wearing: crown, round glasses."],
  ] as const)("says the whole look as %s changes it", (how, words) => {
    const change: Change = {
      kind: "look",
      how,
      was: lookOf({}),
      is: CROWNED,
      wishes: NO_WISHES,
    };

    expect(announcement(change)).toBe(words);
  });

  it("says the clingers are shaken off", () => {
    const shaken = lookOf({ clingers: ["daisy", "star"] }).clingers;
    const change: Change = {
      kind: "shake",
      clingers: shaken,
      wishes: NO_WISHES,
    };

    expect(announcement(change)).toBe("Clingers shaken off.");
  });

  it.each<Change>([
    { kind: "hold", from: 1 },
    { kind: "letGo" },
    { kind: "hop" },
  ])(
    "says nothing of $kind, which changes nothing it doesn't show",
    (change) => {
      expect(announcement(change)).toBeNull();
    },
  );
});
