import { type Scene, Sound, type Types } from "phaser";
import type { HostedScene } from "../host";
import { type SceneRun, cacheSounds, runBareScene } from "../testing";
import { MOST_AT_ONCE, type SoundSprite, SpritePlayer } from "./sprite_player";
import { VoicePool } from "./voice_pool";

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

/** The markers' configs of the sprite above: pong's loops, as a sound held does. */
const PING_PONG: Readonly<Record<string, Types.Sound.SoundConfig>> = {
  ping: { detune: 0, volume: 1, loop: false },
  pong: { detune: 0, volume: 1, loop: true },
};

/**
 * Has the sounds the game makes of the sprite hold a marker for each of
 * its sounds, as Phaser's do where audio plays, and has a play write its
 * config into its marker's, as Phaser's does; returns the config each play
 * started with, in turn.
 */
function markSounds(
  scene: Scene,
  markers: Readonly<Record<string, Types.Sound.SoundConfig>> = PING_PONG,
): Types.Sound.SoundConfig[] {
  const configs: Types.Sound.SoundConfig[] = [];
  const add = scene.sound.addAudioSprite.bind(scene.sound);
  vi.spyOn(scene.sound, "addAudioSprite").mockImplementation((key) => {
    const sound = add(key);
    for (const [name, config] of Object.entries(markers)) {
      sound.markers[name] = { name, config: { ...config } };
    }
    return sound;
  });
  vi.spyOn(Sound.NoAudioSound.prototype, "play").mockImplementation(function (
    this: Sound.NoAudioSound,
    name,
    config,
  ) {
    const marker = typeof name === "string" ? this.markers[name] : undefined;
    const own = Object.assign(marker?.config ?? {}, config);
    configs.push({ ...own });
    return true;
  });
  return configs;
}

describe("SpritePlayer's sounds made once", () => {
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

  /**
   * Has each sound the game plays play on until a spec says it is done, as
   * one does where audio plays, and returns the sounds each play started,
   * in turn.
   */
  function playOn(): Sound.NoAudioSound[] {
    const started: Sound.NoAudioSound[] = [];
    vi.spyOn(Sound.NoAudioSound.prototype, "play").mockImplementation(function (
      this: Sound.NoAudioSound,
    ) {
      Object.assign(this, { isPlaying: true });
      started.push(this);
      return true;
    });
    return started;
  }

  /** Has a sound done playing, as one that ends is. */
  function end(sound: Sound.NoAudioSound | undefined): void {
    Object.assign(sound ?? {}, { isPlaying: false });
  }

  afterEach(() => {
    vi.restoreAllMocks();
    run?.destroy();
    run = null;
  });

  it("plays a sound again on the one it made, once that is done", async () => {
    const { scene, player } = await startPlayer();
    const started = playOn();
    const made = vi.spyOn(scene.sound, "addAudioSprite");
    player.play("ping");
    end(started[0]);

    player.play("ping");

    expect({
      made: made.mock.calls.length,
      again: started[1] === started[0],
    }).toEqual({ made: 1, again: true });
  });

  it("makes another for each play of a sound over itself, as many as play at once", async () => {
    const { scene, player } = await startPlayer();
    const started = playOn();
    const made = vi.spyOn(scene.sound, "addAudioSprite");

    for (let play = 0; play < MOST_AT_ONCE; play++) player.play("ping");

    expect({
      made: made.mock.calls.length,
      apart: new Set(started).size,
    }).toEqual({ made: MOST_AT_ONCE, apart: MOST_AT_ONCE });
  });

  it("starts the one that started longest ago over, once as many play at once as may", async () => {
    const { player } = await startPlayer();
    const started = playOn();
    for (let play = 0; play < MOST_AT_ONCE; play++) player.play("ping");

    player.play("ping");
    player.play("ping");

    // The same sounds, not ones alike.
    expect({
      first: started[MOST_AT_ONCE] === started[0],
      second: started[MOST_AT_ONCE + 1] === started[1],
    }).toEqual({ first: true, second: true });
  });

  it("plays a sound on one done before it makes another", async () => {
    const { scene, player } = await startPlayer();
    const started = playOn();
    player.play("ping");
    player.play("ping");
    end(started[1]);
    const made = vi.spyOn(scene.sound, "addAudioSprite");

    player.play("ping");

    expect({
      made: made.mock.calls.length,
      onDone: started[2] === started[1],
    }).toEqual({ made: 0, onDone: true });
  });

  it("leaves a sound paused be, and plays on another", async () => {
    const { player } = await startPlayer();
    const started = playOn();
    player.play("ping");
    Object.assign(started[0] ?? {}, { isPlaying: false, isPaused: true });

    player.play("ping");

    expect(started[1]).not.toBe(started[0]);
  });

  it("plays each sound on its own", async () => {
    const { player } = await startPlayer();
    const started = playOn();

    player.play("ping");
    end(started[0]);
    player.play("pong");

    expect(started[1]).not.toBe(started[0]);
  });

  it("plays on a new sound where another destroyed the one it made", async () => {
    const { scene, player } = await startPlayer();
    const started = playOn();
    player.play("ping");
    end(started[0]);
    scene.sound.removeAll();

    player.play("ping");

    expect({
      played: started.length,
      anew: started[1] !== started[0],
    }).toEqual({ played: 2, anew: true });
  });

  it("lets go of a sound it made that is done as the scene ends", async () => {
    const { scene, player } = await startPlayer();
    const started = playOn();
    player.play("ping");
    end(started[0]);

    scene.game.scene.stop(scene.scene.key);

    expect(started[0]?.pendingRemove).toBe(true);
  });

  it.each<[string, Partial<Sound.NoAudioSound>]>([
    ["playing", {}],
    ["paused", { isPlaying: false, isPaused: true }],
  ])("keeps a sound it made that is %s as the scene ends", async (_, state) => {
    const { scene, player } = await startPlayer();
    const started = playOn();
    player.play("ping");
    Object.assign(started[0] ?? {}, state);

    scene.game.scene.stop(scene.scene.key);

    expect(started[0]?.pendingRemove).toBe(false);
  });

  it("lets go of a sound it made that rang on past the scene's end, once it ends", async () => {
    const { scene, player } = await startPlayer();
    const started = playOn();
    player.play("ping");
    scene.game.scene.stop(scene.scene.key);

    started[0]?.emit(Sound.Events.COMPLETE);

    expect(started[0]?.pendingRemove).toBe(true);
  });

  it("starts each play from its sound's own config, whatever the last play's was", async () => {
    const { scene, player } = await startPlayer();
    const configs = markSounds(scene);

    player.play("ping", { detune: 300, volume: 0.5 });
    player.play("ping");

    expect(configs).toEqual([
      { detune: 300, volume: 0.5, loop: false },
      { detune: 0, volume: 1, loop: false },
    ]);
  });

  it("starts each play from the loop its marker takes from the spritemap", async () => {
    const { scene, player } = await startPlayer();
    const configs = markSounds(scene);

    player.play("pong", { loop: false });
    player.play("pong");

    expect(configs.map(({ loop }) => loop)).toEqual([false, true]);
  });
});

describe("VoicePool", () => {
  let run: SceneRun<HostedScene> | null = null;

  /** Marks a newly acquired voice playing, wires `stop()` to clear `isPlaying`, and returns its stop count. */
  function startPlaying(sound: {
    isPlaying: boolean;
    stop: () => boolean;
  }): () => number {
    let stops = 0;
    Object.assign(sound, { isPlaying: true });
    vi.spyOn(sound, "stop").mockImplementation(() => {
      stops++;
      Object.assign(sound, { isPlaying: false });
      return true;
    });
    return () => stops;
  }

  afterEach(() => {
    vi.restoreAllMocks();
    run?.destroy();
    run = null;
  });

  it("stops and drops the quietest family voice when another sound exceeds the family limit", async () => {
    run = await runBareScene();
    const pool = new VoicePool<"loud" | "quiet" | "next" | "fourth">(
      run.scene.sound,
      SPRITE.key,
      { sound: 2, family: 2, all: 4 },
    );

    const loud = pool.acquire("loud", {
      markers: ["loud"],
      family: "hits",
      level: "medium",
    });
    startPlaying(loud.sound);
    const quiet = pool.acquire("quiet", {
      markers: ["quiet"],
      family: "hits",
      level: "small",
    });
    const quietStops = startPlaying(quiet.sound);

    const next = pool.acquire("next", {
      markers: ["next"],
      family: "hits",
      level: "medium",
    });
    startPlaying(next.sound);

    expect({
      loudPlaying: loud.sound.isPlaying,
      quietPlaying: quiet.sound.isPlaying,
      quietStopped: quietStops(),
      freshVoice: next.sound !== quiet.sound && next.sound !== loud.sound,
    }).toEqual({
      loudPlaying: true,
      quietPlaying: false,
      quietStopped: 1,
      freshVoice: true,
    });

    // A fourth sound in the same family now evicts the oldest remaining voice (`loud`),
    // confirming `quiet` was removed from active tracking rather than leaving stale slots.
    const fourth = pool.acquire("fourth", {
      markers: ["fourth"],
      family: "hits",
      level: "medium",
    });
    startPlaying(fourth.sound);

    expect({
      loudPlaying: loud.sound.isPlaying,
      nextPlaying: next.sound.isPlaying,
    }).toEqual({ loudPlaying: false, nextPlaying: true });
  });

  it("stops and drops the oldest active voice when another sound exceeds the overall limit", async () => {
    run = await runBareScene();
    const pool = new VoicePool<"first" | "second" | "third">(
      run.scene.sound,
      SPRITE.key,
      { sound: 2, family: 2, all: 2 },
    );

    const first = pool.acquire("first", {
      markers: ["first"],
      family: "a",
      level: "medium",
    });
    startPlaying(first.sound);
    const second = pool.acquire("second", {
      markers: ["second"],
      family: "b",
      level: "medium",
    });
    startPlaying(second.sound);

    const third = pool.acquire("third", {
      markers: ["third"],
      family: "c",
      level: "medium",
    });
    startPlaying(third.sound);

    expect({
      firstPlaying: first.sound.isPlaying,
      secondPlaying: second.sound.isPlaying,
      thirdDistinct:
        third.sound !== first.sound && third.sound !== second.sound,
    }).toEqual({
      firstPlaying: false,
      secondPlaying: true,
      thirdDistinct: true,
    });
  });

  it("snapshots each take's marker config independently when making a voice", async () => {
    run = await runBareScene();
    markSounds(run.scene, {
      "tap-1": { detune: 0, volume: 0.7, loop: false },
      "tap-2": { detune: 50, volume: 1, loop: true },
    });
    const pool = new VoicePool<"tap">(run.scene.sound, SPRITE.key, {
      sound: 2,
      family: 4,
      all: 4,
    });

    const voice = pool.acquire("tap", {
      markers: ["tap-1", "tap-2"],
      family: "hits",
      level: "small",
    });
    Object.assign(voice.sound.markers["tap-1"]?.config ?? {}, {
      detune: 999,
      volume: 0.1,
    });

    expect(voice.marked).toEqual([
      { detune: 0, volume: 0.7, loop: false },
      { detune: 50, volume: 1, loop: true },
    ]);
  });
});
