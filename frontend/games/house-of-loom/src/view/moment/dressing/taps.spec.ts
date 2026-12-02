import { tapOn } from "../../../testing/taps";
import { FEEL } from "../feel";
import { frameFor, sampleAt } from "../sample";
import { hopMoment, pictureMoment, refusalMoment } from "./taps";

/** The plain fuzzball on the stage as a tap lands. */
const STAGE = tapOn({}, {});

describe("hopMoment", () => {
  it.each([50, 150, 250])(
    "lifts the fuzzball 14 units at the top of a hop over 300: at %i",
    (ms) => {
      const t = ms / 300;

      // Traced half a frame apart, within a tenth of a unit of the sketch's.
      expect(
        Math.abs(
          sampleAt(hopMoment(STAGE, FEEL), ms, frameFor()).body.y +
            56 * t * (1 - t),
        ),
      ).toBeLessThan(0.1);
    },
  );

  it("is happy as it hops, and rests as it lands", () => {
    expect(hopMoment(STAGE, FEEL).faces).toEqual([
      { atMs: 0, face: "happy" },
      { atMs: 300, face: "rest" },
    ]);
  });

  it("sounds as it lands", () => {
    expect(hopMoment(STAGE, FEEL).cues).toEqual([
      { kind: "play", atMs: 300, sound: "hop" },
    ]);
  });

  it("cuts the charging sound short where it lets go of a hold too soon", () => {
    expect(hopMoment(tapOn({}, {}, { held: 1.2 }), FEEL).cues[0]).toEqual({
      kind: "stop",
      atMs: 0,
      sound: "charging",
    });
  });
});

describe("refusalMoment", () => {
  it.each([20, 80, 150])(
    "shakes the head 5 degrees one way and the other, dying away over 260: at %i",
    (ms) => {
      expect(
        Math.abs(
          sampleAt(refusalMoment(STAGE, FEEL), ms, frameFor()).body.turn -
            5 * Math.sin(ms / 28) * (1 - ms / 260),
        ),
      ).toBeLessThan(0.1);
    },
  );

  it("shuts the eyes for 300", () => {
    expect(refusalMoment(STAGE, FEEL).faces).toEqual([
      { atMs: 0, face: "blink" },
      { atMs: 300, face: "rest" },
    ]);
  });

  it("sounds a miss", () => {
    expect(refusalMoment(STAGE, FEEL).cues).toEqual([
      { kind: "play", atMs: 0, sound: "miss" },
    ]);
  });
});

describe("pictureMoment", () => {
  it("flashes the stage once, for 110", () => {
    expect(pictureMoment(STAGE, FEEL).effects).toEqual([
      { kind: "flash", atMs: 0, lifeMs: 110 },
    ]);
  });

  it("is happy for 520", () => {
    expect(pictureMoment(STAGE, FEEL).faces).toEqual([
      { atMs: 0, face: "happy" },
      { atMs: 520, face: "rest" },
    ]);
  });

  it("sounds its shutter, then its print as the flash ends", () => {
    expect(pictureMoment(STAGE, FEEL).cues).toEqual([
      { kind: "play", atMs: 0, sound: "shutter" },
      { kind: "play", atMs: 110, sound: "print" },
    ]);
  });
});
