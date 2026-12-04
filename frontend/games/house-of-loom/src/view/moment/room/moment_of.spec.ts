import { ROOMS } from "../../../rules/catalog/rooms";
import { ROOM_THINGS } from "../../../rules/catalog/room_things";
import type { Change } from "../../../rules/game/change";
import { NO_TURN } from "../../../rules/judge/judged";
import { decorOf, type ShortDecor } from "../../../testing/rooms";
import { dressedUpIn, tapIn } from "../../../testing/taps";
import { FEEL } from "../feel";
import { momentOf } from "../moment_of";
import { frameFor, sampleAt } from "../sample";
import { answerMoment } from "./answer";
import { furnishMoment, takenOutMoment } from "./landing";
import {
  type RoomMadeOver,
  roomAtOnceMoment,
  surpriseRoomMoment,
} from "./made_over";
import { tintMoment } from "./tint";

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
        wishes: NO_TURN,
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
      wishes: NO_TURN,
    } as const;

    expect(momentOf(change, stage, FEEL, "full")).toEqual(
      takenOutMoment("big", stage, FEEL),
    );
  });

  it("dyes a room thing in Full motion", () => {
    const stage = tapIn(PARLOR, {
      ...PARLOR,
      big: { id: "sofa", dye: "coral" },
    });

    expect(
      momentOf(
        {
          kind: "tint",
          room: "parlor",
          spot: "big",
          was: "teal",
          is: "coral",
          wishes: NO_TURN,
        },
        stage,
        FEEL,
        "full",
      ),
    ).toEqual(tintMoment("big", stage, FEEL));
  });

  describe("a whole room changed at once", () => {
    const stage = tapIn(PARLOR, BOOKSHELF);

    /** Returns a change of a whole room from the parlor to the parlor with a bookshelf. */
    function madeOver(how: RoomMadeOver): Change {
      return {
        kind: "decor",
        how,
        room: "parlor",
        was: PARLOR,
        is: decorOf(BOOKSHELF),
        wishes: NO_TURN,
      };
    }

    it("lands each thing in turn for Surprise me in Full motion", () => {
      expect(momentOf(madeOver("surprise"), stage, FEEL, "full")).toEqual(
        surpriseRoomMoment(decorOf(BOOKSHELF), stage, FEEL),
      );
    });

    it.each(["restart", "undo"] as const)(
      "changes it at once for %s in Full motion",
      (how) => {
        expect(momentOf(madeOver(how), stage, FEEL, "full")).toEqual(
          roomAtOnceMoment(how, stage, FEEL),
        );
      },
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
        wishes: NO_TURN,
      },
      tapIn(PARLOR, BOOKSHELF),
      FEEL,
      "full",
    );

    expect(moment.shows[0].decor).toEqual(decorOf(BOOKSHELF));
  });

  it("answers a tap on a thing in Full motion", () => {
    const stage = tapIn(PARLOR, PARLOR);
    const change = {
      kind: "answer",
      room: "parlor",
      spot: "big",
      thing: "sofa",
      answer: ROOM_THINGS.sofa.answer,
      lit: undefined,
    } as const;

    expect(momentOf(change, stage, FEEL, "full")).toEqual(
      answerMoment(change, stage, FEEL),
    );
  });

  describe("the fuzzball standing in it", () => {
    const stage = tapIn(PARLOR, PARLOR, { charge: 3 });

    it("hops it at a tap, lifting it 14 at the most and landing over 300, the room shown", () => {
      const moment = momentOf({ kind: "hop" }, stage, FEEL, "full");
      const frame = sampleAt(moment, 150, frameFor());

      expect([frame.body.y, frame.decor, moment.cues]).toEqual([
        expect.closeTo(-14, 9),
        decorOf(PARLOR),
        [{ kind: "play", atMs: 300, sound: "hop" }],
      ]);
    });

    it("leaves its fur's charge alone as it hops, static charged in the dressing room only", () => {
      const moment = momentOf({ kind: "hop" }, stage, FEEL, "full");

      expect([moment.fur, moment.effects]).toEqual([{}, []]);
    });
  });

  it("stands the look in the room at once for Dress up, through a door", () => {
    const stage = dressedUpIn("parlor", PARLOR, { charge: 3 });

    const moment = momentOf(
      { kind: "dressedUp", room: "parlor", was: "plain" },
      stage,
      FEEL,
      "full",
    );

    expect([moment.untilMs, moment.shows, moment.cues]).toEqual([
      0,
      [{ atMs: 0, ...stage.is }],
      [{ kind: "play", atMs: 0, sound: "door" }],
    ]);
  });
});
