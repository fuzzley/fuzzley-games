import type { LabCue } from "@fz/dev/sound-lab-page";
import { SOUNDS, type SoundName } from "../../src/view/sounds/sounds";
import { PLAYS } from "./plays";
import { SCENES } from "./scenes";

/** Returns the cues of a scene of the lab, by its name, or none for a scene it lacks. */
function cuesOf(scene: string): readonly LabCue<SoundName>[] {
  return SCENES.find(({ name }) => name === scene)?.cues ?? [];
}

/**
 * Returns a scene's cues, by the scene's name, each written as when it
 * plays, in whole milliseconds, its sound, how far it is raised, in cents,
 * and how loud it plays, the last two where given.
 */
function linesOf(scene: string): string[] {
  return cuesOf(scene).map(
    ({ at, sound, detune, volume }) =>
      `${String(Math.round(at * 1000))} ${sound}` +
      (detune === undefined ? "" : ` +${String(detune)}`) +
      (volume === undefined ? "" : ` x${String(volume)}`),
  );
}

describe("PLAYS", () => {
  it("says what plays every sound of the sprite, in the view's order", () => {
    expect({
      names: Object.keys(PLAYS),
      unsaid: SOUNDS.filter((name) => PLAYS[name].trim() === ""),
    }).toEqual({ names: SOUNDS, unsaid: [] });
  });
});

describe("SCENES", () => {
  it("are the design's four reels, in its order", () => {
    expect(SCENES.map(({ name }) => name)).toEqual([
      "A row",
      "Four rows and a chain",
      "A shake",
      "The end",
    ]);
  });

  it("play a row as the design's reel does, its fuzzballs hopping off 30 ms apart, wall to wall, each a step of the key higher", () => {
    expect(linesOf("A row")).toEqual([
      "100 move",
      "280 move",
      "460 move",
      "680 turn",
      "900 move",
      "1150 drop",
      "1360 crackle",
      "1620 row-1",
      "1640 hop x1",
      "1670 hop +200 x1",
      "1700 hop +400 x1",
      "1730 hop +700 x1",
      "1760 hop +900 x1",
      "1790 hop +1200 x1",
      "1820 hop +1400 x1",
      "1850 hop +1600 x1",
      "2120 land",
    ]);
  });

  it("play four rows and a chain as the design's reel does, the second wave's row a step higher and its hops softer", () => {
    expect(linesOf("Four rows and a chain")).toEqual([
      "100 drop",
      "300 crackle",
      "560 row-4",
      "600 hop x1",
      "630 hop +200 x1",
      "660 hop +400 x1",
      "690 hop +700 x1",
      "720 hop +900 x1",
      "750 hop +1200 x1",
      "780 hop +1400 x1",
      "810 hop +1600 x1",
      "1200 land",
      "1340 chain",
      "1560 crackle",
      "1820 row-1 +200",
      "1840 hop x0.9",
      "1870 hop +200 x0.9",
      "1900 hop +400 x0.9",
      "1930 hop +700 x0.9",
      "1960 hop +900 x0.9",
      "1990 hop +1200 x0.9",
      "2020 hop +1400 x0.9",
      "2050 hop +1600 x0.9",
      "2340 land",
    ]);
  });

  it("play a shake as the design's reel does, around its tumbles", () => {
    expect(
      linesOf("A shake").filter((line) => !line.includes(" tumble")),
    ).toEqual(["100 static-full", "1000 shake", "2020 row-2"]);
  });

  it("tumble a shake's 20 fuzzballs at the design's seeded times and loudness, on the key's first four steps", () => {
    const tumbles = cuesOf("A shake").filter(({ sound }) => sound === "tumble");

    expect({
      count: tumbles.length,
      first: tumbles[0],
      cents: tumbles.slice(0, 4).map(({ detune = 0 }) => detune),
      last: tumbles.at(-1)?.at,
    }).toEqual({
      count: 20,
      first: {
        at: expect.closeTo(1.0421354, 6) as unknown,
        sound: "tumble",
        volume: expect.closeTo(0.6273773, 6) as unknown,
      },
      cents: [0, 700, 400, 200],
      last: expect.closeTo(1.7818473, 6) as unknown,
    });
  });

  it("play the end as the design's reel does", () => {
    expect(linesOf("The end")).toEqual([
      "100 worry",
      "750 drop",
      "1300 drop",
      "1850 drop",
      "2350 over",
      "3700 best",
    ]);
  });
});
