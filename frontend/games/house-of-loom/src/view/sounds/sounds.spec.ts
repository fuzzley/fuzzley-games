import type { AnswerSound } from "../../rules/catalog/room_things";
import { designSounds } from "../../testing/design_files";
import { SOUND_NAMES, type SoundName } from "./sounds";

describe("SOUND_NAMES", () => {
  it("names the design's 74 sounds, in the order its sprite holds them", () => {
    expect(SOUND_NAMES).toHaveLength(74);
    expect(SOUND_NAMES).toEqual(designSounds());
  });

  it("names the sound of each way a room thing answers a tap", () => {
    expectTypeOf<`answer-${AnswerSound}`>().toExtend<SoundName>();
  });
});
