// Web Audio and fetch test doubles for @fz/dev's jsdom sound-lab specs.

/** Records connections on a fake Web Audio node. */
export class FakeAudioNode {
  readonly connected: FakeAudioNode[] = [];

  connect(target: FakeAudioNode): FakeAudioNode {
    this.connected.push(target);
    return target;
  }

  disconnect(): void {
    this.connected.length = 0;
  }
}

/** Fake `GainNode` recording its initial or mutated gain value. */
export class FakeGainNode extends FakeAudioNode {
  readonly gain: { value: number };

  constructor(_context: FakeAudioContext, options?: { gain?: number }) {
    super();
    this.gain = { value: options?.gain ?? 1 };
  }
}

/** Fake `StereoPannerNode` recording its initial pan value. */
export class FakeStereoPannerNode extends FakeAudioNode {
  readonly pan: { value: number };

  constructor(_context: FakeAudioContext, options?: { pan?: number }) {
    super();
    this.pan = { value: options?.pan ?? 0 };
  }
}

/** Fake `DynamicsCompressorNode` recording the options passed to it. */
export class FakeCompressorNode extends FakeAudioNode {
  readonly options: DynamicsCompressorOptions | undefined;

  constructor(_context: FakeAudioContext, options?: DynamicsCompressorOptions) {
    super();
    this.options = options;
  }
}

/** Fake `AudioBuffer` preserving each channel's samples and duration. */
export class FakeAudioBuffer {
  readonly length: number;
  readonly numberOfChannels: number;
  readonly sampleRate: number;
  readonly duration: number;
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
    this.duration = length / sampleRate;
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

/** Fake `AudioBufferSourceNode` recording start/stop times and ended listeners. */
export class FakeSourceNode extends FakeAudioNode {
  readonly buffer: FakeAudioBuffer | undefined;
  readonly loop: boolean;
  readonly detune: number;
  startedAt: number | undefined;
  stoppedAt: number | undefined;
  stoppedImmediately = false;
  private readonly endedListeners: (() => void)[] = [];

  constructor(
    _context: FakeAudioContext,
    options?: { buffer?: FakeAudioBuffer; loop?: boolean; detune?: number },
  ) {
    super();
    this.buffer = options?.buffer;
    this.loop = options?.loop ?? false;
    this.detune = options?.detune ?? 0;
  }

  addEventListener(event: string, listener: () => void): void {
    if (event === "ended") this.endedListeners.push(listener);
  }

  start(when = 0): void {
    this.startedAt = when;
  }

  stop(when?: number): void {
    if (when === undefined) this.stoppedImmediately = true;
    else this.stoppedAt = when;
  }

  /** Simulates the browser firing the `"ended"` event. */
  finish(): void {
    for (const listener of this.endedListeners) listener();
  }
}

/** Fake `AudioContext` providing a destination, clock, and sample decoder. */
export class FakeAudioContext {
  readonly destination = new FakeAudioNode();
  currentTime = 1;
  resumed = 0;
  decoded = 0;

  decodeAudioData(_data: ArrayBuffer): Promise<FakeAudioBuffer> {
    this.decoded += 1;
    const buffer = new FakeAudioBuffer({
      length: 1000,
      numberOfChannels: 2,
      sampleRate: 1000,
    });
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < data.length; i++) data[i] = i + ch * 1000;
    }
    return Promise.resolve(buffer);
  }

  resume(): Promise<void> {
    this.resumed += 1;
    return Promise.resolve();
  }
}

/** Captures every Web Audio node and fetch made during a spec. */
export interface AudioHarness {
  readonly sources: FakeSourceNode[];
  readonly gains: FakeGainNode[];
  readonly panners: FakeStereoPannerNode[];
  readonly compressors: FakeCompressorNode[];
  readonly fetched: string[];
  readonly contexts: FakeAudioContext[];
  /** Total calls to `decodeAudioData` across every created context. */
  decodedCount(): number;
}

/**
 * Installs Web Audio and `fetch` doubles on `globalThis` for jsdom specs and
 * returns the recorded nodes, contexts, and fetched URLs.
 */
export function installAudioHarness(
  responseOf: (url: string) => Response | Promise<Response> = () =>
    new Response(new ArrayBuffer(8), { status: 200 }),
): AudioHarness {
  const sources: FakeSourceNode[] = [];
  const gains: FakeGainNode[] = [];
  const panners: FakeStereoPannerNode[] = [];
  const compressors: FakeCompressorNode[] = [];
  const fetched: string[] = [];
  const contexts: FakeAudioContext[] = [];

  vi.stubGlobal(
    "AudioContext",
    class extends FakeAudioContext {
      constructor() {
        super();
        contexts.push(this);
      }
    },
  );
  vi.stubGlobal(
    "GainNode",
    class extends FakeGainNode {
      constructor(ctx: FakeAudioContext, options?: { gain?: number }) {
        super(ctx, options);
        gains.push(this);
      }
    },
  );
  vi.stubGlobal(
    "StereoPannerNode",
    class extends FakeStereoPannerNode {
      constructor(ctx: FakeAudioContext, options?: { pan?: number }) {
        super(ctx, options);
        panners.push(this);
      }
    },
  );
  vi.stubGlobal(
    "DynamicsCompressorNode",
    class extends FakeCompressorNode {
      constructor(ctx: FakeAudioContext, options?: DynamicsCompressorOptions) {
        super(ctx, options);
        compressors.push(this);
      }
    },
  );
  vi.stubGlobal(
    "AudioBufferSourceNode",
    class extends FakeSourceNode {
      constructor(
        ctx: FakeAudioContext,
        options?: { buffer?: FakeAudioBuffer; loop?: boolean; detune?: number },
      ) {
        super(ctx, options);
        sources.push(this);
      }
    },
  );
  vi.stubGlobal("AudioBuffer", FakeAudioBuffer);
  vi.stubGlobal("fetch", (url: string) => {
    fetched.push(url);
    return Promise.resolve(responseOf(url));
  });

  return {
    sources,
    gains,
    panners,
    compressors,
    fetched,
    contexts,
    decodedCount: () => contexts.reduce((sum, ctx) => sum + ctx.decoded, 0),
  };
}
