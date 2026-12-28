import { promptFor } from "./prompt";

describe("promptFor", () => {
  it.each([
    ["drag", "Drag to start."],
    ["buttons", "Tap an arrow to start."],
    ["tap", "Tap to start."],
  ] as const)("shows and says what starts it by touch: %s", (way, words) => {
    expect(promptFor("start", way)).toEqual({ shown: words, said: words });
  });

  it("shows the keys as arrows, and says their names", () => {
    expect(promptFor("start", null)).toEqual({
      shown: "Press ← or → to start.",
      said: "Press Left or Right to start.",
    });
  });

  it("says they resume it after a pause", () => {
    expect(promptFor("resume", null)).toEqual({
      shown: "Press ← or → to resume.",
      said: "Press Left or Right to resume.",
    });
  });
});
