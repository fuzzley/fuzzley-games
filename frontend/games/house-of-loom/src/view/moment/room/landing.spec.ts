import { settleAt, wobbleAt } from "@fz/core/motion";
import { ROOMS } from "../../../rules/catalog/rooms";
import type { SpotId } from "../../../rules/catalog/spots";
import type { Decor } from "../../../rules/house/decor";
import { clearSpot } from "../../../rules/house/decorate";
import type { ShortDecor } from "../../../testing/rooms";
import { tapIn } from "../../../testing/taps";
import { FEEL } from "../feel";
import type { Moment, MomentFrame } from "../moment";
import { frameFor, sampleAt } from "../sample";
import {
  LANDING_SOUNDS,
  furnishMoment,
  landedAtMs,
  liesFlat,
  placedAtOnce,
  takenOutMoment,
} from "./landing";

/** The parlor as a game finds it, a thing in every spot. */
const PARLOR = ROOMS.parlor.decor;

/** The parlor with a bookshelf where its sofa was. */
const BOOKSHELF: ShortDecor = { ...PARLOR, big: "bookshelf" };

/** Returns the moment a thing lands in a spot of the parlor in, granting no wish unless told. */
function furnished(spot: SpotId, liked = false): Moment {
  return furnishMoment(spot, liked, tapIn(PARLOR, BOOKSHELF), FEEL);
}

/** Returns the frame a moment shows at a time. */
function at(moment: Moment, ms: number): MomentFrame {
  return sampleAt(moment, ms, frameFor());
}

/** Returns how far through an out easing a share is, as the sketch's easeOut(). */
function easeOut(done: number): number {
  return 1 - (1 - done) ** 3;
}

describe("furnishMoment", () => {
  it("shows the room the tap led to from the tap, what the spot held gone", () => {
    expect(at(furnished("big"), 0).decor?.big).toEqual({ id: "bookshelf" });
  });

  it("hides furniture until its tile has dipped at 90, then shows it over 70", () => {
    const moment = furnished("big");

    expect([
      at(moment, 89).spots.big.fade,
      at(moment, 125).spots.big.fade,
      at(moment, 160).spots.big.fade,
    ]).toEqual([1, 0.5, 0]);
  });

  it.each([0, 90, 185, 280])(
    "drops furniture 34 into its spot over 190 from 90, easing in: at %i",
    (ms) => {
      const done = Math.min(1, Math.max(0, (ms - 90) / 190));

      expect(at(furnished("big"), ms).spots.big.y).toBeCloseTo(
        -34 * (1 - done ** 3),
        12,
      );
    },
  );

  it("squashes furniture 7% as it lands, settling over 380", () => {
    expect(at(furnished("corner"), 280 + 95).spots.corner.scale).toBeCloseTo(
      1 - 0.07 * wobbleAt(0.25, 1.5),
      12,
    );
  });

  it.each(["big", "corner"] as const)(
    "bumps the fuzzball up 7 as furniture lands in %s beside it, over 180",
    (spot) => {
      const moment = furnished(spot);

      expect([
        at(moment, 280).body.y,
        at(moment, 370).body.y,
        at(moment, 460).body.y,
      ]).toEqual([0, -7, expect.closeTo(0, 12)]);
    },
  );

  it.each(["walls", "floor", "rug", "window", "hanging", "above"] as const)(
    "leaves the fuzzball where it stands as a thing lands in %s",
    (spot) => {
      expect(at(furnished(spot), 370).body.y).toBe(0);
    },
  );

  it.each([0, 90, 185, 280])(
    "slides a thing hung down 34 over 190 from 90, easing out: at %i",
    (ms) => {
      const done = Math.min(1, Math.max(0, (ms - 90) / 190));

      expect(at(furnished("hanging"), ms).spots.hanging.y).toBeCloseTo(
        -34 * (1 - easeOut(done)),
        12,
      );
    },
  );

  it("shows a thing hung over 90 as it starts to slide", () => {
    expect(at(furnished("window"), 135).spots.window.fade).toBeCloseTo(0.5, 12);
  });

  it.each([
    ["window", 5],
    ["hanging", 5],
    ["above", 9],
  ] as const)(
    "swings a thing hung in %s %i degrees once it has slid down, twice over 380",
    (spot, swing) => {
      expect(at(furnished(spot), 280 + 95).spots[spot].turn).toBeCloseTo(
        swing * wobbleAt(0.25, 2),
        12,
      );
    },
  );

  it.each([0, 90, 375, 660])(
    "spreads a rug from 55% of its size past it and back over 570 from 90: at %i",
    (ms) => {
      const done = Math.max(0, (ms - 90) / 570);

      expect(at(furnished("rug"), ms).spots.rug.scale).toBeCloseTo(
        0.55 + 0.45 * settleAt(done, 1.25),
        12,
      );
    },
  );

  it.each(["walls", "floor"] as const)(
    "washes %s in from a quarter shown over 330 from 90, easing out",
    (spot) => {
      const moment = furnished(spot);

      expect([
        at(moment, 0).spots[spot].fade,
        at(moment, 90 + 110).spots[spot].fade,
        at(moment, 90 + 330).spots[spot].fade,
      ]).toEqual([0.75, expect.closeTo(0.75 * (1 - easeOut(1 / 3)), 12), 0]);
    },
  );

  it.each(["walls", "floor"] as const)(
    "neither moves nor scales %s as they wash in",
    (spot) => {
      const part = at(furnished(spot), 200).spots[spot];

      expect([part.y, part.scale, part.turn]).toEqual([0, 1, 0]);
    },
  );

  it.each(["walls", "floor", "rug"] as const)(
    "sounds %s as it starts to show, its tile dipped",
    (spot) => {
      expect(furnished(spot).cues).toEqual([
        { kind: "play", atMs: 90, sound: LANDING_SOUNDS[spot] },
      ]);
    },
  );

  it.each(["window", "hanging", "above", "big", "corner"] as const)(
    "sounds a thing in %s as it lands",
    (spot) => {
      expect(furnished(spot).cues).toEqual([
        { kind: "play", atMs: 280, sound: LANDING_SOUNDS[spot] },
      ]);
    },
  );

  it("is happy from the landing until the moment ends where it grants a wish", () => {
    const moment = furnished("big", true);

    expect([
      at(moment, 279).face,
      at(moment, 280).face,
      at(moment, 859).face,
      at(moment, 860).face,
    ]).toEqual(["rest", "happy", "happy", "rest"]);
  });

  it("keeps its eyes at rest where it grants no wish", () => {
    expect(furnished("big").faces).toEqual([]);
  });

  it.each(["walls", "rug", "big"] as const)(
    "plays %s on for 200 once it has settled, over at 860",
    (spot) => {
      expect(furnished(spot).untilMs).toBe(860);
    },
  );
});

describe("LANDING_SOUNDS", () => {
  it("sounds each spot as the sketch's LANDS does", () => {
    expect(LANDING_SOUNDS).toEqual({
      walls: "paint",
      floor: "floor-on",
      window: "window-on",
      hanging: "hang",
      above: "above-on",
      rug: "rug-on",
      big: "place",
      corner: "place",
    });
  });
});

describe("landedAtMs", () => {
  it.each(["walls", "floor", "rug"] as const)(
    "lands a thing in %s as its tile has dipped, at 90",
    (spot) => {
      expect(landedAtMs(spot, FEEL)).toBe(90);
    },
  );

  it.each(["window", "hanging", "above", "big", "corner"] as const)(
    "lands a thing in %s once it has dropped, at 280",
    (spot) => {
      expect(landedAtMs(spot, FEEL)).toBe(280);
    },
  );
});

describe("liesFlat", () => {
  it("lays walls, a floor and a rug flat, and nothing else", () => {
    expect(
      (
        [
          "walls",
          "floor",
          "window",
          "hanging",
          "above",
          "rug",
          "big",
          "corner",
        ] as const
      ).filter(liesFlat),
    ).toEqual(["walls", "floor", "rug"]);
  });
});

describe("placedAtOnce", () => {
  /** Returns the moment a thing is put in a spot of the parlor in with Less motion, granting no wish unless told. */
  function placed(spot: SpotId, liked = false): Moment {
    return placedAtOnce(spot, liked, tapIn(PARLOR, BOOKSHELF), FEEL);
  }

  it("shows the room the tap led to at once, moving nothing", () => {
    const moment = placed("big");

    expect([at(moment, 0).decor?.big, moment.spots, moment.body]).toEqual([
      { id: "bookshelf" },
      {},
      {},
    ]);
  });

  it.each(["walls", "rug", "hanging", "big"] as const)(
    "sounds a thing in %s at once, as it lands in Full motion",
    (spot) => {
      expect(placed(spot).cues).toEqual([
        { kind: "play", atMs: 0, sound: LANDING_SOUNDS[spot] },
      ]);
    },
  );

  it("is happy at once where it grants a wish, as long as in Full motion", () => {
    expect([placed("big", true).faces, furnished("big", true).faces]).toEqual([
      [
        { atMs: 0, face: "happy" },
        { atMs: 580, face: "rest" },
      ],
      [
        { atMs: 280, face: "happy" },
        { atMs: 860, face: "rest" },
      ],
    ]);
  });

  it("keeps its eyes at rest and is over at once where it grants no wish", () => {
    const moment = placed("big");

    expect([moment.faces, moment.untilMs]).toEqual([[], 0]);
  });
});

describe("takenOutMoment", () => {
  /** Returns the parlor with a spot's thing taken out, as its shelf's Nothing takes it. */
  function without(spot: SpotId): Decor {
    const taken = clearSpot(PARLOR, spot);
    if (taken === null) {
      throw new RangeError(`The parlor's ${spot} can't be emptied.`);
    }
    return taken.decor;
  }

  it("shows the spot bare at once", () => {
    const moment = takenOutMoment("rug", tapIn(PARLOR, without("rug")), FEEL);

    expect([moment.untilMs, at(moment, 0).decor?.rug]).toEqual([0, undefined]);
  });

  it("rolls a rug up, sounding", () => {
    expect(
      takenOutMoment("rug", tapIn(PARLOR, without("rug")), FEEL).cues,
    ).toEqual([{ kind: "play", atMs: 0, sound: "rug-off" }]);
  });

  it.each(["window", "hanging", "above", "big", "corner"] as const)(
    "lifts a thing out of %s, sounding",
    (spot) => {
      expect(
        takenOutMoment(spot, tapIn(PARLOR, without(spot)), FEEL).cues,
      ).toEqual([{ kind: "play", atMs: 0, sound: "place-off" }]);
    },
  );
});
