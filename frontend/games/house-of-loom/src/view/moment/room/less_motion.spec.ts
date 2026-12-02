import { ROOMS } from "../../../rules/catalog/rooms";
import type { ShortDecor } from "../../../testing/rooms";
import { NO_WISHES, tapIn } from "../../../testing/taps";
import { FEEL } from "../feel";
import { lessMomentOf } from "../less_motion";
import { placedAtOnce, takenOutMoment } from "./landing";

/** The parlor as a game finds it, a thing in every spot. */
const PARLOR = ROOMS.parlor.decor;

/** The parlor with a bookshelf where its sofa was. */
const BOOKSHELF: ShortDecor = { ...PARLOR, big: "bookshelf" };

/** The parlor with its sofa taken out. */
const { big: _sofa, ...NO_SOFA } = PARLOR;

/** A wish ticked by a change. */
const A_WISH = { ticked: [1], unticked: [], minded: false } as const;

describe("lessMomentOf in a room", () => {
  it.each([
    ["granting no wish", NO_WISHES, false],
    ["granting a wish", A_WISH, true],
  ] as const)(
    "puts a thing in its spot at once, sounding, %s",
    (_, wishes, liked) => {
      const stage = tapIn(PARLOR, BOOKSHELF);

      expect(
        lessMomentOf(
          {
            kind: "place",
            room: "parlor",
            spot: "big",
            was: { id: "sofa" },
            is: { id: "bookshelf" },
            wishes,
          },
          stage,
          FEEL,
        ),
      ).toEqual(placedAtOnce("big", liked, stage, FEEL));
    },
  );

  it("takes a thing out of its spot at once, sounding, as in Full motion", () => {
    const stage = tapIn(PARLOR, NO_SOFA);

    expect(
      lessMomentOf(
        {
          kind: "place",
          room: "parlor",
          spot: "big",
          was: { id: "sofa" },
          is: undefined,
          wishes: NO_WISHES,
        },
        stage,
        FEEL,
      ),
    ).toEqual(takenOutMoment("big", stage, FEEL));
  });
});
