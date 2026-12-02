import { cacheSounds } from "@fz/phaser/testing";
import { Sound } from "phaser";
import {
  type Stage,
  momentFrom,
  playTo,
  startStage,
} from "../../testing/scene_shell";
import type { Cue, Moment } from "../../view/moment/moment";
import { SOUND_SPRITE } from "./stage_sounds";

/** The fuzzball hopping at a tap on it. */
const HOP = momentFrom({ kind: "hop" }, {}, {});

/** Returns a moment whose sounds are the cues given, over at 600 ms. */
function cueing(...cues: readonly Cue[]): Moment {
  return { ...HOP, untilMs: 600, cues };
}

/** Returns a cue to play a sound at a time. */
function play(sound: Cue["sound"], atMs: number): Cue {
  return { kind: "play", atMs, sound };
}

/** Returns a cue to stop a sound at a time. */
function stop(sound: Cue["sound"], atMs: number): Cue {
  return { kind: "stop", atMs, sound };
}

/** Runs the stage and hears what its sound player is asked to play from the next frame: each sound once, risen as it is, and the held sounds held. */
async function startHearing(): Promise<{
  readonly stage: Stage;
  readonly played: () => unknown[][];
  readonly held: () => boolean | undefined;
}> {
  const stage = await startStage();
  const { player } = stage.scene.sounds;
  const played = vi.spyOn(player, "playRisen");
  const held = vi.spyOn(player, "playWhileHeld");
  return {
    stage,
    played: () => played.mock.calls,
    held: () => held.mock.lastCall?.[1],
  };
}

describe("StageSounds", () => {
  it("are muted while the player wants none", async () => {
    const stage = await startStage();

    stage.shell.wantsSound = false;
    stage.run.advance(16);

    expect(stage.scene.sound.mute).toBe(true);
  });

  it("leave the stage drawn where the sprite can't be loaded", async () => {
    const { run, scene } = await startStage();

    expect([scene.sounds.player.loaded, run.ready]).toEqual([false, true]);
  });

  it("play each cue of a moment as the frame reaches its time", async () => {
    const { stage, played } = await startHearing();

    playTo(stage, cueing(play("hop", 0), play("spark", 40)), 32);

    expect(played()).toEqual([["hop", 0]]);
  });

  it("play each cue once, however long the moment plays on", async () => {
    const { stage, played } = await startHearing();

    playTo(stage, cueing(play("hop", 0), play("spark", 40)), 200);

    expect(played()).toEqual([
      ["hop", 0],
      ["spark", 0],
    ]);
  });

  it("play a sound cued twice in a frame once", async () => {
    const { stage, played } = await startHearing();

    playTo(stage, cueing(play("hop", 0), play("hop", 0)), 0);

    expect(played()).toEqual([["hop", 0]]);
  });

  it("play a new moment's cues from its start", async () => {
    const { stage, played } = await startHearing();
    playTo(stage, cueing(play("hop", 0)), 100);

    playTo(stage, cueing(play("cut", 0)), 0);

    expect(played()).toEqual([
      ["hop", 0],
      ["cut", 0],
    ]);
  });

  it("play a sound of the house's, as the sprite holds every sound", async () => {
    const { stage, played } = await startHearing();

    playTo(stage, cueing(play("door", 0)), 32);

    expect(played()).toEqual([["door", 0]]);
  });

  it("stop nothing at a cue to stop a sound not held", async () => {
    const { stage, played } = await startHearing();

    playTo(stage, cueing(stop("hop", 0)), 32);

    expect(played()).toEqual([]);
  });

  describe("an aside", () => {
    it("plays its cues beside the moment playing, from the frame that meets it", async () => {
      const { stage, played } = await startHearing();
      playTo(stage, cueing(play("hop", 0), play("spark", 400)), 100);

      stage.shell.heardAside = cueing(play("tab", 0), play("page", 40));
      stage.run.advance(16 + 48);

      expect(played()).toEqual([
        ["hop", 0],
        ["tab", 0],
        ["page", 0],
      ]);
    });

    it("leaves the moment's cues to come to play as the frame reaches them", async () => {
      const { stage, played } = await startHearing();
      playTo(stage, cueing(play("hop", 0), play("spark", 120)), 100);

      stage.shell.heardAside = cueing(play("tab", 0));
      stage.run.advance(48);

      expect(played()).toEqual([
        ["hop", 0],
        ["tab", 0],
        ["spark", 0],
      ]);
    });
  });

  describe("charging", () => {
    it("is held from its cue to play", async () => {
      const { stage, held } = await startHearing();

      playTo(stage, cueing(play("charging", 0)), 200);

      expect(held()).toBe(true);
    });

    it("is let go at its cue to stop", async () => {
      const { stage, held } = await startHearing();

      playTo(stage, cueing(play("charging", 0), stop("charging", 100)), 200);

      expect(held()).toBe(false);
    });

    it("is let go as the next moment plays", async () => {
      const { stage, held } = await startHearing();
      playTo(stage, cueing(play("charging", 0)), 200);

      playTo(stage, cueing(), 0);

      expect(held()).toBe(false);
    });

    it("plays on through an aside", async () => {
      const { stage, held } = await startHearing();
      playTo(stage, cueing(play("charging", 0)), 200);

      stage.shell.heardAside = cueing(play("tab", 0));
      stage.run.advance(16);

      expect(held()).toBe(true);
    });

    it("plays on through a new moment that holds it again from its start", async () => {
      const { stage, held } = await startHearing();
      playTo(stage, cueing(play("charging", 0)), 200);

      playTo(stage, cueing(play("charging", 0)), 0);

      expect(held()).toBe(true);
    });
  });

  it("reach the sprite once it has loaded", async () => {
    const stage = await startStage();
    cacheSounds(stage.scene, SOUND_SPRITE.key);
    const sounded = vi.spyOn(Sound.NoAudioSound.prototype, "play");
    onTestFinished(() => {
      sounded.mockRestore();
    });

    playTo(stage, cueing(play("hop", 0)), 0);

    expect(sounded.mock.calls.map(([name]) => name)).toEqual(["hop"]);
  });
});
