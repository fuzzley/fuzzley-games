/**
 * Holds the design's sounds as recipes: which voices make each one, and what
 * in the game it is for.
 */

/** @import { Recipe } from "./synth.mjs" */
import { note } from "./synth.mjs";

/**
 * @typedef {object} Sound A sound of the game.
 * @property {string} name
 * @property {string} when What in the game plays it.
 * @property {"all the time" | "often" | "now and then" | "rarely"} often
 * @property {Recipe} recipe
 */

/**
 * The notes a run of wakes climbs, in semitones above the A that is 440
 * hertz: 5 notes to the octave, so any two of them sound well together.
 */
export const LADDER = [3, 5, 7, 10, 12, 15, 17, 19];

/** How long after a wake the next one still climbs the ladder, in seconds. */
export const LADDER_HOLDS = 1.5;

/**
 * Returns the sound of a sleepyhead waking, on a rung of the ladder.
 *
 * @param {number} rung From 0.
 * @returns {Recipe}
 */
function wake(rung) {
  const pitch = note(/** @type {number} */ (LADDER[rung]));
  return {
    tones: [
      {
        at: 0,
        for: 0.09,
        from: pitch * 0.72,
        to: pitch,
        gain: 0.5,
        curve: 1.6,
      },
      { at: 0.06, for: 0.17, from: pitch, gain: 0.42, curve: 2.4 },
      {
        at: 0.06,
        for: 0.12,
        from: pitch * 2,
        wave: "triangle",
        gain: 0.1,
        curve: 3,
      },
    ],
    hiss: [
      {
        at: 0,
        for: 0.05,
        from: 2600,
        to: 3600,
        width: 2,
        gain: 0.16,
        curve: 3,
      },
    ],
    gain: 0.6,
  };
}

/**
 * Returns notes played one after another as tones.
 *
 * @param {number[]} semitones
 * @param {number} every The time from one note to the next.
 * @param {number} each How long a note lasts.
 * @param {Partial<import("./synth.mjs").Tone>} [more]
 * @returns {import("./synth.mjs").Tone[]}
 */
function run(semitones, every, each, more = {}) {
  return semitones.map((semitone, index) => ({
    at: index * every,
    for: each,
    from: note(semitone),
    ...more,
  }));
}

/** @type {readonly Sound[]} */
export const SOUNDS = [
  {
    name: "spark",
    when: "You send up a spark.",
    often: "all the time",
    recipe: {
      tones: [
        { at: 0, for: 0.055, from: 950, to: 1900, gain: 0.5, curve: 2.6 },
      ],
      hiss: [
        { at: 0, for: 0.03, from: 3200, width: 2.5, gain: 0.12, curve: 3 },
      ],
      gain: 0.3,
    },
  },
  ...LADDER.map((_, rung) => ({
    name: `wake-${rung + 1}`,
    when:
      rung === 0
        ? "A sleepyhead wakes."
        : `A sleepyhead wakes within ${LADDER_HOLDS} seconds of the one before, ${rung} up the ladder.`,
    often: /** @type {Sound["often"]} */ (rung < 3 ? "often" : "now and then"),
    recipe: wake(rung),
  })),
  {
    name: "stir",
    when: "A deep sleeper takes its first spark and stirs.",
    often: "often",
    recipe: {
      tones: [
        {
          at: 0,
          for: 0.14,
          from: 415,
          to: 330,
          wave: "triangle",
          gain: 0.5,
          attack: 0.015,
          curve: 1.6,
          wobble: 14,
          wobbleBy: 0.03,
        },
      ],
      soften: 2200,
      gain: 0.6,
    },
  },
  {
    name: "yawn",
    when: "A yawner sends down a yawn.",
    often: "often",
    recipe: {
      tones: [
        {
          at: 0,
          for: 0.46,
          from: 640,
          to: 370,
          gain: 0.5,
          attack: 0.09,
          curve: 1.3,
          wobble: 5,
          wobbleBy: 0.015,
        },
      ],
      hiss: [
        {
          at: 0.02,
          for: 0.4,
          from: 1100,
          to: 600,
          width: 1.4,
          gain: 0.07,
          attack: 0.1,
          curve: 1.2,
        },
      ],
      gain: 0.42,
    },
  },
  {
    name: "pop",
    when: "A spark pops a yawn.",
    often: "now and then",
    recipe: {
      tones: [{ at: 0, for: 0.045, from: 700, to: 1150, gain: 0.4, curve: 2 }],
      hiss: [
        {
          at: 0,
          for: 0.05,
          from: 1800,
          to: 2700,
          width: 3,
          gain: 0.4,
          curve: 2.5,
        },
      ],
      gain: 0.5,
    },
  },
  {
    name: "drowsy",
    when: "A yawn reaches you.",
    often: "now and then",
    recipe: {
      tones: [
        {
          at: 0,
          for: 0.14,
          from: note(7),
          wave: "triangle",
          gain: 0.5,
          attack: 0.01,
          curve: 1.5,
        },
        {
          at: 0.11,
          for: 0.15,
          from: note(3),
          wave: "triangle",
          gain: 0.5,
          attack: 0.01,
          curve: 1.5,
        },
        {
          at: 0.22,
          for: 0.27,
          from: note(0),
          to: note(-1),
          wave: "triangle",
          gain: 0.5,
          attack: 0.01,
          curve: 1.3,
          wobble: 4,
          wobbleBy: 0.02,
        },
      ],
      soften: 2400,
      gain: 0.56,
    },
  },
  {
    name: "wide",
    when: "You wake up again.",
    often: "now and then",
    recipe: {
      tones: run([3, 10], 0.065, 0.1, { gain: 0.5, curve: 2 }),
      gain: 0.5,
    },
  },
  {
    name: "rock",
    when: "A tumbler starts to rock.",
    often: "often",
    recipe: {
      tones: [0, 0.2, 0.4].map((at) => ({
        at,
        for: 0.06,
        from: 520,
        to: 330,
        wave: /** @type {const} */ ("triangle"),
        gain: 0.55,
        curve: 2.5,
      })),
      hiss: [0, 0.2, 0.4].map((at) => ({
        at,
        for: 0.03,
        from: 900,
        width: 2,
        gain: 0.25,
        curve: 3,
      })),
      gain: 0.55,
    },
  },
  {
    name: "roll",
    when: "A tumbler rolls out of the flock.",
    often: "often",
    recipe: {
      tones: [
        {
          at: 0,
          for: 0.36,
          from: 900,
          to: 430,
          wave: "triangle",
          gain: 0.5,
          attack: 0.02,
          curve: 1.2,
          wobble: 9,
          wobbleBy: 0.03,
        },
      ],
      gain: 0.36,
    },
  },
  {
    name: "land",
    when: "A sleepyhead lands on your rug.",
    often: "now and then",
    recipe: {
      tones: [
        { at: 0, for: 0.17, from: 300, to: 170, gain: 0.3, curve: 2 },
        {
          at: 0,
          for: 0.11,
          from: 700,
          to: 400,
          wave: "triangle",
          gain: 0.7,
          curve: 2,
        },
      ],
      hiss: [
        {
          at: 0,
          for: 0.09,
          from: 1100,
          to: 600,
          width: 1.2,
          gain: 0.5,
          curve: 2.5,
        },
      ],
      gain: 0.5,
    },
  },
  {
    name: "push",
    when: "You start to push a sleepyhead on your rug.",
    often: "now and then",
    recipe: {
      hiss: [
        {
          at: 0,
          for: 0.24,
          from: 600,
          to: 1700,
          width: 2.2,
          gain: 0.5,
          attack: 0.12,
          curve: 1.5,
        },
      ],
      tones: [
        {
          at: 0.02,
          for: 0.2,
          from: 300,
          to: 420,
          wave: "triangle",
          gain: 0.2,
          attack: 0.1,
          curve: 1.5,
        },
      ],
      gain: 0.5,
    },
  },
  {
    name: "ready",
    when: "Your static is full.",
    often: "now and then",
    recipe: {
      tones: [
        { at: 0, for: 0.13, from: note(19), gain: 0.45, curve: 2 },
        {
          at: 0.09,
          for: 0.3,
          from: note(26),
          gain: 0.45,
          curve: 2,
          flutter: 28,
        },
      ],
      hiss: [
        {
          at: 0.09,
          for: 0.22,
          from: 3600,
          width: 3,
          gain: 0.07,
          curve: 2,
          flutter: 28,
        },
      ],
      gain: 0.55,
    },
  },
  {
    name: "jolt",
    when: "You press Jolt with static full.",
    often: "rarely",
    recipe: {
      tones: [
        {
          at: 0,
          for: 0.3,
          from: 330,
          to: 1500,
          wave: "saw",
          gain: 0.5,
          curve: 0.7,
        },
        {
          at: 0,
          for: 0.12,
          from: 440,
          to: 330,
          wave: "square",
          gain: 0.3,
          curve: 2,
        },
      ],
      hiss: [
        {
          at: 0,
          for: 0.34,
          from: 1300,
          to: 3400,
          width: 1.4,
          gain: 0.5,
          curve: 0.9,
          flutter: 52,
        },
      ],
      gain: 0.95,
    },
  },
  {
    name: "wave",
    when: "A new flock comes in.",
    often: "now and then",
    recipe: {
      tones: run([10, 7], 0.2, 0.28, {
        gain: 0.5,
        attack: 0.03,
        curve: 1.6,
        wobble: 4,
        wobbleBy: 0.008,
      }),
      soften: 3000,
      gain: 0.5,
    },
  },
  {
    name: "cleared",
    when: "The whole flock is awake.",
    often: "now and then",
    recipe: {
      tones: [
        ...run([3, 7, 10], 0.085, 0.14, {
          wave: "triangle",
          gain: 0.5,
          curve: 2,
        }),
        {
          at: 0.255,
          for: 0.23,
          from: note(15),
          wave: "triangle",
          gain: 0.5,
          curve: 2,
        },
        { at: 0.255, for: 0.23, from: note(3), gain: 0.2, curve: 2 },
      ],
      gain: 0.62,
    },
  },
  {
    name: "low",
    when: "The flock comes within 2 widths of your rug, once a wave.",
    often: "rarely",
    recipe: {
      tones: [0, 0.2].flatMap((at) => [
        { at, for: 0.15, from: note(0), gain: 0.5, attack: 0.02, curve: 1.4 },
        {
          at,
          for: 0.15,
          from: note(12),
          wave: /** @type {const} */ ("triangle"),
          gain: 0.18,
          attack: 0.02,
          curve: 1.6,
        },
      ]),
      gain: 0.5,
    },
  },
  {
    name: "over",
    when: "A sleepyhead in the flock reaches your rug, and you nod off.",
    often: "rarely",
    recipe: {
      tones: [
        ...run([10, 7, 5], 0.3, 0.36, { gain: 0.5, attack: 0.03, curve: 1.5 }),
        {
          at: 0.9,
          for: 0.8,
          from: note(3),
          gain: 0.5,
          attack: 0.03,
          curve: 1.4,
          wobble: 3.5,
          wobbleBy: 0.012,
        },
        {
          at: 0.9,
          for: 0.8,
          from: note(-9),
          gain: 0.22,
          attack: 0.03,
          curve: 1.4,
        },
      ],
      soften: 2600,
      gain: 0.5,
    },
  },
  {
    name: "best",
    when: "A game ends with a new best.",
    often: "rarely",
    recipe: {
      tones: [
        ...run([3, 7, 10, 15], 0.08, 0.13, {
          wave: "triangle",
          gain: 0.5,
          curve: 2,
        }),
        {
          at: 0.32,
          for: 0.5,
          from: note(19),
          wave: "triangle",
          gain: 0.5,
          curve: 1.8,
          flutter: 14,
        },
        { at: 0.32, for: 0.5, from: note(7), gain: 0.2, curve: 1.8 },
      ],
      hiss: [
        {
          at: 0.32,
          for: 0.3,
          from: 3400,
          width: 3,
          gain: 0.06,
          curve: 2,
          flutter: 14,
        },
      ],
      gain: 0.66,
    },
  },
  {
    name: "start",
    when: "A game starts.",
    often: "rarely",
    recipe: {
      tones: run([10, 15], 0.07, 0.12, { gain: 0.5, curve: 2 }),
      gain: 0.42,
    },
  },
  {
    name: "pause",
    when: "The game pauses.",
    often: "rarely",
    recipe: {
      tones: run([7, 3], 0.06, 0.08, { wave: "triangle", gain: 0.5, curve: 2 }),
      gain: 0.34,
    },
  },
  {
    name: "resume",
    when: "The game resumes.",
    often: "rarely",
    recipe: {
      tones: run([3, 7], 0.06, 0.08, { wave: "triangle", gain: 0.5, curve: 2 }),
      gain: 0.34,
    },
  },
  {
    name: "button",
    when: "You press a button on a card or in the settings.",
    often: "now and then",
    recipe: {
      tones: [
        {
          at: 0,
          for: 0.035,
          from: 1050,
          to: 900,
          wave: "triangle",
          gain: 0.5,
          curve: 2.5,
        },
      ],
      gain: 0.3,
    },
  },
];
