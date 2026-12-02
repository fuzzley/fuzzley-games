import { CLING_SPOTS } from "../../rules/look/look";
import { lookOf } from "../../testing/looks";
import { KeysDraft, MomentDraft, TrackDraft } from "./build";
import { FEEL } from "./feel";
import { AT_REST } from "./moment";
import { IN_THE_AIR, frameFor, sampleAt } from "./sample";

/** The plain fuzzball, showing on the stage. */
const PLAIN = { look: lookOf({}), decor: undefined };

/** A fuzzball in a beanie, its fur Fluffy. */
const BEANIE = { look: lookOf({ hat: "beanie", charge: 2 }), decor: undefined };

/** A pink fuzzball. */
const PINK = { look: lookOf({ dye: "pink" }), decor: undefined };

describe("frameFor", () => {
  it("shows the plain fuzzball at rest, over", () => {
    const frame = frameFor();

    expect([frame.look, frame.face, frame.charge, frame.over]).toEqual([
      lookOf({}),
      "rest",
      1,
      true,
    ]);
  });

  it("keeps a record for each place in the fur a clinger sticks", () => {
    expect(frameFor().clingers).toHaveLength(CLING_SPOTS.length);
  });

  it("keeps a record for each thing in the air at once", () => {
    expect(frameFor().flying).toHaveLength(IN_THE_AIR);
  });
});

describe("sampleAt", () => {
  it.each([
    [0, PLAIN.look],
    [329, PLAIN.look],
    [330, BEANIE.look],
  ])("shows what the moment shows at %i", (ms, look) => {
    const moment = new MomentDraft(PLAIN, FEEL).show(330, BEANIE).finish();

    expect(sampleAt(moment, ms, frameFor()).look).toBe(look);
  });

  it("moves a part's number by its keys from rest", () => {
    const draft = new MomentDraft(BEANIE, FEEL);
    draft.worn("hat").of("y").move(100, 200, 10, "linear");

    const frame = sampleAt(draft.finish(), 150, frameFor());

    expect([frame.worn.hat.y, frame.worn.hat.scale]).toEqual([2.5, 1]);
  });

  it("moves a room spot's thing by its keys from rest", () => {
    const draft = new MomentDraft(PLAIN, FEEL);
    draft.spot("big", "middle").of("y").move(100, 200, -34, "linear");

    const frame = sampleAt(draft.finish(), 150, frameFor());

    expect([frame.spots.big.y, frame.spots.big.fade]).toEqual([-8.5, 0]);
  });

  it("stands every part a moment doesn't move at rest", () => {
    const frame = frameFor();
    frame.body.turn = 12;

    sampleAt(new MomentDraft(PLAIN, FEEL).finish(), 50, frame);

    expect(frame.body).toEqual(AT_REST);
  });

  it("shows a thing in the air while it flies, moved by its track", () => {
    const track = new TrackDraft();
    track.of("x").jump(90, -40).move(90, 240, 0, "linear");
    const moment = new MomentDraft(PLAIN, FEEL)
      .fly({ id: "beanie" }, 90, 330, track.track())
      .finish();

    const [flying] = sampleAt(moment, 210, frameFor()).flying;

    expect([flying?.thing, flying?.x]).toEqual([{ id: "beanie" }, -20]);
  });

  it.each([89, 330])(
    "shows nothing in the air before a thing flies or once it has landed: at %i",
    (ms) => {
      const moment = new MomentDraft(PLAIN, FEEL)
        .fly({ id: "beanie" }, 90, 330, {})
        .finish();

      expect(sampleAt(moment, ms, frameFor()).flying[0]?.thing).toBeUndefined();
    },
  );

  it.each([
    [0, "rest"],
    [90, "wide"],
    [400, "blink"],
  ] as const)("gives the eyes the last face they took by %i", (ms, face) => {
    const moment = new MomentDraft(PLAIN, FEEL)
      .face(90, "wide")
      .face(330, "blink")
      .finish();

    expect(sampleAt(moment, ms, frameFor()).face).toBe(face);
  });

  it("moves the eyes by their keys from ahead", () => {
    const moment = new MomentDraft(PLAIN, FEEL)
      .gaze(0, 100, 6, -4, "linear")
      .finish();

    const frame = sampleAt(moment, 50, frameFor());

    expect([frame.gazeX, frame.gazeY]).toEqual([3, -2]);
  });

  it("moves the fur's charge by its keys from the first look's", () => {
    const draft = new MomentDraft(PLAIN, FEEL).show(0, BEANIE);
    draft.charge.move(0, 100, 2, "linear");

    expect(sampleAt(draft.finish(), 50, frameFor()).charge).toBe(1.5);
  });

  it("soaks a look up the fur below a height its keys move", () => {
    const moment = new MomentDraft(PLAIN, FEEL)
      .soak(
        PINK.look,
        new KeysDraft().jump(0, 175).move(0, 340, -205, "linear").keys(),
      )
      .show(340, PINK)
      .finish();

    expect(sampleAt(moment, 170, frameFor()).soak).toEqual({
      look: PINK.look,
      fromY: -15,
    });
  });

  it("soaks nothing once the stage shows the look that soaked up", () => {
    const moment = new MomentDraft(PLAIN, FEEL)
      .soak(PINK.look, new KeysDraft().jump(0, 175).keys())
      .show(340, PINK)
      .finish();

    expect(sampleAt(moment, 340, frameFor()).soak).toBeUndefined();
  });

  it("keeps one soak's record from frame to frame", () => {
    const moment = new MomentDraft(PLAIN, FEEL)
      .soak(
        PINK.look,
        new KeysDraft().jump(0, 175).move(0, 340, -205, "linear").keys(),
      )
      .show(340, PINK)
      .finish();
    const frame = frameFor();
    const soak = sampleAt(moment, 10, frame).soak;

    expect(sampleAt(moment, 20, frame).soak).toBe(soak);
  });

  it("soaks nothing before the soak's first key", () => {
    const moment = new MomentDraft(PLAIN, FEEL)
      .soak(PINK.look, new KeysDraft().jump(200, 175).keys())
      .show(540, PINK)
      .finish();

    expect(sampleAt(moment, 100, frameFor()).soak).toBeUndefined();
  });

  it("says the moment is over once everything has come to rest", () => {
    const moment = new MomentDraft(PLAIN, FEEL).restsAt(300).finish();

    expect([
      sampleAt(moment, 299, frameFor()).over,
      sampleAt(moment, 300, frameFor()).over,
    ]).toEqual([false, true]);
  });

  it("writes into the records it is handed", () => {
    const frame = frameFor();
    const { body, worn, flying } = frame;

    sampleAt(new MomentDraft(PLAIN, FEEL).finish(), 0, frame);

    expect(frame.body).toBe(body);
    expect(frame.worn).toBe(worn);
    expect(frame.flying).toBe(flying);
  });

  it("throws for a moment with more clingers than the frame keeps records for", () => {
    const draft = new MomentDraft(PLAIN, FEEL);
    draft.clinger(CLING_SPOTS.length).of("turn").jump(0, 5);

    expect(() => sampleAt(draft.finish(), 0, frameFor())).toThrow(RangeError);
  });

  it("throws for a moment with more things in the air than the frame keeps records for", () => {
    const moment = new MomentDraft(PLAIN, FEEL)
      .fly({ id: "beanie" }, 0, 100, {})
      .fly({ id: "crown" }, 0, 100, {})
      .finish();

    expect(() => sampleAt(moment, 0, frameFor())).toThrow(RangeError);
  });
});
