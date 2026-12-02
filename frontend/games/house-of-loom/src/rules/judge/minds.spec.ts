import { designPart } from "../../testing/design_files";
import { MINDS, ROOM_MINDS } from "./minds";

/** Returns the names a list of the sketch's room/game.mjs holds, from the line that starts it to the line that ends it. */
function sketchList(from: string, to: string): readonly string[] {
  const part = designPart("sketch/room/game.mjs", from, to);
  return [...part.matchAll(/"(\w+)"/g)].map(([, name = ""]) => name);
}

describe("MINDS", () => {
  it("lists the kinds of a look's wish the sketch's fuzzball minds seeing broken", () => {
    expect(MINDS).toEqual(sketchList("const MINDS", "]);"));
  });
});

describe("ROOM_MINDS", () => {
  it("lists what a room's wish asks that the sketch's guest minds seeing broken", () => {
    expect(ROOM_MINDS).toEqual(
      sketchList("/** What a guest minds", "const ROOM_MINDS"),
    );
  });
});
