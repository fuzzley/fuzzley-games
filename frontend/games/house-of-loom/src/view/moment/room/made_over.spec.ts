import { decorOf, type ShortDecor } from "../../../testing/rooms";
import { tapIn } from "../../../testing/taps";
import { FEEL } from "../feel";
import type { Moment, MomentFrame } from "../moment";
import { frameFor, sampleAt } from "../sample";
import {
  roomAtOnceMoment,
  roomSurprisedAtMs,
  surpriseRoomMoment,
} from "./made_over";

/** The guest room as a game finds it: bare walls and a floor. */
const BARE: ShortDecor = { walls: "paint", floor: "boards" };

/** A room Surprise me might roll: walls, a floor, a rug, a wall thing and a bed. */
const ROLLED: ShortDecor = {
  walls: { id: "stripes", dye: "pink" },
  floor: "checkers",
  hanging: "clock",
  rug: "shag",
  big: "bed",
};

/** Returns the moment Surprise me makes the bare room over into the rolled one in. */
function rolled(): Moment {
  return surpriseRoomMoment(decorOf(ROLLED), tapIn(BARE, ROLLED), FEEL);
}

/** Returns the frame a moment shows at a time. */
function at(moment: Moment, ms: number): MomentFrame {
  return sampleAt(moment, ms, frameFor());
}

describe("surpriseRoomMoment", () => {
  it("shows the new room from the tap", () => {
    expect(at(rolled(), 0).decor).toEqual(decorOf(ROLLED));
  });

  it("lands each thing the room holds in turn, back to front, 70 apart from 140", () => {
    const moment = rolled();

    expect(
      (["walls", "floor", "hanging", "rug", "big"] as const).map(
        (spot) => moment.spots[spot]?.keys.fade?.[1]?.atMs,
      ),
    ).toEqual([140, 210, 280, 350, 420]);
  });

  it("shows the walls and the floor faintly and hides the rest until each lands", () => {
    const frame = at(rolled(), 100);

    expect([
      frame.spots.walls.fade,
      frame.spots.floor.fade,
      frame.spots.hanging.fade,
      frame.spots.rug.fade,
      frame.spots.big.fade,
    ]).toEqual([0.75, 0.75, 1, 1, 1]);
  });

  it("moves no spot the room leaves bare", () => {
    expect(Object.keys(rolled().spots)).toEqual([
      "walls",
      "floor",
      "hanging",
      "rug",
      "big",
    ]);
  });

  it("shuts the eyes until 640, then is happy until the last thing has settled and 70 more", () => {
    expect(rolled().faces).toEqual([
      { atMs: 0, face: "blink" },
      { atMs: 640, face: "happy" },
      { atMs: 140 + 5 * 70 + 190 + 380, face: "rest" },
    ]);
  });

  it("is over as its eyes come to rest", () => {
    expect(rolled().untilMs).toBe(1060);
  });

  it("sounds as it starts", () => {
    expect(rolled().cues).toEqual([
      { kind: "play", atMs: 0, sound: "surprise" },
    ]);
  });

  it("stands a bare room's walls and floor in, the eyes happy from 640 until 850", () => {
    const moment = surpriseRoomMoment(decorOf(BARE), tapIn(ROLLED, BARE), FEEL);

    expect([Object.keys(moment.spots), moment.faces, moment.untilMs]).toEqual([
      ["walls", "floor"],
      [
        { atMs: 0, face: "blink" },
        { atMs: 640, face: "happy" },
        { atMs: 850, face: "rest" },
      ],
      850,
    ]);
  });
});

describe("roomSurprisedAtMs", () => {
  it.each([
    { name: "the bare room", room: BARE, ms: 140 + 2 * 70 + 190 },
    { name: "the rolled room", room: ROLLED, ms: 140 + 5 * 70 + 190 },
  ])(
    "makes $name over once its last thing has landed and a gap more, at $ms",
    ({ room, ms }) => {
      expect(roomSurprisedAtMs(decorOf(room), FEEL)).toBe(ms);
    },
  );
});

describe("roomAtOnceMoment", () => {
  it.each(["restart", "undo", "surprise"] as const)(
    "shows the room %s leads to at once, sounding",
    (how) => {
      const moment = roomAtOnceMoment(how, tapIn(ROLLED, BARE), FEEL);

      expect([moment.untilMs, at(moment, 0).decor, moment.cues]).toEqual([
        0,
        decorOf(BARE),
        [{ kind: "play", atMs: 0, sound: how }],
      ]);
    },
  );
});
