import { ROOMS } from "../../../rules/catalog/rooms";
import { ROOM_THINGS } from "../../../rules/catalog/room_things";
import { NO_TURN } from "../../../rules/judge/judged";
import { decorOf, type ShortDecor } from "../../../testing/rooms";
import { dressedUpIn, tapIn } from "../../../testing/taps";
import { FEEL } from "../feel";
import { lessMomentOf } from "../less_motion";
import { answeredAtOnce } from "./answer";
import { placedAtOnce, takenOutMoment } from "./landing";
import { roomAtOnceMoment } from "./made_over";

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
    ["granting no wish", NO_TURN, false],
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
          wishes: NO_TURN,
        },
        stage,
        FEEL,
      ),
    ).toEqual(takenOutMoment("big", stage, FEEL));
  });

  it("dyes a room thing at once, sounding", () => {
    const moment = lessMomentOf(
      {
        kind: "tint",
        room: "parlor",
        spot: "big",
        was: "teal",
        is: "coral",
        wishes: NO_TURN,
      },
      tapIn(PARLOR, { ...PARLOR, big: { id: "sofa", dye: "coral" } }),
      FEEL,
    );

    expect([moment.untilMs, moment.spots, moment.cues]).toEqual([
      0,
      {},
      [{ kind: "play", atMs: 0, sound: "dye" }],
    ]);
  });

  it.each(["surprise", "restart", "undo"] as const)(
    "changes a whole room at once for %s, sounding",
    (how) => {
      const stage = tapIn(PARLOR, BOOKSHELF);

      expect(
        lessMomentOf(
          {
            kind: "decor",
            how,
            room: "parlor",
            was: PARLOR,
            is: decorOf(BOOKSHELF),
            wishes: NO_TURN,
          },
          stage,
          FEEL,
        ),
      ).toEqual(roomAtOnceMoment(how, stage, FEEL));
    },
  );

  it("answers a tap on a thing with its sound alone", () => {
    const stage = tapIn(PARLOR, PARLOR);
    const change = {
      kind: "answer",
      room: "parlor",
      spot: "big",
      thing: "sofa",
      answer: ROOM_THINGS.sofa.answer,
      lit: undefined,
    } as const;

    expect(lessMomentOf(change, stage, FEEL)).toEqual(
      answeredAtOnce(change, stage, FEEL),
    );
  });

  it("keeps a hop's happy face in a room, sounding as it would land, the room shown", () => {
    const stage = tapIn(PARLOR, PARLOR);

    const moment = lessMomentOf({ kind: "hop" }, stage, FEEL);

    expect([moment.body, moment.faces, moment.shows, moment.cues]).toEqual([
      {},
      [
        { atMs: 0, face: "happy" },
        { atMs: 300, face: "rest" },
      ],
      [{ atMs: 0, ...stage.is }],
      [{ kind: "play", atMs: 300, sound: "hop" }],
    ]);
  });

  it("stands the look in the room at once for Dress up, through a door", () => {
    const stage = dressedUpIn("parlor", PARLOR);

    const moment = lessMomentOf(
      { kind: "dressedUp", room: "parlor", was: "plain" },
      stage,
      FEEL,
    );

    expect([moment.untilMs, moment.shows, moment.cues]).toEqual([
      0,
      [{ atMs: 0, ...stage.is }],
      [{ kind: "play", atMs: 0, sound: "door" }],
    ]);
  });
});
