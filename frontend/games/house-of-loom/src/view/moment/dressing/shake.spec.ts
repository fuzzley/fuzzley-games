import { tapOn } from "../../../testing/taps";
import { FEEL } from "../feel";
import type { MomentFrame } from "../moment";
import { frameFor, sampleAt } from "../sample";
import { shakeMoment } from "./shake";

/** The moment a fuzzball shakes off a star and a daisy in. */
const SHAKE = shakeMoment(tapOn({ clingers: ["star", "daisy"] }, {}), FEEL);

/** Returns the frame the shake shows at a time. */
function at(ms: number): MomentFrame {
  return sampleAt(SHAKE, ms, frameFor());
}

describe("shakeMoment", () => {
  it("keeps the clingers on until 150 after the tap", () => {
    expect([
      at(149).look.clingers.length,
      at(150).look.clingers.length,
    ]).toEqual([2, 0]);
  });

  it.each([30, 100, 200, 300])(
    "leans 9 degrees one way and the other, dying away over 380: at %i",
    (ms) => {
      // Traced half a frame apart, within a fifth of a degree of the sketch's.
      expect(
        Math.abs(at(ms).body.turn - 9 * Math.sin(ms / 24) * (1 - ms / 380)),
      ).toBeLessThan(0.2);
    },
  );

  it("stands still once its shake has died away", () => {
    expect(at(380).body.turn).toBeCloseTo(0, 12);
  });

  it("shuts its eyes for 400", () => {
    expect([at(0).face, at(399).face, at(400).face]).toEqual([
      "blink",
      "blink",
      "rest",
    ]);
  });

  it("sounds each clinger coming off, 70 apart from 90", () => {
    expect(SHAKE.cues).toEqual([
      { kind: "play", atMs: 90, sound: "cling-off" },
      { kind: "play", atMs: 160, sound: "cling-off" },
    ]);
  });

  it("sounds no more than 3 clingers coming off", () => {
    const moment = shakeMoment(
      tapOn({ clingers: ["star", "daisy", "star", "daisy", "star"] }, {}),
      FEEL,
    );

    expect(moment.cues.map((cue) => cue.atMs)).toEqual([90, 160, 230]);
  });
});
