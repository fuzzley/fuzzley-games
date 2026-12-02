import { isRecord } from "@fz/core/json";
import type { AnswerSound } from "../../rules/catalog/room_things";
import { designExport, designSounds } from "../../testing/design_files";
import { HELD_SOUNDS, SOUND_NAMES, type SoundName } from "./sounds";

/** The line the design's sound list gives a sound that rises while a finger is held. */
const HELD_LINE = "A finger is held on the fuzzball";

/** Returns the names of the sounds a list of the design's sounds gives the line of a finger held. */
function heldIn(sounds: unknown): string[] {
  if (!isRecord(sounds)) return [];
  return Object.keys(sounds).filter((name) => {
    const sound = sounds[name];
    return isRecord(sound) && sound["line"] === HELD_LINE;
  });
}

describe("SOUND_NAMES", () => {
  it("names the design's 74 sounds, in the order its sprite holds them", () => {
    expect(SOUND_NAMES).toHaveLength(74);
    expect(SOUND_NAMES).toEqual(designSounds());
  });

  it("names the sound of each way a room thing answers a tap", () => {
    expectTypeOf<`answer-${AnswerSound}`>().toExtend<SoundName>();
  });
});

describe("HELD_SOUNDS", () => {
  it("are the design's sounds that rise for as long as a finger stays down", async () => {
    const sounds = await designExport("sound/sounds.mjs", "SOUNDS");

    expect(heldIn(sounds)).toEqual([...HELD_SOUNDS]);
  });
});
