import type { AnswerSound } from "../../rules/catalog/room_things";
import { HELD_SOUNDS, SOUND_NAMES, type SoundName } from "./sounds";

/** Pinned 74 sound names in sprite order. */
const PINNED_SOUND_NAMES = [
  "tab",
  "button",
  "page",
  "undo",
  "restart",
  "lift",
  "miss",
  "hat-on",
  "hat-off",
  "glasses-on",
  "glasses-off",
  "neck-on",
  "neck-off",
  "face-on",
  "face-off",
  "cling",
  "cling-off",
  "seat-on",
  "seat-off",
  "backdrop",
  "cut",
  "dye",
  "pattern",
  "charge-1",
  "charge-2",
  "charge-3",
  "calm",
  "charging",
  "spark",
  "hop",
  "wish-1",
  "wish-2",
  "wish-3",
  "wish-off",
  "dislike",
  "perfect",
  "bell",
  "hello",
  "ta-da",
  "star-1",
  "star-2",
  "star-3",
  "no-star",
  "gift",
  "goodbye",
  "shutter",
  "print",
  "save",
  "delete",
  "surprise",
  "house",
  "door",
  "paint",
  "floor-on",
  "rug-on",
  "rug-off",
  "window-on",
  "hang",
  "above-on",
  "place",
  "place-off",
  "loom",
  "answer-swish",
  "answer-tink",
  "answer-tinkle",
  "answer-twinkle",
  "answer-tick",
  "answer-creak",
  "answer-boing",
  "answer-rustle",
  "answer-click",
  "answer-splash",
  "answer-whistle",
  "answer-clack",
] as const;

describe("SOUND_NAMES", () => {
  it("names all 74 sounds in sprite order", () => {
    expect(SOUND_NAMES).toHaveLength(74);
    expect(SOUND_NAMES).toEqual(PINNED_SOUND_NAMES);
  });

  it("names the sound of each way a room thing answers a tap", () => {
    expectTypeOf<`answer-${AnswerSound}`>().toExtend<SoundName>();
  });
});

describe("HELD_SOUNDS", () => {
  it("names the sounds that rise for as long as a finger stays down", () => {
    expect([...HELD_SOUNDS]).toEqual(["charging"]);
  });
});
