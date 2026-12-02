import type { Judged } from "@fz/dress-up/rules/wishes";
import { designPart } from "../../../testing/design_files";
import { tapOn } from "../../../testing/taps";
import { BEACH_DAY } from "../../../testing/visits";
import { FEEL } from "../feel";
import type { Moment } from "../moment";
import { frameFor, sampleAt } from "../sample";
import { DONE_FLUFF_DYES, type Judging, doneAtOnce, doneMoment } from "./done";

/** The look Beach day is done in, every wish granted. */
const SUNNY = {
  cut: "curly",
  dye: "coral",
  hat: "sunHat",
  glasses: "shades",
  backdrop: "beach",
} as const;

/** The stage as Done is tapped. */
const STAGE = tapOn(SUNNY, SUNNY);

/** Returns Beach day judged with some of its wishes granted, its gift woven where it says. */
function judging(stars: 0 | 1 | 3, woven: boolean): Judging {
  const judged: Judged = {
    granted: [stars > 0, stars > 1, stars > 2],
    stars,
  };
  return {
    kind: "judged",
    visit: BEACH_DAY,
    judged,
    gift: woven ? BEACH_DAY.gift : undefined,
  };
}

/** Returns where a moment has the fuzzball at a time. */
function bodyAt(moment: Moment, ms: number): { y: number; squash: number } {
  const { y, squash } = sampleAt(moment, ms, frameFor()).body;
  return { y, squash };
}

/** Returns the sounds a moment plays, each with its time. */
function soundsOf(moment: Moment): readonly string[] {
  return moment.cues.map((cue) => `${cue.sound}@${String(cue.atMs)}`);
}

describe("doneMoment", () => {
  it.each([50, 150, 250])("crouches 8% over 300, trembling: at %i", (ms) => {
    const squash = bodyAt(
      doneMoment(judging(3, false), STAGE, FEEL),
      ms,
    ).squash;

    // Traced half a frame apart, within a thousandth of the sketch's.
    expect(
      Math.abs(
        squash -
          (1 - 0.08 * (1 - (1 - ms / 300) ** 3) + 0.006 * Math.sin(ms / 14)),
      ),
    ).toBeLessThan(0.001);
  });

  it.each([0.25, 0.5, 0.75])(
    "jumps 48 units at the top of a jump over 420 from the crouch: a share %f through it",
    (share) => {
      const y = bodyAt(
        doneMoment(judging(3, false), STAGE, FEEL),
        300 + share * 420,
      ).y;

      expect(Math.abs(y + 48 * 4 * share * (1 - share))).toBeLessThan(0.1);
    },
  );

  it("stretches 6% at the top of its jump", () => {
    expect(
      bodyAt(doneMoment(judging(3, false), STAGE, FEEL), 300 + 210).squash,
    ).toBeCloseTo(1.06);
  });

  it("lands from its jump with a wobble, squashing 16% over 320", () => {
    expect(
      doneMoment(judging(3, false), STAGE, FEEL).body.squash?.at(-1),
    ).toEqual({
      atMs: 720,
      ms: 320,
      to: 1 - 0.16,
      easing: "wobble",
    });
  });

  it("jumps where no wish is granted too", () => {
    expect(
      bodyAt(doneMoment(judging(0, false), STAGE, FEEL), 510).y,
    ).toBeCloseTo(-48, 1);
  });

  it("is wide-eyed as it crouches, then happy from its jump until 200 after the last star is due", () => {
    expect(doneMoment(judging(1, false), STAGE, FEEL).faces).toEqual([
      { atMs: 0, face: "wide" },
      { atMs: 300, face: "happy" },
      { atMs: 900 + 260 + 3 * 300 + 200, face: "rest" },
    ]);
  });

  it("rests its eyes from its jump where no wish is granted", () => {
    expect(doneMoment(judging(0, false), STAGE, FEEL).faces).toEqual([
      { atMs: 0, face: "wide" },
      { atMs: 300, face: "rest" },
    ]);
  });

  it("flings 2 bursts of fluff as it jumps, more for each star", () => {
    const fluff = doneMoment(judging(3, false), STAGE, FEEL).effects.map(
      (effect) =>
        effect.kind === "fluff"
          ? [effect.atMs, effect.at, effect.count, effect.seed]
          : effect.kind,
    );

    expect(fluff).toEqual([
      [300, [0, 40], 8 + 3 * 5, 77],
      [360, [0, 20], 6 + 3 * 3, 91],
    ]);
  });

  it("flings no fluff where no wish is granted", () => {
    expect(doneMoment(judging(0, false), STAGE, FEEL).effects).toEqual([]);
  });

  it("flings fluff in the dyes the sketch's count() hands its taDa()", () => {
    expect(
      designPart("sketch/room/game.mjs", "function count(", "}"),
    ).toContain(
      `const colors = [${DONE_FLUFF_DYES.map((dye) => `"${dye}"`).join(", ")}].map(`,
    );
  });

  it("raises the card 900 after the tap, over 260", () => {
    expect(doneMoment(judging(3, false), STAGE, FEEL).card).toEqual({
      fromMs: 900,
      untilMs: 1160,
      litMs: [1280, 1580, 1880],
      giftMs: undefined,
    });
  });

  it("lights each star earned on the card as its sound plays", () => {
    expect(doneMoment(judging(1, false), STAGE, FEEL).card?.litMs).toEqual([
      1280,
    ]);
  });

  it("sounds the ta-da, then each star earned 300 apart once the card is up", () => {
    expect(soundsOf(doneMoment(judging(3, false), STAGE, FEEL))).toEqual([
      "ta-da@0",
      "star-1@1280",
      "star-2@1580",
      "star-3@1880",
    ]);
  });

  it("sounds a star not earned as a miss", () => {
    expect(soundsOf(doneMoment(judging(1, false), STAGE, FEEL))).toEqual([
      "ta-da@0",
      "star-1@1280",
      "no-star@1580",
      "no-star@1880",
    ]);
  });

  it("clacks the loom after the last star, then shows the gift on the card", () => {
    const moment = doneMoment(judging(1, true), STAGE, FEEL);

    expect([soundsOf(moment).slice(-2), moment.card?.giftMs]).toEqual([
      ["loom@2320", "gift@2940"],
      2940,
    ]);
  });

  it("is over once the gift shows", () => {
    expect(doneMoment(judging(1, true), STAGE, FEEL).untilMs).toBe(2940);
  });

  it("is over once its eyes rest where no gift is woven", () => {
    expect(doneMoment(judging(3, false), STAGE, FEEL).untilMs).toBe(2260);
  });
});

describe("doneAtOnce", () => {
  it("shows the card at once, its stars and the gift as in Full motion", () => {
    expect(doneAtOnce(judging(1, true), STAGE, FEEL).card).toEqual({
      fromMs: 0,
      untilMs: 0,
      litMs: [1280],
      giftMs: 2940,
    });
  });

  it("moves nothing and flings nothing", () => {
    const moment = doneAtOnce(judging(3, true), STAGE, FEEL);

    expect([moment.body, moment.effects]).toEqual([{}, []]);
  });

  it("makes the faces and plays the sounds of Full motion", () => {
    const full = doneMoment(judging(3, true), STAGE, FEEL);
    const less = doneAtOnce(judging(3, true), STAGE, FEEL);

    expect([less.faces, less.cues]).toEqual([full.faces, full.cues]);
  });
});
