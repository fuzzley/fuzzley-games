import {
  amplitudeAt,
  energyShares,
  frames,
  loudestNoteOf,
  loudness,
  measure,
  seam,
  spectrum,
} from "./synth_measure.ts";
import { pitch } from "./synth_music.ts";
import { SR, gain, mix, osc, silence } from "./synth_signal.ts";

describe("spectrum", () => {
  it("reads a sine whole at its own bin, and nothing at another", () => {
    // Eight cycles in 64 samples.
    const frame = Float64Array.from({ length: 64 }, (_, i) =>
      Math.sin((2 * Math.PI * 8 * i) / 64),
    );

    const magnitudes = spectrum(frame);

    expect({
      length: magnitudes.length,
      own: magnitudes[8],
      other: magnitudes[3],
    }).toEqual({
      length: 32,
      own: expect.closeTo(1, 9) as unknown,
      other: expect.closeTo(0, 9) as unknown,
    });
  });
});

describe("amplitudeAt", () => {
  it("reads a sine's amplitude at its pitch, and next to nothing between", () => {
    const tone = gain(osc("sine", 1000, 0.5), 0.5);

    expect([amplitudeAt(tone, 1000), amplitudeAt(tone, 1500)]).toEqual([
      expect.closeTo(0.5, 3) as unknown,
      expect.closeTo(0, 3) as unknown,
    ]);
  });
});

describe("loudestNoteOf", () => {
  /** A strong E5 over a weak C5. */
  const chord = mix([
    gain(osc("sine", pitch("C5"), 0.5), 0.2),
    gain(osc("sine", pitch("E5"), 0.5), 0.5),
  ]);

  it("names the note that rings loudest, of those it is handed alone", () => {
    expect([
      loudestNoteOf(chord, ["C5", "E5", "D5"]),
      loudestNoteOf(chord, ["D5", "C5"]),
    ]).toEqual(["E5", "C5"]);
  });

  it("throws with no note to choose from", () => {
    expect(() => loudestNoteOf(chord, [])).toThrow(RangeError);
  });
});

describe("energyShares", () => {
  /** How long the spec's sounds are, in samples: a power of two, so none is padded. */
  const LENGTH = 4096;

  /** Returns a sine of an amplitude whose frequency lies on a bin of the transform, by the bin. */
  function onBin(bin: number, amplitude: number): Float64Array {
    return Float64Array.from(
      { length: LENGTH },
      (_, i) => amplitude * Math.sin((2 * Math.PI * bin * i) / LENGTH),
    );
  }

  it("reads half of two tones as loud under a frequency between them, and half over it", () => {
    const tones = mix([osc("sine", 200, 0.5), osc("sine", 2000, 0.5)]);

    const shares = energyShares(tones);

    expect([shares.under(1000), shares.over(1000)]).toEqual([
      expect.closeTo(0.5, 2) as unknown,
      expect.closeTo(0.5, 2) as unknown,
    ]);
  });

  it("reads a tone over 6 kHz a tenth as loud as another under it as a hundredth of their energy", () => {
    const tones = mix([
      osc("sine", 1000, 0.5),
      gain(osc("sine", 8000, 0.5), 0.1),
    ]);

    expect(energyShares(tones).over(6000)).toBeCloseTo(0.01 / 1.01, 3);
  });

  it("leaves a frequency out of what lies under it and over it, so a band's edges are its own", () => {
    const shares = energyShares(onBin(93, 0.5));

    const edge = (93 * SR) / LENGTH;
    expect([shares.under(edge), shares.over(edge)]).toEqual([
      expect.closeTo(0, 9) as unknown,
      expect.closeTo(0, 9) as unknown,
    ]);
  });

  it("counts a frequency at either edge in the share between two, and leaves it out past an edge", () => {
    const shares = energyShares(onBin(93, 0.5));

    const edge = (93 * SR) / LENGTH;
    expect([
      shares.between(edge - 100, edge),
      shares.between(edge, edge + 100),
      shares.between(edge + 1, edge + 100),
      shares.between(edge - 100, edge - 1),
    ]).toEqual([
      expect.closeTo(1, 9) as unknown,
      expect.closeTo(1, 9) as unknown,
      expect.closeTo(0, 9) as unknown,
      expect.closeTo(0, 9) as unknown,
    ]);
  });

  it("leaves out 0 Hz, where a sound sits off zero, which is no pitch", () => {
    const offZero = onBin(93, 0.5).map((v) => v + 0.5);

    const shares = energyShares(offZero);

    expect([shares.under(500), shares.over(500)]).toEqual([
      expect.closeTo(0, 9) as unknown,
      expect.closeTo(1, 9) as unknown,
    ]);
  });

  it("reads all of a very quiet tone's energy over a frequency under it", () => {
    const shares = energyShares(onBin(93, 1e-12));

    expect([shares.under(500), shares.over(500)]).toEqual([
      expect.closeTo(0, 9) as unknown,
      expect.closeTo(1, 9) as unknown,
    ]);
  });

  it("centers two tones nearer the louder, by their power", () => {
    const tones = mix([onBin(93, 0.5), onBin(186, 0.25)]);

    // The louder has four times the other's power.
    expect(energyShares(tones).centroid).toBeCloseTo(
      (((4 * 93 + 186) / 5) * SR) / LENGTH,
      6,
    );
  });

  it("reads none of a silent sound's energy anywhere, and centers it at 0", () => {
    const shares = energyShares(silence(0.1));

    expect([
      shares.under(1000),
      shares.over(1000),
      shares.between(250, 900),
      shares.centroid,
    ]).toEqual([0, 0, 0, 0]);
  });
});

describe("frames", () => {
  it("reads a frame every hop, from half a frame before the start", () => {
    const read = frames(silence(1000 / SR), 256, 100);

    expect(read.map((frame) => frame.length)).toEqual(
      Array.from({ length: 12 }, () => 128),
    );
  });
});

describe("loudness", () => {
  it("reads a sound's peak, its loudest 50 ms and its whole, as measure() does", () => {
    const tone = mix([
      osc("sine", 1000, 0.2),
      { x: gain(osc("sine", 1000, 0.05), 3), at: 0.1 },
    ]);

    const { peak, rms50, rms } = measure(tone);

    expect(loudness(tone)).toEqual({ peak, rms50, rms });
  });

  it("reads a sound's level over the whole of it, silence and all", () => {
    // A tone 3 dB under full scale, then three times as long of nothing.
    const tone = mix([osc("sine", 1000, 0.1), silence(0.4)]);

    expect(loudness(tone).rms).toBeCloseTo(
      20 * Math.log10(Math.SQRT1_2 / 2),
      2,
    );
  });

  it("reads a sound shorter than 50 ms over the whole of it", () => {
    const tone = osc("sine", 1000, 0.01);

    expect(loudness(tone).rms50).toBeCloseTo(20 * Math.log10(Math.SQRT1_2), 2);
  });
});

describe("measure", () => {
  it("reads a sine's length, its peak, its level and its crest", () => {
    const m = measure(gain(osc("sine", 1000, 0.5), 0.5));

    expect({
      seconds: m.seconds,
      peak: m.peak,
      rms50: m.rms50,
      crest: m.crest,
    }).toEqual({
      seconds: 0.5,
      peak: expect.closeTo(-6.02, 1) as unknown,
      rms50: expect.closeTo(-9.03, 1) as unknown,
      crest: expect.closeTo(3.01, 1) as unknown,
    });
  });

  it("reads where its energy lies, and the share a phone keeps", () => {
    const low = measure(osc("sine", 80, 0.5));
    const high = measure(osc("sine", 3000, 0.5));

    expect({
      low: { sub: low.bands.sub, phone: low.phone },
      high: { high: high.bands.high, phone: high.phone },
      centroid: high.centroid,
    }).toEqual({
      low: {
        sub: expect.closeTo(1, 2) as unknown,
        phone: expect.closeTo(0, 2) as unknown,
      },
      high: {
        high: expect.closeTo(1, 2) as unknown,
        phone: expect.closeTo(1, 2) as unknown,
      },
      centroid: expect.closeTo(3000, -2) as unknown,
    });
  });

  it("reads the air of a tone near the top", () => {
    expect(measure(osc("sine", 12000, 0.2)).bands.air).toBeCloseTo(1, 2);
  });

  it("reads how long it is heard, its middle and its ends", () => {
    const x = mix([silence(0.2), { x: osc("sine", 1000, 0.1), at: 0 }]);
    x[0] = 0.5;

    const m = measure(x);

    expect({ active: m.active, edge: m.edge, dc: m.dc }).toEqual({
      active: expect.closeTo(0.1, 2) as unknown,
      edge: 0.5,
      dc: expect.closeTo(0.5 / x.length, 6) as unknown,
    });
  });

  it("weighs a tone's loudness as an ear does, the highs over the lows", () => {
    const low = measure(osc("sine", 100, 0.5));
    const high = measure(osc("sine", 4000, 0.5));

    expect(high.lufs - low.lufs).toBeGreaterThan(3);
  });
});

describe("seam", () => {
  it("reads a loop of whole cycles as no worse than itself, and a cut one as a jump", () => {
    const whole = osc("sine", 100, 0.1);
    const cut = osc("sine", 100, 0.1025);

    expect({ whole: seam(whole), cut: seam(cut) }).toEqual({
      whole: expect.closeTo(1, 2) as unknown,
      cut: expect.toSatisfy((v: number) => v > 10) as unknown,
    });
  });
});
