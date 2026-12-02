import { visitEntry } from "../../rules/visits/visits";
import { keptWords, visitLine } from "./visit_words";

describe("visitLine", () => {
  it.each([
    ["request:first-customer", 1, "Request 1"],
    ["guest:first-guest", 2, "Guest 2"],
  ] as const)("says %s by its kind and number", (key, number, line) => {
    const visit = visitEntry(key)?.data;

    expect(visit && visitLine(visit, number)).toBe(line);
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
