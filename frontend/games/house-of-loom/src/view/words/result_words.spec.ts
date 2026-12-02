import type { Visit, VisitKey } from "../../rules/visits/visit";
import { visitEntry } from "../../rules/visits/visits";
import { resultLine, thanksOf } from "./result_words";

/** Returns the visit a key names, failing for one the files lack. */
function visitNamed(key: VisitKey): Visit {
  const visit = visitEntry(key)?.data;
  if (visit === undefined) throw new Error(`No visit ${key}`);
  return visit;
}

describe("resultLine", () => {
  it("says a visit by its kind, number and name, over its result", () => {
    expect(resultLine(visitNamed("request:first-customer"), 1)).toBe(
      "Request 1: First customer",
    );
  });
});

describe("thanksOf", () => {
  it("gives the visitor's own thanks where every wish is granted", () => {
    expect(thanksOf(visitNamed("request:first-customer"), true)).toBe(
      "I look like a new fuzzball! Liana wove you this. Look closely.",
    );
  });

  it("gives Liana's line where a wish isn't granted", () => {
    expect(thanksOf(visitNamed("request:first-customer"), false)).toBe(
      "Thank you! Liana wove you this.",
    );
  });
});
