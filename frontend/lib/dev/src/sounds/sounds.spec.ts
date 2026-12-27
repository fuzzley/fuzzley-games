import { existsSync } from "node:fs";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { recordingPrinter } from "../cli/script.ts";
import { SR, gain, osc, wav } from "../synth/synth_signal.ts";
import {
  type BuiltSprite,
  type RunProgram,
  SAMPLE_RATE,
  SPRITE_DIGEST,
  type Sound,
  type SoundBuild,
  type SoundBuildIo,
  type SpriteToEncode,
  arpeggio,
  builtSpriteOf,
  changedBuiltFiles,
  changedSpriteFiles,
  encodeSprite,
  endedByGap,
  fakeFfmpeg,
  envelope,
  glide,
  looped,
  missingFfmpeg,
  note,
  packSoundSprite,
  renderSoundSprite,
  runSoundBuild,
  spriteDigestOf,
  spritemapOf,
  takeNames,
  thud,
  trySoundBuild,
  withBurst,
  writeSoundSprite,
} from "./sounds.ts";

/** A tenth of a second of a steady tone, at half strength. */
const BEEP: Sound = {
  name: "beep",
  seconds: 0.1,
  peak: 0.5,
  sample: glide(440, 440, 1),
};

/** Two tenths of a second of a thud, at full strength. */
const KNOCK: Sound = {
  name: "knock",
  seconds: 0.2,
  peak: 1,
  sample: thud(7),
};

/** A tenth of a second of a steady level, at half strength, which the game loops. */
const HUM: Sound = {
  name: "hum",
  seconds: 0.1,
  peak: 0.5,
  sample: () => 1,
  loop: true,
};

/** Returns a WAV file's samples, from -1 to 1. */
function samplesOf(wav: Buffer): number[] {
  const samples: number[] = [];
  for (let at = 44; at < wav.length; at += 2) {
    samples.push(wav.readInt16LE(at) / 32767);
  }
  return samples;
}

describe("glide", () => {
  it("holds a pitch that doesn't glide", () => {
    const wave = glide(100, 100, 1);

    // A quarter of a 100 Hz cycle is at its crest.
    expect(wave(0.0025)).toBeCloseTo(1);
  });

  it("reaches the pitch it glides to, then holds it", () => {
    const wave = glide(100, 200, 0.5);
    const cyclesAtEnd = (100 * 0.5 * (2 - 1)) / Math.log(2);

    // A quarter of a 200 Hz cycle past the glide's end.
    const t = 0.5 + (Math.ceil(cyclesAtEnd) - cyclesAtEnd + 0.25) / 200;
    expect(wave(t)).toBeCloseTo(1);
  });

  it("adds its second harmonic for brightness", () => {
    const plain = glide(100, 100, 1);
    const bright = glide(100, 100, 1, 0.5);

    // A twentieth of a cycle in, where the second harmonic (sin 0.2π) and
    // the third (sin 0.3π) differ.
    const cycles = 0.05;

    expect(bright(cycles / 100) - plain(cycles / 100)).toBeCloseTo(
      0.5 * Math.sin(2 * 2 * Math.PI * cycles),
    );
  });
});

describe("envelope", () => {
  it("is silent before it starts", () => {
    expect(envelope(0.01, 0.1)(-0.1)).toBe(0);
  });

  it("rises over its attack", () => {
    const shape = envelope(0.01, 1000);

    expect(shape(0.005)).toBeCloseTo(0.5);
  });

  it("falls to about a third every decay", () => {
    const shape = envelope(0.001, 0.1);

    expect(shape(0.2) / shape(0.1)).toBeCloseTo(Math.exp(-1));
  });
});

describe("thud", () => {
  it("is the same noise from the same seed", () => {
    const first = thud(3);
    const second = thud(3);

    expect([0, 1, 2].map((i) => first(i / SAMPLE_RATE))).toEqual(
      [0, 1, 2].map((i) => second(i / SAMPLE_RATE)),
    );
  });

  it("is the same at a time however often, and in whatever order, it is read", () => {
    const noise = thud(3);
    const later = noise(0.01);

    const again = [noise(0.02), noise(0.01)];

    expect(again[1]).toBe(later);
  });

  it("stays within -1 and 1", () => {
    const noise = thud(11);

    const samples = Array.from({ length: 1000 }, (_, i) =>
      noise(i / SAMPLE_RATE),
    );

    expect(samples.every((s) => s >= -1 && s <= 1)).toBe(true);
  });
});

describe("note", () => {
  it("is silent until it starts", () => {
    const played = note(
      0.5,
      () => 1,
      () => 1,
    );

    expect(played(0.4)).toBe(0);
  });

  it("plays its tone in its shape, from its own start", () => {
    const played = note(
      0.5,
      (t) => t,
      () => 0.25,
    );

    expect(played(0.6)).toBeCloseTo(0.1 * 0.25);
  });
});

describe("withBurst", () => {
  it("plays its tone under its seed's noise, which rises over 1 ms", () => {
    const noise = thud(7);

    const knock = withBurst((t) => t, 7, 0.1, 1);

    expect(knock(0.0005)).toBeCloseTo(
      0.0005 + 0.5 * Math.exp(-0.005) * noise(0.0005),
      12,
    );
  });

  it("fades the noise to about a third every decay, scaled by its loudness, not the tone", () => {
    const noise = thud(11);

    const blast = withBurst(() => 0.25, 11, 0.1, 2);

    expect(blast(0.1)).toBeCloseTo(0.25 + 2 * Math.exp(-1) * noise(0.1), 12);
  });
});

describe("looped", () => {
  it("starts as the wave's next stretch, and ends as the wave, so it runs on unbroken", () => {
    const noise = thud(3);
    const hum = looped(noise, 0.5);

    expect(hum(0)).toBe(noise(0.5));
    expect(hum(0.5)).toBeCloseTo(noise(0.5), 12);
  });

  it("fades the one into the other at an even loudness", () => {
    const noise = thud(3);
    const hum = looped(noise, 0.5);

    expect(hum(0.125)).toBeCloseTo(
      Math.cos(Math.PI / 8) * noise(0.625) +
        Math.sin(Math.PI / 8) * noise(0.125),
    );
  });
});

// Each time read is a whole number of eighths of a cycle into every note
// sounding, where its sine and its harmonic's are round numbers.
describe("arpeggio", () => {
  it("raises a note over its first 5 ms", () => {
    const chord = arpeggio([100], 0.5, 0.1);

    expect(chord(0.0025)).toBeCloseTo(0.5 * Math.exp(-0.025), 6);
  });

  it("plays its first note alone, with a quarter of its second harmonic, until the next is struck", () => {
    const chord = arpeggio([100, 200], 0.5, 0.1);

    expect(chord(0.30125)).toBeCloseTo(
      (Math.SQRT1_2 + 0.25) * Math.exp(-3.0125),
      6,
    );
  });

  it("strikes the next note gap seconds later, at its own pitch", () => {
    const chord = arpeggio([100, 200], 0.5, 0.1);

    const first = (0.25 - Math.SQRT1_2) * Math.exp(-5.0625);
    const second = Math.exp(-0.0625);

    expect(chord(0.50625)).toBeCloseTo(first + second, 6);
  });

  it("strikes each later note gap seconds after the one before, at its own pitch", () => {
    const chord = arpeggio([100, 200, 600], 0.5, 0.1);

    const first = (0.25 - Math.SQRT1_2) * Math.exp(-10.0625);
    const second = Math.exp(-5.0625);
    const third = -Math.exp(-0.0625);

    expect(chord(1.00625)).toBeCloseTo(first + second + third, 6);
  });
});

describe("renderSoundSprite", () => {
  it("writes a mono 16-bit WAV at the sample rate", () => {
    const { wav } = renderSoundSprite([BEEP]);

    expect({
      riff: wav.toString("ascii", 0, 4),
      wave: wav.toString("ascii", 8, 12),
      channels: wav.readUInt16LE(22),
      rate: wav.readUInt32LE(24),
      bits: wav.readUInt16LE(34),
      data: wav.readUInt32LE(40),
    }).toEqual({
      riff: "RIFF",
      wave: "WAVE",
      channels: 1,
      rate: SAMPLE_RATE,
      bits: 16,
      // A tenth of a second: 1,600 samples of 2 bytes.
      data: 3200,
    });
  });

  it("maps each sound where it lies, with a tenth of a second between", () => {
    const { json, seconds } = renderSoundSprite([BEEP, KNOCK]);

    expect({ map: JSON.parse(json) as unknown, seconds }).toEqual({
      map: {
        spritemap: {
          beep: { start: 0, end: 0.1, loop: false },
          knock: { start: 0.2, end: 0.4, loop: false },
        },
      },
      seconds: 0.4,
    });
  });

  it("scales each sound to its peak", () => {
    const { wav } = renderSoundSprite([BEEP]);

    const loudest = Math.max(...samplesOf(wav).map(Math.abs));

    expect(loudest).toBeCloseTo(0.5, 2);
  });

  it("fades each sound out, so it ends in silence", () => {
    const { wav } = renderSoundSprite([BEEP]);

    expect(samplesOf(wav).at(-1)).toBe(0);
  });

  it("leaves a sound that loops unfaded, so it ends as loud as it goes on", () => {
    const { wav } = renderSoundSprite([HUM]);

    expect(samplesOf(wav).at(-1)).toBeCloseTo(0.5, 3);
  });

  it("maps a sound that loops as looping", () => {
    const { json } = renderSoundSprite([HUM]);

    expect(JSON.parse(json)).toEqual({
      spritemap: { hum: { start: 0, end: 0.1, loop: true } },
    });
  });

  it("renders the same bytes every time", () => {
    const first = renderSoundSprite([BEEP, KNOCK]);

    const second = renderSoundSprite([BEEP, KNOCK]);

    expect(first.wav.equals(second.wav)).toBe(true);
  });

  it("refuses no sounds", () => {
    expect(() => renderSoundSprite([])).toThrow("A sprite needs a sound.");
  });

  it("takes a sound named as a member every object inherits", () => {
    const { json } = renderSoundSprite([{ ...BEEP, name: "toString" }]);

    expect(
      Object.keys((JSON.parse(json) as { spritemap: object }).spritemap),
    ).toEqual(["toString"]);
  });

  it("refuses two sounds of one name", () => {
    expect(() => renderSoundSprite([BEEP, { ...KNOCK, name: "beep" }])).toThrow(
      'Two sounds are named "beep".',
    );
  });

  it.each([
    ["silent", (): number => 0],
    ["not a number", (): number => Number.NaN],
  ])("refuses a sound that is %s", (_, sample) => {
    expect(() =>
      renderSoundSprite([{ ...BEEP, name: "hush", sample }]),
    ).toThrow('The sound "hush" is silent or not a number.');
  });
});

describe("takeNames", () => {
  it("names one take as its sound, and each of more by its number from 1", () => {
    expect([takeNames("ping", 1), takeNames("shot", 3)]).toEqual([
      ["ping"],
      ["shot-1", "shot-2", "shot-3"],
    ]);
  });
});

describe("packSoundSprite", () => {
  /** Returns a take of a steady level, as many samples long as given. */
  function take(length: number, level = 0.5): Float64Array {
    return new Float64Array(length).fill(level);
  }

  /** Packs at a sample a millisecond, a gap of 2 and no fade, to a millisecond. */
  const MILLIS = { sampleRate: 1000, gap: 0.002, fade: 0, places: 3 };

  it("lays each take a gap after the one before, named by its number", () => {
    const sprite = packSoundSprite(
      [
        { name: "shot", takes: [take(3), take(4)] },
        { name: "hum", takes: [take(2)], loop: true },
      ],
      MILLIS,
    );

    expect({ map: sprite.spritemap, seconds: sprite.seconds }).toEqual({
      map: {
        "shot-1": { start: 0, end: 0.003, loop: false },
        "shot-2": { start: 0.005, end: 0.009, loop: false },
        hum: { start: 0.011, end: 0.013, loop: true },
      },
      seconds: 0.013,
    });
  });

  it("writes each take's samples where its map lays it, the gaps silent", () => {
    const sprite = packSoundSprite(
      [{ name: "shot", takes: [take(2, 0.25), take(1, -0.5)] }],
      MILLIS,
    );

    expect([...sprite.samples]).toEqual([0.25, 0.25, 0, 0, -0.5]);
  });

  it("keeps the map's times to as many places as told", () => {
    const sprite = packSoundSprite([{ name: "a", takes: [take(1250)] }], {
      ...MILLIS,
      sampleRate: 44100,
      places: 4,
    });

    expect(sprite.spritemap["a"]?.end).toBe(0.0283);
  });

  it("fades each take out over its fade but a looping one's", () => {
    const sprite = packSoundSprite(
      [
        { name: "once", takes: [take(4, 1)] },
        { name: "hum", takes: [take(4, 1)], loop: true },
      ],
      { ...MILLIS, gap: 0, fade: 0.002 },
    );

    expect([...sprite.samples]).toEqual([1, 1, 0.5, 0, 1, 1, 1, 1]);
  });

  it("writes the map's JSON as Phaser takes it", () => {
    const sprite = packSoundSprite([{ name: "a", takes: [take(2)] }], MILLIS);

    expect(JSON.parse(sprite.json)).toEqual({ spritemap: sprite.spritemap });
  });

  it("leaves the takes it is handed as they were", () => {
    const given = take(4, 1);

    packSoundSprite([{ name: "a", takes: [given] }], {
      fade: 0.002,
      sampleRate: 1000,
    });

    expect([...given]).toEqual([1, 1, 1, 1]);
  });

  it("refuses a sound with no take", () => {
    expect(() => packSoundSprite([{ name: "hush", takes: [] }])).toThrow(
      'The sound "hush" has no take.',
    );
  });

  it("refuses two takes of one name", () => {
    expect(() =>
      packSoundSprite([
        { name: "shot", takes: [take(1), take(1)] },
        { name: "shot-2", takes: [take(1)] },
      ]),
    ).toThrow('Two sounds are named "shot-2".');
  });
});

describe("spritemapOf", () => {
  it("lays the takes out from their lengths alone, as the sprite packs them", () => {
    const takes = [new Float64Array(30), new Float64Array(41)];

    const map = spritemapOf([
      { name: "shot", lengths: takes.map(({ length }) => length) },
      { name: "hum", lengths: [7], loop: true },
    ]);

    expect(map).toEqual(
      packSoundSprite([
        { name: "shot", takes },
        { name: "hum", takes: [new Float64Array(7)], loop: true },
      ]).spritemap,
    );
  });

  it("refuses no sounds", () => {
    expect(() => spritemapOf([])).toThrow("A sprite needs a sound.");
  });
});

describe("endedByGap", () => {
  /** Two samples of a sprite, to end. */
  const SAMPLES = Float64Array.of(0.5, -0.5);

  it("ends a sprite's samples with one more gap of silence, at its layout's rate", () => {
    const ended = endedByGap(SAMPLES, { sampleRate: 10, gap: 0.3 });

    expect(Array.from(ended)).toEqual([0.5, -0.5, 0, 0, 0]);
  });

  it("ends them with the gap of this module's sprites unless given a layout: a tenth of a second", () => {
    const ended = endedByGap(SAMPLES);

    expect(ended.length).toBe(2 + SAMPLE_RATE / 10);
  });
});

describe("writeSoundSprite", () => {
  let folder = "";

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "fz-sounds-"));
  });

  afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  it("writes the sprite and its map into a folder it makes", async () => {
    const into = join(folder, "sounds");

    const sprite = await writeSoundSprite([BEEP], into);

    const [wav, json] = await Promise.all([
      readFile(join(into, "sounds.wav")),
      readFile(join(into, "sounds.json"), "utf8"),
    ]);
    expect({ wav: wav.equals(sprite.wav), json }).toEqual({
      wav: true,
      json: sprite.json,
    });
  });
});

describe("changedSpriteFiles", () => {
  let folder = "";

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "fz-sprite-files-"));
  });

  afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  it("names no file of a folder writeSoundSprite() wrote the sprite into", async () => {
    await writeSoundSprite([BEEP, KNOCK], folder);

    expect(
      changedSpriteFiles(renderSoundSprite([BEEP, KNOCK]), folder),
    ).toEqual([]);
  });

  it("names the WAV alone where the sprite's sounds lie where they did but sound otherwise", async () => {
    await writeSoundSprite([BEEP], folder);

    const quieter = renderSoundSprite([{ ...BEEP, peak: 0.25 }]);

    expect(changedSpriteFiles(quieter, folder)).toEqual(["sounds.wav"]);
  });

  it("names the map alone where the sprite's sounds sound as they did but are named otherwise", async () => {
    await writeSoundSprite([BEEP], folder);

    const renamed = renderSoundSprite([{ ...BEEP, name: "boop" }]);

    expect(changedSpriteFiles(renamed, folder)).toEqual(["sounds.json"]);
  });

  it("names each file the folder lacks", () => {
    expect(changedSpriteFiles(renderSoundSprite([BEEP]), folder)).toEqual([
      "sounds.wav",
      "sounds.json",
    ]);
  });
});

describe("fakeFfmpeg", () => {
  it("fails, as ffmpeg does, a command line that names no file to write", async () => {
    const run = fakeFfmpeg("ffmpeg", []);

    await expect(run).rejects.toThrow("ffmpeg was handed no file to write.");
  });
});

describe("encodeSprite", () => {
  let folder = "";

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "fz-encode-"));
  });

  afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  /** Returns a sprite and a bed in the spec's folder, the sprite's map to ship alongside, shipped into a game's folder from a staging one. */
  function spriteToEncode(): SpriteToEncode {
    return {
      wav: join(folder, "wav", "sprite.wav"),
      beds: [join(folder, "wav", "beds", "hum.wav")],
      alongside: { "sprite.json": "{}\n" },
      into: join(folder, "game"),
      staging: join(folder, "encoded"),
    };
  }

  /** Returns the text of a file a sprite shipped, which {@link fakeFfmpeg} writes as the command line that made it. */
  function shippedText(sprite: SpriteToEncode, file: string): Promise<string> {
    return readFile(join(sprite.into, file), "utf8");
  }

  /** Returns how every ffmpeg command line encoding a WAV starts: quiet, bit-exact and with no metadata. */
  function quietlyFrom(wav: string): string {
    return `ffmpeg -hide_banner -loglevel error -y -i ${wav} -map_metadata -1 -fflags +bitexact -flags:a +bitexact`;
  }

  /** Returns the files in a folder and its folders, by their paths from it, in order. */
  async function filesIn(at: string): Promise<string[]> {
    const entries = await readdir(at, { recursive: true, withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name).slice(at.length + 1))
      .sort();
  }

  it("ships the sprite and each bed as Ogg and M4A, named for their WAVs, with the files alongside", async () => {
    const sprite = spriteToEncode();

    const shipped = await encodeSprite(sprite, fakeFfmpeg);

    expect({ shipped, game: await filesIn(sprite.into) }).toEqual({
      shipped: true,
      game: [
        "beds/hum.m4a",
        "beds/hum.ogg",
        "sprite.json",
        "sprite.m4a",
        "sprite.ogg",
      ],
    });
  });

  it("encodes bit-exact, with no metadata: the sprite at Vorbis's quality 5 and AAC's 96 kb/s, a bed at 4 and 128 kb/s", async () => {
    const sprite = spriteToEncode();
    const [bed = ""] = sprite.beds;

    await encodeSprite(sprite, fakeFfmpeg);

    expect({
      ogg: await shippedText(sprite, "sprite.ogg"),
      m4a: await shippedText(sprite, "sprite.m4a"),
      bedOgg: await shippedText(sprite, "beds/hum.ogg"),
      bedM4a: await shippedText(sprite, "beds/hum.m4a"),
    }).toEqual({
      ogg: `${quietlyFrom(sprite.wav)} -c:a libvorbis -q:a 5 ${join(sprite.staging, "sprite.ogg")}`,
      m4a: `${quietlyFrom(sprite.wav)} -c:a aac -b:a 96k -movflags +faststart ${join(sprite.staging, "sprite.m4a")}`,
      bedOgg: `${quietlyFrom(bed)} -c:a libvorbis -q:a 4 ${join(sprite.staging, "beds", "hum.ogg")}`,
      bedM4a: `${quietlyFrom(bed)} -c:a aac -b:a 128k -movflags +faststart ${join(sprite.staging, "beds", "hum.m4a")}`,
    });
  });

  it("encodes the sprite at the encoding it gives, and a bed as before", async () => {
    const sprite = {
      ...spriteToEncode(),
      encoding: { vorbis: 3, aac: "72k" },
    };
    const [bed = ""] = sprite.beds;

    await encodeSprite(sprite, fakeFfmpeg);

    expect({
      ogg: await shippedText(sprite, "sprite.ogg"),
      m4a: await shippedText(sprite, "sprite.m4a"),
      bedOgg: await shippedText(sprite, "beds/hum.ogg"),
      bedM4a: await shippedText(sprite, "beds/hum.m4a"),
    }).toEqual({
      ogg: `${quietlyFrom(sprite.wav)} -c:a libvorbis -q:a 3 ${join(sprite.staging, "sprite.ogg")}`,
      m4a: `${quietlyFrom(sprite.wav)} -c:a aac -b:a 72k -movflags +faststart ${join(sprite.staging, "sprite.m4a")}`,
      bedOgg: `${quietlyFrom(bed)} -c:a libvorbis -q:a 4 ${join(sprite.staging, "beds", "hum.ogg")}`,
      bedM4a: `${quietlyFrom(bed)} -c:a aac -b:a 128k -movflags +faststart ${join(sprite.staging, "beds", "hum.m4a")}`,
    });
  });

  it("ships nothing, and says so, where ffmpeg can't be run", async () => {
    const sprite = spriteToEncode();

    const shipped = await encodeSprite(sprite, missingFfmpeg);

    expect({ shipped, made: await readdir(folder) }).toEqual({
      shipped: false,
      made: [],
    });
  });

  it("ships none of them where an encode fails", async () => {
    const sprite = spriteToEncode();
    const failing: RunProgram = (program, args) =>
      args.includes(sprite.beds[0] ?? "")
        ? Promise.reject(new Error("This ffmpeg has no Vorbis."))
        : fakeFfmpeg(program, args);

    const failed = await encodeSprite(sprite, failing).catch(String);

    expect({ failed, made: await readdir(folder) }).toEqual({
      failed: "Error: This ffmpeg has no Vorbis.",
      made: ["encoded"],
    });
  });

  it("empties the staging folder first, so nothing left there ships", async () => {
    const sprite = spriteToEncode();
    await mkdir(sprite.staging, { recursive: true });
    await writeFile(join(sprite.staging, "stale.ogg"), "stale");

    await encodeSprite(sprite, fakeFfmpeg);

    expect(await filesIn(sprite.into)).not.toContain("stale.ogg");
  });
});

describe("builtSpriteOf", () => {
  /** A steady level of a hundredth of a second, at half strength. */
  const STEADY = { name: "steady", takes: [new Float64Array(441).fill(0.5)] };

  /** A hundred samples of a steady level, at a quarter strength. */
  const SHORT = { name: "short", takes: [new Float64Array(100).fill(0.25)] };

  it("lays each sound a tenth of a second after the one before, at the synth's rate, the map's times to a tenth of a millisecond", () => {
    const { packed } = builtSpriteOf([STEADY, SHORT]);

    expect(packed.spritemap).toEqual({
      steady: { start: 0, end: 0.01, loop: false },
      // 4,851 samples in, and 4,951, at 44,100 a second.
      short: { start: 0.11, end: 0.1123, loop: false },
    });
  });

  it("fades no sound, as each fades its own", () => {
    const { packed } = builtSpriteOf([STEADY, SHORT]);

    expect(packed.samples[440]).toBe(0.5);
  });

  it("writes its WAV at the synth's rate, with one more tenth of a second after its last sound", () => {
    const sprite = builtSpriteOf([STEADY, SHORT]);

    expect({
      rate: sprite.wav.readUInt32LE(24),
      bytes: sprite.wav.length,
    }).toEqual({ rate: SR, bytes: 44 + 2 * (4951 + 4410) });
  });
});

describe("spriteDigestOf", () => {
  it("writes a WAV's SHA-256 as `sha256sum` does, naming it the sprite's", () => {
    expect(spriteDigestOf(Buffer.alloc(0))).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  sprite.wav\n",
    );
  });
});

describe("changedBuiltFiles", () => {
  let folder = "";
  let spriteFolder = "";

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "fz-built-files-"));
    spriteFolder = join(folder, "game");
    await runSoundBuild([], {
      ...recordingPrinter(),
      recipes: [{ name: "steady" }],
      finish: () => steady(0.5),
      wavFolder: join(folder, "wav"),
      spriteFolder,
      runFfmpeg: fakeFfmpeg,
    });
  });

  afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  /** Returns a hundredth of a second of a steady level. */
  const steady = (level: number): Float64Array =>
    new Float64Array(441).fill(level);

  /** Returns the sprite of one steady sound, of a name and at a level. */
  const spriteOf = (name: string, level: number): BuiltSprite =>
    builtSpriteOf([{ name, takes: [steady(level)] }]);

  it("names no file of a folder runSoundBuild() shipped the sprite into", () => {
    expect(changedBuiltFiles(spriteOf("steady", 0.5), spriteFolder)).toEqual(
      [],
    );
  });

  it("names the digest alone where the sprite's sounds lie where they did but sound otherwise", () => {
    expect(changedBuiltFiles(spriteOf("steady", 0.25), spriteFolder)).toEqual([
      SPRITE_DIGEST,
    ]);
  });

  it("names the map alone where the sprite's sounds sound as they did but are named otherwise", () => {
    expect(changedBuiltFiles(spriteOf("level", 0.5), spriteFolder)).toEqual([
      "sprite.json",
    ]);
  });

  it("names each file the folder lacks", () => {
    const empty = join(folder, "empty");

    expect(changedBuiltFiles(spriteOf("steady", 0.5), empty)).toEqual([
      "sprite.json",
      SPRITE_DIGEST,
    ]);
  });
});

describe("runSoundBuild", () => {
  /** Describes a tone, as a spec's recipe. */
  interface Tone {
    readonly name: string;
    readonly freq: number;
    readonly seconds: number;
  }

  /** A short, low tone. */
  const LOW: Tone = { name: "low", freq: 500, seconds: 0.05 };

  /** A shorter, higher tone. */
  const HIGH: Tone = { name: "high", freq: 1500, seconds: 0.03 };

  /** Returns a tone's sound, finished, at half strength. */
  function finish({ freq, seconds }: Tone): Float64Array {
    return gain(osc("sine", freq, seconds), 0.5);
  }

  let folder = "";
  let wavFolder = "";
  let spriteFolder = "";

  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "fz-sound-build-"));
    wavFolder = join(folder, "wav");
    spriteFolder = join(folder, "game");
    await mkdir(spriteFolder);
  });

  afterEach(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  /** Runs the build over the spec's tones, into its folders, with an ffmpeg that runs or none, as where it isn't on the path. */
  async function build(
    args: readonly string[],
    how: Pick<SoundBuild<Tone>, "encoding" | "runFfmpeg"> = {
      runFfmpeg: missingFfmpeg,
    },
  ) {
    const printer = recordingPrinter();
    const code = await runSoundBuild(args, {
      ...printer,
      recipes: [LOW, HIGH],
      finish,
      wavFolder,
      spriteFolder,
      ...how,
    });
    return { code, out: printer.out, err: printer.err };
  }

  /** The sprite the build packs of the spec's tones. */
  const SPRITE = builtSpriteOf(
    [LOW, HIGH].map((tone) => ({ name: tone.name, takes: [finish(tone)] })),
  );

  it("writes each sound, finished, as a WAV named for it, and the sprite of them with its map, leaving the game's as it is without ffmpeg", async () => {
    await writeFile(join(spriteFolder, "sprite.ogg"), "the game's sprite");

    const { code, out } = await build([]);

    expect({
      code,
      out,
      wavs: (await readdir(wavFolder)).sort(),
      low: (await readFile(join(wavFolder, "low.wav"))).equals(
        wav(finish(LOW)),
      ),
      sprite: (await readFile(join(wavFolder, "sprite.wav"))).equals(
        SPRITE.wav,
      ),
      map: await readFile(join(wavFolder, "sprite.json"), "utf8"),
      game: await readdir(spriteFolder),
      ogg: await readFile(join(spriteFolder, "sprite.ogg"), "utf8"),
    }).toEqual({
      code: 0,
      out: [
        `Wrote 2 sounds to ${wavFolder}.`,
        `The sprite: 0.2 s, in ${join(wavFolder, "sprite.wav")}.`,
        expect.stringContaining("ffmpeg isn't on the path") as unknown,
      ],
      wavs: ["high.wav", "low.wav", "sprite.json", "sprite.wav"],
      low: true,
      sprite: true,
      map: SPRITE.packed.json,
      game: ["sprite.ogg"],
      ogg: "the game's sprite",
    });
  });

  it("encodes the sprite into the game's folder with ffmpeg, at the encoding it gives, its map and its WAV's digest beside it", async () => {
    const { code, out } = await build([], {
      encoding: { vorbis: 3, aac: "72k" },
      runFfmpeg: fakeFfmpeg,
    });

    const shippedText = (file: string): Promise<string> =>
      readFile(join(spriteFolder, file), "utf8");
    expect({
      code,
      said: out.at(-1),
      game: (await readdir(spriteFolder)).sort(),
      ogg: await shippedText("sprite.ogg"),
      m4a: await shippedText("sprite.m4a"),
      map: await shippedText("sprite.json"),
      digest: await shippedText(SPRITE_DIGEST),
    }).toEqual({
      code: 0,
      said: `Encoded the sprite into ${spriteFolder}.`,
      game: ["sprite.json", "sprite.m4a", "sprite.ogg", SPRITE_DIGEST],
      ogg: expect.stringContaining(" -q:a 3 ") as unknown,
      m4a: expect.stringContaining(" -b:a 72k ") as unknown,
      map: SPRITE.packed.json,
      digest: spriteDigestOf(SPRITE.wav),
    });
  });

  it("encodes the sprite as encodeSprite() does unless it gives an encoding: AAC at 96 kb/s", async () => {
    await build([], { runFfmpeg: fakeFfmpeg });

    expect(await readFile(join(spriteFolder, "sprite.m4a"), "utf8")).toContain(
      " -b:a 96k ",
    );
  });

  it("throws where an encode fails, leaving the game's sprite as it is", async () => {
    await writeFile(join(spriteFolder, "sprite.ogg"), "the game's sprite");
    const failing: RunProgram = (program, args) =>
      args.some((arg) => arg.endsWith(".m4a"))
        ? Promise.reject(new Error("This ffmpeg has no AAC."))
        : fakeFfmpeg(program, args);

    const failed = await build([], { runFfmpeg: failing }).catch(String);

    expect({
      failed,
      game: await readdir(spriteFolder),
      ogg: await readFile(join(spriteFolder, "sprite.ogg"), "utf8"),
    }).toEqual({
      failed: "Error: This ffmpeg has no AAC.",
      game: ["sprite.ogg"],
      ogg: "the game's sprite",
    });
  });

  it("prints the usage asked for and exits with 0, writing nothing", async () => {
    const { code, out } = await build(["--help"]);

    expect({
      code,
      usage: out.join("\n").startsWith("Usage: yarn build:sounds"),
      made: await readdir(folder),
    }).toEqual({ code: 0, usage: true, made: ["game"] });
  });

  it("prints what is wrong with a command line and the usage as an error, and exits with 2, writing nothing", async () => {
    const { code, err } = await build(["--only", "low"]);

    expect({
      code,
      err: /^Unknown option '--only'[^]*\n\nUsage:/.test(err.join("\n")),
      made: await readdir(folder),
    }).toEqual({ code: 2, err: true, made: ["game"] });
  });
});

describe("trySoundBuild", () => {
  /** Describes a steady level of a hundredth of a second, as a spec's recipe. */
  interface Steady {
    readonly name: string;
    readonly level: number;
  }

  /** The recipe the specs build. */
  const STEADY: Steady = { name: "steady", level: 0.5 };

  /** Returns a level's sound. */
  function finish({ level }: Steady): Float64Array {
    return new Float64Array(441).fill(level);
  }

  /** The folder the last build was given its folders in. */
  let ranIn = "";

  /** Runs a game's build, whose own recipes and folders the helper stands in for. */
  function run(
    args: readonly string[],
    io: SoundBuildIo<Steady> = {},
  ): Promise<number> {
    ranIn = dirname(io.wavFolder ?? "");
    return runSoundBuild(args, {
      recipes: [],
      wavFolder: "",
      spriteFolder: "",
      ...io,
      finish,
    });
  }

  /** An ffmpeg that runs, but fails every encode. */
  const failingFfmpeg: RunProgram = (_, args) =>
    args.includes("-version")
      ? Promise.resolve()
      : Promise.reject(new Error("This ffmpeg has no Vorbis."));

  it("returns the code, the lines printed, and each WAV and each file shipped, by name", async () => {
    const { code, out, wavs, shipped } = await trySoundBuild(run, [], {
      recipes: [STEADY],
      runFfmpeg: fakeFfmpeg,
    });

    expect({
      code,
      out,
      wavs: [...wavs.keys()].sort(),
      steady: wavs.get("steady.wav")?.equals(wav(finish(STEADY))),
      shipped: [...shipped.keys()].sort(),
      m4a: String(shipped.get("sprite.m4a")),
    }).toEqual({
      code: 0,
      out: [
        `Wrote 1 sounds to ${join(ranIn, "wav")}.`,
        `The sprite: 0.0 s, in ${join(ranIn, "wav", "sprite.wav")}.`,
        `Encoded the sprite into ${join(ranIn, "game")}.`,
      ],
      wavs: ["sprite.json", "sprite.wav", "steady.wav"],
      steady: true,
      shipped: ["sprite.json", "sprite.m4a", "sprite.ogg", SPRITE_DIGEST],
      m4a: expect.stringContaining(" -b:a 96k ") as unknown,
    });
  });

  it("hands the build its command line", async () => {
    const { code, wavs } = await trySoundBuild(run, ["--only", "steady"], {
      recipes: [STEADY],
      runFfmpeg: fakeFfmpeg,
    });

    expect({ code, wavs: wavs.size }).toEqual({ code: 2, wavs: 0 });
  });

  it("hands the build its ffmpeg", async () => {
    const { code, shipped } = await trySoundBuild(run, [], {
      recipes: [STEADY],
      runFfmpeg: missingFfmpeg,
    });

    expect({ code, shipped: shipped.size }).toEqual({ code: 0, shipped: 0 });
  });

  // How the build ends, with which ffmpeg, and what it comes to.
  it.each([
    ["ships its sprite", fakeFfmpeg, "shipped"],
    ["throws", failingFfmpeg, "Error: This ffmpeg has no Vorbis."],
  ] as const)(
    "removes the folder it ran in where the build %s",
    async (_, runFfmpeg, end) => {
      const ended = await trySoundBuild(run, [], {
        recipes: [STEADY],
        runFfmpeg,
      }).then(() => "shipped", String);

      expect({ ended, left: existsSync(ranIn) }).toEqual({
        ended: end,
        left: false,
      });
    },
  );
});
