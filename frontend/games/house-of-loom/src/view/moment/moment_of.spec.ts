import { itemAt } from "@fz/core/records";
import type { AllAtOnce, DyedPart } from "../../rules/game/change";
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

  describe("a dye", () => {
    /** Returns the change of a part of the look given a gold dye. */
    function goldOn(part: DyedPart) {
      return {
        kind: "dye",
        part,
        was: "blue",
        is: "gold",
        wishes: NO_WISHES,
      } as const;
    }

    it.each(["fur", "second"] as const)(
      "soaks one up the %s in Full motion",
      (part) => {
        const moment = momentOf(
          goldOn(part),
          tapOn({}, { dye: "gold" }),
          FEEL,
          "full",
        );

        expect(moment.soak?.look.dye).toBe("gold");
      },
    );

    it("swells a thing worn dyed in Full motion", () => {
      const moment = momentOf(
        goldOn("hat"),
        tapOn({ hat: "beanie" }, { hat: { id: "beanie", dye: "gold" } }),
        FEEL,
        "full",
      );

      expect(
        sampleAt(moment, FEEL.dyedMs / 4, frameFor()).worn.hat.scale,
      ).toBeGreaterThan(1);
    });

    it("swells the clinger that stuck last dyed in Full motion", () => {
      const moment = momentOf(
        goldOn("clingers"),
        tapOn(
          { clingers: ["daisy"] },
          { clingers: [{ id: "daisy", dye: "gold" }] },
        ),
        FEEL,
        "full",
      );

      expect(
        itemAt(sampleAt(moment, FEEL.dyedMs / 4, frameFor()).clingers, 0).scale,
      ).toBeGreaterThan(1);
    });

    it("dyes at once with Less motion", () => {
      const moment = momentOf(
        goldOn("fur"),
        tapOn({}, { dye: "gold" }),
        FEEL,
        "less",
      );

      expect([
        sampleAt(moment, 0, frameFor()).look.dye,
        moment.untilMs,
      ]).toEqual(["gold", 0]);
    });
  });

  describe("a pattern", () => {
    const change = {
      kind: "pattern",
      was: "plain",
      is: "stripes",
      wishes: NO_WISHES,
    } as const;
    const stage = tapOn({}, { pattern: "stripes", second: "cotton" });

    it("soaks up the fur in Full motion", () => {
      expect(momentOf(change, stage, FEEL, "full").soak?.look.pattern).toBe(
        "stripes",
      );
    });

    it("goes on at once with Less motion", () => {
      expect(momentOf(change, stage, FEEL, "less").untilMs).toBe(0);
    });
  });

  describe("a cut", () => {
    const change = {
      kind: "cut",
      was: "round",
      is: "spiky",
      wishes: NO_WISHES,
    } as const;
    const stage = tapOn({}, { cut: "spiky" });

    it("pulls the fur in and springs the new cut out in Full motion", () => {
      expect(momentOf(change, stage, FEEL, "full").shows.at(-1)?.atMs).toBe(
        FEEL.cutInMs,
      );
    });

    it("goes on at once with Less motion", () => {
      expect(momentOf(change, stage, FEEL, "less").untilMs).toBe(0);
    });
  });

  describe("a charge", () => {
    const change = {
      kind: "charge",
      was: 1,
      is: 2,
      wishes: NO_WISHES,
    } as const;

    it("springs the fur from its old level when stepped in Full motion", () => {
      const moment = momentOf(
        change,
        tapOn({ charge: 1 }, { charge: 2 }),
        FEEL,
        "full",
      );

      expect(sampleAt(moment, 0, frameFor()).charge).toBe(1);
    });

    it("springs the fur from where a hold left it as the finger lifts in Full motion", () => {
      const moment = momentOf(
        change,
        tapOn({ charge: 1 }, { charge: 2 }, { held: 1.8 }),
        FEEL,
        "full",
      );

      expect(sampleAt(moment, 0, frameFor()).charge).toBe(1.8);
    });

    it("steps at once with Less motion", () => {
      const moment = momentOf(
        change,
        tapOn({ charge: 1 }, { charge: 2 }),
        FEEL,
        "less",
      );

      expect([sampleAt(moment, 0, frameFor()).charge, moment.untilMs]).toEqual([
        2, 0,
      ]);
    });
  });

  describe("a hold", () => {
    const change = { kind: "hold", from: 1 } as const;
    const stage = tapOn({ charge: 1 }, { charge: 1 });

    it("charges the fur while the finger is down in Full motion", () => {
      const moment = momentOf(change, stage, FEEL, "full");

      expect(sampleAt(moment, FEEL.holdALevelMs, frameFor()).charge).toBe(2);
    });

    it("plays nothing with Less motion", () => {
      expect(momentOf(change, stage, FEEL, "less").untilMs).toBe(0);
    });
  });

  describe("a finger let go with the charge unchanged", () => {
    const change = { kind: "letGo" } as const;

    it("springs the fur back from where the hold left it in Full motion", () => {
      const moment = momentOf(
        change,
        tapOn({ charge: 1 }, { charge: 1 }, { held: 1.3 }),
        FEEL,
        "full",
      );

      expect(sampleAt(moment, 0, frameFor()).charge).toBe(1.3);
    });

    it("plays nothing where no hold left the fur between levels", () => {
      const moment = momentOf(
        change,
        tapOn({ charge: 1 }, { charge: 1 }),
        FEEL,
        "full",
      );

      expect(moment.untilMs).toBe(0);
    });

    it("plays nothing with Less motion", () => {
      const moment = momentOf(
        change,
        tapOn({ charge: 1 }, { charge: 1 }, { held: 1.3 }),
        FEEL,
        "less",
      );

      expect(moment.untilMs).toBe(0);
    });
  });

  describe("a whole look changed at once", () => {
    const stage = tapOn({ hat: "beanie" }, { hat: "crown" });

    /** Returns the change of the look made over in a way. */
    function madeOver(how: AllAtOnce) {
      return {
        kind: "look",
        how,
        was: stage.was.look,
        is: stage.is.look,
        wishes: NO_WISHES,
      } as const;
    }

    it.each(["surprise", "restart", "album"] as const)(
      "puffs the old look away and lands the new one for %s in Full motion",
      (how) => {
        expect(
          momentOf(madeOver(how), stage, FEEL, "full").shows.at(-1)?.atMs,
        ).toBe(FEEL.poofMs);
      },
    );

    it("keeps the eyes happy a shorter while for Restart than for Surprise me", () => {
      const restart = momentOf(madeOver("restart"), stage, FEEL, "full");
      const surprise = momentOf(madeOver("surprise"), stage, FEEL, "full");

      expect(restart.untilMs).toBeLessThan(surprise.untilMs);
    });

    it("steps back at once for Undo", () => {
      expect(momentOf(madeOver("undo"), stage, FEEL, "full").untilMs).toBe(0);
    });

    it("changes at once with Less motion", () => {
      expect(momentOf(madeOver("surprise"), stage, FEEL, "less").untilMs).toBe(
        0,
      );
    });
  });

  describe("a hop", () => {
    it("hops in Full motion", () => {
      expect(
        momentOf({ kind: "hop" }, tapOn({}, {}), FEEL, "full").faces,
      ).toContainEqual({ atMs: 0, face: "happy" });
    });

    it("plays nothing with Less motion", () => {
      expect(
        momentOf({ kind: "hop" }, tapOn({}, {}), FEEL, "less").untilMs,
      ).toBe(0);
    });
  });

  describe("a refusal", () => {
    it.each([
      { why: "locked" },
      { why: "kept", kept: "fur" },
      { why: "clingersFull" },
    ] as const)("shakes the head at a tap refused as $why", (refusal) => {
      const moment = momentOf(
        { kind: "refused", refusal },
        tapOn({}, {}),
        FEEL,
        "full",
      );

      expect(moment.faces[0]).toEqual({ atMs: 0, face: "blink" });
      expect(sampleAt(moment, 20, frameFor()).body.turn).not.toBe(0);
    });

    it("plays nothing as the album is full", () => {
      expect(
        momentOf(
          { kind: "refused", refusal: { why: "albumFull" } },
          tapOn({}, {}),
          FEEL,
          "full",
        ).untilMs,
      ).toBe(0);
    });

    it("plays nothing with Less motion", () => {
      expect(
        momentOf(
          { kind: "refused", refusal: { why: "locked" } },
          tapOn({}, {}),
          FEEL,
          "less",
        ).untilMs,
      ).toBe(0);
    });
  });

  describe("a picture", () => {
    it("flashes in Full motion", () => {
      expect(
        momentOf({ kind: "picture" }, tapOn({}, {}), FEEL, "full").effects,
      ).toEqual([{ kind: "flash", atMs: 0, lifeMs: FEEL.flashMs }]);
    });

    it("plays nothing with Less motion", () => {
      expect(
        momentOf({ kind: "picture" }, tapOn({}, {}), FEEL, "less").untilMs,
      ).toBe(0);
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
