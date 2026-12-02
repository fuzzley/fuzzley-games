import { lookOf } from "../../../testing/looks";
import { stillMoment } from "../build";
import { FEEL } from "../feel";
import type { Moment } from "../moment";
import { frameFor, sampleAt } from "../sample";
import { minded, sighed } from "./minds";

/** The plain fuzzball standing still. */
const STILL = stillMoment({ look: lookOf({}), decor: undefined }, FEEL);

/** When a visitor minds a change that lands at 330. */
const MINDS_AT = 330 + FEEL.mindAfterMs;

/** Returns the sounds a moment plays, each with its time. */
function soundsOf(moment: Moment): readonly string[] {
  return moment.cues.map((cue) => `${cue.sound}@${String(cue.atMs)}`);
}

describe("minded", () => {
  it("crosses its eyes 120 after the change lands, for 700", () => {
    expect(minded(STILL, 330, FEEL, "full").faces).toEqual([
      { atMs: MINDS_AT, face: "cross" },
      { atMs: MINDS_AT + 700, face: "rest" },
    ]);
  });

  it("sounds its dislike as its eyes cross", () => {
    expect(soundsOf(minded(STILL, 330, FEEL, "full"))).toEqual([
      `dislike@${String(MINDS_AT)}`,
    ]);
  });

  it.each([20, 70, 150, 300])(
    "shakes 7 degrees each way, a swing every 180, dying away over 360: at %i",
    (since) => {
      const moment = minded(STILL, 330, FEEL, "full");
      const turn = sampleAt(moment, MINDS_AT + since, frameFor()).body.turn;

      // Traced half a frame apart, within a tenth of a degree of the sketch's.
      expect(
        Math.abs(
          turn - 7 * Math.sin((2 * Math.PI * since) / 180) * (1 - since / 360),
        ),
      ).toBeLessThan(0.1);
    },
  );

  it("stands straight once its shake has died away", () => {
    const moment = minded(STILL, 330, FEEL, "full");

    // Past its end, off the swing's zeros, where a shake still playing turns.
    expect(sampleAt(moment, MINDS_AT + 400, frameFor()).body.turn).toBe(0);
  });

  it("crosses its eyes and sounds its dislike with Less motion, without a shake", () => {
    const moment = minded(STILL, 0, FEEL, "less");

    expect([moment.body, moment.faces, soundsOf(moment)]).toEqual([
      {},
      [
        { atMs: FEEL.mindAfterMs, face: "cross" },
        { atMs: FEEL.mindAfterMs + 700, face: "rest" },
      ],
      [`dislike@${String(FEEL.mindAfterMs)}`],
    ]);
  });

  it("is over once its eyes rest", () => {
    expect(minded(STILL, 330, FEEL, "full").untilMs).toBe(MINDS_AT + 700);
  });
});

describe("sighed", () => {
  it("sighs as the change lands", () => {
    expect(soundsOf(sighed(STILL, 330, FEEL))).toEqual(["wish-off@330"]);
  });

  it("moves nothing", () => {
    const moment = sighed(STILL, 330, FEEL);

    expect([moment.body, moment.faces]).toEqual([{}, []]);
  });
});
