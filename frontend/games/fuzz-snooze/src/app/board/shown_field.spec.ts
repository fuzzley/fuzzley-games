import { type Field, layOut } from "../../rules/field/field";
import { stepsIn } from "../../rules/stepper";
import { PINNED_TUNING } from "../../rules/tuning";
import { type Feel, PINNED_FEEL } from "../../view/feel";
import { showAlike, shownField } from "./shown_field";

/** A feel that names a flock for a second. */
const FEEL: Feel = { ...PINNED_FEEL, flockNamedMs: 1000 };

/** Returns the field of a new game, with some of it changed. */
function fieldWith(change: Partial<Field> = {}): Field {
  return { ...layOut(1, "normal", PINNED_TUNING), ...change };
}

/** Returns a new game's field whose flock came some milliseconds of play ago. */
function fieldAfter(ms: number): Field {
  const field = fieldWith();
  if (field.flock) field.flock.steps = stepsIn(ms);
  return field;
}

/** Returns a new game's field with your static built for some milliseconds of sliding. */
function chargedFor(ms: number): Field {
  const field = fieldWith();
  field.you.static = stepsIn(ms);
  return field;
}

describe("shownField", () => {
  it("shows the score and the wave", () => {
    const shown = shownField(fieldWith({ score: 1240, wave: 4 }), FEEL);

    expect(shown).toMatchObject({ score: 1240, wave: 4 });
  });

  it.each([
    ["to start before its first step", { waiting: true, steps: 0 }, "start"],
    ["to resume after a pause", { waiting: true, steps: 9 }, "resume"],
    ["for nothing once it goes on", { waiting: false, steps: 9 }, null],
  ] as const)("shows a game waiting %s", (_what, change, waitsTo) => {
    expect(shownField(fieldWith(change), FEEL).waitsTo).toBe(waitsTo);
  });

  it.each([
    ["names the flock as it comes", 0, "Two pillows"],
    ["names it while there is time to read it", 980, "Two pillows"],
    ["names it no longer once that is up", 1000, null],
  ])("%s", (_, ms, name) => {
    expect(shownField(fieldAfter(ms), FEEL).newFlock).toBe(name);
  });

  it("shows the wave cleared until the next flock comes", () => {
    const shown = shownField(fieldWith({ flock: null, gap: 30 }), FEEL);

    expect(shown).toMatchObject({ cleared: true, newFlock: null });
  });

  it("shows no wave cleared while its flock is there", () => {
    expect(shownField(fieldWith(), FEEL).cleared).toBe(false);
  });

  it.each([
    [0, 0],
    [PINNED_TUNING.staticMs / 4, 25],
    [PINNED_TUNING.staticMs - 20, 99],
    [PINNED_TUNING.staticMs, 100],
    [2 * PINNED_TUNING.staticMs, 100],
  ])("shows static built for %s ms as %s%% of a full one", (ms, charge) => {
    expect(shownField(chargedFor(ms), FEEL).charge).toBe(charge);
  });
});

describe("showAlike", () => {
  it("holds for a field that changed in nothing shown", () => {
    const field = fieldWith({ waiting: false });
    const before = shownField(field, FEEL);
    field.steps += 1;

    expect(showAlike(before, shownField(field, FEEL))).toBe(true);
  });

  it.each([
    { score: 10 },
    { wave: 2 },
    { newFlock: "Bunk beds" },
    { cleared: true },
    { waitsTo: null },
    { charge: 1 },
  ])("doesn't for a change of %o", (change) => {
    const shown = shownField(fieldWith(), FEEL);

    expect(showAlike(shown, { ...shown, ...change })).toBe(false);
  });
});
