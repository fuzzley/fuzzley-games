import { type Scene, Sound } from "phaser";
import type { HostedScene } from "../host";
import { type SceneRun, cacheSounds, runBareScene } from "../testing";
import { LET_GO_SECONDS } from "./held_sounds";
import { fadeOut } from "./output";
import { type SoundSprite, SpritePlayer } from "./sprite_player";

// The headless game plays no Web Audio, so this watches the fade asked for;
// output.spec.ts holds what it does.
vi.mock("./output", { spy: true });

/** A sprite of two sounds. */
const SPRITE: SoundSprite<"ping" | "pong"> = {
  key: "test-sounds",
  spritemap: {
    spritemap: {
      ping: { start: 0, end: 0.1, loop: false },
      pong: { start: 0.2, end: 0.3, loop: false },
    },
  },
  url: "sounds.wav",
};

/** Returns the sprite's sounds the game holds, not yet let go. */
function soundsIn(scene: Scene): Sound.BaseSound[] {
  return scene.sound.getAll(SPRITE.key).filter((sound) => !sound.pendingRemove);
}

describe("SpritePlayer's held sounds", () => {
  let run: SceneRun<HostedScene> | null = null;

  /** Starts a bare scene with a player of the sprite, loaded and wanted. */
  async function startPlayer(): Promise<{
    scene: Scene;
    player: SpritePlayer<"ping" | "pong">;
  }> {
    run = await runBareScene();
    const player = new SpritePlayer(run.scene, SPRITE);
    cacheSounds(run.scene, SPRITE.key);
    player.follow(true);
    return { scene: run.scene, player };
  }

  afterEach(() => {
    vi.restoreAllMocks();
    run?.destroy();
    run = null;
  });

  describe("hold", () => {
    // The headless game plays no audio, so this watches the call itself.
    it("loops the sound held", async () => {
      const { player } = await startPlayer();
      const play = vi.spyOn(Sound.NoAudioSound.prototype, "play");

      player.hold("ping", true);

      expect(play).toHaveBeenCalledWith("ping", { loop: true });
    });

    it("plays a sound held again on as it was", async () => {
      const { player } = await startPlayer();
      player.hold("ping", true);
      const play = vi.spyOn(Sound.NoAudioSound.prototype, "play");

      player.hold("ping", true);

      expect(play).not.toHaveBeenCalled();
    });

    it("holds one sound for each held, however often it is held", async () => {
      const { scene, player } = await startPlayer();

      player.hold("ping", true);
      player.hold("ping", true);
      player.hold("pong", true);

      expect(soundsIn(scene)).toHaveLength(2);
    });

    it("stops a sound let go, and only that one", async () => {
      const { scene, player } = await startPlayer();
      player.hold("ping", true);
      player.hold("pong", true);

      player.hold("ping", false);

      expect(soundsIn(scene)).toHaveLength(1);
    });

    it("holds a sound again once it was let go", async () => {
      const { scene, player } = await startPlayer();
      player.hold("ping", true);
      player.hold("ping", false);

      player.hold("ping", true);

      expect(soundsIn(scene)).toHaveLength(1);
    });

    it("says it holds a sound held", async () => {
      const { player } = await startPlayer();

      player.hold("ping", true);

      expect([player.holds("ping"), player.holds("pong")]).toEqual([
        true,
        false,
      ]);
    });

    it("says it holds a sound no more once it is let go", async () => {
      const { player } = await startPlayer();
      player.hold("ping", true);

      player.hold("ping", false);

      expect(player.holds("ping")).toBe(false);
    });

    it("says it holds nothing it couldn't start", async () => {
      const { player } = await startPlayer();
      player.follow(false);

      player.hold("ping", true);

      expect(player.holds("ping")).toBe(false);
    });

    it("lets go of a sound not held without a fuss", async () => {
      const { scene, player } = await startPlayer();

      player.hold("ping", false);

      expect(soundsIn(scene)).toHaveLength(0);
    });

    it("stops every sound held as the player turns sound off", async () => {
      const { scene, player } = await startPlayer();
      player.hold("ping", true);
      player.hold("pong", true);

      player.follow(false);

      expect(soundsIn(scene)).toHaveLength(0);
    });

    it("holds a sound again once sound is turned back on", async () => {
      const { scene, player } = await startPlayer();
      player.hold("ping", true);
      player.follow(false);
      player.follow(true);

      player.hold("ping", true);

      expect(soundsIn(scene)).toHaveLength(1);
    });

    it("holds nothing while the player wants no sound", async () => {
      const { scene, player } = await startPlayer();
      player.follow(false);

      player.hold("ping", true);

      expect(soundsIn(scene)).toHaveLength(0);
    });

    it("holds nothing before the player has been asked", async () => {
      run = await runBareScene();
      const player = new SpritePlayer(run.scene, SPRITE);
      cacheSounds(run.scene, SPRITE.key);

      player.hold("ping", true);

      expect(soundsIn(run.scene)).toHaveLength(0);
    });

    it("holds nothing before the sprite is in the cache", async () => {
      run = await runBareScene();
      const player = new SpritePlayer(run.scene, SPRITE);
      player.follow(true);

      player.hold("ping", true);

      expect(soundsIn(run.scene)).toHaveLength(0);
    });

    it("stops every sound held as the scene ends", async () => {
      const { scene, player } = await startPlayer();
      player.hold("ping", true);

      scene.game.scene.stop(scene.scene.key);

      expect(soundsIn(scene)).toHaveLength(0);
    });
  });

  describe("playWhileHeld", () => {
    // The headless game plays no audio, so this watches the call itself.
    it("plays the sound held once from its start, looping nothing", async () => {
      const { player } = await startPlayer();
      const play = vi.spyOn(Sound.NoAudioSound.prototype, "play");

      player.playWhileHeld("ping", true);

      expect(play.mock.calls).toEqual([["ping", undefined]]);
    });

    it("plays a sound held again on as it was, and past its end stays silent", async () => {
      const { player } = await startPlayer();
      player.playWhileHeld("ping", true);
      const play = vi.spyOn(Sound.NoAudioSound.prototype, "play");

      player.playWhileHeld("ping", true);
      player.playWhileHeld("ping", true);

      expect(play).not.toHaveBeenCalled();
    });

    it("plays a sound again from its start once it was let go and held again", async () => {
      const { player } = await startPlayer();
      player.playWhileHeld("ping", true);
      player.playWhileHeld("ping", false);
      const play = vi.spyOn(Sound.NoAudioSound.prototype, "play");

      player.playWhileHeld("ping", true);

      expect(play.mock.calls).toEqual([["ping", undefined]]);
    });

    it("plays one sound for each held, however often it is held", async () => {
      const { scene, player } = await startPlayer();

      player.playWhileHeld("ping", true);
      player.playWhileHeld("ping", true);
      player.playWhileHeld("pong", true);

      expect(soundsIn(scene)).toHaveLength(2);
    });

    it("fades a sound out as it is let go, and only that one", async () => {
      const { scene, player } = await startPlayer();
      player.playWhileHeld("ping", true);
      const [ping] = soundsIn(scene);
      player.playWhileHeld("pong", true);
      vi.mocked(fadeOut).mockClear();

      player.playWhileHeld("ping", false);

      expect({
        faded: vi.mocked(fadeOut).mock.calls,
        left: soundsIn(scene).length,
      }).toEqual({ faded: [[ping, LET_GO_SECONDS]], left: 1 });
    });

    it("lets go of a sound not held without a fuss", async () => {
      const { scene, player } = await startPlayer();

      player.playWhileHeld("ping", false);

      expect(soundsIn(scene)).toHaveLength(0);
    });

    it("plays nothing while the player wants no sound", async () => {
      const { scene, player } = await startPlayer();
      player.follow(false);

      player.playWhileHeld("ping", true);

      expect(soundsIn(scene)).toHaveLength(0);
    });

    it("plays nothing before the player has been asked", async () => {
      run = await runBareScene();
      const player = new SpritePlayer(run.scene, SPRITE);
      cacheSounds(run.scene, SPRITE.key);

      player.playWhileHeld("ping", true);

      expect(soundsIn(run.scene)).toHaveLength(0);
    });

    it("plays nothing before the sprite is in the cache", async () => {
      run = await runBareScene();
      const player = new SpritePlayer(run.scene, SPRITE);
      player.follow(true);

      player.playWhileHeld("ping", true);

      expect(soundsIn(run.scene)).toHaveLength(0);
    });

    it("fades out every sound held as the player turns sound off", async () => {
      const { scene, player } = await startPlayer();
      player.playWhileHeld("ping", true);
      player.playWhileHeld("pong", true);
      const [ping, pong] = soundsIn(scene);
      vi.mocked(fadeOut).mockClear();

      player.follow(false);

      expect({
        faded: vi.mocked(fadeOut).mock.calls,
        left: soundsIn(scene).length,
      }).toEqual({
        faded: [
          [ping, LET_GO_SECONDS],
          [pong, LET_GO_SECONDS],
        ],
        left: 0,
      });
    });

    it("plays a sound held again once sound is turned back on", async () => {
      const { scene, player } = await startPlayer();
      player.playWhileHeld("ping", true);
      player.follow(false);
      player.follow(true);

      player.playWhileHeld("ping", true);

      expect(soundsIn(scene)).toHaveLength(1);
    });

    it("fades out every sound held as the scene ends", async () => {
      const { scene, player } = await startPlayer();
      player.playWhileHeld("ping", true);
      const [ping] = soundsIn(scene);
      vi.mocked(fadeOut).mockClear();

      scene.game.scene.stop(scene.scene.key);

      expect({
        faded: vi.mocked(fadeOut).mock.calls,
        left: soundsIn(scene).length,
      }).toEqual({ faded: [[ping, LET_GO_SECONDS]], left: 0 });
    });

    it("keeps a sound held on a loop apart from one played while held", async () => {
      const { scene, player } = await startPlayer();
      player.hold("ping", true);

      player.playWhileHeld("ping", true);
      player.playWhileHeld("ping", false);

      expect([player.holds("ping"), soundsIn(scene).length]).toEqual([true, 1]);
    });
  });
});
