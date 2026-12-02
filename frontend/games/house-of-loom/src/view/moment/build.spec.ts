import { valueAt } from "@fz/core/keyframes";
import { lookOf } from "../../testing/looks";
import {
  KeysDraft,
  MomentDraft,
  TRACE_MS,
  TrackDraft,
  stillMoment,
} from "./build";
import { eased } from "./easing";
import { FEEL } from "./feel";
import type { Effect } from "./moment";

/** The plain fuzzball, showing on the stage. */
const PLAIN = { look: lookOf({}), decor: undefined };

/** A fuzzball in a beanie. */
const BEANIE = { look: lookOf({ hat: "beanie" }), decor: undefined };

/** Returns where some keys leave a number that starts at 0, at a time. */
function at(keys: KeysDraft, ms: number): number {
  return valueAt(0, keys.keys(), ms, eased);
}

describe("KeysDraft", () => {
  it("puts its keys in the order they start, whatever order they were written in", () => {
    const keys = new KeysDraft().move(200, 100, 1, "out").jump(50, 3);

    expect(keys.keys().map((key) => key.atMs)).toEqual([50, 200]);
  });

  it("jumps at once", () => {
    const keys = new KeysDraft().jump(100, 7);

    expect([at(keys, 99), at(keys, 100)]).toEqual([0, 7]);
  });

  describe("trace", () => {
    /** A curve no easing draws. */
    const curve = (ms: number): number => 40 * Math.sin(ms / 30) + ms / 10;

    it("lands on the curve at the end of each key", () => {
      const keys = new KeysDraft().trace(100, 340, curve);

      const ends = keys.keys().map((key) => key.atMs + key.ms);

      expect(
        Math.max(...ends.map((ms) => Math.abs(at(keys, ms) - curve(ms)))),
      ).toBeCloseTo(0, 9);
    });

    it("sets its keys no more than a frame apart", () => {
      const keys = new KeysDraft().trace(100, 340, curve);

      expect(Math.max(...keys.keys().map((key) => key.ms))).toBeLessThanOrEqual(
        TRACE_MS,
      );
    });

    it("ends on the curve at its end", () => {
      const keys = new KeysDraft().trace(100, 340, curve);

      expect(at(keys, 340)).toBeCloseTo(curve(340), 9);
    });

    it("stands where the curve starts from its start", () => {
      const keys = new KeysDraft().trace(100, 340, curve);

      expect(at(keys, 100)).toBeCloseTo(curve(100), 9);
    });
  });

  describe("sway", () => {
    it("traces a sine from 0 that dies away by its end", () => {
      const keys = new KeysDraft().sway(300, 6, 20);

      const ends = keys.keys().map((key) => key.atMs + key.ms);

      expect(
        Math.max(
          ...ends.map((ms) =>
            Math.abs(at(keys, ms) - 6 * Math.sin(ms / 20) * (1 - ms / 300)),
          ),
        ),
      ).toBeCloseTo(0, 9);
    });

    it("comes to rest at 0 at its end", () => {
      const keys = new KeysDraft().sway(300, 6, 20);

      expect(at(keys, 300)).toBeCloseTo(0, 12);
    });
  });

  describe("swing", () => {
    it.each([0, 13, 40, 77, 101, 250])(
      "swings a sine about its value where its reach holds, at %i",
      (ms) => {
        const keys = new KeysDraft().swing(0, 300, 120, 5, () => 2);

        expect(at(keys, ms)).toBeCloseTo(
          5 + 2 * Math.sin((2 * Math.PI * ms) / 120),
          9,
        );
      },
    );

    it("swings as far as its reach gives at the middle of each half swing", () => {
      const keys = new KeysDraft().swing(0, 120, 120, 0, (ms) => ms);

      expect([at(keys, 30), at(keys, 90)]).toEqual([
        expect.closeTo(30, 9),
        expect.closeTo(-90, 9),
      ]);
    });

    it("lands on its value at its end", () => {
      const keys = new KeysDraft().swing(10, 250, 120, 3, () => 2);

      expect(at(keys, 400)).toBeCloseTo(3, 9);
    });
  });
});

describe("TrackDraft", () => {
  it("leaves out each number with no key", () => {
    const draft = new TrackDraft();
    draft.of("scale").move(0, 100, 2, "out");
    draft.of("turn");

    expect(Object.keys(draft.track())).toEqual(["scale"]);
  });
});

describe("MomentDraft", () => {
  it("shows what it starts with from the tap, and the rest in the order they start", () => {
    const moment = new MomentDraft(PLAIN, FEEL)
      .show(300, BEANIE)
      .show(100, PLAIN)
      .finish();

    expect(moment.shows.map((shown) => shown.atMs)).toEqual([0, 100, 300]);
  });

  it("is over once its last key ends", () => {
    const draft = new MomentDraft(PLAIN, FEEL);
    draft.worn("hat").of("y").move(200, 300, 9, "wobble");

    expect(draft.finish().untilMs).toBe(500);
  });

  it("is over once a crackle it spawns has burned out", () => {
    const moment = new MomentDraft(PLAIN, FEEL)
      .effect({ kind: "crackle", atMs: 300, at: [0, 0] })
      .finish();

    expect(moment.untilMs).toBe(300 + FEEL.crackleMs);
  });

  it("is over once the fluff it spawns has fallen", () => {
    const moment = new MomentDraft(PLAIN, FEEL)
      .effect({
        kind: "fluff",
        atMs: 330,
        at: [0, -78],
        dyes: ["blue"],
        count: 6,
        lifeMs: 520,
        speed: 62,
        rise: 4,
        spread: [-110, 110],
        seed: 1,
      })
      .finish();

    expect(moment.untilMs).toBe(850);
  });

  it.each<Effect>([
    { kind: "stars", atMs: 400, spot: "big", view: [0, 0, 10], untilMs: 900 },
    { kind: "drops", atMs: 400, spot: "big", view: [0, 0, 10], untilMs: 900 },
    { kind: "steam", atMs: 400, spot: "big", view: [0, 0, 10], untilMs: 900 },
  ])(
    "is over as a room thing's $kind is cut, the thing done answering",
    (effect) => {
      expect(new MomentDraft(PLAIN, FEEL).effect(effect).finish().untilMs).toBe(
        900,
      );
    },
  );

  it("is over as a lamp is switched", () => {
    expect(
      new MomentDraft(PLAIN, FEEL)
        .effect({ kind: "light", atMs: 400, spot: "big", on: true })
        .finish().untilMs,
    ).toBe(400);
  });

  it("is over once a thing in the air has landed", () => {
    const moment = new MomentDraft(PLAIN, FEEL)
      .fly({ id: "beanie" }, 90, 330, {})
      .finish();

    expect(moment.untilMs).toBe(330);
  });

  it("is over once its eyes take their last face", () => {
    const moment = new MomentDraft(PLAIN, FEEL)
      .cue({ kind: "play", atMs: 300, sound: "hop" })
      .face(470, "rest")
      .finish();

    expect(moment.untilMs).toBe(470);
  });

  it("is over once its last sound starts", () => {
    const moment = new MomentDraft(PLAIN, FEEL)
      .face(300, "rest")
      .cue({ kind: "play", atMs: 520, sound: "hop" })
      .finish();

    expect(moment.untilMs).toBe(520);
  });

  it("has no other fuzzball stand on the stage unless told to", () => {
    expect(new MomentDraft(PLAIN, FEEL).finish().arrivalMs).toBeUndefined();
  });

  it("has another fuzzball stand on the stage from the time it is told", () => {
    expect(new MomentDraft(PLAIN, FEEL).arrives(440).finish().arrivalMs).toBe(
      440,
    );
  });

  it("shows no visit's card unless told to", () => {
    expect(new MomentDraft(PLAIN, FEEL).finish().card).toBeUndefined();
  });

  it("shows a visit's card as it is told to", () => {
    const card = { fromMs: 900, untilMs: 1160, litMs: [1280], giftMs: 2940 };

    expect(new MomentDraft(PLAIN, FEEL).card(card).finish().card).toEqual(card);
  });

  it("is over once a visit's card is up", () => {
    const card = { fromMs: 900, untilMs: 1160, litMs: [], giftMs: undefined };

    expect(new MomentDraft(PLAIN, FEEL).card(card).finish().untilMs).toBe(1160);
  });

  it("is over once the last star on a visit's card lights", () => {
    const card = {
      fromMs: 0,
      untilMs: 0,
      litMs: [1280, 1580],
      giftMs: undefined,
    };

    expect(new MomentDraft(PLAIN, FEEL).card(card).finish().untilMs).toBe(1580);
  });

  it("is over once the gift shows on a visit's card", () => {
    const card = { fromMs: 0, untilMs: 0, litMs: [], giftMs: 2940 };

    expect(new MomentDraft(PLAIN, FEEL).card(card).finish().untilMs).toBe(2940);
  });

  it("keeps playing as long as it is told to rest", () => {
    expect(new MomentDraft(PLAIN, FEEL).restsAt(900).finish().untilMs).toBe(
      900,
    );
  });

  it("brings the fur's charge at once to the last look's, where its keys leave it elsewhere", () => {
    const frizzy = { look: lookOf({ charge: 3 }), decor: undefined };

    const moment = new MomentDraft(PLAIN, FEEL).show(200, frizzy).finish();

    expect(moment.charge).toEqual([
      { atMs: 200, ms: 0, to: 3, easing: "linear" },
    ]);
  });

  it("brings the fur's charge to the look shown last, whatever order the looks were written in", () => {
    const frizzy = { look: lookOf({ charge: 3 }), decor: undefined };

    const moment = new MomentDraft(PLAIN, FEEL)
      .show(300, frizzy)
      .show(100, PLAIN)
      .finish();

    expect(moment.charge).toEqual([
      { atMs: 300, ms: 0, to: 3, easing: "linear" },
    ]);
  });

  it("keeps the fur's charge where its keys leave it while the moment is told to rest", () => {
    const draft = new MomentDraft(PLAIN, FEEL).restsAt(900);
    draft.charge.move(0, 280, 3, "linear");

    expect(draft.finish().charge.at(-1)).toEqual({
      atMs: 900,
      ms: 0,
      to: PLAIN.look.charge,
      easing: "linear",
    });
  });

  it("leaves the fur's charge to keys that bring it to the last look's", () => {
    const frizzy = { look: lookOf({ charge: 3 }), decor: undefined };
    const draft = new MomentDraft(PLAIN, FEEL).show(200, frizzy);
    draft.charge.move(0, 280, 3, "settle");

    expect(draft.finish().charge).toHaveLength(1);
  });

  it("lists a clinger's track at its place in the look, those before it at rest", () => {
    const draft = new MomentDraft(PLAIN, FEEL);
    draft.clinger(2).of("turn").move(0, 100, 20, "wobble");

    expect(draft.finish().clingers).toEqual([
      {},
      {},
      { turn: [{ atMs: 0, ms: 100, to: 20, easing: "wobble" }] },
    ]);
  });

  it("lists a room spot's track by its spot, with the point it turns about, those it doesn't move left out", () => {
    const draft = new MomentDraft(PLAIN, FEEL);
    draft.spot("above", "top").of("turn").move(0, 100, 9, "wobble");

    expect(draft.finish().spots).toEqual({
      above: {
        about: "top",
        keys: { turn: [{ atMs: 0, ms: 100, to: 9, easing: "wobble" }] },
      },
    });
  });

  it("turns a room spot's thing about the point it was given last, its keys kept", () => {
    const draft = new MomentDraft(PLAIN, FEEL);
    draft.spot("big", "middle").of("y").jump(0, -34);
    draft.spot("big", "bottom").of("squash").move(0, 100, 0.84, "wobble");

    expect(draft.finish().spots.big).toEqual({
      about: "bottom",
      keys: {
        y: [{ atMs: 0, ms: 0, to: -34, easing: "linear" }],
        squash: [{ atMs: 0, ms: 100, to: 0.84, easing: "wobble" }],
      },
    });
  });

  it("is over once a room spot's thing comes to rest", () => {
    const draft = new MomentDraft(PLAIN, FEEL);
    draft.spot("rug", "middle").of("scale").move(90, 570, 1, "settle");

    expect(draft.finish().untilMs).toBe(660);
  });
});

describe("stillMoment", () => {
  it("shows what a tap led to at once, over as it starts", () => {
    const moment = stillMoment(BEANIE, FEEL);

    expect([moment.shows, moment.untilMs]).toEqual([
      [{ atMs: 0, ...BEANIE }],
      0,
    ]);
  });
});
