import { NO_TURN } from "@fz/dress-up/rules/wishes";
import { momentFrom, playTo, startStage } from "../testing/scene_shell";
import {
  effectsAtRest,
  effectsFor,
  sampleEffects,
} from "../view/moment/effects";
import { FEEL } from "../view/moment/feel";
import { idleAt } from "../view/moment/idle";
import { frameFor, sampleAt } from "../view/moment/sample";

/** The fuzzball hopping at a tap on it. */
const HOP = momentFrom({ kind: "hop" }, {}, {});

/** The fur given a new cut, its trimmings flying. */
const CUT = momentFrom(
  { kind: "cut", was: "round", is: "spiky", wishes: NO_TURN },
  {},
  { cut: "spiky" },
);

describe("HouseOfLoomScene", () => {
  it("says it is ready once it has drawn its first frame", async () => {
    const { run } = await startStage();

    expect(run.ready).toBe(true);
  });

  describe("its clock", () => {
    it("plays a moment handed before its first frame from that frame", async () => {
      const { scene } = await startStage((shell) => {
        shell.playing = HOP;
      });

      expect(scene.momentMs).toBe(0);
    });

    it("plays a moment from the frame that meets it", async () => {
      const stage = await startStage();

      playTo(stage, HOP, 0);

      expect(stage.scene.momentMs).toBe(0);
    });

    it("plays a moment on by the time each frame takes", async () => {
      const stage = await startStage();

      playTo(stage, HOP, 64);

      expect(stage.scene.momentMs).toBe(64);
    });

    it("plays a new moment from the frame that meets it, a tap during a moment playing it at once", async () => {
      const stage = await startStage();
      playTo(stage, HOP, 64);

      playTo(stage, CUT, 32);

      expect(stage.scene.momentMs).toBe(32);
    });

    it("plays an aside from the frame that meets it, the moment playing on", async () => {
      const stage = await startStage();
      playTo(stage, HOP, 64);

      stage.shell.heardAside = CUT;
      stage.run.advance(32);

      expect([stage.scene.momentMs, stage.scene.asideMs]).toEqual([96, 16]);
    });
  });

  describe("its records", () => {
    it("samples the moment at its clock", async () => {
      const stage = await startStage();

      playTo(stage, HOP, 144);

      expect(stage.scene.frame.body.y).toBe(
        sampleAt(HOP, 144, frameFor()).body.y,
      );
    });

    it("samples the effects the moment spawns at its clock", async () => {
      const stage = await startStage();

      playTo(stage, CUT, 160);

      const { tufts } = sampleEffects(CUT, 160, FEEL, effectsFor());
      expect(stage.scene.effects.tufts[0]).toEqual(tufts[0]);
    });

    it("samples a moment no more once it is over, where it left its parts", async () => {
      const stage = await startStage();
      playTo(stage, { ...HOP, untilMs: 112 }, 112);
      const lifted = stage.scene.frame.body.y;

      stage.run.advance(32);

      expect(stage.scene.frame.body.y).toBe(lifted);
    });
  });

  describe("at rest", () => {
    it("is at rest before any moment", async () => {
      const { scene } = await startStage();

      expect(scene.resting).toBe(true);
    });

    it("is not at rest while a moment plays", async () => {
      const stage = await startStage();

      playTo(stage, HOP, 160);

      expect(stage.scene.resting).toBe(false);
    });

    it("is at rest once its moment is over", async () => {
      const stage = await startStage();

      playTo(stage, HOP, HOP.untilMs);

      expect(stage.scene.resting).toBe(true);
    });

    it("breathes on its clock", async () => {
      const { run, scene } = await startStage();

      run.advance(800);

      expect(scene.frame.body.squash).toBe(
        idleAt(816, FEEL, "full", frameFor()).body.squash,
      );
    });

    it("breathes no more with Less motion", async () => {
      const { run, scene } = await startStage((shell) => {
        shell.lessMotion = true;
      });

      run.advance(800);

      expect(scene.frame.body.squash).toBe(1);
    });

    it("flickers the sparks about its fur on its clock", async () => {
      const { run, scene } = await startStage();

      run.advance(800);

      expect(scene.effects.sparksTurn).toBe(
        effectsAtRest(816, FEEL, effectsFor()).sparksTurn,
      );
    });
  });
});
