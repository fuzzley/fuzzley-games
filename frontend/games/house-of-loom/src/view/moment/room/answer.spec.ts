import { wobbleAt } from "@fz/core/motion";
import { ROOMS } from "../../../rules/catalog/rooms";
import {
  ANSWER_MOVES,
  type RoomThingId,
} from "../../../rules/catalog/room_things";
import type { SpotId } from "../../../rules/catalog/spots";
import { answerOf } from "../../../testing/rooms";
import { tapIn } from "../../../testing/taps";
import { ROOM_VIEWS } from "../../art/room/views";
import { FEEL, type FeelTuning } from "../feel";
import type { Moment, MomentFrame } from "../moment";
import { frameFor, sampleAt } from "../sample";
import {
  type Answered,
  answerMoment,
  answerMs,
  answeredAtOnce,
} from "./answer";

/** The parlor as a game finds it, a thing in every spot. */
const PARLOR = ROOMS.parlor.decor;

/** Returns a tap on a thing in a spot of the parlor's, which it answers, switching its lamp on or off where lit says. */
function tapOnThing(spot: SpotId, id: RoomThingId, lit?: boolean): Answered {
  return {
    kind: "answer",
    room: "parlor",
    spot,
    thing: id,
    answer: answerOf(id),
    lit,
  };
}

/** Returns the moment a thing in a spot of the parlor's answers a tap in, switching its lamp on or off where lit says. */
function answered(spot: SpotId, id: RoomThingId, lit?: boolean): Moment {
  return answerMoment(tapOnThing(spot, id, lit), tapIn(PARLOR, PARLOR), FEEL);
}

/** Returns the moment a thing in a spot of the parlor's answers a tap in, as a feel plays it. */
function answeredBy(spot: SpotId, id: RoomThingId, feel: FeelTuning): Moment {
  return answerMoment(tapOnThing(spot, id), tapIn(PARLOR, PARLOR), feel);
}

/** Returns the frame a moment shows at a time. */
function at(moment: Moment, ms: number): MomentFrame {
  return sampleAt(moment, ms, frameFor());
}

describe("answerMoment", () => {
  it.each([
    ["swing", "above", "pendant", "top"],
    ["rock", "corner", "floorLamp", "bottom"],
    ["bounce", "big", "sofa", "bottom"],
    ["flutter", "window", "squareWindow", "top"],
    ["pulse", "hanging", "clock", "middle"],
  ] as const)(
    "turns a thing that answers with a %s about its %s",
    (_, spot, id, about) => {
      expect(answered(spot, id).spots[spot]?.about).toBe(about);
    },
  );

  it.each([100, 400, 900])(
    "swings a hanging lamp 9 degrees from its top, a radian each 150, dying away over 1,300: at %i",
    (ms) => {
      expect(at(answered("above", "pendant"), ms).spots.above.turn).toBeCloseTo(
        9 * Math.sin(ms / 150) * (1 - ms / 1300) ** 1.5,
        2,
      );
    },
  );

  it.each([100, 400, 800])(
    "rocks a floor lamp 6 degrees on its base, a radian each 130, dying away over 1,000: at %i",
    (ms) => {
      expect(
        at(answered("corner", "floorLamp"), ms).spots.corner.turn,
      ).toBeCloseTo(6 * Math.sin(ms / 130) * (1 - ms / 1000) ** 1.5, 2);
    },
  );

  it.each([70, 200, 400])(
    "bounces a sofa, squashing 16% and widening 8%, twice over 620: at %i",
    (ms) => {
      const part = at(answered("big", "sofa"), ms).spots.big;
      const give = wobbleAt(ms / 620, 2);

      expect([part.squash, part.widen]).toEqual([
        expect.closeTo(1 - 0.16 * give, 3),
        expect.closeTo(1 + 0.08 * give, 3),
      ]);
    },
  );

  it.each([30, 150, 400])(
    "flutters curtains 3.5 degrees from their top, a radian each 42, widening 3% a radian each 60, over 560: at %i",
    (ms) => {
      const part = at(answered("window", "squareWindow"), ms).spots.window;
      const left = 1 - ms / 560;

      expect([part.turn, part.widen]).toEqual([
        expect.closeTo(3.5 * Math.sin(ms / 42) * left, 1),
        expect.closeTo(1 + 0.03 * Math.sin(ms / 60) * left, 3),
      ]);
    },
  );

  it("swells a clock 8% about its middle and back over 460", () => {
    expect(
      at(answered("hanging", "clock"), 115).spots.hanging.scale,
    ).toBeCloseTo(1 + 0.08 * wobbleAt(0.25, 1.5), 12);
  });

  it.each([
    ["above", "pendant", 1300],
    ["corner", "floorLamp", 1000],
    ["big", "sofa", 620],
    ["window", "squareWindow", 560],
    ["hanging", "clock", 460],
  ] as const)(
    "brings its thing in %s to rest as it ends, over at %i",
    (spot, id, untilMs) => {
      const moment = answered(spot, id);
      const part = at(moment, untilMs).spots[spot];

      expect([
        moment.untilMs,
        part.turn,
        part.squash,
        part.widen,
        part.scale,
      ]).toEqual([
        untilMs,
        expect.closeTo(0, 9),
        expect.closeTo(1, 9),
        expect.closeTo(1, 9),
        expect.closeTo(1, 9),
      ]);
    },
  );

  it("sounds the thing's answer as it is tapped", () => {
    expect(answered("big", "sofa").cues).toEqual([
      { kind: "play", atMs: 0, sound: "answer-boing" },
    ]);
  });

  it("shows the room as the tap left it", () => {
    expect(at(answered("above", "pendant"), 0).decor).toEqual(PARLOR);
  });

  it("moves no other spot's thing", () => {
    expect(Object.keys(answered("big", "sofa").spots)).toEqual(["big"]);
  });

  it.each([
    ["above", "pendant", 0, -6, 1300],
    ["corner", "floorLamp", 148 / 26, (82 - 120) / 40, 1000],
    ["big", "stove", -134 / 26, (90 - 120) / 40, 460],
  ] as const)(
    "looks toward the thing in %s as it answers, a unit across each 26 from the middle and down each 40 below 120, up 6 at the most, until it rests",
    (spot, id, gazeX, gazeY, untilMs) => {
      const moment = answered(spot, id);
      const answering = at(moment, 100);
      const rested = at(moment, untilMs);

      expect([
        answering.gazeX,
        answering.gazeY,
        rested.gazeX,
        rested.gazeY,
      ]).toEqual([expect.closeTo(gazeX, 12), expect.closeTo(gazeY, 12), 0, 0]);
    },
  );

  it.each([
    ["corner", "floorLamp", 7, (82 - 120) / 10],
    ["big", "stove", -7, (90 - 120) / 10],
    ["rug", "starRug", 0, 3],
  ] as const)(
    "looks no further across than 7 either way, nor further down than 3, at the thing in %s",
    (spot, id, gazeX, gazeY) => {
      const feel = { ...FEEL, answerGazeAcross: 10, answerGazeDown: 10 };

      const frame = at(answeredBy(spot, id, feel), 100);

      expect([frame.gazeX, frame.gazeY]).toEqual([
        expect.closeTo(gazeX, 12),
        expect.closeTo(gazeY, 12),
      ]);
    },
  );

  it.each([
    ["stars", "window", "moonWindow", 460],
    ["drops", "big", "tub", 620],
    ["steam", "big", "stove", 460],
  ] as const)(
    "sets %s flying from the thing in %s as it is tapped, about its picture, until it stops answering",
    (kind, spot, id, untilMs) => {
      expect(answered(spot, id).effects).toEqual([
        { kind, atMs: 0, spot, view: ROOM_VIEWS[id], untilMs },
      ]);
    },
  );

  it("sets nothing flying from a thing with nothing to fly", () => {
    expect(answered("big", "sofa").effects).toEqual([]);
  });

  it.each([true, false])(
    "switches a lamp as it is tapped, lighting it: %s",
    (lit) => {
      expect(answered("above", "pendant", lit).effects).toEqual([
        { kind: "light", atMs: 0, spot: "above", on: lit },
      ]);
    },
  );
});

describe("answerMs", () => {
  it("maps each way of answering to its own length in the feel", () => {
    expect(ANSWER_MOVES.map((move) => answerMs(move, FEEL))).toEqual([
      FEEL.swingMs,
      FEEL.rockMs,
      FEEL.bounceMs,
      FEEL.flutterMs,
      FEEL.pulseMs,
    ]);
  });
});

describe("answeredAtOnce", () => {
  it("answers with its sound alone, setting nothing flying", () => {
    const moment = answeredAtOnce(
      tapOnThing("window", "moonWindow"),
      tapIn(PARLOR, PARLOR),
      FEEL,
    );

    expect([
      moment.untilMs,
      moment.spots,
      moment.gaze,
      moment.effects,
      moment.cues,
    ]).toEqual([
      0,
      {},
      { x: [], y: [] },
      [],
      [{ kind: "play", atMs: 0, sound: "answer-twinkle" }],
    ]);
  });

  it("still switches a lamp as it is tapped", () => {
    const moment = answeredAtOnce(
      tapOnThing("above", "pendant", true),
      tapIn(PARLOR, PARLOR),
      FEEL,
    );

    expect([moment.untilMs, moment.effects]).toEqual([
      0,
      [{ kind: "light", atMs: 0, spot: "above", on: true }],
    ]);
  });
});
