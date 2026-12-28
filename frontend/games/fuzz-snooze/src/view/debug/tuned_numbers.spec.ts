import { PINNED_TUNING } from "../../rules/tuning";
import { PINNED_FEEL } from "../feel";
import { TUNED_DESIGN } from "./tuned_numbers";

describe("TUNED_DESIGN", () => {
  it("names each number of the rules and of the feel once, so none stands in for another", () => {
    expect(Object.keys(TUNED_DESIGN)).toHaveLength(
      Object.keys(PINNED_TUNING).length + Object.keys(PINNED_FEEL).length,
    );
  });
});
