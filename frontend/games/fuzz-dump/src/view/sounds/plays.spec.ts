import type { RestRecord, ShakeRecord } from "../../rules/game/records";
import type { PlayEvent } from "../../rules/play/events";
import { stepOf } from "../../rules/play/steps";
import { PINNED_TIMING } from "../../rules/timing";
import { playOfCue, soundOfEvent } from "./plays";
import type { SoundName } from "./sounds";

/** Returns the record of a clump that came to rest after the player dropped it some rows, 0 for one that fell by itself. */
function restAfter(dropped: number): RestRecord {
  return {
    placed: [],
    dropped,
    waves: [],
    levelBefore: 1,
    levelAfter: 1,
    over: false,
  };
}

/** A shake that moved nothing. */
const STILL_SHAKE: ShakeRecord = {
  falls: [],
  rows: [],
  cleared: [],
  settle: [],
  score: 0,
  holesBefore: 0,
};

/** Describes an event of the play, what it is in words, and the sound the scene plays for it. */
interface EventCase {
  readonly what: string;
  readonly event: PlayEvent;
  readonly sound: SoundName;
}

/** When a rest or a shake comes, and how long the pile is busy after. */
const AT = { at: stepOf(0), busyUntil: stepOf(0), timing: PINNED_TIMING };

describe("soundOfEvent()", () => {
  it.each([
    { what: "a clump coming in from the crowd", fromPocket: false },
    {
      what: "a clump coming out of the pocket, which the pocket's own sound brings",
      fromPocket: true,
    },
  ])("plays nothing for $what", ({ fromPocket }) => {
    expect(
      soundOfEvent({ type: "arrived", shape: "tee", fromPocket }),
    ).toBeNull();
  });

  it("plays nothing for a row the clump falls by itself, so only a move down steps", () => {
    expect(soundOfEvent({ type: "stepped", byItself: true })).toBeNull();
  });

  it.each<EventCase>([
    {
      what: "a move of a column",
      event: { type: "moved", by: -1 },
      sound: "move",
    },
    {
      what: "a turn with room",
      event: { type: "turned", nudge: { x: 0, y: 0 } },
      sound: "turn",
    },
    {
      what: "a turn squeezed a column over",
      event: { type: "turned", nudge: { x: 1, y: 0 } },
      sound: "squeeze",
    },
    {
      what: "a turn squeezed a row up",
      event: { type: "turned", nudge: { x: 0, y: -1 } },
      sound: "squeeze",
    },
    {
      what: "a move or a turn with no room",
      event: { type: "refused" },
      sound: "refuse",
    },
    { what: "a move down", event: { type: "stepped" }, sound: "step" },
    {
      what: "a clump the player dropped coming to rest",
      event: { type: "rested", record: restAfter(5), ...AT },
      sound: "drop",
    },
    {
      what: "a clump coming to rest on its own",
      event: { type: "rested", record: restAfter(0), ...AT },
      sound: "land",
    },
    {
      what: "a shake",
      event: { type: "shook", record: STILL_SHAKE, ...AT },
      sound: "shake",
    },
    {
      what: "a clump tucked away",
      event: { type: "pocketed", swapped: false },
      sound: "pocket",
    },
    {
      what: "a clump swapped",
      event: { type: "pocketed", swapped: true },
      sound: "pocket",
    },
    {
      what: "the meter filling",
      event: { type: "meterFull" },
      sound: "static-full",
    },
    {
      what: "a new level",
      event: { type: "level", level: 2, newShapes: false },
      sound: "level",
    },
    {
      what: "a level bringing new shapes",
      event: { type: "level", level: 3, newShapes: true },
      sound: "arrive",
    },
    {
      what: "the pile nearing the rim",
      event: { type: "nearRim", near: true },
      sound: "worry",
    },
    {
      what: "the pile getting clear of the rim",
      event: { type: "nearRim", near: false },
      sound: "relief",
    },
    {
      what: "the game ending",
      event: {
        type: "over",
        at: stepOf(900),
        byRest: true,
        timing: PINNED_TIMING,
      },
      sound: "over",
    },
  ])('plays "$sound" for $what', ({ event, sound }) => {
    expect(soundOfEvent(event)).toBe(sound);
  });
});

describe("playOfCue()", () => {
  it("plays a cue with no rung at its own pitch", () => {
    expect(playOfCue({ atMs: 120, sound: "crackle" })).toEqual({
      sound: "crackle",
      cents: 0,
    });
  });

  it.each(["row-1", "row-2", "row-3", "row-4"] as const)(
    "raises %s up the chain's ladder, the house's, a step for each wave of a chain before it",
    (sound) => {
      const plays = [1, 2, 3, 4, 5].map((rung) =>
        playOfCue({ atMs: 0, sound, rung }),
      );

      expect(plays).toEqual(
        [0, 200, 400, 700, 1200].map((cents) => ({ sound, cents })),
      );
    },
  );

  it("raises a hop up the key's steps, the design's ladder, a step for each fuzzball before it along a row", () => {
    const cents = [1, 2, 3, 4, 5, 6, 7, 8].map(
      (rung) => playOfCue({ atMs: 0, sound: "hop", rung }).cents,
    );

    expect(cents).toEqual([0, 200, 400, 700, 900, 1200, 1400, 1600]);
  });

  it("holds a cue past the top of its ladder at the top", () => {
    expect(playOfCue({ atMs: 0, sound: "hop", rung: 12 }).cents).toBe(1600);
  });
});
