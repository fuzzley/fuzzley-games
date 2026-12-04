import type { Judged } from "../../../rules/judge/judged";
import { designPart, designText } from "../../../testing/design_files";
import { lookOf } from "../../../testing/looks";
import { MomentDraft, stillMoment } from "../build";
import { FEEL } from "../feel";
import type { Moment } from "../moment";
import { frameFor, sampleAt } from "../sample";
import { cheered } from "./cheer";

/** The plain fuzzball standing still. */
const STILL = stillMoment({ look: lookOf({}), decor: undefined }, FEEL);

/** A visit with 1 of its 3 wishes granted. */
const ONE: Judged = { granted: [true, false, false], stars: 1 };

/** A visit with all 3 of its wishes granted. */
const ALL: Judged = { granted: [true, true, true], stars: 3 };

/** When a wish granted by a change that lands at the tap is cheered. */
const CHEER_AT = FEEL.cheerAfterMs;

/** When its hop begins. */
const HOP_AT = CHEER_AT + FEEL.cheerCrouchMs;

/** Returns where a moment has the fuzzball at a time. */
function bodyAt(moment: Moment, ms: number): { y: number; squash: number } {
  const { y, squash } = sampleAt(moment, ms, frameFor()).body;
  return { y, squash };
}

/** Returns the sounds a moment plays, each with its time. */
function soundsOf(moment: Moment): readonly string[] {
  return moment.cues.map((cue) => `${cue.sound}@${String(cue.atMs)}`);
}

describe("cheered", () => {
  it("crouches 4% over the 40 before its hop, a while after the change lands", () => {
    const moment = cheered(STILL, 1, ONE, 0, FEEL, "full");

    expect(bodyAt(moment, CHEER_AT + 39.9).squash).toBeCloseTo(0.96);
  });

  it.each([0.25, 0.5, 0.75])(
    "hops 20 units at the top of a hop over 300: a share %f through it",
    (share) => {
      const moment = cheered(STILL, 1, ONE, 0, FEEL, "full");

      // Traced half a frame apart, within a tenth of a unit of the sketch's.
      expect(
        Math.abs(
          bodyAt(moment, HOP_AT + share * 300).y + 20 * 4 * share * (1 - share),
        ),
      ).toBeLessThan(0.1);
    },
  );

  it("stands at its full height as it hops", () => {
    const moment = cheered(STILL, 1, ONE, 0, FEEL, "full");

    expect(bodyAt(moment, HOP_AT + 150).squash).toBe(1);
  });

  it("wobbles 5% as it lands, over 260", () => {
    const moment = cheered(STILL, 1, ONE, 0, FEEL, "full");

    expect(moment.body.squash?.at(-1)).toEqual({
      atMs: HOP_AT + 300,
      ms: 260,
      to: 1.05,
      easing: "wobble",
    });
  });

  it("is happy from when it is cheered for 660, as the sketch's wish() keeps it", () => {
    expect(cheered(STILL, 1, ONE, 0, FEEL, "full").faces).toEqual([
      { atMs: CHEER_AT, face: "happy" },
      { atMs: CHEER_AT + 660, face: "rest" },
    ]);
  });

  it("widens a ring from the fuzzball's middle as its hop begins", () => {
    expect(cheered(STILL, 1, ONE, 0, FEEL, "full").effects).toEqual([
      {
        kind: "ring",
        atMs: HOP_AT,
        at: [0, 0],
        from: 90,
        to: 150,
        lifeMs: 320,
      },
    ]);
  });

  it("rings as its hop begins and from the fuzzball's middle, as the sketch's wish() does", () => {
    expect(
      designPart("sketch/room/motion.mjs", "export function wish(", "}"),
    ).toContain(`fx: ring(ms - ${String(FEEL.cheerCrouchMs)}, [0, 0],`);
  });

  it("cheers a wish as long after the change lands as the sketch's CHEER_AFTER", () => {
    expect(designText("sketch/room/game.mjs")).toContain(
      `const CHEER_AFTER = ${String(FEEL.cheerAfterMs)};`,
    );
  });

  it("cheers from when the change lands", () => {
    expect(soundsOf(cheered(STILL, 1, ONE, 330, FEEL, "full"))).toEqual([
      `wish-1@${String(330 + CHEER_AT)}`,
    ]);
  });

  it("rings the bell of how many wishes each leaves granted, a gap apart, then the chord where they leave all 3", () => {
    expect(soundsOf(cheered(STILL, 2, ALL, 0, FEEL, "full"))).toEqual([
      "wish-2@200",
      "wish-3@440",
      "perfect@880",
    ]);
  });

  it("sounds no chord where a wish is still to grant", () => {
    const twoOfThree: Judged = { granted: [true, true, false], stars: 2 };

    expect(soundsOf(cheered(STILL, 2, twoOfThree, 0, FEEL, "full"))).toEqual([
      "wish-1@200",
      "wish-2@440",
    ]);
  });

  it("is happy from the first wish cheered until a while after the last", () => {
    expect(cheered(STILL, 2, ALL, 0, FEEL, "full").faces).toEqual([
      { atMs: CHEER_AT, face: "happy" },
      { atMs: CHEER_AT + 240, face: "happy" },
      { atMs: CHEER_AT + 240 + 660, face: "rest" },
    ]);
  });

  it("hops the next wish's hop from where the last left the fuzzball", () => {
    const moment = cheered(STILL, 2, ALL, 0, FEEL, "full");
    const second = HOP_AT + 240;

    expect(bodyAt(moment, second).y).toBeCloseTo(
      bodyAt(moment, second - 0.01).y,
      1,
    );
  });

  it("hops from where the moment beneath has the fuzzball and lands it", () => {
    const draft = new MomentDraft({ look: lookOf({}), decor: undefined }, FEEL);
    draft.body.of("y").jump(0, -10);
    const moment = cheered(draft.finish(), 1, ONE, 0, FEEL, "full");

    expect([bodyAt(moment, HOP_AT).y, bodyAt(moment, HOP_AT + 300).y]).toEqual([
      -10, 0,
    ]);
  });

  it("only makes the eyes happy and rings the bells with Less motion", () => {
    const moment = cheered(STILL, 1, ONE, 0, FEEL, "less");

    expect([moment.body, moment.effects, soundsOf(moment)]).toEqual([
      {},
      [],
      ["wish-1@200"],
    ]);
  });

  it("is happy as long with Less motion", () => {
    expect(cheered(STILL, 1, ONE, 0, FEEL, "less").faces).toEqual(
      cheered(STILL, 1, ONE, 0, FEEL, "full").faces,
    );
  });

  it("is over once the last wish's eyes rest", () => {
    expect(cheered(STILL, 1, ONE, 0, FEEL, "full").untilMs).toBe(
      CHEER_AT + 660,
    );
  });

  it("throws where the visit grants fewer wishes than the change does", () => {
    expect(() => cheered(STILL, 2, ONE, 0, FEEL, "full")).toThrow(RangeError);
  });
});
