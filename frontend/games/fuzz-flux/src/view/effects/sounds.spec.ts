import { keysOf } from "@fz/core/records";
import { FEEL } from "../timeline/config/feel";
import { LADDERED, takesOf } from "./ladder";
import { CHEERS, GAPPED, SOUNDS } from "./sounds";

/** Pinned base sound names in sprite order (chords are played from `note` on rungs). */
const BASE_SOUNDS = [
  "pick",
  "swap",
  "refuse",
  "land",
  "note",
  "pop",
  "born-dasher",
  "born-puffer",
  "born-wisp",
  "born-frizz",
  "dash",
  "puff",
  "wisp",
  "zap",
  "frizz",
  "pair",
  "big-puff",
  "knock-3",
  "knock-2",
  "knock-1",
  "break",
  "cage",
  "yip",
  "dust",
  "burr-off",
  "burr-spread",
  "bed",
  "gust",
  "shuffle",
  "tick",
  "goal",
  "low",
  "chirp-1",
  "chirp-2",
  "chirp-3",
  "chirp-4",
  "encore",
  "win",
  "star-1",
  "star-2",
  "star-3",
  "lose",
  "hint",
  "button",
] as const;

/** Returns the sprite entries for a base sound: a laddered sound's takes, or the sound itself. */
function spriteEntriesOf(name: string): readonly string[] {
  const laddered = LADDERED.find((sound) => sound === name);
  return laddered === undefined
    ? [name]
    : takesOf(laddered).map(({ sound }) => sound);
}

/** Pinned wave numbers at which each board cheer plays. */
const PINNED_CHEERS = {
  "chirp-1": 3,
  "chirp-2": 5,
  "chirp-3": 7,
  "chirp-4": 9,
} as const satisfies Readonly<Record<keyof typeof CHEERS, number>>;

describe("SOUNDS", () => {
  it("names all 53 sprite entries in pinned order, expanding each laddered sound to its takes", () => {
    expect(SOUNDS).toEqual(BASE_SOUNDS.flatMap(spriteEntriesOf));
    expect(SOUNDS).toHaveLength(53);
  });
});

describe("GAPPED", () => {
  it("names each of the feel's sounds' gaps, and nothing else", () => {
    expect(new Set(Object.values(GAPPED))).toEqual(
      new Set(keysOf(FEEL).filter((field) => field.endsWith("SoundGapMs"))),
    );
  });
});

describe("CHEERS", () => {
  it("plays each board cheer at its pinned wave", () => {
    expect(CHEERS).toEqual(PINNED_CHEERS);
  });
});
