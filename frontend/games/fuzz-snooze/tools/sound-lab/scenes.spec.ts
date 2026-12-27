import { SOUNDS } from "../../src/view/sounds/sounds";
import { PLAYS } from "./plays";
import { SCENES } from "./scenes";

/** Returns a scene's cues, by the scene's name, each written as when it plays, in whole milliseconds, and its sound. */
function linesOf(scene: string): string[] {
  const cues = SCENES.find(({ name }) => name === scene)?.cues ?? [];
  return cues.map(
    ({ at, sound }) => `${String(Math.round(at * 1000))} ${sound}`,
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
  it("are a run of 8 wakes, a jolt's chain, a wave cleared and an end with a new best", () => {
    expect(SCENES.map(({ name }) => name)).toEqual([
      "A run of 8 wakes",
      "A jolt's chain",
      "A wave cleared",
      "The end, with a new best",
    ]);
  });

  it("play a run of wakes up all 8 notes, each spark sent up once the last has woken its sleeper", () => {
    expect(linesOf("A run of 8 wakes")).toEqual([
      "150 spark",
      "650 wake-1",
      "700 spark",
      "1200 wake-2",
      "1250 spark",
      "1750 wake-3",
      "1800 spark",
      "2300 wake-4",
      "2350 spark",
      "2850 wake-5",
      "2900 spark",
      "3400 wake-6",
      "3450 spark",
      "3950 wake-7",
      "4000 spark",
      "4500 wake-8",
    ]);
  });

  it("play a jolt's chain up the notes by itself, 4 steps from one pass of the static to the next", () => {
    expect(linesOf("A jolt's chain")).toEqual([
      "100 ready",
      "1000 jolt",
      "1000 wake-1",
      "1067 wake-2",
      "1067 wake-3",
      "1133 wake-4",
      "1133 wake-5",
      "1200 wake-6",
      "1267 wake-7",
    ]);
  });

  it("play a wave cleared as its last sleeper wakes, the last 3 rocking before, and the next flock in after the gap", () => {
    expect(linesOf("A wave cleared")).toEqual([
      "100 rock",
      "550 rock",
      "1000 rock",
      "100 spark",
      "600 wake-1",
      "650 spark",
      "1150 wake-2",
      "1200 spark",
      "1700 wake-3",
      "1700 cleared",
      "3300 wave",
    ]);
  });

  it("play the end with its lullaby, then the new best", () => {
    expect(linesOf("The end, with a new best")).toEqual([
      "100 low",
      "2000 over",
      "3500 best",
    ]);
  });
});
