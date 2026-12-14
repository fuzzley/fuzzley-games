import { viewport } from "@fz/phaser/testing/pure";
import { PINNED_TIMING } from "../../rules/timing";
import type { Placed } from "../../rules/tray/tray";
import { layoutOf } from "../board/layout";
import { Draft, middleOf } from "./draft";
import { PINNED_FEEL } from "./feel";

/** A red fuzzball, numbered 7, on the third square of the floor row. */
const RED: Placed = { at: { x: 2, y: 15 }, cell: { kind: "red", id: 7 } };

/** A blue fuzzball, numbered 8, beside it. */
const BLUE: Placed = { at: { x: 3, y: 15 }, cell: { kind: "blue", id: 8 } };

/** Returns an empty draft on a board 400 by 300, in the design's feel, by the pinned timing. */
function draftOf(): Draft {
  return new Draft(PINNED_FEEL, layoutOf(viewport(400, 300, 1)), PINNED_TIMING);
}

describe("middleOf()", () => {
  it("finds a square's middle half a square in from its top left corner", () => {
    expect(middleOf({ x: 2, y: 15 })).toEqual({ x: 2.5, y: 15.5 });
  });
});

describe("Draft", () => {
  it("begins a fuzzball's track once, at rest on its square's middle", () => {
    const draft = draftOf();

    const first = draft.trackOf(RED);
    const again = draft.trackOf(RED);

    expect({ same: first === again, look: first.look }).toEqual({
      same: true,
      look: {
        x: 2.5,
        y: 15.5,
        scaleX: 1,
        scaleY: 1,
        turn: 0,
        alpha: 1,
        lift: 0,
      },
    });
  });

  it("finishes a track as done once its last key and face are over", () => {
    const draft = draftOf();
    const track = draft.trackOf(RED);
    draft.key(track, "y", { atMs: 50, ms: 100, to: 16, easing: "in" });
    draft.face(track, 180, "blink");

    const done = draft.finish().tracks.get(7);

    expect({ untilMs: done?.untilMs, doneMs: done?.doneMs }).toEqual({
      untilMs: null,
      doneMs: 180,
    });
  });

  it("finishes a fuzzball that goes as done when it goes, and the moment not over before", () => {
    const draft = draftOf();
    const track = draft.trackOf(RED);
    draft.key(track, "alpha", { atMs: 0, ms: 400, to: 0, easing: "linear" });
    draft.gone(track, 300);

    const timeline = draft.finish();

    expect({
      untilMs: timeline.tracks.get(7)?.untilMs,
      doneMs: timeline.tracks.get(7)?.doneMs,
      endMs: timeline.endMs,
    }).toEqual({ untilMs: 300, doneMs: 300, endMs: 300 });
  });

  it("holds each fuzzball it moves to its end and after once told to, except one that goes", () => {
    const draft = draftOf();
    draft.face(draft.trackOf(RED), 90, "sleepy");
    draft.gone(draft.trackOf(BLUE), 40);
    draft.holdAll();

    const { tracks } = draft.finish();

    expect([tracks.get(7)?.doneMs, tracks.get(8)?.doneMs]).toEqual([null, 40]);
  });

  it("has a face a later part gives cut off the faces an earlier part gave from then on", () => {
    const draft = draftOf();
    const track = draft.trackOf(RED);
    draft.face(track, 40, "blink");
    draft.face(track, 160, "rest");

    draft.face(track, 90, "eep");

    expect(draft.finish().tracks.get(7)?.faces).toEqual([
      { atMs: 40, face: "blink" },
      { atMs: 90, face: "eep" },
    ]);
  });

  it("shakes the board as far as half its width each way, in device pixels, held, then halving until too faint to see", () => {
    const draft = new Draft(
      PINNED_FEEL,
      layoutOf(viewport(400, 300, 2)),
      PINNED_TIMING,
    );

    draft.shake(100, 7, 260);
    draft.shake(500, 0.05, 0);

    expect(draft.finish().effects).toEqual([
      {
        what: "shake",
        atMs: 100,
        ms: 260 + 80 * Math.log2(7 / 0.05),
        holdMs: 260,
        px: 7,
      },
    ]);
  });

  it("throws no more tufts within a tuft's longest flight of each other than the feel allows", () => {
    const draft = new Draft(
      { ...PINNED_FEEL, mostTufts: 5 },
      layoutOf(viewport(400, 300, 1)),
      PINNED_TIMING,
    );
    const tufts = {
      what: "tufts",
      at: { x: 1.5, y: 2.5 },
      kind: "red",
      id: 7,
      count: 4,
    } as const;

    draft.effect({ ...tufts, atMs: 100 });
    draft.effect({ ...tufts, atMs: 0 });
    draft.effect({ ...tufts, atMs: 100 + 680 });

    expect(
      draft
        .finish()
        .effects.map((effect) => [
          effect.atMs,
          effect.what === "tufts" ? effect.count : 0,
        ]),
    ).toEqual([
      [0, 1],
      [100, 4],
      [780, 4],
    ]);
  });

  it("keeps the latest time the moment may not be over before", () => {
    const draft = draftOf();

    draft.endAt(500);
    draft.endAt(200);

    expect(draft.finish().endMs).toBe(500);
  });

  it("puts each track's keys, the effects and the cues in the order they start", () => {
    const draft = draftOf();
    const track = draft.trackOf(RED);
    draft.key(track, "y", { atMs: 90, ms: 10, to: 16, easing: "out" });
    draft.key(track, "y", { atMs: 30, ms: 10, to: 15, easing: "out" });
    draft.cue({ atMs: 70, sound: "hop", rung: 3 });
    draft.cue({ atMs: 10, sound: "crackle" });
    draft.effect({ what: "sparks", atMs: 80, ms: 100, at: { x: 1, y: 2 } });
    draft.effect({ what: "sparks", atMs: 40, ms: 100, at: { x: 3, y: 4 } });

    const timeline = draft.finish();
    const done = timeline.tracks.get(7);

    expect({
      keys: done?.keys.y?.map(({ atMs }) => atMs),
      cues: timeline.cues.map(({ atMs }) => atMs),
      effects: timeline.effects.map(({ atMs }) => atMs),
    }).toEqual({
      keys: [30, 90],
      cues: [10, 70],
      effects: [40, 80],
    });
  });
});
