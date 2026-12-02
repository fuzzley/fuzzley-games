import { visitNamed } from "../../testing/visits";
import {
  endedWords,
  keptLine,
  keptNotice,
  keptWords,
  visitLine,
} from "./visit_words";

describe("visitLine", () => {
  it.each([
    ["request:first-customer", 1, "Request 1"],
    ["guest:first-guest", 2, "Guest 2"],
  ] as const)("says %s by its kind and number", (key, number, line) => {
    expect(visitLine(visitNamed(key), number)).toBe(line);
  });
});

describe("endedWords", () => {
  it("says a visit ended by its kind and number", () => {
    expect(endedWords(visitNamed("request:beach-day"), 2)).toBe(
      "Request 2 ended.",
    );
  });
});

describe("keptNotice", () => {
  it.each([
    ["hat", "Hat stays as is"],
    ["glasses", "Glasses stay as is"],
    ["fur", "Fur stays as is"],
  ] as const)("says a tile of the %s's shelf stays as it is", (kept, words) => {
    expect(keptNotice(kept)).toBe(words);
  });
});

describe("keptLine", () => {
  it("says on the shelf that the request keeps the part", () => {
    expect(keptLine("hat")).toBe("This request keeps its hat.");
  });
});

describe("keptWords", () => {
  it("says nothing of a request that keeps nothing", () => {
    expect(keptWords([])).toBeNull();
  });

  it.each([
    [["hat"], "Keeps its hat."],
    [["fur"], "Keeps its fur."],
    [["glasses", "neck"], "Keeps its glasses and neck."],
  ] as const)("says a request keeps %j", (keeps, words) => {
    expect(keptWords(keeps)).toBe(words);
  });
});
