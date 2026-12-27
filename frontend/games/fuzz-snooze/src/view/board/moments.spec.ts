// The moments a player learns the game by, each drawn as it looks then: the
// field built by hand as its steps have left it, and what happened before
// heard when it was. A case that names a time holds what plays out by it;
// the rest goes by the field's own steps.

import { itemAt } from "@fz/core/records";
import { viewport } from "@fz/phaser/testing/pure";
import type { FieldEventLog } from "../../rules/field/events";
import {
  type FieldParts,
  allOf,
  builtField,
  eventOf,
  placeOf,
} from "../../testing/built_field";
import { type Feel, PINNED_FEEL } from "../feel";
import { FieldDrawing } from "./field_drawing";
import type { Frame, FuzzballDraw } from "./frame";
import { layoutOf } from "./layout";

/** A sky of 20 device pixels a width. */
const LAYOUT = layoutOf(viewport(440, 284, 1));

/** A feel in which no one breathes, so a pose is told by what happens alone. */
const BREATHLESS: Feel = { ...PINNED_FEEL, breath: 0 };

/** What happened, and when, in milliseconds from the first moment. */
type Happening = readonly [atMs: number, add: (events: FieldEventLog) => void];

/** Describes a fuzzball as it is seen. */
interface Seen {
  /** Its body and its fur, such as `light-rest`. */
  readonly body: string;
  readonly eyes: string;
  /** Where it is, in widths. */
  readonly x: number;
  readonly y: number;
  /** Its size across and up and down, as shares of its own, to a hundredth. */
  readonly size: readonly [number, number];
  /** How far it is turned, in whole degrees clockwise. */
  readonly turn: number;
}

/** Returns a frame of a field a time from the first moment, all that happened by then played out. */
function frameAt(
  atMs: number,
  parts: FieldParts,
  happened: readonly Happening[] = [],
): Readonly<Frame> {
  const drawing = new FieldDrawing();
  happened.forEach(([heardMs, add], serial) => {
    drawing.hear({ ...eventOf(add), serial }, heardMs);
  });
  const field = builtField(parts);
  return drawing.draw({ field, alpha: 1, playMs: atMs }, LAYOUT, BREATHLESS);
}

/** Returns the fuzzballs of a frame as they are seen, the undermost first. */
function seenIn({ fuzzballs }: Readonly<Frame>): readonly Seen[] {
  return allOf(fuzzballs).map(seen);
}

/** Returns a fuzzball as it is seen. */
function seen(drawn: Readonly<FuzzballDraw>): Seen {
  return {
    body: drawn.body,
    eyes: drawn.eyes,
    ...placeOf(LAYOUT, drawn),
    size: [rounded(drawn.scaleX), rounded(drawn.scaleY)],
    // Added to 0, a turn that rounds to -0 is 0, which a matcher tells apart.
    turn: Math.round((drawn.turn * 180) / Math.PI) + 0,
  };
}

/** Returns a share to a hundredth. */
function rounded(share: number): number {
  return Math.round(share * 100) / 100;
}

/** How a sleeper of the flock looks asleep. */
const ASLEEP = { eyes: "eyes-blink", size: [1.04, 0.93], turn: 0 } as const;

/** How you look awake and standing still. */
const AWAKE = { eyes: "eyes-rest", size: [1, 1], turn: 0 } as const;

describe("a spark wakes a sleepyhead", () => {
  const under = { you: { x: 4 } };
  const woke: Happening = [
    550,
    (events) => {
      events.addWake({ x: 4, y: 7 }, "light", 40, "spark");
    },
  ];

  it("lies asleep over you at first", () => {
    const parts = { ...under, sleepers: [{ x: 4, y: 7 }] };

    expect(seenIn(frameAt(0, parts))).toMatchObject([
      { body: "you-0", ...AWAKE },
      { body: "light-rest", ...ASLEEP },
    ]);
  });

  it("has a spark on its way up to it", () => {
    const { sparks } = frameAt(0, {
      ...under,
      sleepers: [{ x: 4, y: 7 }],
      sparks: [{ x: 4, y: 4, lastY: 3.83 }],
    });

    expect(allOf(sparks).map((spark) => placeOf(LAYOUT, spark))).toEqual([
      { x: 4, y: 4 },
    ]);
  });

  it("is startled at 650 ms, its fur on end and its eyes wide, as fluff and a ring fly off it", () => {
    const frame = frameAt(650, under, [woke]);

    const [, woken] = seenIn(frame);
    expect(woken).toMatchObject({
      body: "light-woken",
      eyes: "eyes-eep",
      x: 4,
      y: 7,
      size: [1.12, 1.12],
    });
    expect([frame.tufts.count, frame.rings.count]).toEqual([4, 1]);
  });

  it("floats off with a smile at 1100 ms, a width and more up", () => {
    const frame = frameAt(1100, under, [woke]);

    const [, floating] = seenIn(frame);
    expect(floating).toMatchObject({ body: "light-rest", eyes: "eyes-happy" });
    expect(floating?.y).toBeCloseTo(8.06, 1);
    expect(frame.rings.count).toBe(0);
  });
});

describe("static builds, and a jolt spends it", () => {
  /** The 7 a jolt runs through, two at a time after the first, the one it strikes first straight over you. */
  const CHAIN = [
    { x: 2, y: 6 },
    { x: 1, y: 6 },
    { x: 3, y: 6 },
    { x: 1, y: 7 },
    { x: 3, y: 7 },
    { x: 1, y: 8 },
    { x: 3, y: 8 },
  ];

  /** The steps after the jolt each of them wakes on, in jolt steps of 70 ms. */
  const STEPS = [0, 1, 1, 2, 2, 3, 3];

  /** Another sleeper of the same kind, too far for static. */
  const APART = { x: 6, y: 6 };

  /** Everything that happens as you fire a jolt under them: static leaps from you to the first, and from each to the next. */
  const JOLT: readonly Happening[] = [
    [
      0,
      (events) => {
        events.addJolt({ x: 2, y: 1 }, CHAIN.length);
      },
    ],
    ...CHAIN.flatMap(({ x, y }, i): readonly Happening[] => {
      const step = STEPS[i] ?? 0;
      const from = i === 0 ? { x: 2, y: 1 } : itemAt(CHAIN, Math.max(0, i - 2));
      return [
        [
          Math.max(0, step - 1) * 70,
          (events) => {
            events.addArc({ x, y }, "light", from);
          },
        ],
        [
          step * 70,
          (events) => {
            events.addWake({ x, y }, "light", 80, "static");
          },
        ],
      ];
    }),
  ];

  /** Returns what has happened a time after the jolt. */
  function by(ms: number): readonly Happening[] {
    return JOLT.filter(([atMs]) => atMs <= ms);
  }

  it.each([
    { after: "5 s", steps: 300, body: "you-3" },
    { after: "12 s", steps: 720, body: "you-7" },
  ])(
    "stands your fur up as you lean into the slide, $after in",
    ({ steps, body }) => {
      const you = { x: 2.1, lastX: 2, static: steps };

      expect(seenIn(frameAt(0, { you }))).toMatchObject([
        { body, eyes: "eyes-rest", turn: 8 },
      ]);
    },
  );

  it("has woken the first over you and those beside it by 70 ms, your fur flat and the sky shaken", () => {
    const frame = frameAt(
      70,
      {
        you: { x: 2 },
        sleepers: [
          ...CHAIN.slice(3).map((place) => ({ ...place, staticIn: 4 })),
          APART,
        ],
      },
      by(70),
    );

    const [you, ...flock] = seenIn(frame);
    expect(you).toMatchObject({ body: "you-0", ...AWAKE });
    expect(flock.map(({ body }) => body)).toEqual([
      "light-raised",
      "light-raised",
      "light-raised",
      "light-raised",
      "light-rest",
      "light-woken",
      "light-woken",
      "light-woken",
    ]);
    // Two along the rug, and an arc each to the first and the four after it.
    expect(frame.bolts.count).toBe(7);
    expect(Math.hypot(frame.shift.x, frame.shift.y)).toBeGreaterThan(0);
  });

  it("has run on through all 7 by 290 ms, 70 ms a step", () => {
    const frame = frameAt(290, { you: { x: 2 }, sleepers: [APART] }, by(290));

    const [, apart, ...woken] = seenIn(frame);
    expect(apart).toMatchObject({ ...APART, ...ASLEEP });
    expect(woken.map(({ eyes }) => eyes)).toEqual([
      "eyes-happy",
      "eyes-eep",
      "eyes-eep",
      "eyes-eep",
      "eyes-eep",
      "eyes-eep",
      "eyes-eep",
    ]);
    // Of the static, only the last two arcs still show.
    expect(frame.bolts.count).toBe(2);
  });

  it("floats all 7 off with a smile by 890 ms, the static gone and the sky still", () => {
    const frame = frameAt(890, { you: { x: 2 }, sleepers: [APART] }, by(890));

    const [, , ...woken] = seenIn(frame);
    expect(woken).toHaveLength(7);
    expect(new Set(woken.map(({ eyes }) => eyes))).toEqual(
      new Set(["eyes-happy"]),
    );
    expect(woken.every(({ y }, i) => y > (CHAIN[i]?.y ?? 0) + 1.5)).toBe(true);
    expect([frame.bolts.count, frame.tufts.count]).toEqual([0, 0]);
    expect(frame.shift).toEqual({ x: 0, y: 0 });
  });
});

describe("a yawn makes you drowsy", () => {
  const drowsy: Happening = [
    3450,
    (events) => {
      events.addDrowsy({ x: 4, y: 0.5 }, "yawn");
    },
  ];

  it("squeezes a yawner's eyes shut and swells it as it stretches", () => {
    const sleepers = [
      { x: 4, y: 6.5, kind: "yawner", stretching: true, yawnIn: 12 },
    ] as const;

    const [, yawner] = seenIn(frameAt(0, { sleepers }));

    expect(yawner).toMatchObject({
      body: "yawner-rest",
      eyes: "eyes-squeeze",
      size: [0.96, 1.09],
    });
  });

  it("drifts down, wobbling", () => {
    const { yawns } = frameAt(0, {
      yawns: [{ x: 4.3, y: 4.1, fromX: 4, steps: 60 }],
    });

    const [yawn] = allOf(yawns);
    expect(yawn && placeOf(LAYOUT, yawn)).toEqual({ x: 4.3, y: 4.1 });
    expect(yawn?.scaleX).not.toBeCloseTo(yawn?.scaleY ?? 0, 1);
  });

  it("shuts one of your eyes and has you sag at 3.6 s, a puff over you", () => {
    const frame = frameAt(3600, { you: { x: 4, drowsy: 63 } }, [drowsy]);

    expect(seenIn(frame)).toMatchObject([
      { body: "you-0", eyes: "eyes-peek", size: [1.06, 0.9] },
    ]);
    const [puff] = allOf(frame.yawns);
    expect(puff && placeOf(LAYOUT, puff).y).toBeGreaterThan(1);
  });

  it("opens your eyes wide at 4.8 s", () => {
    const frame = frameAt(4800, { you: { x: 4, wide: 81 } }, [drowsy]);

    expect(seenIn(frame)).toMatchObject([
      { body: "you-0", eyes: "eyes-eep", size: [1, 1] },
    ]);
    expect(frame.yawns.count).toBe(0);
  });
});

describe("a tumbler rolls out, and lands in your way", () => {
  /** A quarter of the way through a sway of its rock, where it is furthest over. */
  const FURTHEST = 5;

  it("rocks before it rolls out", () => {
    const sleepers = [
      { x: 4, y: 6, kind: "tumbler", rocking: FURTHEST },
    ] as const;

    const [, tumbler] = seenIn(frameAt(0, { sleepers }));

    expect(tumbler).toMatchObject({
      body: "tumbler-rest",
      eyes: "eyes-blink",
      turn: 16,
    });
  });

  it("turns as it falls", () => {
    const tumblers = [{ x: 4.6, y: 3, fallSteps: 108, steps: 63 }];

    const [, falling] = seenIn(frameAt(0, { tumblers }));

    expect(falling).toMatchObject({ x: 4.6, y: 3, turn: 420 });
  });

  it("sleeps on your rug 300 ms after it lands, sagging, its ring gone", () => {
    const frame = frameAt(
      3200,
      { you: { x: 4 }, rug: [{ x: 5.6, kind: "tumbler" }] },
      [
        [
          2900,
          (events) => {
            events.addSleeper("land", { x: 5.6, y: 0.5 }, "tumbler");
          },
        ],
      ],
    );

    expect(seenIn(frame)[0]).toMatchObject({
      body: "tumbler-rest",
      eyes: "eyes-blink",
      size: [1.06, 0.9],
      turn: 0,
    });
    expect(frame.rings.count).toBe(0);
  });

  it("leans away from you, its fur rising, as you lean into it", () => {
    const parts: FieldParts = {
      you: { x: 4.6, pushing: 1 },
      rug: [{ x: 5.6, kind: "tumbler", pushed: 30 }],
    };

    expect(seenIn(frameAt(0, parts))).toMatchObject([
      { body: "tumbler-raised", turn: 5 },
      { body: "you-0", turn: 8 },
    ]);
  });

  it("has floated off with a smile 300 ms after your push wakes it", () => {
    const woken = seenIn(
      frameAt(4800, { you: { x: 4.6 } }, [
        [
          4500,
          (events) => {
            events.addWake({ x: 5.6, y: 0.5 }, "tumbler", 10, "push");
          },
        ],
      ]),
    )[1];

    expect(woken).toMatchObject({ body: "tumbler-rest", eyes: "eyes-happy" });
    expect(woken?.y).toBeGreaterThan(0.7);
  });
});

describe("a deep sleeper takes 2 sparks", () => {
  it("opens one eye and lifts its fur 120 ms after the first, at 667 ms, a ring about it", () => {
    const sleepers = [
      { x: 2, y: 7, kind: "deep", stirring: true, sparks: 1 },
    ] as const;
    const frame = frameAt(667, { sleepers }, [
      [
        547,
        (events) => {
          events.addSleeper("stir", { x: 2, y: 7 }, "deep");
        },
      ],
    ]);

    expect(seenIn(frame)[1]).toMatchObject({
      body: "deep-raised",
      eyes: "eyes-peek",
      size: [1.04, 0.93],
    });
    expect(frame.rings.count).toBe(1);
  });

  it("wakes at the second, its own tufts about it at 1333 ms", () => {
    const frame = frameAt(1333, {}, [
      [
        1213,
        (events) => {
          events.addWake({ x: 2, y: 7 }, "deep", 80, "spark");
        },
      ],
    ]);

    expect(seenIn(frame)[1]).toMatchObject({
      body: "deep-woken",
      eyes: "eyes-eep",
    });
    expect(allOf(frame.tufts).map((tuft) => tuft.frame)).toEqual(
      Array.from({ length: 4 }, () => "tuft-deep"),
    );
  });
});

describe("the last 3 roll out", () => {
  it("rocks one, whatever its kind, while the others sleep on", () => {
    const sleepers = [
      { x: 2, y: 7, kind: "light", rocking: 5 },
      { x: 5, y: 8, kind: "deep" },
      { x: 6, y: 6, kind: "yawner" },
    ] as const;

    const [, ...flock] = seenIn(frameAt(0, { sleepers }));

    expect(flock).toMatchObject([
      { body: "light-rest", turn: 16 },
      { body: "deep-rest", turn: 0 },
      { body: "yawner-rest", turn: 0 },
    ]);
  });

  it("has them come down, each turning to its own side", () => {
    const tumblers = [
      { x: 3, y: 4, kind: "light", side: -1, fallSteps: 108, steps: 27 },
      { x: 5, y: 7, kind: "deep", side: 1, fallSteps: 108, steps: 9 },
    ] as const;

    const [, ...falling] = seenIn(frameAt(0, { tumblers }));

    expect(falling).toMatchObject([
      { body: "light-rest", turn: -180 },
      { body: "deep-rest", turn: 60 },
    ]);
  });

  it("startles one woken in the air, upright, at 2.4 s", () => {
    const [, woken] = seenIn(
      frameAt(2400, {}, [
        [
          2250,
          (events) => {
            events.addWake({ x: 4, y: 3 }, "light", 100, "spark");
          },
        ],
      ]),
    );

    expect(woken).toMatchObject({ body: "light-woken", turn: 0 });
  });

  it("floats off one left on the rug too as the flock is done, at 3.8 s", () => {
    const [, woken] = seenIn(
      frameAt(3800, {}, [
        [
          3550,
          (events) => {
            events.addWake({ x: 2, y: 0.5 }, "deep", 0, null);
          },
        ],
      ]),
    );

    expect(woken).toMatchObject({ body: "deep-woken" });
    expect(woken?.y).toBeGreaterThan(0.5);
  });
});

describe("the flock lands", () => {
  const LANDED = [
    { x: 3, y: 1.45 },
    { x: 4, y: 1.45, stirring: true },
    { x: 3, y: 2.45, kind: "sinker" },
  ] as const;

  it("looks no other as it nears, with no alarm", () => {
    const near = LANDED.map((sleeper) => ({ ...sleeper, y: sleeper.y + 0.75 }));

    const frame = frameAt(5000, { sleepers: near }, [
      [
        5000,
        (events) => {
          events.add("low", 0);
        },
      ],
    ]);

    expect(seenIn(frame)[1]).toMatchObject(ASLEEP);
    expect(frame.shift).toEqual({ x: 0, y: 0 });
    expect(frame.rings.count + frame.tufts.count + frame.bolts.count).toBe(0);
  });

  it("settles on the rug, everyone asleep, and you nod off too", () => {
    const parts = { you: { x: 6 }, sleepers: LANDED, over: true };

    const settled = seenIn(
      frameAt(8800, parts, [
        [
          8000,
          (events) => {
            events.add("over", 1200);
          },
        ],
      ]),
    );

    const lying = { eyes: "eyes-blink", size: [1.06, 0.9], turn: 0 };
    expect(settled).toMatchObject([
      { body: "you-0", ...lying },
      { body: "light-rest", y: 1.33, ...lying },
      { body: "light-rest", y: 1.33, ...lying },
      { body: "sinker-rest", y: 2.26, ...lying },
    ]);
  });
});

it("draws rows that sway past each other each where its own step has it", () => {
  const field = builtField({
    sleepers: [
      { x: 4.4, y: 7, lastX: 4.2 },
      { x: 3.6, y: 8, lastX: 3.8 },
    ],
  });

  const { fuzzballs } = new FieldDrawing().draw(
    { field, alpha: 0.5, playMs: 0 },
    LAYOUT,
    BREATHLESS,
  );

  expect(
    allOf(fuzzballs)
      .slice(1)
      .map((drawn) => placeOf(LAYOUT, drawn).x),
  ).toEqual([4.3, 3.7]);
});
