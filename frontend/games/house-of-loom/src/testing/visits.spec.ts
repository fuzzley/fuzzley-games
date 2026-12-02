import { designVisit } from "./design_files";
import { BEACH_DAY, FIRST_GUEST, GAME_DAY } from "./visits";

describe("the storyboards' visits", () => {
  it.each([
    ["beach-day", "set-1-opening-day", "requests", "request", BEACH_DAY],
    ["game-day", "set-1-opening-day", "requests", "request", GAME_DAY],
    ["first-guest", "guests", "guests", "guest", FIRST_GUEST],
  ] as const)(
    "write %s as %s's file does, tagged by its list",
    (id, file, list, tagged, visit) => {
      const { kind, ...written } = visit;

      expect([kind, written]).toEqual([tagged, designVisit(file, list, id)]);
    },
  );
});
