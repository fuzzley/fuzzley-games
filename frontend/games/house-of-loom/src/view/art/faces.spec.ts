import { FACES } from "./faces";

describe("FACES", () => {
  it("lists all 7 faces in order", () => {
    expect(FACES).toEqual([
      "rest",
      "blink",
      "wide",
      "happy",
      "cross",
      "sleepy",
      "wink",
    ]);
  });
});
