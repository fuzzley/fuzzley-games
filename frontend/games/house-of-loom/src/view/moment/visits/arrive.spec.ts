import { ROOMS } from "../../../rules/catalog/rooms";
import { lookOf } from "../../../testing/looks";
import { tapOn } from "../../../testing/taps";
import { FIRST_GUEST, GAME_DAY } from "../../../testing/visits";
import type { StageAtTap } from "../build";
import { eased } from "../easing";
import { FEEL } from "../feel";
import type { Moment, MomentFrame } from "../moment";
import { frameFor, sampleAt } from "../sample";
import { type Beginning, arriveMoment, arrivedAtOnce } from "./arrive";

/** The look Beach day was done in, which hops off as Game day begins. */
const BEACH_DONE = lookOf({ cut: "curly", dye: "coral", hat: "sunHat" });

/** Game day begun with no visit in play. */
const ALONE: Beginning = { kind: "begin", visit: GAME_DAY, left: undefined };

/** Game day begun as Beach day's fuzzball hops off. */
const AFTER: Beginning = { kind: "begin", visit: GAME_DAY, left: BEACH_DONE };

/** The stage as Game day begins: its visitor as it arrives. */
const STAGE: StageAtTap = {
  ...tapOn({}, {}),
  was: { look: BEACH_DONE, decor: undefined },
  is: { look: GAME_DAY.arrives, decor: undefined },
};

/** Returns the frame a moment shows at a time. */
function frameAt(moment: Moment, ms: number): MomentFrame {
  return sampleAt(moment, ms, frameFor());
}

/** Returns the sounds a moment plays, each with its time. */
function soundsOf(moment: Moment): readonly string[] {
  return moment.cues.map((cue) => `${cue.sound}@${String(cue.atMs)}`);
}

describe("arriveMoment, with no visit in play", () => {
  it("shows the visitor from the tap", () => {
    expect(arriveMoment(ALONE, STAGE, FEEL).shows).toEqual([
      { atMs: 0, ...STAGE.is },
    ]);
  });

  it("starts the visitor 330 across from where it stands, on the ground", () => {
    const { x, y } = frameAt(arriveMoment(ALONE, STAGE, FEEL), 0).body;

    expect([x, y]).toEqual([330, 0]);
  });

  it.each([
    [130, 255, -40],
    [370, 125, -28],
    [570, 35, -16],
  ])(
    "hops it in, each hop shorter and lower, %i after the tap at %d across and %d down",
    (ms, across, down) => {
      const { x, y } = frameAt(arriveMoment(ALONE, STAGE, FEEL), ms).body;

      expect(x).toBeCloseTo(across);
      // The lift is traced, so it strays from its curve between keys.
      expect(y).toBeCloseTo(down, 0);
    },
  );

  it("lands it where it stands after its 3 hops, 660 after the tap", () => {
    const { x, y } = frameAt(arriveMoment(ALONE, STAGE, FEEL), 660).body;

    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
  });

  it("stretches it, leans it into its hops and trails its fur", () => {
    const frame = frameAt(arriveMoment(ALONE, STAGE, FEEL), 400);

    expect([frame.body.squash, frame.body.turn, frame.fur.turn]).toEqual([
      1.04, -5, 10,
    ]);
  });

  it("squashes it 14.4% as it lands, wobbling over 280", () => {
    expect(
      frameAt(arriveMoment(ALONE, STAGE, FEEL), 700).body.squash,
    ).toBeCloseTo(1 - 0.09 * 1.6 * eased("wobble", 40 / 280));
  });

  it("stands it straight and still once its wobble is over", () => {
    const frame = frameAt(arriveMoment(ALONE, STAGE, FEEL), 940);

    expect([frame.body.squash, frame.body.turn, frame.fur.turn]).toEqual([
      1, 0, 0,
    ]);
  });

  it("makes its eyes happy for 400 once it has landed", () => {
    expect(arriveMoment(ALONE, STAGE, FEEL).faces).toEqual([
      { atMs: 660, face: "happy" },
      { atMs: 1060, face: "rest" },
    ]);
  });

  it("rings the doorbell, says hello and sounds each hop as it lands", () => {
    expect(soundsOf(arriveMoment(ALONE, STAGE, FEEL))).toEqual([
      "bell@0",
      "hello@60",
      "hop@260",
      "hop@480",
      "hop@660",
    ]);
  });

  it("raises its card 200 after it lands, over 260, with no stars and no gift", () => {
    expect(arriveMoment(ALONE, STAGE, FEEL).card).toEqual({
      fromMs: 860,
      untilMs: 1120,
      litMs: [],
      giftMs: undefined,
    });
  });

  it("is over once its card is up", () => {
    expect(arriveMoment(ALONE, STAGE, FEEL).untilMs).toBe(1120);
  });

  it("stands the visitor on the stage from the tap", () => {
    expect(arriveMoment(ALONE, STAGE, FEEL).arrivalMs).toBe(0);
  });
});

describe("arriveMoment, after a visit", () => {
  it("shows the fuzzball before it until it has hopped off, then the visitor", () => {
    expect(arriveMoment(AFTER, STAGE, FEEL).shows).toEqual([
      { atMs: 0, look: BEACH_DONE, decor: undefined },
      { atMs: 440, ...STAGE.is },
    ]);
  });

  it("hops the fuzzball before it off the other way, its last hop first, half as fast again", () => {
    const { x, y } = frameAt(arriveMoment(AFTER, STAGE, FEEL), 60).body;

    expect(x).toBeCloseTo(-35);
    expect(y).toBeCloseTo(-16, 0);
  });

  it("hops it off to 330 across the other way by 440", () => {
    expect(frameAt(arriveMoment(AFTER, STAGE, FEEL), 439.9).body.x).toBeCloseTo(
      -330,
      0,
    );
  });

  it("stretches it, leans it the other way and trails its fur as it hops off", () => {
    const frame = frameAt(arriveMoment(AFTER, STAGE, FEEL), 200);

    expect([frame.body.squash, frame.body.turn, frame.fur.turn]).toEqual([
      1.04, 5, 10,
    ]);
  });

  it("stands the visitor on the stage once the one before has gone, 440 after the tap", () => {
    expect(arriveMoment(AFTER, STAGE, FEEL).arrivalMs).toBe(440);
  });

  it("starts the visitor from the side as the one before is gone", () => {
    expect(frameAt(arriveMoment(AFTER, STAGE, FEEL), 440).body.x).toBe(330);
  });

  it("makes the eyes happy as the one before hops off, then once the visitor lands", () => {
    expect(arriveMoment(AFTER, STAGE, FEEL).faces).toEqual([
      { atMs: 0, face: "happy" },
      { atMs: 440, face: "rest" },
      { atMs: 1100, face: "happy" },
      { atMs: 1500, face: "rest" },
    ]);
  });

  it("says goodbye, then rings the doorbell once the one before has gone", () => {
    expect(soundsOf(arriveMoment(AFTER, STAGE, FEEL))).toEqual([
      "goodbye@0",
      "bell@440",
      "hello@500",
      "hop@700",
      "hop@920",
      "hop@1100",
    ]);
  });

  it("raises the visitor's card 200 after it lands", () => {
    expect(arriveMoment(AFTER, STAGE, FEEL).card?.fromMs).toBe(1300);
  });
});

describe("arriveMoment, of a guest", () => {
  it("hops the one before off in the guest room the guest stays in, stripped", () => {
    const guestRoom = ROOMS.guestRoom.decor;
    const stage: StageAtTap = {
      ...STAGE,
      is: { look: FIRST_GUEST.arrives, decor: guestRoom },
    };
    const change: Beginning = {
      kind: "begin",
      visit: FIRST_GUEST,
      left: BEACH_DONE,
    };

    expect(arriveMoment(change, stage, FEEL).shows).toEqual([
      { atMs: 0, look: BEACH_DONE, decor: guestRoom },
      { atMs: 440, look: FIRST_GUEST.arrives, decor: guestRoom },
    ]);
  });
});

describe("arrivedAtOnce", () => {
  it("shows the visitor from the tap", () => {
    expect(arrivedAtOnce(AFTER, STAGE, FEEL).shows).toEqual([
      { atMs: 0, ...STAGE.is },
    ]);
  });

  it.each([
    ["with no visit in play", ALONE],
    ["after a visit", AFTER],
  ] as const)(
    "stands the visitor on the stage from the tap %s",
    (_, change) => {
      expect(arrivedAtOnce(change, STAGE, FEEL).arrivalMs).toBe(0);
    },
  );

  it("moves nothing", () => {
    const moment = arrivedAtOnce(AFTER, STAGE, FEEL);

    expect([moment.body, moment.fur]).toEqual([{}, {}]);
  });

  it("shows its card at once", () => {
    expect(arrivedAtOnce(AFTER, STAGE, FEEL).card).toEqual({
      fromMs: 0,
      untilMs: 0,
      litMs: [],
      giftMs: undefined,
    });
  });

  it("makes the visitor's eyes happy as in Full motion", () => {
    expect(arrivedAtOnce(AFTER, STAGE, FEEL).faces).toEqual([
      { atMs: 1100, face: "happy" },
      { atMs: 1500, face: "rest" },
    ]);
  });

  it.each([
    ["with no visit in play", ALONE],
    ["after a visit", AFTER],
  ] as const)("sounds as in Full motion %s", (_, change) => {
    expect(soundsOf(arrivedAtOnce(change, STAGE, FEEL))).toEqual(
      soundsOf(arriveMoment(change, STAGE, FEEL)),
    );
  });
});
