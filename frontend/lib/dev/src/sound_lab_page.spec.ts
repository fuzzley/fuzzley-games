// @vitest-environment jsdom
import { type SoundLab, mountSoundLab } from "./sound_lab_page.ts";

/** Stands in for a Web Audio node in jsdom, chaining `connect()` and ignoring `disconnect()`. */
class FakeAudioNode {
  connect(target: FakeAudioNode): FakeAudioNode {
    return target;
  }

  disconnect(): void {}
}

/** Stands in for a `GainNode` in jsdom. */
class FakeGainNode extends FakeAudioNode {
  readonly gain = { value: 1 };
}

/** Stands in for an `AudioBuffer` in jsdom, keeping each channel's samples. */
class FakeAudioBuffer {
  readonly length: number;
  readonly numberOfChannels: number;
  readonly sampleRate: number;
  private readonly channels: Float32Array[];

  constructor({
    length,
    numberOfChannels,
    sampleRate,
  }: {
    length: number;
    numberOfChannels: number;
    sampleRate: number;
  }) {
    this.length = length;
    this.numberOfChannels = numberOfChannels;
    this.sampleRate = sampleRate;
    this.channels = Array.from(
      { length: numberOfChannels },
      () => new Float32Array(length),
    );
  }

  getChannelData(channel: number): Float32Array {
    return this.channels[channel] ?? new Float32Array(this.length);
  }

  copyToChannel(source: Float32Array, channel: number): void {
    this.channels[channel]?.set(source);
  }
}

/**
 * Installs minimal Web Audio doubles and a `fetch` double for a spec,
 * returning how many times `decodeAudioData` was called.
 */
function installAudioEnv(fetchImpl: (input: string) => Promise<Response>): {
  decodedCount: () => number;
} {
  let decoded = 0;

  class FakeAudioContext {
    readonly destination = new FakeAudioNode();
    readonly currentTime = 0;

    decodeAudioData(_data: ArrayBuffer): Promise<FakeAudioBuffer> {
      decoded += 1;
      return Promise.resolve(
        new FakeAudioBuffer({
          length: 100,
          numberOfChannels: 1,
          sampleRate: 1000,
        }),
      );
    }

    resume(): Promise<void> {
      return Promise.resolve();
    }
  }

  vi.stubGlobal("AudioContext", FakeAudioContext);
  vi.stubGlobal("GainNode", FakeGainNode);
  vi.stubGlobal("DynamicsCompressorNode", FakeAudioNode);
  vi.stubGlobal("AudioBuffer", FakeAudioBuffer);
  vi.stubGlobal("fetch", fetchImpl);

  return { decodedCount: () => decoded };
}

/** Returns a minimal sound lab backed by a single sprite URL. */
function testLab(url: string): SoundLab<"hit"> {
  return {
    game: "Test Game",
    sprite: {
      url,
      spritemap: {
        spritemap: {
          hit: { start: 0, end: 0.05, loop: false },
        },
      },
    },
    sounds: [{ name: "hit", plays: "When the ball hits." }],
    scenes: [
      {
        name: "Bounce",
        what: "A single hit.",
        cues: [{ at: 0, sound: "hit" }],
      },
    ],
  };
}

describe("mountSoundLab", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  it("reports the HTTP status and URL without decoding when fetching the sprite fails", async () => {
    const env = installAudioEnv(() =>
      Promise.resolve(new Response("Not Found", { status: 404 })),
    );
    const host = document.createElement("div");

    mountSoundLab(testLab("/sounds/missing.ogg"), host);

    await vi.waitFor(() => {
      expect(host.querySelector('[role="status"]')?.textContent).toBe(
        "Couldn't load the sounds: HTTP 404 loading /sounds/missing.ogg",
      );
    });
    expect(env.decodedCount()).toBe(0);
  });

  it("decodes the sprite and reports ready when fetching succeeds", async () => {
    const env = installAudioEnv(() =>
      Promise.resolve(new Response(new ArrayBuffer(8), { status: 200 })),
    );
    const host = document.createElement("div");

    mountSoundLab(testLab("/sounds/sprite.ogg"), host);

    await vi.waitFor(() => {
      expect(host.querySelector('[role="status"]')?.textContent).toBe(
        "Ready. Pick a scene.",
      );
    });
    expect(env.decodedCount()).toBe(1);
  });
});
