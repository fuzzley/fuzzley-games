import { itemAt } from "@fz/core/records";
import { type UndoSteps, stepsOf, withStep } from "@fz/core/undo";
import { CHARGE_LEVELS } from "../catalog/charges";
import { CUT_IDS } from "../catalog/cuts";
import { lookOf } from "../../testing/looks";
import type { Look } from "./look";
import { UNDO_DEPTH } from "../game/game";
import { undoLook } from "./undo";

/** Returns a look of its own for each place up to 48, by its cut and charge. */
function lookAt(place: number): Look {
  return lookOf({
    cut: itemAt(CUT_IDS, place % CUT_IDS.length),
    charge: itemAt(CHARGE_LEVELS, Math.floor(place / CUT_IDS.length)),
  });
}

/** Returns each look Undo steps back to, pressed until it has none. */
function undoAll(look: Look, steps: UndoSteps<Look>): readonly Look[] {
  const back = undoLook(look, steps);
  if (back === null) return [];
  return [back.restyled.look, ...undoAll(back.restyled.look, back.steps)];
}

describe("undoLook", () => {
  it("steps the look back to the one before its last change, the steps before it kept", () => {
    const first = lookOf({});
    const second = lookOf({ hat: "crown" });
    const steps = withStep(withStep(stepsOf<Look>(UNDO_DEPTH), first), second);
    const look = lookOf({ hat: "crown", neck: "scarf" });

    expect(undoLook(look, steps)).toEqual({
      restyled: {
        look: second,
        change: { kind: "look", how: "undo", was: look, is: second },
      },
      steps: withStep(stepsOf(UNDO_DEPTH), first),
    });
  });

  it("changes nothing with no change to step back from", () => {
    expect(undoLook(lookOf({}), stepsOf(UNDO_DEPTH))).toBeNull();
  });

  it("goes back through 40 changes and no further, the oldest dropped", () => {
    const looks = Array.from({ length: 41 }, (_, place) => lookAt(place));
    const steps = looks.reduce(withStep, stepsOf<Look>(UNDO_DEPTH));

    const backs = undoAll(lookOf({ hat: "crown" }), steps);

    expect(backs).toHaveLength(40);
    expect(backs.at(-1)).toEqual(lookAt(1));
  });
});
