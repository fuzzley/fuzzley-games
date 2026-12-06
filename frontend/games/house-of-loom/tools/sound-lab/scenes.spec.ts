import shipped from "../../src/scene/sounds/sprite.json";
import { SOUND_NAMES } from "../../src/view/sounds/sounds";
import { PLAYS } from "./plays";
import { SCENES } from "./scenes";

/** The 10 listening reels, in order. */
const EXPECTED_SCENES = [
  "Getting dressed",
  "The fur",
  "Hold to charge",
  "A request",
  "A picture",
  "Surprise and undo",
  "On and off",
  "Decorating a room",
  "A room answers",
  "The wish ladder",
] as const;

describe("PLAYS", () => {
  it("describes every sound of the view's, each once, in order, with non-empty text", () => {
    expect(Object.keys(PLAYS)).toEqual(SOUND_NAMES);
    expect(
      SOUND_NAMES.filter((name) => PLAYS[name].trim().length === 0),
    ).toEqual([]);
  });
});

describe("SCENES", () => {
  it("holds all 10 listening reels in order", () => {
    expect(SCENES.map(({ name }) => name)).toEqual(EXPECTED_SCENES);
  });

  it("orders each scene's cues chronologically from 0 or later with at least one cue", () => {
    expect(
      SCENES.map(({ name, cues }) => ({
        name,
        nonEmpty: cues.length > 0,
        ordered: cues.every(
          ({ at }, i) => at >= (i === 0 ? 0 : (cues[i - 1]?.at ?? 0)),
        ),
      })),
    ).toEqual(
      SCENES.map(({ name }) => ({ name, nonEmpty: true, ordered: true })),
    );
  });

  it("plays only the sounds the game's sprite holds", () => {
    const made = new Set(Object.keys(shipped.spritemap));

    expect(
      SCENES.map(({ name, cues }) => ({
        name,
        unmade: cues.filter(({ sound }) => !made.has(sound)),
      })),
    ).toEqual(SCENES.map(({ name }) => ({ name, unmade: [] })));
  });

  it("raises a step's semitones into cents, leaving detune off unraised steps", () => {
    const gettingDressed = SCENES.find(
      ({ name }) => name === "Getting dressed",
    );

    expect(gettingDressed?.cues.slice(4, 7)).toStrictEqual([
      { at: 3.2, sound: "cling" },
      { at: 3.6, sound: "cling", detune: 200 },
      { at: 4, sound: "cling", detune: 400 },
    ]);
  });
});
