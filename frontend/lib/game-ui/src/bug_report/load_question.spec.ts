import { LOAD_QUESTION } from "./load_question";

describe("LOAD_QUESTION", () => {
  it("asks before a reported game takes the place of the one in progress", () => {
    expect(LOAD_QUESTION).toEqual({
      title: "Load this game?",
      message: "You'll lose the game in progress.",
      confirmLabel: "Load",
      tone: "danger",
    });
  });
});
