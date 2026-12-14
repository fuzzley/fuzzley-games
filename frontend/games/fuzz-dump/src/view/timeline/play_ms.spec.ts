import { stepOf } from "../../rules/play/steps";
import { playMsAtStep } from "./play_ms";

describe("playMsAtStep()", () => {
  it("puts a rules' step at as many milliseconds of play", () => {
    expect(playMsAtStep(stepOf(250))).toBe(250);
  });
});
