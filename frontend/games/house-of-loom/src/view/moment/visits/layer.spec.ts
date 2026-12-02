import { lookOf } from "../../../testing/looks";
import { MomentDraft } from "../build";
import { FEEL } from "../feel";
import type { Moment } from "../moment";
import { frameFor, sampleAt } from "../sample";
import { LayerDraft, laidOver, startedBefore } from "./layer";

/** Returns a moment in which the fuzzball squashes 10% over 300 and leans 5 degrees, its eyes wide then at rest, sounding a hat landing. */
function squashing(): Moment {
  const draft = new MomentDraft(
    { look: lookOf({}), decor: undefined },
    FEEL,
  ).plays(0, "hat-on");
  draft.body.of("squash").move(0, 300, 0.9, "linear");
  draft.body.of("turn").move(0, 300, 5, "linear");
  return draft.face(0, "wide").face(250, "rest").finish();
}

describe("laidOver", () => {
  it("leaves a number of the body the layer moves to the moment until the layer's first key", () => {
    const layer = new LayerDraft();
    layer.body.of("squash").move(100, 50, 1.2, "linear");

    const moment = laidOver(squashing(), layer.layer(), FEEL);

    expect(sampleAt(moment, 90, frameFor()).body.squash).toBeCloseTo(0.97);
  });

  it("moves a number of the body on from where the moment left it by the layer's keys", () => {
    const layer = new LayerDraft();
    layer.body.of("squash").move(100, 100, 1.2, "linear");

    const moment = laidOver(squashing(), layer.layer(), FEEL);

    // Halfway from where the moment's squash stood at 100, a third of the
    // way to 0.9, to the layer's 1.2.
    expect(sampleAt(moment, 150, frameFor()).body.squash).toBeCloseTo(
      (1 - 0.1 / 3 + 1.2) / 2,
    );
  });

  it("drops the moment's keys of a number the layer moves that start from its first", () => {
    const layer = new LayerDraft();
    layer.body.of("squash").move(0, 50, 1.2, "linear");

    const moment = laidOver(squashing(), layer.layer(), FEEL);

    expect(moment.body.squash).toEqual([
      { atMs: 0, ms: 50, to: 1.2, easing: "linear" },
    ]);
  });

  it("leaves the numbers of the body the layer doesn't move as the moment moves them", () => {
    const layer = new LayerDraft();
    layer.body.of("squash").move(100, 50, 1.2, "linear");

    expect(laidOver(squashing(), layer.layer(), FEEL).body.turn).toEqual(
      squashing().body.turn,
    );
  });

  it("gives the eyes the layer's faces from its first", () => {
    const layer = new LayerDraft().face(200, "happy").face(400, "rest");

    expect(laidOver(squashing(), layer.layer(), FEEL).faces).toEqual([
      { atMs: 0, face: "wide" },
      { atMs: 200, face: "happy" },
      { atMs: 400, face: "rest" },
    ]);
  });

  it("leaves the eyes to the moment where the layer gives them no face", () => {
    const layer = new LayerDraft().plays(100, "wish-1");

    expect(laidOver(squashing(), layer.layer(), FEEL).faces).toEqual(
      squashing().faces,
    );
  });

  it("plays the layer's sounds beside the moment's, in the order they start", () => {
    const layer = new LayerDraft().plays(100, "wish-2").plays(0, "wish-1");

    expect(
      laidOver(squashing(), layer.layer(), FEEL).cues.map((cue) => cue.sound),
    ).toEqual(["hat-on", "wish-1", "wish-2"]);
  });

  it("spawns the layer's rings beside the moment's effects", () => {
    const ring = {
      kind: "ring",
      atMs: 40,
      at: [0, 0],
      from: 90,
      to: 150,
      lifeMs: 320,
    } as const;

    expect(
      laidOver(squashing(), new LayerDraft().effect(ring).layer(), FEEL)
        .effects,
    ).toEqual([ring]);
  });

  it("is over once a ring it spawns has faded, though the moment is over before", () => {
    const layer = new LayerDraft().effect({
      kind: "ring",
      atMs: 400,
      at: [0, 0],
      from: 90,
      to: 150,
      lifeMs: 320,
    });

    expect(laidOver(squashing(), layer.layer(), FEEL).untilMs).toBe(720);
  });

  it("is over once a crackle it spawns has burned out", () => {
    const layer = new LayerDraft().effect({
      kind: "crackle",
      atMs: 400,
      at: [0, 0],
    });

    expect(laidOver(squashing(), layer.layer(), FEEL).untilMs).toBe(
      400 + FEEL.crackleMs,
    );
  });

  it("is over once the layer's last key ends", () => {
    const layer = new LayerDraft();
    layer.body.of("y").move(500, 100, -20, "bump");

    expect(laidOver(squashing(), layer.layer(), FEEL).untilMs).toBe(600);
  });

  it("is over when the moment is where the layer is over before it", () => {
    const layer = new LayerDraft().plays(100, "wish-1");

    expect(laidOver(squashing(), layer.layer(), FEEL).untilMs).toBe(300);
  });
});

describe("startedBefore", () => {
  it("keeps the items that start before a time and drops the rest", () => {
    expect(
      startedBefore([{ atMs: 0 }, { atMs: 99 }, { atMs: 100 }], 100),
    ).toEqual([{ atMs: 0 }, { atMs: 99 }]);
  });
});
