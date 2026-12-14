import { cacheSounds, runBareScene } from "@fz/phaser/testing";
import { Sound } from "phaser";
import type { MockInstance } from "vitest";
import type { Clump } from "../rules/clumps/clump";
import { gameOn } from "../testing/game_on";
import { type Board, SceneShell, startBoard } from "../testing/scene_shell";
import { playOfCue } from "../view/sounds/plays";
import type { SoundName } from "../view/sounds/sounds";
import { PINNED_FEEL } from "../view/timeline/feel";
import type { Moment } from "../view/timeline/moment";
import { playMsOf } from "../view/timeline/play_ms";
import type { SoundCue } from "../view/timeline/timeline";
import { BoardSounds, SOUND_SPRITE } from "./board_sounds";

/** Describes what the sound player was asked to play: each sound, risen how far, where across the board and how loud. */
type Played = MockInstance<
  (name: SoundName, detune: number, across: number, volume?: number) => void
>;

/** Describes the board heard: the scene run for a shell, and what its sound player was asked to play since. */
interface Heard extends Board {
  readonly played: Played;
}

/** A square clump in the air, its top left fuzzball 2 from the left wall. */
const SQUARE_IN_AIR: Clump = { shape: "square", turn: 0, at: { x: 2, y: 4 } };

/** Runs the scene for a shell, Relaxed on so its clump doesn't fall, and hears what it plays from the next frame. */
async function startHearing(shell = new SceneShell()): Promise<Heard> {
  shell.command({ type: "relax", on: true });
  const board = await startBoard(shell);
  const played = vi.spyOn(board.scene.sounds.player, "playAt");
  return { ...board, played };
}

/** Returns the board heard, its square clump in the air over two rows it fills, their gaps under it. */
async function overTwoRows(): Promise<Heard> {
  return startHearing(
    new SceneShell(gameOn(["12..3412", "34..1234"], SQUARE_IN_AIR)),
  );
}

/** Returns the calls of one sound. */
function callsOf(played: Played, sound: SoundName): readonly unknown[][] {
  return played.mock.calls.filter(([name]) => name === sound);
}

/** Returns a moment of the cues given and nothing else, begun as play began. */
function momentOf(cues: readonly SoundCue[]): Moment {
  return {
    timeline: {
      tracks: new Map(),
      effects: [],
      cues,
      endMs: 100,
      feel: PINNED_FEEL,
    },
    startMs: playMsOf(0),
  };
}

/** Returns the sounds of a scene of their own, the sprite cached as a load that worked would, till the test finishes. */
async function bareSounds(): Promise<BoardSounds> {
  const run = await runBareScene();
  onTestFinished(() => {
    run.destroy();
  });
  const sounds = new BoardSounds(run.scene);
  cacheSounds(run.scene, SOUND_SPRITE.key);
  return sounds;
}

describe("BoardSounds", () => {
  it("plays the sound of an event as the play hands it on, as recorded", async () => {
    const { shell, run, played } = await startHearing(
      new SceneShell(gameOn(["........"], SQUARE_IN_AIR)),
    );

    shell.command({ type: "move", by: 1 });
    run.advance(16);

    expect(played.mock.calls).toEqual([["move", 0, 0, 1]]);
  });

  it("plays the shell's own sounds as it asks for them", async () => {
    const { shell, run, played } = await startHearing();

    shell.cued.push("pause");
    run.advance(16);

    expect(played.mock.calls).toEqual([["pause", 0, 0, 1]]);
  });

  it("plays each cue of the moment as the frame passes it, up its ladder and as loud as it says", async () => {
    const { shell, run, played } = await overTwoRows();

    shell.command({ type: "drop" });
    run.advance(2000, 4);

    const hops = Array.from({ length: 8 }, (_, column) => [
      "hop",
      playOfCue({ atMs: 0, sound: "hop", rung: column + 1 }).cents,
      0,
      PINNED_FEEL.hopGain + PINNED_FEEL.hopGainPerColumn * column,
    ]);
    expect(callsOf(played, "hop")).toEqual(hops);
  });

  it("plays each cue once, not again in the frames after", async () => {
    const { shell, run, played } = await overTwoRows();

    shell.command({ type: "drop" });
    run.advance(3000);

    expect(callsOf(played, "row-2")).toEqual([["row-2", 0, 0, 1]]);
  });

  it("hears no cue again of the moment under way as Less motion plays it anew", async () => {
    const { shell, run, played } = await overTwoRows();
    shell.command({ type: "drop" });
    run.advance(112);

    shell.welcomesMotion = false;
    run.advance(3000);

    expect(callsOf(played, "crackle")).toEqual([["crackle", 0, 0, 1]]);
  });

  it("plays a sound called for twice in a frame once, as high as it rose and as loud as its loudest call", async () => {
    const sounds = await bareSounds();
    const played = vi.spyOn(sounds.player, "playAt");

    sounds.hearMoment(
      momentOf([
        { atMs: 0, sound: "hop", rung: 3, gain: 0.5 },
        { atMs: 10, sound: "hop", rung: 1, gain: 0.9 },
      ]),
      playMsOf(16),
    );
    sounds.play(true);

    expect(played.mock.calls).toEqual([["hop", 400, 0, 0.9]]);
  });

  it("plays a new moment's cues from its start", async () => {
    const sounds = await bareSounds();
    sounds.hearMoment(momentOf([{ atMs: 0, sound: "crackle" }]), playMsOf(50));
    sounds.play(true);
    const played = vi.spyOn(sounds.player, "playAt");

    sounds.hearMoment(momentOf([{ atMs: 0, sound: "chain" }]), playMsOf(60));
    sounds.play(true);

    expect(played.mock.calls).toEqual([["chain", 0, 0, 1]]);
  });

  it("reaches the sprite, risen and as loud as the cue says", async () => {
    const sounds = await bareSounds();
    const play = vi.spyOn(Sound.NoAudioSound.prototype, "play");
    onTestFinished(() => {
      play.mockRestore();
    });

    sounds.hearMoment(
      momentOf([{ atMs: 0, sound: "hop", rung: 2, gain: 0.5 }]),
      playMsOf(0),
    );
    sounds.play(true);

    expect(play.mock.calls).toEqual([["hop", { detune: 200, volume: 0.5 }]]);
  });

  it("mutes the game's sound while the player wants none", async () => {
    const { shell, run, scene } = await startHearing();

    shell.wantsSound = false;
    run.advance(16);

    expect(scene.sound.mute).toBe(true);
  });

  it("lets the game be heard again once the player wants sound", async () => {
    const shell = new SceneShell();
    shell.wantsSound = false;
    const { run, scene } = await startHearing(shell);

    shell.wantsSound = true;
    run.advance(16);

    expect(scene.sound.mute).toBe(false);
  });

  it("draws the board before the sprite has loaded", async () => {
    const { run, scene } = await startHearing();

    expect({ loaded: scene.sounds.player.loaded, ready: run.ready }).toEqual({
      loaded: false,
      ready: true,
    });
  });
});
