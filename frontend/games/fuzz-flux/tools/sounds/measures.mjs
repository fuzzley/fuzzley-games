// Pinned measures and descriptions for Fuzz Flux's base sounds: what plays
// each sound in the sound lab, and the target duration, peak, average level
// and spectral centroid that `tools/build-sounds.spec.ts` holds each recipe to.

/**
 * A base sound's description and pinned acoustic measures.
 *
 * @typedef {object} SoundMeasure
 * @property {string} when What plays it in the game, in a sentence or two.
 * @property {number} ms Its target length, in milliseconds.
 * @property {number} peak Its target loudest sample, in dB below full scale.
 * @property {number} average Its target level over its whole length, in dB below full scale.
 * @property {number} centroid Where its energy centers, in Hz.
 */

/**
 * Every base sound's pinned measures, in sprite order, excluding higher-rung
 * takes of laddered sounds (which are held against their rung's recipe).
 *
 * @type {ReadonlyMap<string, SoundMeasure>}
 */
export const SOUND_MEASURES = new Map([
  [
    "pick",
    {
      when: "You pick a fuzzball up.",
      ms: 60,
      peak: -18,
      average: -26.2,
      centroid: 680,
    },
  ],
  [
    "swap",
    {
      when: "Two fuzzballs trade places.",
      ms: 100,
      peak: -15,
      average: -21.6,
      centroid: 590,
    },
  ],
  [
    "refuse",
    {
      when: "A swap makes no bunch, and the two go back.",
      ms: 200,
      peak: -12,
      average: -20.2,
      centroid: 440,
    },
  ],
  [
    "land",
    {
      when: "Fuzzballs come to rest after a fall. One a column at most, 60 ms apart.",
      ms: 60,
      peak: -19,
      average: -32.4,
      centroid: 350,
    },
  ],
  [
    "note",
    {
      when: "A bunch of 3 on a move's first wave. Nine more steps climb the ladder.",
      ms: 301,
      peak: -10,
      average: -23.4,
      centroid: 520,
    },
  ],
  [
    "pop",
    {
      when: "One fuzzball hops off the board. 30 ms apart along a bunch.",
      ms: 134,
      peak: -16,
      average: -25.1,
      centroid: 750,
    },
  ],
  [
    "born-dasher",
    {
      when: "A line of 4 makes a dasher.",
      ms: 828,
      peak: -7,
      average: -21.8,
      centroid: 1030,
    },
  ],
  [
    "born-puffer",
    {
      when: "Two lines that meet make a puffer.",
      ms: 745,
      peak: -7,
      average: -22.6,
      centroid: 700,
    },
  ],
  [
    "born-wisp",
    {
      when: "A square makes a wisp.",
      ms: 808,
      peak: -7,
      average: -22.1,
      centroid: 1520,
    },
  ],
  [
    "born-frizz",
    {
      when: "A line of 5 makes a frizzball.",
      ms: 797,
      peak: -6,
      average: -20.6,
      centroid: 1600,
    },
  ],
  [
    "dash",
    {
      when: "A dasher dashes down its row or column.",
      ms: 400,
      peak: -8,
      average: -22.5,
      centroid: 2110,
    },
  ],
  [
    "puff",
    {
      when: "A puffer breathes in and goes off.",
      ms: 899,
      peak: -5,
      average: -20.7,
      centroid: 680,
    },
  ],
  [
    "wisp",
    {
      when: "A wisp floats off to the square it has chosen.",
      ms: 450,
      peak: -13,
      average: -24.5,
      centroid: 1640,
    },
  ],
  [
    "zap",
    {
      when: "Static leaps from a frizzball to one fuzzball. The next is a step higher.",
      ms: 62,
      peak: -16,
      average: -30.8,
      centroid: 1080,
    },
  ],
  [
    "frizz",
    {
      when: "Every fuzzball a frizzball reached hops off at once.",
      ms: 1310,
      peak: -4,
      average: -21.8,
      centroid: 1090,
    },
  ],
  [
    "pair",
    {
      when: "Two special fuzzballs are swapped together, before what they do.",
      ms: 320,
      peak: -9,
      average: -22.9,
      centroid: 1380,
    },
  ],
  [
    "big-puff",
    {
      when: "Two puffers go off as one.",
      ms: 1250,
      peak: -4,
      average: -19.1,
      centroid: 650,
    },
  ],
  [
    "knock-3",
    {
      when: "A brick loses a layer and has 3 left.",
      ms: 301,
      peak: -14,
      average: -26.7,
      centroid: 330,
    },
  ],
  [
    "knock-2",
    {
      when: "It has 2 left.",
      ms: 296,
      peak: -14,
      average: -27.4,
      centroid: 360,
    },
  ],
  [
    "knock-1",
    {
      when: "It has 1 left.",
      ms: 299,
      peak: -14,
      average: -27.2,
      centroid: 390,
    },
  ],
  [
    "break",
    {
      when: "A brick's last layer bursts into fluff.",
      ms: 383,
      peak: -11,
      average: -25.5,
      centroid: 520,
    },
  ],
  [
    "cage",
    {
      when: "A cage opens.",
      ms: 336,
      peak: -10,
      average: -23.6,
      centroid: 2050,
    },
  ],
  [
    "yip",
    {
      when: "A friend hops out of its cage.",
      ms: 130,
      peak: -13,
      average: -25.2,
      centroid: 1200,
    },
  ],
  [
    "dust",
    {
      when: "A square is dusted off.",
      ms: 140,
      peak: -16,
      average: -31.1,
      centroid: 2930,
    },
  ],
  [
    "burr-off",
    {
      when: "A burr is brushed off.",
      ms: 110,
      peak: -12,
      average: -27.7,
      centroid: 3560,
    },
  ],
  [
    "burr-spread",
    {
      when: "A burr catches on the fuzzball beside it.",
      ms: 160,
      peak: -13,
      average: -23.3,
      centroid: 510,
    },
  ],
  [
    "bed",
    {
      when: "A sleepyhead reaches the bottom row: a yawn, and three notes down.",
      ms: 1617,
      peak: -9,
      average: -20.8,
      centroid: 630,
    },
  ],
  [
    "gust",
    {
      when: "The wind turns.",
      ms: 830,
      peak: -9,
      average: -25.3,
      centroid: 1850,
    },
  ],
  [
    "shuffle",
    {
      when: "No move is left, and the fuzzballs trade places.",
      ms: 420,
      peak: -11,
      average: -24.8,
      centroid: 550,
    },
  ],
  [
    "tick",
    {
      when: "A gathered fuzzball reaches its goal's count.",
      ms: 40,
      peak: -19,
      average: -31.8,
      centroid: 1760,
    },
  ],
  [
    "goal",
    {
      when: "One of a level's goals is met.",
      ms: 1016,
      peak: -9,
      average: -23.9,
      centroid: 1740,
    },
  ],
  [
    "low",
    {
      when: "5 moves are left.",
      ms: 210,
      peak: -13,
      average: -28.4,
      centroid: 640,
    },
  ],
  [
    "chirp-1",
    {
      when: "A move's 3rd wave.",
      ms: 190,
      peak: -13.2,
      average: -22.4,
      centroid: 600,
    },
  ],
  [
    "chirp-2",
    {
      when: "Its 5th wave.",
      ms: 230,
      peak: -12.4,
      average: -21.2,
      centroid: 830,
    },
  ],
  [
    "chirp-3",
    {
      when: "Its 7th wave.",
      ms: 290,
      peak: -11.6,
      average: -19.4,
      centroid: 920,
    },
  ],
  [
    "chirp-4",
    {
      when: "Its 9th wave.",
      ms: 350,
      peak: -10.8,
      average: -20.1,
      centroid: 1190,
    },
  ],
  [
    "encore",
    {
      when: "After a win, a spare move turns a fuzzball into a special one.",
      ms: 246,
      peak: -13,
      average: -24.8,
      centroid: 1300,
    },
  ],
  [
    "win",
    {
      when: "A level is cleared.",
      ms: 1934,
      peak: -4,
      average: -20.5,
      centroid: 1330,
    },
  ],
  [
    "star-1",
    {
      when: "The first star.",
      ms: 713,
      peak: -8,
      average: -23.2,
      centroid: 1450,
    },
  ],
  [
    "star-2",
    {
      when: "The second.",
      ms: 712,
      peak: -8,
      average: -23.1,
      centroid: 1710,
    },
  ],
  [
    "star-3",
    {
      when: "The third.",
      ms: 949,
      peak: -7,
      average: -23.5,
      centroid: 2150,
    },
  ],
  [
    "lose",
    {
      when: "The moves run out. A falling third and nothing more.",
      ms: 740,
      peak: -10,
      average: -19.2,
      centroid: 590,
    },
  ],
  [
    "hint",
    {
      when: "A bunch you could make gives a hop.",
      ms: 241,
      peak: -16,
      average: -29.2,
      centroid: 1720,
    },
  ],
  [
    "button",
    {
      when: "A button on a card.",
      ms: 40,
      peak: -18,
      average: -30.1,
      centroid: 880,
    },
  ],
]);
