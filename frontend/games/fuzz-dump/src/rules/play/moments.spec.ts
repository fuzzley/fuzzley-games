import { gameOn } from "../../testing/game_on";
import { createField } from "./field";
import { comeToRest } from "./moments";

describe("comeToRest()", () => {
  it("brings nothing to rest with no clump in play", () => {
    const field = createField(gameOn([], null));

    comeToRest(field, true);

    expect({ latest: field.events.latest, busyUntil: field.busyUntil }).toEqual(
      { latest: 0, busyUntil: 0 },
    );
  });
});
