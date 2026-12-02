import type { Visit, VisitKey } from "../../rules/visits/visit";
import { visitEntry } from "../../rules/visits/visits";
import { resultButtons } from "./result_buttons";

/** Returns the visit a key names, failing for one the files lack. */
function visitNamed(key: VisitKey): Visit {
  const visit = visitEntry(key)?.data;
  if (visit === undefined) throw new Error(`No visit ${key}`);
  return visit;
}

/** Returns a result's buttons' words, the main one marked with a star. */
function wordsOf(buttons: ReturnType<typeof resultButtons>): string[] {
  return buttons.map(({ words, main }) => (main ? `*${words}` : words));
}

describe("resultButtons", () => {
  it("offers the next request first where a star was earned", () => {
    const buttons = resultButtons(
      visitNamed("request:first-customer"),
      1,
      true,
    );

    expect(wordsOf(buttons)).toEqual(["*Next request", "Keep dressing"]);
  });

  it("keeps the player dressing where no star was earned", () => {
    const buttons = resultButtons(
      visitNamed("request:first-customer"),
      0,
      true,
    );

    expect(wordsOf(buttons)).toEqual(["*Keep dressing", "Choose a request"]);
  });

  it("offers no next request after the last", () => {
    const buttons = resultButtons(
      visitNamed("request:first-customer"),
      3,
      false,
    );

    expect(wordsOf(buttons)).toEqual(["*Keep dressing", "Choose a request"]);
  });

  it("words a guest's buttons for the guest room", () => {
    const buttons = resultButtons(visitNamed("guest:first-guest"), 2, true);

    expect(wordsOf(buttons)).toEqual(["*Next guest", "Keep decorating"]);
  });

  it("hands on what each button does", () => {
    const buttons = resultButtons(
      visitNamed("request:first-customer"),
      0,
      true,
    );

    expect(buttons.map(({ action }) => action)).toEqual(["keep", "choose"]);
  });
});
