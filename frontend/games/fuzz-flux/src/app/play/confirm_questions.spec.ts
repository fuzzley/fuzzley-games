import {
  LINE_QUESTION,
  LOAD_QUESTION,
  RESTART_QUESTION,
  dealQuestion,
  levelQuestion,
} from "./confirm_questions";

describe("confirm_questions", () => {
  it("asks before restarting, loading a report, or playing a certificate line", () => {
    expect([RESTART_QUESTION, LOAD_QUESTION, LINE_QUESTION]).toEqual([
      {
        title: "Restart this level?",
        message: "You'll lose the moves you've made.",
        confirmLabel: "Restart",
        tone: "danger",
      },
      {
        title: "Load this game?",
        message: "You'll lose the moves you've made.",
        confirmLabel: "Load",
        tone: "danger",
      },
      {
        title: "Play the certificate?",
        message: "You'll lose the moves you've made.",
        confirmLabel: "Play the certificate",
        tone: "danger",
      },
    ]);
  });

  it("names the level number when confirming another level", () => {
    expect(levelQuestion(12)).toEqual({
      title: "Play level 12?",
      message: "You'll lose the moves you've made.",
      confirmLabel: "Play level 12",
      tone: "danger",
    });
  });

  it("names the deal number when confirming another deal", () => {
    expect(dealQuestion(3)).toEqual({
      title: "Play deal 3?",
      message: "You'll lose the moves you've made.",
      confirmLabel: "Play deal 3",
      tone: "danger",
    });
  });
});
