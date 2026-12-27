import {
  FIELD_EVENT_KINDS,
  type FieldEventKind,
} from "../../rules/field/events";
import { type Feel, PINNED_FEEL } from "../feel";
import { FieldSounds } from "./field_sounds";
import { type SoundName, WAKE_SOUNDS } from "./sounds";

/** A feel whose run of wakes climbs on for a second after each. */
const FEEL: Feel = { ...PINNED_FEEL, ladderHoldsMs: 1000 };

/** The kinds of event that play a sound not named for them, or none. */
const APART: readonly FieldEventKind[] = ["wave", "wake", "arc"];

/** Returns the sound a wake plays at each time of play, in milliseconds. */
function wakesAt(
  sounds: FieldSounds,
  times: readonly number[],
): (SoundName | null)[] {
  return times.map((playMs) =>
    sounds.soundOf({ kind: "wake", count: 30 }, playMs, FEEL),
  );
}

describe("FieldSounds", () => {
  it.each(FIELD_EVENT_KINDS.filter((kind) => !APART.includes(kind)))(
    "plays %s its own sound",
    (kind) => {
      expect(new FieldSounds().soundOf({ kind, count: 0 }, 0, FEEL)).toBe(kind);
    },
  );

  it("plays nothing as static sets out, which the wake it brings is heard for", () => {
    expect(
      new FieldSounds().soundOf({ kind: "arc", count: 0 }, 0, FEEL),
    ).toBeNull();
  });

  it("plays each new wave's flock in but the first, which the start of the game is heard for", () => {
    const sounds = new FieldSounds();

    const played = [1, 2, 3].map((count) =>
      sounds.soundOf({ kind: "wave", count }, 0, FEEL),
    );

    expect(played).toEqual([null, "wave", "wave"]);
  });

  it("climbs a note with each wake of a run, and holds at the highest", () => {
    const times = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((wake) => wake * 500);

    expect(wakesAt(new FieldSounds(), times)).toEqual([
      ...WAKE_SOUNDS,
      "wake-8",
      "wake-8",
    ]);
  });

  it("climbs a note with each of several wakes heard at once", () => {
    expect(wakesAt(new FieldSounds(), [500, 500, 500])).toEqual([
      "wake-1",
      "wake-2",
      "wake-3",
    ]);
  });

  it("starts again from the lowest note once a wake comes later than the feel's hold after the last", () => {
    expect(wakesAt(new FieldSounds(), [0, 1000, 2001])).toEqual([
      "wake-1",
      "wake-2",
      "wake-1",
    ]);
  });

  it("climbs on over what else is heard between two wakes", () => {
    const sounds = new FieldSounds();
    wakesAt(sounds, [0]);

    sounds.soundOf({ kind: "spark", count: 0 }, 300, FEEL);

    expect(wakesAt(sounds, [600])).toEqual(["wake-2"]);
  });

  it("starts again from the lowest note in another game, whose time of play starts again too", () => {
    const sounds = new FieldSounds();
    wakesAt(sounds, [5000, 5500]);

    sounds.forget();

    expect(wakesAt(sounds, [100])).toEqual(["wake-1"]);
  });
});
