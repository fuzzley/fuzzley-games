import { commandOfKey } from "./keys";

describe("commandOfKey()", () => {
  it("asks nothing of a key the game doesn't use", () => {
    expect(commandOfKey("F13", true, false)).toBeNull();
  });
});
