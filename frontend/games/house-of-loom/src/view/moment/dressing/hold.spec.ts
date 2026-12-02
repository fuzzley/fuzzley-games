import type { Charge } from "../../../rules/catalog/charges";
import { tapOn } from "../../../testing/taps";
import { FEEL } from "../feel";
import type { Moment, MomentFrame } from "../moment";
import { frameFor, sampleAt } from "../sample";
import { calmHoldMoment, holdMoment } from "./hold";

/** Returns the moment a finger held on the fuzzball plays, from a charge. */
function hold(from: Charge): Moment {
  return holdMoment(from, tapOn({ charge: from }, { charge: from }), FEEL);
}

/** Returns the frame a hold from a charge shows at a time. */
function at(from: Charge, ms: number): MomentFrame {
  return sampleAt(hold(from), ms, frameFor());
}

describe("holdMoment", () => {
  it.each([
    [0, 0, 0],
    [0, 210, 0.5],
    [0, 840, 2],
    [1, 630, 2.5],
    [1, 840, 3],
  ] as const)(
    "charges the fur a level every 420: from %i, at %i",
    (from, ms, charge) => {
      expect(at(from, ms).charge).toBeCloseTo(charge, 12);
    },
  );

  it("charges the fur no higher than Frizzy", () => {
    expect(at(0, 5000).charge).toBe(3);
  });

  it("keeps the fur charged while the hold plays", () => {
    expect(at(1, 59_999).charge).toBe(3);
  });

  it("shows the look as it was, its charge unchanged, while the finger is down", () => {
    expect(at(1, 2000).look.charge).toBe(1);
  });

  it.each([0, 20, 70, 3000])(
    "squashes the fur to 96.5% under the finger, trembling 0.6%%: at %i",
    (ms) => {
      expect(at(1, ms).body.squash).toBeCloseTo(
        0.965 + 0.006 * Math.sin(ms / 17),
        12,
      );
    },
  );

  it("doesn't lean the fuzzball until the hold charges it past Fluffy", () => {
    expect(at(1, 419).body.turn).toBe(0);
  });

  it.each([440, 500, 2000])(
    "leans the fuzzball 1.2 degrees each way from straight once the hold charges it past Fluffy: at %i",
    (ms) => {
      expect(at(1, ms).body.turn).toBeCloseTo(
        1.2 * Math.sin((ms - 420) / 19),
        12,
      );
    },
  );

  it("crackles under the finger every 240 from when the hold charges it past 1.2", () => {
    expect(
      hold(0)
        .effects.filter((effect) => effect.kind === "crackle")
        .slice(0, 3),
    ).toEqual([
      { kind: "crackle", atMs: 504, at: [0, 14] },
      { kind: "crackle", atMs: 744, at: [0, 14] },
      { kind: "crackle", atMs: 984, at: [0, 14] },
    ]);
  });

  it("crackles no longer than the hold plays", () => {
    const crackles = hold(0).effects.filter(
      (effect) => effect.kind === "crackle",
    );

    expect(crackles.at(-1)?.atMs).toBe(504 + 240 * 247);
  });

  it("flickers the sparks at a charge's pace while it plays", () => {
    expect(
      hold(0).effects.filter((effect) => effect.kind === "sparks"),
    ).toEqual([{ kind: "sparks", atMs: 0, untilMs: 60_000 }]);
  });

  it("opens the eyes wide once the hold charges the fur past 2.2", () => {
    expect([at(0, 923).face, at(0, 925).face]).toEqual(["rest", "wide"]);
  });

  it("crackles and stares from the touch where the fur is Frizzy already", () => {
    const moment = hold(3);

    expect([moment.effects[0], moment.faces]).toEqual([
      { kind: "crackle", atMs: 0, at: [0, 14] },
      [{ atMs: 0, face: "wide" }],
    ]);
  });

  it("leans the fuzzball from the touch where the fur is Frizzy already", () => {
    expect(at(3, 10).body.turn).toBeCloseTo(1.2 * Math.sin(10 / 19), 12);
  });

  it("rests as it left the fur past the longest a hold plays, Frizzy and the eyes wide, until the finger lifts", () => {
    const frame = at(1, FEEL.holdMostMs * 2);

    expect([frame.charge, frame.face, frame.over]).toEqual([3, "wide", false]);
  });

  it("stops trembling and leaning once it has played its longest, the fur still squashed under the finger", () => {
    const { body } = at(1, FEEL.holdMostMs * 2);

    expect([body.squash, body.turn]).toEqual([
      expect.closeTo(FEEL.holdSquash, 12),
      expect.closeTo(0, 12),
    ]);
  });

  it("sounds charging as the finger goes down", () => {
    expect(hold(1).cues).toEqual([
      { kind: "play", atMs: 0, sound: "charging" },
    ]);
  });

  it("sounds no charging where the fur is Frizzy already", () => {
    expect(hold(3).cues).toEqual([]);
  });
});

describe("calmHoldMoment", () => {
  /** Returns the moment a finger held on the fuzzball plays with Less motion, from a charge. */
  function calm(from: Charge): Moment {
    return calmHoldMoment(
      from,
      tapOn({ charge: from }, { charge: from }),
      FEEL,
    );
  }

  it("still charges the fur a level every 420", () => {
    expect(sampleAt(calm(1), 630, frameFor()).charge).toBeCloseTo(2.5, 12);
  });

  it("opens the eyes wide once the hold charges the fur past 2.2", () => {
    const moment = calm(1);

    expect([
      sampleAt(moment, 503, frameFor()).face,
      sampleAt(moment, 505, frameFor()).face,
    ]).toEqual(["rest", "wide"]);
  });

  it("squashes, trembles, leans, crackles and flickers nothing", () => {
    const moment = calm(1);

    expect([moment.body, moment.effects]).toEqual([{}, []]);
  });

  it("sounds charging as the finger goes down", () => {
    expect(calm(1).cues).toEqual([
      { kind: "play", atMs: 0, sound: "charging" },
    ]);
  });

  it("rests as it left the fur, Frizzy and the eyes wide, until the finger lifts, however long it is held", () => {
    const frame = sampleAt(calm(1), FEEL.holdMostMs * 2, frameFor());

    expect([frame.charge, frame.face, frame.over]).toEqual([3, "wide", false]);
  });
});
