import { NO_WISHES, tapOn } from "../../testing/taps";
import { FEEL } from "./feel";
import { momentOf } from "./moment_of";
import { frameFor, sampleAt } from "./sample";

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
        { ...change, wishes: { ticked: [1], unticked: [], minded: false } },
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
