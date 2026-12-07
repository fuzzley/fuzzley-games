import { type Scene, Sound } from "phaser";
import type { HostedScene } from "../host";
import { type SceneRun, cacheSounds, runBareScene } from "../testing";
import { limitSound, playMono } from "./output";
import { type SoundSprite, SpritePlayer } from "./sprite_player";

// The headless game plays through no Web Audio, so what a player asks of
// its output is watched as it asks; output.spec.ts holds what each does.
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

describe("SpritePlayer", () => {
  let run: SceneRun<HostedScene> | null = null;

  /** Starts a bare scene, to make a player in. */
  async function startScene(): Promise<Scene> {
    run = await runBareScene();
    return run.scene;
  }

  afterEach(() => {
    vi.restoreAllMocks();
    run?.destroy();
    run = null;
  });

  // The headless game loads and plays no audio, so these watch the calls
  // themselves: there is no state to read.
  it("asks Phaser to load the sprite, its map given as the map", async () => {
    const scene = await startScene();
    const load = vi.spyOn(scene.load, "audioSprite");

    new SpritePlayer(scene, SPRITE);

    expect(load).toHaveBeenCalledWith(SPRITE.key, SPRITE.spritemap, SPRITE.url);
  });

  it("asks Phaser to load the sprite in each of its formats, in the order given", async () => {
    const scene = await startScene();
    const load = vi.spyOn(scene.load, "audioSprite");

    new SpritePlayer(scene, { ...SPRITE, url: ["sounds.ogg", "sounds.m4a"] });

    expect(load).toHaveBeenCalledWith(SPRITE.key, SPRITE.spritemap, [
      "sounds.ogg",
      "sounds.m4a",
    ]);
  });

  it("sums the game's ears into one as the player asks", async () => {
    const scene = await startScene();
    const player = new SpritePlayer(scene, SPRITE);
    vi.mocked(playMono).mockClear();

    player.followMono(true);

    expect(playMono).toHaveBeenCalledExactlyOnceWith(scene.sound, true);
  });

  it("changes the output only as the player's choice of one ear or two changes", async () => {
    const scene = await startScene();
    const player = new SpritePlayer(scene, SPRITE);
    vi.mocked(playMono).mockClear();

    player.followMono(true);
    player.followMono(true);
    player.followMono(false);
    player.followMono(false);

    expect(vi.mocked(playMono).mock.calls).toEqual([
      [scene.sound, true],
      [scene.sound, false],
    ]);
  });

  it("puts no limiter on the game's sound without a mix", async () => {
    const scene = await startScene();
    vi.mocked(limitSound).mockClear();

    new SpritePlayer(scene, SPRITE);

    expect(limitSound).not.toHaveBeenCalled();
  });

  it("plays a sound of the sprite, with its config", async () => {
    const scene = await startScene();
    const player = new SpritePlayer(scene, SPRITE);
    cacheSounds(scene, SPRITE.key);
    player.follow(true);
    const play = vi.spyOn(Sound.NoAudioSound.prototype, "play");

    player.play("pong", { detune: 200 });

    expect(play).toHaveBeenCalledWith("pong", { detune: 200 });
  });

  it("plays a sound risen by some cents, for a frame's sounds", async () => {
    const scene = await startScene();
    const player = new SpritePlayer(scene, SPRITE);
    cacheSounds(scene, SPRITE.key);
    player.follow(true);
    const play = vi.spyOn(Sound.NoAudioSound.prototype, "play");
    const { playRisen } = player;

    playRisen("ping", 300);

    expect(play).toHaveBeenCalledWith("ping", { detune: 300 });
  });

  it("plays nothing risen while the player wants no sound", async () => {
    const scene = await startScene();
    const player = new SpritePlayer(scene, SPRITE);
    cacheSounds(scene, SPRITE.key);
    player.follow(false);
    const play = vi.spyOn(Sound.NoAudioSound.prototype, "play");

    player.playRisen("ping", 300);

    expect(play).not.toHaveBeenCalled();
  });

  it("plays nothing before the sprite is in the cache", async () => {
    const scene = await startScene();
    const player = new SpritePlayer(scene, SPRITE);
    player.follow(true);
    const play = vi.spyOn(Sound.NoAudioSound.prototype, "play");

    player.play("ping");

    expect(play).not.toHaveBeenCalled();
  });

  it("plays nothing while the player wants no sound", async () => {
    const scene = await startScene();
    const player = new SpritePlayer(scene, SPRITE);
    cacheSounds(scene, SPRITE.key);
    player.follow(false);
    const play = vi.spyOn(Sound.NoAudioSound.prototype, "play");

    player.play("ping");

    expect(play).not.toHaveBeenCalled();
  });

  it("plays nothing before the player has been asked", async () => {
    const scene = await startScene();
    const player = new SpritePlayer(scene, SPRITE);
    cacheSounds(scene, SPRITE.key);
    const play = vi.spyOn(Sound.NoAudioSound.prototype, "play");

    player.play("ping");

    expect(play).not.toHaveBeenCalled();
  });

  it("isn't loaded before the sprite is in the cache", async () => {
    const scene = await startScene();

    const player = new SpritePlayer(scene, SPRITE);

    expect(player.loaded).toBe(false);
  });

  it("is loaded once the sprite is in the cache", async () => {
    const scene = await startScene();
    const player = new SpritePlayer(scene, SPRITE);

    cacheSounds(scene, SPRITE.key);

    expect(player.loaded).toBe(true);
  });

  it("lets the game be heard while the player wants sound", async () => {
    const scene = await startScene();
    const player = new SpritePlayer(scene, SPRITE);
    scene.sound.mute = true;

    player.follow(true);

    expect(scene.sound.mute).toBe(false);
  });

  it("mutes the game while the player wants none", async () => {
    const scene = await startScene();
    const player = new SpritePlayer(scene, SPRITE);

    player.follow(false);

    expect(scene.sound.mute).toBe(true);
  });

  it("leaves the mute alone until the player's wish changes", async () => {
    const scene = await startScene();
    const player = new SpritePlayer(scene, SPRITE);
    player.follow(true);
    scene.sound.mute = true;

    player.follow(true);

    expect(scene.sound.mute).toBe(true);
  });
});
