import { lerp } from "@fz/core/math";
import { wobbleAt } from "@fz/core/motion";
import type { WornSlot } from "../../../rules/catalog/slots";
import type { ThingId } from "../../../rules/catalog/wardrobe";
import { tapOn } from "../../../testing/taps";
import { eased } from "../easing";
import { FEEL } from "../feel";
import type { At, MomentFrame } from "../moment";
import { frameFor, sampleAt } from "../sample";
import { gazeAt, wornAt } from "./places";
import { wearMoment, wornAtOnce } from "./wear";

/** The tile a thing is tapped on, in the fuzzball's units: below it and to its left, as a shelf's first tile lies. */
const TILE: At = [-150, 400];

/** Where a beanie is worn. */
const BEANIE = wornAt({ id: "beanie" });

/** Returns the moment a thing is put on a plain fuzzball in, tapped on its tile. */
function putOn(slot: WornSlot, id: ThingId, liked = false) {
  return wearMoment(
    slot,
    { id },
    liked,
    tapOn({}, { [slot]: id }, { tile: TILE }),
    FEEL,
  );
}

/** Returns the frame a beanie put on a plain fuzzball shows at a time. */
function beanieAt(ms: number, liked = false): MomentFrame {
  return sampleAt(putOn("hat", "beanie", liked), ms, frameFor());
}

/** Returns how far a landing's wobble swings a share through it. */
function landing(ms: number): number {
  return wobbleAt((ms - 330) / FEEL.landMs, 1.5);
}

describe("wearMoment", () => {
  describe("as the thing flies", () => {
    it("keeps it on its tile for the 90 ms press after the tap", () => {
      expect(beanieAt(89).flying[0]?.thing).toBeUndefined();
    });

    it("flies it from its tile once the press is over", () => {
      const [flying] = beanieAt(90).flying;

      expect([flying?.thing, flying?.x, flying?.y]).toEqual([
        { id: "beanie" },
        TILE[0] - BEANIE[0],
        TILE[1] - BEANIE[1],
      ]);
    });

    it("flies it on an arc 46 units high, at its middle 46 above the line from its tile, 210 after the tap", () => {
      const [flying] = beanieAt(210).flying;

      expect(flying?.x).toBeCloseTo(lerp(TILE[0], BEANIE[0], 0.5), 9);
      // Traced half a frame apart, within a unit of the sketch's curve.
      expect(
        Math.abs(
          (flying?.y ?? 0) - (lerp(TILE[1], BEANIE[1], 0.5) - 46 - BEANIE[1]),
        ),
      ).toBeLessThan(1);
    });

    it("grows it from 55% of its size as it flies", () => {
      expect([
        beanieAt(90).flying[0]?.scale,
        beanieAt(210).flying[0]?.scale,
      ]).toEqual([0.55, 0.775]);
    });

    it("turns it 16 degrees as it leaves, straight by its landing", () => {
      expect(beanieAt(90).flying[0]?.turn).toBe(-16);
      expect(beanieAt(329.9).flying[0]?.turn).toBeCloseTo(0, 3);
    });

    it("brings it to where it is worn as it lands", () => {
      const [flying] = beanieAt(329.9).flying;

      expect(flying?.x).toBeCloseTo(0, 2);
      expect(flying?.y).toBeCloseTo(0, 2);
    });

    it("lands it 330 after the tap, the press's 90 and the flight's 240", () => {
      expect([beanieAt(329).look.hat, beanieAt(330).look.hat]).toEqual([
        undefined,
        { id: "beanie" },
      ]);
    });

    it("shows nothing in the air once it has landed", () => {
      expect(beanieAt(330).flying[0]?.thing).toBeUndefined();
    });

    it("looks at the tile as it is pressed", () => {
      const frame = beanieAt(45);

      expect([frame.gazeX, frame.gazeY]).toEqual(gazeAt(TILE, FEEL));
    });

    it("opens the eyes wide as it flies", () => {
      expect([
        beanieAt(89).face,
        beanieAt(90).face,
        beanieAt(329).face,
      ]).toEqual(["rest", "wide", "wide"]);
    });

    it("follows it with the eyes as it flies", () => {
      const f = eased("inOut", 0.5);
      const [x, y] = gazeAt(
        [
          lerp(TILE[0], BEANIE[0], f),
          lerp(TILE[1], BEANIE[1], f) - 46 * eased("bump", f),
        ],
        FEEL,
      );

      const frame = beanieAt(210);

      expect(Math.abs(frame.gazeX - x)).toBeLessThan(0.1);
      expect(Math.abs(frame.gazeY - y)).toBeLessThan(0.1);
    });

    it("lifts the fuzzball 34 units at the middle of a seat's flight in under it", () => {
      const frame = sampleAt(putOn("seat", "cushion"), 210, frameFor());

      expect(frame.body.y).toBeCloseTo(-34, 0);
    });

    it("sets the fuzzball down as the seat lands", () => {
      const frame = sampleAt(putOn("seat", "cushion"), 330, frameFor());

      expect(frame.body.y).toBeCloseTo(0, 9);
    });

    it("leaves the fuzzball standing as other things fly in", () => {
      expect(beanieAt(210).body.y).toBe(0);
    });
  });

  describe("as the thing lands", () => {
    it("squashes the fur under a hat as it lands, the sketch's 7% scaled by its 1.6 and the wobble", () => {
      expect(beanieAt(360).body.squash).toBeCloseTo(
        1 - 0.07 * 1.6 * landing(360),
        12,
      );
    });

    it("squashes the fur 0.4 as far under glasses", () => {
      const frame = sampleAt(putOn("glasses", "roundSpecs"), 360, frameFor());

      expect(frame.body.squash).toBeCloseTo(
        1 - 0.07 * 0.4 * 1.6 * landing(360),
        12,
      );
    });

    it("settles the fur over 300", () => {
      expect(beanieAt(630).body.squash).toBe(1);
    });

    it("sinks a hat 9 units into the fur, shrinking a little, as it wobbles", () => {
      const { hat } = beanieAt(360).worn;

      expect(hat.y).toBeCloseTo(9 * 1.6 * landing(360), 12);
      expect(hat.scale).toBeCloseTo(1 - 0.05 * landing(360), 12);
    });

    it.each([
      [
        "glasses",
        "roundSpecs",
        { scale: 1 + 0.16 * landing(400), y: 3 * landing(400) },
      ],
      [
        "neck",
        "bowTie",
        { turn: 6 * landing(400), scale: 1 + 0.08 * landing(400) },
      ],
      ["face", "cheeks", { scale: 1 + 0.3 * landing(400) }],
      [
        "seat",
        "cushion",
        { y: 6 * landing(400), scale: 1 + 0.04 * landing(400) },
      ],
    ] as const)(
      "wobbles %s into place as the sketch's wear() shifts it",
      (slot, id, shift) => {
        const frame = sampleAt(putOn(slot, id), 400, frameFor());

        expect(frame.worn[slot]).toEqual({
          x: 0,
          y: 0,
          scale: 1,
          squash: 1,
          widen: 1,
          turn: 0,
          fade: 0,
          ...Object.fromEntries(
            Object.entries(shift).map(([channel, value]) => [
              channel,
              expect.closeTo(value, 12),
            ]),
          ),
        });
      },
    );

    it("blinks for 140 as it lands, then looks on", () => {
      expect([
        beanieAt(330).face,
        beanieAt(469).face,
        beanieAt(470).face,
      ]).toEqual(["blink", "blink", "rest"]);
    });

    it("is happy for 560 after its blink where it grants a wish", () => {
      expect([
        beanieAt(470, true).face,
        beanieAt(1029, true).face,
        beanieAt(1030, true).face,
      ]).toEqual(["happy", "happy", "rest"]);
    });

    it("looks up 5 at a hat for 260 as it lands", () => {
      expect([
        [beanieAt(330).gazeX, beanieAt(330).gazeY],
        [beanieAt(590).gazeX, beanieAt(590).gazeY],
      ]).toEqual([
        [0, -5],
        [0, 0],
      ]);
    });

    it("looks ahead as other things land", () => {
      const frame = sampleAt(putOn("neck", "bowTie"), 330, frameFor());

      expect([frame.gazeX, frame.gazeY]).toEqual([0, 0]);
    });

    it("stands the fur under a hat up while the hat lands", () => {
      expect([
        beanieAt(329).unpressed,
        beanieAt(330).unpressed,
        beanieAt(629).unpressed,
        beanieAt(630).unpressed,
      ]).toEqual([false, true, true, false]);
    });

    it("presses the fur under a hat as other things land", () => {
      const frame = sampleAt(putOn("neck", "bowTie"), 400, frameFor());

      expect(frame.unpressed).toBe(false);
    });

    it("flings 6 tufts of the fur's dye up from under a hat as it lands", () => {
      expect(putOn("hat", "beanie").effects).toEqual([
        {
          kind: "fluff",
          atMs: 330,
          at: [0, -78],
          dyes: ["blue"],
          count: 6,
          lifeMs: 520,
          speed: 62,
          rise: 4,
          spread: [-110, 110],
          seed: "beanie".length * 97,
        },
      ]);
    });

    it("flings 6 tufts down from under the fuzzball as it lands on a seat", () => {
      expect(putOn("seat", "cushion").effects).toEqual([
        {
          kind: "fluff",
          atMs: 330,
          at: [0, 104],
          dyes: ["blue"],
          count: 6,
          lifeMs: 520,
          speed: 70,
          rise: 0,
          spread: [60, 300],
          seed: "cushion".length * 53,
        },
      ]);
    });

    it("flings none as anything else lands", () => {
      expect(putOn("glasses", "roundSpecs").effects).toEqual([]);
    });

    it("is over once the hat's fluff has fallen", () => {
      expect(putOn("hat", "beanie").untilMs).toBe(330 + 520);
    });
  });

  it("swaps a thing for the one worn, the old one on until the new one lands", () => {
    const moment = wearMoment(
      "hat",
      { id: "crown" },
      false,
      tapOn({ hat: "beanie" }, { hat: "crown" }, { tile: TILE }),
      FEEL,
    );

    expect([
      sampleAt(moment, 329, frameFor()).look.hat,
      sampleAt(moment, 330, frameFor()).look.hat,
    ]).toEqual([{ id: "beanie" }, { id: "crown" }]);
  });

  it("puts a thing on at once where it was tapped on no tile", () => {
    const moment = wearMoment(
      "hat",
      { id: "beanie" },
      false,
      tapOn({}, { hat: "beanie" }),
      FEEL,
    );

    expect(sampleAt(moment, 0, frameFor()).look.hat).toEqual({ id: "beanie" });
  });

  it("sounds the slot's note as the thing lands", () => {
    expect(putOn("glasses", "goggles").cues).toEqual([
      { kind: "play", atMs: 330, sound: "glasses-on" },
    ]);
  });
});

describe("wornAtOnce", () => {
  it("shows the thing on from the tap, the eyes blinking for 140", () => {
    const moment = wornAtOnce(
      "hat-on",
      false,
      tapOn({}, { hat: "beanie" }),
      FEEL,
    );

    expect([moment.shows, moment.faces]).toEqual([
      [
        {
          atMs: 0,
          look: tapOn({}, { hat: "beanie" }).is.look,
          decor: undefined,
        },
      ],
      [
        { atMs: 0, face: "blink" },
        { atMs: 140, face: "rest" },
      ],
    ]);
  });

  it("is happy after its blink where it grants a wish", () => {
    const moment = wornAtOnce(
      "hat-on",
      true,
      tapOn({}, { hat: "beanie" }),
      FEEL,
    );

    expect(moment.faces.map((face) => face.face)).toEqual([
      "blink",
      "happy",
      "rest",
    ]);
  });

  it("sounds as the thing appears", () => {
    expect(
      wornAtOnce("hat-on", false, tapOn({}, { hat: "beanie" }), FEEL).cues,
    ).toEqual([{ kind: "play", atMs: 0, sound: "hat-on" }]);
  });
});
