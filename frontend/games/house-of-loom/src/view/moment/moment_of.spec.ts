import { itemAt } from "@fz/core/records";
import { lookOf } from "../../testing/looks";
import { NO_WISHES, tapOn } from "../../testing/taps";
import { FEEL } from "./feel";
import { momentOf } from "./moment_of";
import { frameFor, sampleAt } from "./sample";

/** A wish ticked by a change. */
const A_WISH_TICKED = { ticked: [1], unticked: [], minded: false } as const;

describe("momentOf", () => {
  describe("a thing put on", () => {
    const change = {
      kind: "wear",
      slot: "hat",
      was: undefined,
      is: { id: "beanie" },
      wishes: NO_WISHES,
    } as const;
    const stage = tapOn({}, { hat: "beanie" }, { tile: [-150, 400] });

    it("flies it in Full motion", () => {
      expect(momentOf(change, stage, FEEL, "full").flying).toHaveLength(1);
    });

    it("puts it on at once with Less motion", () => {
      const moment = momentOf(change, stage, FEEL, "less");

      expect(sampleAt(moment, 0, frameFor()).look.hat).toEqual({
        id: "beanie",
      });
    });

    it("is happy after its blink where it grants a wish", () => {
      const moment = momentOf(
        { ...change, wishes: A_WISH_TICKED },
        stage,
        FEEL,
        "full",
      );

      expect(moment.faces.map((face) => face.face)).toContain("happy");
    });
  });

  describe("a thing taken off", () => {
    const change = {
      kind: "wear",
      slot: "hat",
      was: { id: "crown" },
      is: undefined,
      wishes: NO_WISHES,
    } as const;
    const stage = tapOn({ hat: "crown" }, {}, { tile: [-150, 400] });

    it("flies it home in Full motion", () => {
      expect(momentOf(change, stage, FEEL, "full").flying).toHaveLength(1);
    });

    it("takes it off at once with Less motion", () => {
      const moment = momentOf(change, stage, FEEL, "less");

      expect(sampleAt(moment, 0, frameFor()).look.hat).toBeUndefined();
    });
  });

  describe("a thing swapped for the one worn", () => {
    const change = {
      kind: "wear",
      slot: "hat",
      was: { id: "beanie" },
      is: { id: "crown" },
      wishes: NO_WISHES,
    } as const;
    const stage = tapOn(
      { hat: "beanie" },
      { hat: "crown" },
      { tile: [-150, 400] },
    );

    it("flies the new one in", () => {
      const moment = momentOf(change, stage, FEEL, "full");

      expect(moment.flying.map((flying) => flying.thing)).toEqual([
        { id: "crown" },
      ]);
    });

    it("keeps the old one on until the new one lands", () => {
      const moment = momentOf(change, stage, FEEL, "full");

      expect(
        sampleAt(moment, FEEL.pressMs + FEEL.flyMs - 1, frameFor()).look.hat,
      ).toEqual({ id: "beanie" });
    });
  });

  describe("a clinger", () => {
    const change = {
      kind: "cling",
      clingers: [itemAt(lookOf({ clingers: ["daisy"] }).clingers, 0)],
      on: true,
      wishes: NO_WISHES,
    } as const;
    const stage = tapOn({}, { clingers: ["daisy"] }, { tile: [-150, 400] });

    it("flies one stuck in the fur from its tile in Full motion", () => {
      expect(momentOf(change, stage, FEEL, "full").flying).toHaveLength(1);
    });

    it("sticks one in the fur at once with Less motion", () => {
      const moment = momentOf(change, stage, FEEL, "less");

      expect([
        sampleAt(moment, 0, frameFor()).look.clingers,
        moment.untilMs,
      ]).toEqual([stage.is.look.clingers, 0]);
    });

    it("is happy once it sticks where it grants a wish", () => {
      const moment = momentOf(
        { ...change, wishes: A_WISH_TICKED },
        stage,
        FEEL,
        "full",
      );

      expect(moment.faces.map((face) => face.face)).toContain("happy");
    });

    it("takes one off the fur at once", () => {
      const moment = momentOf(
        { ...change, on: false },
        tapOn({ clingers: ["daisy"] }, {}),
        FEEL,
        "full",
      );

      expect(moment.untilMs).toBe(0);
    });
  });

  describe("Shake off", () => {
    const change = {
      kind: "shake",
      clingers: lookOf({ clingers: ["daisy"] }).clingers,
      wishes: NO_WISHES,
    } as const;
    const stage = tapOn({ clingers: ["daisy"] }, {});

    it("shakes the clingers off in Full motion", () => {
      const moment = momentOf(change, stage, FEEL, "full");

      expect(moment.shows.map((shown) => shown.atMs)).toEqual([0, 150]);
    });

    it("shakes them off at once with Less motion", () => {
      const moment = momentOf(change, stage, FEEL, "less");

      expect([
        sampleAt(moment, 0, frameFor()).look.clingers,
        moment.untilMs,
      ]).toEqual([[], 0]);
    });
  });

  it("shows a slot that held nothing and holds nothing at once", () => {
    const moment = momentOf(
      {
        kind: "wear",
        slot: "hat",
        was: undefined,
        is: undefined,
        wishes: NO_WISHES,
      },
      tapOn({}, {}),
      FEEL,
      "full",
    );

    expect(moment.untilMs).toBe(0);
  });

  it("shows what a change not yet given a moment led to at once", () => {
    const moment = momentOf(
      { kind: "kept" },
      tapOn({}, { hat: "beanie" }),
      FEEL,
      "full",
    );

    expect(moment.shows).toEqual([
      { atMs: 0, look: tapOn({}, { hat: "beanie" }).is.look, decor: undefined },
    ]);
  });
});
