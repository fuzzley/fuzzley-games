import { type Field, layOut } from "../../rules/field/field";
import { PINNED_TUNING } from "../../rules/tuning";
import { fieldFrom } from "../field_picture";
import { playOn } from "./play";
import { PLAYERS } from "./players";

/** Returns a new game's field at Normal, from a seed. */
function newField(seed: number): Field {
  return layOut(seed, "normal", PINNED_TUNING);
}

describe("playOn", () => {
  it("plays a game to a step of it, and says each once it is taken", () => {
    const field = newField(1);
    const heard: number[] = [];

    playOn(field, PLAYERS.Casual, 90, () => heard.push(field.steps));

    expect(heard).toEqual(Array.from({ length: 90 }, (_, at) => at + 1));
  });

  it("plays no further than its end", () => {
    const field = fieldFrom([".s.......", "....@...."], {
      flock: { sinkSpeed: 1 },
    });

    playOn(field, PLAYERS.Casual, 90);

    expect(field.over).toBe(true);
    expect(field.steps).toBeLessThan(90);
  });

  it("plays the same game again from the same seed, and another from another", () => {
    const fields = [7, 7, 8].map(newField);

    fields.forEach((field) => {
      playOn(field, PLAYERS.Casual, 1200);
    });

    const [first, again, other] = fields.map(({ you }) => you.x);
    expect(again).toBe(first);
    expect(other).not.toBe(first);
  });
});
