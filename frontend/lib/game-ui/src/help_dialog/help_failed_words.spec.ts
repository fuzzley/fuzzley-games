import { HELP_FAILED_WORDS } from "./index";

describe("HELP_FAILED_WORDS", () => {
  it("names How to play and tells the player to check their connection", () => {
    expect(HELP_FAILED_WORDS).toBe(
      "How to play couldn't be loaded. Check your connection and try again.",
    );
  });
});
