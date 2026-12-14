import { keysOf } from "@fz/core/records";
import { PINNED_TIMING } from "../../rules/timing";
import { TOUCH_FEEL } from "../input/touch";
import { PINNED_LIFE_FEEL } from "../life/life_feel";
import { PINNED_FEEL } from "../timeline/feel";
import {
  FEEL_DESIGN,
  TIMING_DESIGN,
  TUNED_DESIGN,
  feelOf,
  lifeOf,
  timingOf,
  touchOf,
} from "./tuned_numbers";

describe("TUNED_DESIGN", () => {
  it("names each number of every group once, so none stands in for another's", () => {
    expect(keysOf(TUNED_DESIGN)).toHaveLength(
      [TIMING_DESIGN, FEEL_DESIGN, TOUCH_FEEL, PINNED_LIFE_FEEL]
        .map((group) => Object.keys(group).length)
        .reduce((sum, length) => sum + length),
    );
  });

  it.each([
    ["clock's", () => timingOf(TUNED_DESIGN), PINNED_TIMING],
    ["feel's", () => feelOf(TUNED_DESIGN), PINNED_FEEL],
    ["finger's", () => touchOf(TUNED_DESIGN), TOUCH_FEEL],
    ["life's", () => lifeOf(TUNED_DESIGN), PINNED_LIFE_FEEL],
  ])("makes the %s pinned numbers, untuned", (_, made, pinned) => {
    expect(made()).toEqual(pinned);
  });
});

describe("timingOf", () => {
  it("takes a number tuned", () => {
    expect(timingOf({ ...TUNED_DESIGN, settleMs: 400 }).settleMs).toBe(400);
  });

  it("works out each level's fall from the first's and the share each takes of the one before's", () => {
    expect(
      timingOf({
        ...TUNED_DESIGN,
        fallFirstMs: 900,
        fallEachLevel: 0.8,
      }).fallMsByLevel.slice(0, 3),
    ).toEqual([900, 720, 576]);
  });

  it("works out a group's fall from its base, its time for the rows and their power", () => {
    expect(
      timingOf({
        ...TUNED_DESIGN,
        groupFallBaseMs: 100,
        groupFallPerRowMs: 50,
        groupFallPower: 1,
      }).groupFallMsByRows.slice(0, 3),
    ).toEqual([150, 200, 250]);
  });

  it("keeps the tables as long as the pinned ones", () => {
    const { fallMsByLevel, groupFallMsByRows } = timingOf({
      ...TUNED_DESIGN,
      fallFirstMs: 800,
      groupFallBaseMs: 90,
    });

    expect([fallMsByLevel.length, groupFallMsByRows.length]).toEqual([
      PINNED_TIMING.fallMsByLevel.length,
      PINNED_TIMING.groupFallMsByRows.length,
    ]);
  });
});

describe("feelOf", () => {
  it("takes a number tuned, the blink's among them", () => {
    const feel = feelOf({ ...TUNED_DESIGN, glideMs: 50, blinkMs: 90 });

    expect([feel.glideMs, feel.blink.blinkMs]).toEqual([50, 90]);
  });

  it("shakes the board as tuned for 3 and 4 rows, and for fewer not at all", () => {
    expect(
      feelOf({ ...TUNED_DESIGN, rowShake3CssPx: 3, rowShake4CssPx: 6 })
        .rowShakeCssPx,
    ).toEqual([0, 0, 3, 6]);
  });
});

describe("touchOf and lifeOf", () => {
  it("take the numbers tuned", () => {
    const tuned = { ...TUNED_DESIGN, flickMs: 200, dozeAfterMs: 9000 };

    expect([touchOf(tuned).flickMs, lifeOf(tuned).dozeAfterMs]).toEqual([
      200, 9000,
    ]);
  });
});
