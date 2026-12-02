import { ROOMS } from "../../../rules/catalog/rooms";
import { decorOf, type ShortDecor } from "../../../testing/rooms";
import { NO_WISHES, tapIn } from "../../../testing/taps";
import { FEEL } from "../feel";
import { momentOf } from "../moment_of";
import { furnishMoment, takenOutMoment } from "./landing";

/** The parlor as a game finds it, a thing in every spot. */
const PARLOR = ROOMS.parlor.decor;

/** The parlor with a bookshelf where its sofa was. */
const BOOKSHELF: ShortDecor = { ...PARLOR, big: "bookshelf" };

/** The parlor with its sofa taken out. */
const { big: _sofa, ...NO_SOFA } = PARLOR;

/** A wish ticked by a change. */
const A_WISH = { ticked: [1], unticked: [], minded: false } as const;

describe("momentOf in a room", () => {
  describe("a thing put in its spot", () => {
    const stage = tapIn(PARLOR, BOOKSHELF);

    it("lands it in Full motion", () => {
      const change = {
        kind: "place",
        room: "parlor",
        spot: "big",
        was: { id: "sofa" },
        is: { id: "bookshelf" },
        wishes: NO_WISHES,
      } as const;

      expect(momentOf(change, stage, FEEL, "full")).toEqual(
        furnishMoment("big", false, stage, FEEL),
      );
    });

    it("is happy as it lands where it grants a wish", () => {
      const change = {
        kind: "place",
        room: "guestRoom",
        spot: "big",
        was: { id: "sofa" },
        is: { id: "bookshelf" },
        wishes: A_WISH,
      } as const;

      expect(momentOf(change, stage, FEEL, "full")).toEqual(
        furnishMoment("big", true, stage, FEEL),
      );
    });
  });

  it("takes a thing out of its spot at once", () => {
    const stage = tapIn(PARLOR, NO_SOFA);
    const change = {
      kind: "place",
      room: "parlor",
      spot: "big",
      was: { id: "sofa" },
      is: undefined,
      wishes: NO_WISHES,
    } as const;

    expect(momentOf(change, stage, FEEL, "full")).toEqual(
      takenOutMoment("big", stage, FEEL),
    );
  });

  it("shows the room a change led to", () => {
    const moment = momentOf(
      {
        kind: "place",
        room: "parlor",
        spot: "big",
        was: { id: "sofa" },
        is: { id: "bookshelf" },
        wishes: NO_WISHES,
      },
      tapIn(PARLOR, BOOKSHELF),
      FEEL,
      "full",
    );

    expect(moment.shows[0].decor).toEqual(decorOf(BOOKSHELF));
  });
});
