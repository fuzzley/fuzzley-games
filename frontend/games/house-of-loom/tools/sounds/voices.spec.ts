import { SR, type Signal, amplitudeAt, measure, pitch } from "@fz/dev/synth";
import {
  bell,
  bloop,
  click,
  crackle,
  enveloped,
  highBell,
  laid,
  pat,
  pip,
  plucked,
  puff,
  ramp,
  room,
  softBell,
  softSquare,
  sprung,
  swelled,
  swish,
  thump,
  tick,
  tremolo,
  weaving,
  wood,
} from "./voices.mjs";

/** A second of a steady level of 1, to shape. */
const STEADY = new Float64Array(SR).fill(1);

/** Returns a sound's sample at a time, in seconds. */
function levelAt(x: Signal, t: number): number {
  return x[Math.round(t * SR)] ?? Number.NaN;
}

/** Returns the energy of a sound, or of its samples from one to another. */
function energyOf(x: Signal, from = 0, to = x.length): number {
  let energy = 0;
  for (let i = from; i < to; i++) energy += (x[i] ?? 0) ** 2;
  return energy;
}

/** Returns where the energy of a stretch of a sound centers, in Hz. */
function centroidOf(x: Signal, from: number, to: number): number {
  return measure(x.subarray(Math.round(from * SR), Math.round(to * SR)))
    .centroid;
}

describe("enveloped", () => {
  it("rises along a raised cosine over its attack, falls to its sustain, holds it, and ends at zero over its release", () => {
    const x = enveloped(STEADY, {
      attack: 0.1,
      decay: 0.2,
      sustain: 0.5,
      release: 0.1,
    });

    expect({
      halfwayUp: levelAt(x, 0.05),
      sustained: levelAt(x, 0.5),
      halfwayDown: levelAt(x, 0.95),
      end: x.at(-1),
    }).toEqual({
      halfwayUp: expect.closeTo(0.5, 6) as unknown,
      sustained: 0.5,
      halfwayDown: expect.closeTo(0.25, 2) as unknown,
      end: 0,
    });
  });
});

describe("plucked", () => {
  it("rises over its attack, falls under a fifth of that halfway, and reaches zero at its end", () => {
    const x = plucked(STEADY, 0.01);

    expect({
      top: levelAt(x, 0.01),
      halfway: levelAt(x, 0.5) < 0.2,
      end: x.at(-1),
    }).toEqual({ top: expect.closeTo(1, 6) as unknown, halfway: true, end: 0 });
  });
});

describe("swelled", () => {
  it("holds its full level between its rise and its fall", () => {
    const x = swelled(STEADY, 0.2, 0.2);

    expect([levelAt(x, 0.1), levelAt(x, 0.5), x.at(-1)]).toEqual([
      expect.closeTo(0.5, 6),
      1,
      0,
    ]);
  });
});

describe("laid", () => {
  it("lays each sound from its own start at its own level, cut to a length", () => {
    const one = new Float64Array(2).fill(1);

    const x = laid(4 / SR, [
      one,
      { x: one, at: 1 / SR, gain: 0.5 },
      { x: one, at: 3 / SR },
    ]);

    expect([...x]).toEqual([1, 1.5, 0.5, 1]);
  });
});

describe("tick", () => {
  it("settles on its note from just above it", () => {
    const x = tick(440, 0.3, 0, 1);

    expect(amplitudeAt(x, 440)).toBeGreaterThan(4 * amplitudeAt(x, 440 * 1.2));
  });
});

describe("click", () => {
  it("is a burst of noise at full scale, loudest in its band", () => {
    const x = click(2000, 0.03, 1);

    const [under = 0, band = 0, over = 0] = [500, 2000, 8000].map((freq) =>
      amplitudeAt(x, freq),
    );
    expect({
      peak: measure(x).peak,
      band: band > 4 * under && band > 4 * over,
    }).toEqual({ peak: expect.closeTo(0, 6) as unknown, band: true });
  });
});

describe("thump", () => {
  it("drops to its lower pitch and rings there", () => {
    const x = thump(660, 440, 0.3);

    expect(amplitudeAt(x, 440)).toBeGreaterThan(2 * amplitudeAt(x, 660));
  });
});

describe("pat", () => {
  it("lasts 50 ms, a thump settling on its pitch from half again above it, under a slap of felt that lifts its energy's middle over a bare thump's", () => {
    const x = pat(330, 1);

    const bare = thump(495, 330, 0.05);
    expect({
      seconds: x.length / SR,
      settles: amplitudeAt(x, 330) > 4 * amplitudeAt(x, 495),
      slap: measure(x).centroid > 1.5 * measure(bare).centroid,
    }).toEqual({ seconds: 0.05, settles: true, slap: true });
  });
});

describe("swish", () => {
  it("sweeps its band from where it starts to where it ends, at full scale", () => {
    const x = swish(500, 3000, 0.4, 2, 0.5, 1);

    expect({
      peak: measure(x).peak,
      rises: centroidOf(x, 0, 0.1) < centroidOf(x, 0.3, 0.4),
    }).toEqual({ peak: expect.closeTo(0, 6) as unknown, rises: true });
  });
});

describe("puff", () => {
  it("sinks as it dies", () => {
    const x = puff(0.3, 1);

    expect(centroidOf(x, 0, 0.1)).toBeGreaterThan(centroidOf(x, 0.15, 0.25));
  });
});

describe("crackle", () => {
  it("crackles at full scale, its energy centered in its band, about 2.6 kHz", () => {
    const x = crackle(0.3, 40, 1, 1);

    expect({
      peak: Math.max(...x.map(Math.abs)),
      centeredInBand: Math.abs(centroidOf(x, 0, 0.3) / 2600 - 1) < 0.2,
    }).toEqual({ peak: 1, centeredInBand: true });
  });

  it("crowds its bursts toward its end by a lean above 1", () => {
    const x = crackle(0.3, 40, 3, 1);

    const half = Math.round(0.15 * SR);
    expect(energyOf(x, half)).toBeGreaterThan(2 * energyOf(x, 0, half));
  });
});

describe("pip", () => {
  it("rings its note above its octave", () => {
    const x = pip(440, 0.2);

    expect(amplitudeAt(x, 440)).toBeGreaterThan(2 * amplitudeAt(x, 880));
  });
});

describe("bloop", () => {
  it("falls from its pitch to its low by 0.6 of its length, then plops up to its lift", () => {
    const x = bloop(880, 440, 660, 0.2);

    const loudestOf = (from: number, to: number): number => {
      const stretch = x.subarray(Math.round(from * SR), Math.round(to * SR));
      const heard = [880, 440, 660].map((freq) => amplitudeAt(stretch, freq));
      return [880, 440, 660][heard.indexOf(Math.max(...heard))] ?? 0;
    };
    expect([
      loudestOf(0, 0.02),
      loudestOf(0.1, 0.13),
      loudestOf(0.17, 0.2),
    ]).toEqual([880, 440, 660]);
  });
});

describe("bell", () => {
  it("rings each partial at its ratio of the note, leaving out those above 0.45 of the sample rate", () => {
    const partials = [
      { ratio: 1, gain: 1, decay: 1 },
      { ratio: 2, gain: 1, decay: 1 },
    ];

    const x = bell(15000, 0.2, partials, 0.005);

    // The partial left out, at 30 kHz, would fold back to 14.1 kHz.
    expect({
      note: amplitudeAt(x, 15000) > 0.3,
      folded: amplitudeAt(x, SR - 30000) < 0.001,
    }).toEqual({ note: true, folded: true });
  });
});

describe("softBell", () => {
  it("rings its note over weaker partials at twice and three times its pitch", () => {
    const x = softBell(440, 0.5);

    const [note = 0, octave = 0, twelfth = 0] = [1, 2, 3].map((ratio) =>
      amplitudeAt(x, 440 * ratio),
    );
    expect(note > octave && octave > twelfth).toBe(true);
  });
});

describe("highBell", () => {
  it("rings its note over a hum an octave under it, about as strong", () => {
    const x = highBell(2000, 0.3);

    expect(amplitudeAt(x, 1000) / amplitudeAt(x, 2000)).toBeCloseTo(1, 0);
  });
});

describe("wood", () => {
  it("knocks its note over weaker partials at 2.76 and 5.4 times its pitch, each ringing there and not a little off it", () => {
    const x = wood(440, 0.05, 1);

    const at = (ratio: number): number => amplitudeAt(x, 440 * ratio);
    expect({
      weaker: at(1) > at(2.76) && at(2.76) > at(5.4),
      onTheirRatios: [2.76, 5.4].every(
        (ratio) => at(ratio) > 5 * Math.max(at(ratio - 0.2), at(ratio + 0.2)),
      ),
    }).toEqual({ weaker: true, onTheirRatios: true });
  });

  it("dies away nearly whole within a tenth of a second", () => {
    const x = wood(440, 0.3, 1);

    expect(energyOf(x, Math.round(0.1 * SR)) / energyOf(x)).toBeLessThan(0.01);
  });
});

describe("weaving", () => {
  it("clacks on E4, and again on G4 from 0.2 s, in 0.31 s", () => {
    const x = weaving();

    const [first, second] = [x.subarray(0, 0.2 * SR), x.subarray(0.2 * SR)];
    expect({
      seconds: x.length / SR,
      first: amplitudeAt(first, pitch("E4")) > amplitudeAt(first, pitch("G4")),
      second:
        amplitudeAt(second, pitch("G4")) > amplitudeAt(second, pitch("E4")),
    }).toEqual({ seconds: 0.31, first: true, second: true });
  });
});

describe("room", () => {
  /** A short burst of noise, struck in the room. */
  const burst = click(1000, 0.03, 1);

  it("rings on past a sound's end, its echoes about 22 dB under a click", () => {
    const x = room(burst);

    const echoes = x.map((v, i) => v - (burst[i] ?? 0));
    expect({
      ringsOnFor: x.length / SR - burst.length / SR,
      echoesDb: 10 * Math.log10(energyOf(echoes) / energyOf(burst)),
    }).toEqual({
      ringsOnFor: expect.closeTo(0.242, 3) as unknown,
      echoesDb: expect.closeTo(-22, 0) as unknown,
    });
  });

  it("rings louder as its level is raised", () => {
    const tailOf = (wet: number): number =>
      energyOf(room(burst, wet), burst.length);

    expect(tailOf(2) / tailOf(1)).toBeCloseTo(4, 6);
  });
});

describe("softSquare", () => {
  it("keeps the odd harmonics alone, the third weaker than a square wave's", () => {
    const x = softSquare(200, 0.5);

    const [first = 0, second = 0, third = 0] = [1, 2, 3].map((ratio) =>
      amplitudeAt(x, 200 * ratio),
    );
    expect({
      second: second < 0.001,
      third: third / first > 0.05 && third / first < 1 / 3,
    }).toEqual({ second: true, third: true });
  });
});

describe("sprung", () => {
  it("swings about its middle, the swing falling to a third each `settle`, and comes to rest on it", () => {
    const x = sprung(new Float64Array(SR).fill(440), 0.1, 5, 0.05);

    // A quarter of a swing in, at its height.
    expect([levelAt(x, 0.05), x.at(-1)]).toEqual([
      expect.closeTo(440 * (1 + 0.1 / Math.E), 6),
      expect.closeTo(440, 6),
    ]);
  });
});

describe("tremolo", () => {
  it("dips by its depth halfway through each pulse, and comes back up", () => {
    const x = tremolo(STEADY, 0.6, 10);

    expect([levelAt(x, 0), levelAt(x, 0.05), levelAt(x, 0.1)]).toEqual([
      1,
      expect.closeTo(0.4, 6),
      expect.closeTo(1, 6),
    ]);
  });
});

describe("ramp", () => {
  it("moves in a straight line from one level to another over its length", () => {
    const x = ramp(1, 0.5, 1);

    expect([x[0], levelAt(x, 0.5), x.at(-1)]).toEqual([
      0.5,
      expect.closeTo(0.75, 4),
      1,
    ]);
  });
});
