// @vitest-environment jsdom
import { LIMITER, soundingFor, variedPlay } from "./sound_lab_mix.ts";
import {
  LabPlayer,
  type LabSprite,
  type SoundLab,
  Takes,
  playableUrl,
} from "./sound_lab_player.ts";
import {
  type FakeAudioNode,
  FakeGainNode,
  type FakeSourceNode,
  installAudioHarness,
} from "../testing/fake_audio.ts";

/** Expected softer limiter config for a lab without a game mix. */
const EXPECTED_LAB_LIMITER: DynamicsCompressorOptions = {
  threshold: -9,
  knee: 6,
  ratio: 12,
  attack: 0.002,
  release: 0.12,
};

/** A sample sprite with uniquely sized/offset one-shot and looping takes. */
const SPRITE: LabSprite = {
  url: "/sounds/sprite.ogg",
  spritemap: {
    spritemap: {
      hit: { start: 0, end: 0.1, loop: false },
      "hit-1": { start: 0, end: 0.1, loop: false },
      "hit-2": { start: 0.1, end: 0.25, loop: false },
      hum: { start: 0.25, end: 0.45, loop: true },
    },
  },
};

/** A sample "before" sprite with uniquely offset one-shot and looping sounds. */
const BEFORE_SPRITE: LabSprite = {
  url: "/sounds/before.ogg",
  spritemap: {
    spritemap: {
      oldHit: { start: 0.02, end: 0.07, loop: false },
      oldHum: { start: 0.07, end: 0.17, loop: true },
    },
  },
};

/** Builds a minimal lab definition, optionally with a game mix and before sounds. */
function labConfig({
  withMix = false,
  withBefore = false,
}: {
  withMix?: boolean;
  withBefore?: boolean;
} = {}): SoundLab<"hit" | "hum", "oldHit" | "oldHum"> {
  return {
    game: "Test Game",
    sprite: SPRITE,
    sounds: [
      { name: "hit", plays: "On hit." },
      { name: "hum", plays: "While held." },
    ],
    scenes: [
      { name: "Bounce", what: "One hit.", cues: [{ at: 0, sound: "hit" }] },
    ],
    ...(withMix
      ? {
          mix: {
            hit: { family: "brick", level: "medium", takes: 2, tuned: false },
            hum: { family: "bed", level: "tick", takes: 1, tuned: false },
          },
        }
      : {}),
    ...(withBefore
      ? {
          before: {
            sprite: BEFORE_SPRITE,
            sounds: [
              { name: "oldHit", plays: "Old hit." },
              { name: "oldHum", plays: "Old hum." },
            ],
          },
        }
      : {}),
  };
}

/** Walks the primary outgoing connection chain from a node to its sink. */
function signalChain(start: FakeAudioNode | undefined): FakeAudioNode[] {
  const path: FakeAudioNode[] = [];
  let current = start;
  while (current !== undefined && path.length < 16) {
    path.push(current);
    current = current.connected[0];
  }
  return path;
}

/** Summarizes which take buffer a source played via its first sample and length. */
function takeIdentity(source: FakeSourceNode | undefined): {
  readonly first: number | undefined;
  readonly length: number | undefined;
} {
  return {
    first: source?.buffer?.getChannelData(0)[0],
    length: source?.buffer?.length,
  };
}

/** Returns the per-play gain value attached directly downstream of a source. */
function playGainOf(source: FakeSourceNode | undefined): number | undefined {
  const node = source?.connected[0];
  return node instanceof FakeGainNode ? node.gain.value : undefined;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("playableUrl", () => {
  it("returns a single string URL as given", () => {
    expect(playableUrl("/sounds/sprite.ogg")).toBe("/sounds/sprite.ogg");
  });

  it("picks the first format Audio.canPlayType accepts, ignoring query parameters", () => {
    vi.stubGlobal(
      "Audio",
      class {
        canPlayType(type: string): string {
          return type.includes("mp4") ? "probably" : "";
        }
      },
    );

    expect(
      playableUrl(["/sounds/sprite.ogg?v=1", "/sounds/sprite.m4a?v=1"]),
    ).toBe("/sounds/sprite.m4a?v=1");
  });

  it("falls back to the first URL when no format is playable or recognized", () => {
    vi.stubGlobal(
      "Audio",
      class {
        canPlayType(): string {
          return "";
        }
      },
    );

    expect(playableUrl(["/sounds/sprite.unknown", "/sounds/sprite.ogg"])).toBe(
      "/sounds/sprite.unknown",
    );
  });

  it("returns an empty string for an empty list", () => {
    vi.stubGlobal(
      "Audio",
      class {
        canPlayType(): string {
          return "";
        }
      },
    );

    expect(playableUrl([])).toBe("");
  });
});

describe("Takes", () => {
  it("cuts each spritemap entry across every channel into its own buffer", async () => {
    const harness = installAudioHarness();
    const takes = new Takes(SPRITE);
    const context = new AudioContext();

    await takes.load(context);

    const hit = takes.bufferOf("hit");
    const hit2 = takes.bufferOf("hit-2");
    expect({
      fetched: harness.fetched,
      hitLength: hit?.length,
      hitCh0First: hit?.getChannelData(0)[0],
      hitCh1First: hit?.getChannelData(1)[0],
      hit2Length: hit2?.length,
      hit2Ch0First: hit2?.getChannelData(0)[0],
      missing: takes.bufferOf("missing"),
    }).toEqual({
      fetched: ["/sounds/sprite.ogg"],
      hitLength: 100,
      hitCh0First: 0,
      hitCh1First: 1000,
      hit2Length: 150,
      hit2Ch0First: 100,
      missing: undefined,
    });
  });

  it("throws with HTTP status and URL when fetching the sprite fails", async () => {
    installAudioHarness(() => new Response("Not Found", { status: 404 }));
    const takes = new Takes(SPRITE);

    await expect(takes.load(new AudioContext())).rejects.toThrow(
      "HTTP 404 loading /sounds/sprite.ogg",
    );
  });

  it("reports each take's length and loop flag, defaulting unknown takes to 0 and false", () => {
    const takes = new Takes(SPRITE);

    expect({
      hitLen: takes.lengthOf("hit"),
      missingLen: takes.lengthOf("missing"),
      hitLoops: takes.loops("hit"),
      humLoops: takes.loops("hum"),
      missingLoops: takes.loops("missing"),
    }).toEqual({
      hitLen: 0.1,
      missingLen: 0,
      hitLoops: false,
      humLoops: true,
      missingLoops: false,
    });
  });
});

describe("LabPlayer without a game mix", () => {
  it("routes plays directly through the volume node to destination by default and configures LAB_LIMITER", async () => {
    const harness = installAudioHarness();
    const player = new LabPlayer(labConfig());
    await player.load();

    await player.playAfter([{ at: 0, sound: "hit" }]);

    const chain = signalChain(harness.sources[0]);
    const destination = harness.contexts[0]?.destination;
    const limiter = harness.compressors[0];
    const volume = chain.at(-2);
    expect({
      hasMix: player.hasMix,
      limiterOptions: limiter?.options,
      passesThroughLimiter: limiter ? chain.includes(limiter) : false,
      reachesDestination: chain.at(-1) === destination,
      volumeGain:
        volume instanceof FakeGainNode ? volume.gain.value : undefined,
    }).toEqual({
      hasMix: false,
      limiterOptions: EXPECTED_LAB_LIMITER,
      passesThroughLimiter: false,
      reachesDestination: true,
      volumeGain: 0.8,
    });
  });

  it("routes volume through the lab limiter to destination when limit is toggled on", async () => {
    const harness = installAudioHarness();
    const player = new LabPlayer(labConfig());
    await player.load();

    player.settings.limit = true;
    player.settings.volume = 0.5;
    player.mix();
    await player.playAfter([{ at: 0, sound: "hit" }]);

    const chain = signalChain(harness.sources[0]);
    const destination = harness.contexts[0]?.destination;
    const limiter = harness.compressors[0];
    const volume = chain.at(-3);
    expect({
      volumeGain:
        volume instanceof FakeGainNode ? volume.gain.value : undefined,
      tail: chain.slice(-2),
    }).toEqual({
      volumeGain: 0.5,
      tail: [limiter, destination],
    });
  });

  it("disconnects the lab limiter and restores direct volume-to-destination routing when limit is toggled back off", async () => {
    const harness = installAudioHarness();
    const player = new LabPlayer(labConfig());
    await player.load();
    player.settings.limit = true;
    player.mix();

    player.settings.limit = false;
    player.mix();
    await player.playAfter([{ at: 0, sound: "hit" }]);

    const chain = signalChain(harness.sources[0]);
    const destination = harness.contexts[0]?.destination;
    const limiter = harness.compressors[0];
    expect({
      limiterConnected: limiter?.connected,
      passesThroughLimiter: limiter ? chain.includes(limiter) : false,
      reachesDestination: chain.at(-1) === destination,
    }).toEqual({
      limiterConnected: [],
      passesThroughLimiter: false,
      reachesDestination: true,
    });
  });

  it("returns single-take names and loop flags for sounds", () => {
    installAudioHarness();
    const player = new LabPlayer(labConfig());

    expect({
      takes: player.takesOf("hit"),
      hitLoops: player.loops("hit"),
      humLoops: player.loops("hum"),
      beforeLoops: player.loopedBefore("oldHum"),
    }).toEqual({
      takes: ["hit"],
      hitLoops: false,
      humLoops: true,
      beforeLoops: false,
    });
  });

  it("returns detuned one-shot duration and applies cue volume, variation, and pan", async () => {
    const harness = installAudioHarness();
    const player = new LabPlayer(labConfig(), () => 1);
    await player.load();
    player.settings.vary = true;
    player.settings.pan = true;

    const length = await player.playAfter(
      [{ at: 0.05, sound: "hit", x: 1, volume: 0.5, detune: 10 }],
      0.2,
    );

    const [hitSource] = harness.sources;
    const [hitPan] = harness.panners;
    const expectedVaried = variedPlay(() => 1);
    const expectedDetune = 10 + expectedVaried.detune;
    expect({
      resumed: harness.contexts[0]?.resumed,
      length,
      hitStartedAt: hitSource?.startedAt,
      hitDetune: hitSource?.detune,
      hitGain: playGainOf(hitSource),
      hitPan: hitPan?.pan.value,
      take: takeIdentity(hitSource),
    }).toEqual({
      resumed: 1,
      length: expect.closeTo(
        0.05 + soundingFor(0.1, expectedDetune),
        10,
      ) as unknown,
      hitStartedAt: 1.3,
      hitDetune: expectedDetune,
      hitGain: expect.closeTo(0.5 * expectedVaried.gain, 10) as unknown,
      hitPan: 0.7,
      take: { first: 0, length: 100 },
    });
  });

  it("holds looping cues for cue.holdFor when given, or HOLD_S by default, without variation when disabled", async () => {
    const harness = installAudioHarness();
    const player = new LabPlayer(labConfig());
    await player.load();

    const customLength = await player.playAfter([
      { at: 0.1, sound: "hum", holdFor: 0.5, volume: 0.4 },
    ]);
    const defaultLength = await player.playAfter([{ at: 0, sound: "hum" }]);

    const [customSource, defaultSource] = harness.sources;
    expect({
      customLength,
      customLoop: customSource?.loop,
      customGain: playGainOf(customSource),
      customStoppedAt: customSource?.stoppedAt,
      defaultLength,
      defaultDetune: defaultSource?.detune,
      defaultPan: harness.panners[1]?.pan.value,
      defaultStoppedAt: defaultSource?.stoppedAt,
    }).toEqual({
      customLength: expect.closeTo(0.6, 10) as unknown,
      customLoop: true,
      customGain: 0.4,
      customStoppedAt: 1.65,
      defaultLength: expect.closeTo(1, 10) as unknown,
      defaultDetune: 0,
      defaultPan: 0,
      defaultStoppedAt: 2.05,
    });
  });

  it("returns 0 from playBefore when the lab has no before sounds", async () => {
    installAudioHarness();
    const player = new LabPlayer(labConfig());

    expect(await player.playBefore([{ at: 0, sound: "oldHit" }])).toBe(0);
  });

  it("returns 0 duration and creates no source node when a take has no loaded buffer", async () => {
    const harness = installAudioHarness();
    const player = new LabPlayer(labConfig());

    const length = await player.playAfter([{ at: 0, sound: "hit" }]);

    expect({ length, sources: harness.sources.length }).toEqual({
      length: 0,
      sources: 0,
    });
  });
});

describe("LabPlayer with a game mix and before sounds", () => {
  it("loads both sprites, configures game LIMITER, and reports takes and before loops", async () => {
    const harness = installAudioHarness();
    const player = new LabPlayer(
      labConfig({ withMix: true, withBefore: true }),
      () => 0.5,
    );

    await player.load();
    player.settings.volume = 0.6;
    player.mix();
    await player.playAfter([{ at: 0, sound: "hit" }]);

    const chain = signalChain(harness.sources[0]);
    const limiter = harness.compressors[0];
    const destination = harness.contexts[0]?.destination;
    const volume = chain.at(-2);
    expect({
      hasMix: player.hasMix,
      fetched: harness.fetched,
      takes: player.takesOf("hit"),
      beforeLoops: player.loopedBefore("oldHum"),
      limiterOptions: limiter?.options,
      volumeGain:
        volume instanceof FakeGainNode ? volume.gain.value : undefined,
      tail: chain.slice(-3),
    }).toEqual({
      hasMix: true,
      fetched: ["/sounds/sprite.ogg", "/sounds/before.ogg"],
      takes: ["hit-1", "hit-2"],
      beforeLoops: true,
      limiterOptions: LIMITER,
      volumeGain: 0.6,
      tail: [limiter, volume, destination],
    });
  });

  it("routes mixed playAfter through the limiter and selects the expected take across mixed, plain, before, and playTake", async () => {
    const harness = installAudioHarness();
    const player = new LabPlayer(
      labConfig({ withMix: true, withBefore: true }),
      () => 0.5,
    );
    await player.load();

    const mixedLength = await player.playAfter([
      { at: 0, sound: "hit" },
      { at: 0.2, sound: "hit" },
    ]);
    player.settings.mixed = false;
    const plainLength = await player.playAfter([{ at: 0, sound: "hit" }]);
    const beforeLength = await player.playBefore([
      { at: 0.02, sound: "oldHit" },
    ]);
    await player.playTake("hit-2");
    await player.playTake("hum");

    const limiter = harness.compressors[0];
    expect({
      throughLimiter: harness.sources.map((source) =>
        limiter ? signalChain(source).includes(limiter) : false,
      ),
      takes: harness.sources.map(takeIdentity),
      mixedLength,
      plainLength,
      beforeLength,
      humStoppedAt: harness.sources[5]?.stoppedAt,
    }).toEqual({
      throughLimiter: [true, true, false, false, false, false],
      takes: [
        { first: 0, length: 100 },
        { first: 100, length: 150 },
        { first: 0, length: 100 },
        { first: 20, length: 50 },
        { first: 100, length: 150 },
        { first: 250, length: 200 },
      ],
      mixedLength: expect.closeTo(0.35, 10) as unknown,
      plainLength: expect.closeTo(0.1, 10) as unknown,
      beforeLength: expect.closeTo(0.07, 10) as unknown,
      humStoppedAt: 2.05,
    });
  });

  it("stops active sources on stop() and ignores sources that already ended", async () => {
    const harness = installAudioHarness();
    const player = new LabPlayer(labConfig({ withMix: true }), () => 0.5);
    await player.load();
    await player.playAfter([
      { at: 0, sound: "hit" },
      { at: 0.1, sound: "hum" },
    ]);
    const [first, second] = harness.sources;
    first?.finish();

    player.stop();

    expect({
      firstStopped: first?.stoppedImmediately,
      secondStopped: second?.stoppedImmediately,
    }).toEqual({
      firstStopped: false,
      secondStopped: true,
    });
  });
});
