import {
  type DrawCommand,
  type PaintCommand,
  type PathCommand,
  circle,
  group,
  line,
  path,
  polygon,
  polyline,
  rect,
  ring,
  roundRect,
  wash,
} from "../shapes";
import { atlasFrameOf } from "../scene";
import { runBareScene } from "../testing";
import { paintCommands, paintedCanvas } from "./paint_commands";

afterEach(() => {
  vi.restoreAllMocks();
});

/** A call a context was given, by its method's name, or a property set on it, by its name and "=". */
type Call = readonly [string, ...unknown[]];

/** A 2D context that keeps what it is asked, in turn, and draws nothing. */
interface Recording {
  readonly context: CanvasRenderingContext2D;
  readonly calls: Call[];
}

/** How a recording context records a style set to the gradient it made. */
const GRADIENT = "the gradient";

/** What a recording context's `getTransform()` hands back, as its transform. */
const TRANSFORM = "the context's transform";

/** The size of a recording context's canvas, in pixels. */
const CANVAS_SIZE = { width: 64, height: 48 } as const;

/**
 * Returns a context that records each call and each property set in turn,
 * a gradient it makes recording its stops among them and a style set to it
 * as {@link GRADIENT}, and draws nothing; it starts at whole alpha, as a
 * canvas's context does, on a canvas of {@link CANVAS_SIZE}, and hands back
 * {@link TRANSFORM} as its transform.
 */
function recordingContext(): Recording {
  const calls: Call[] = [];
  const state: Record<PropertyKey, unknown> = {
    globalAlpha: 1,
    canvas: CANVAS_SIZE,
  };
  const gradient = {
    addColorStop: (...args: unknown[]) => {
      calls.push(["addColorStop", ...args]);
    },
  };
  const context = new Proxy(state, {
    get: (target, key) =>
      key in target
        ? target[key]
        : (...args: unknown[]) => {
            calls.push([String(key), ...args]);
            return key === "getTransform" ? TRANSFORM : gradient;
          },
    set: (target, key, value) => {
      calls.push([`${String(key)}=`, value === gradient ? GRADIENT : value]);
      target[key] = value;
      return true;
    },
  });
  // A stand-in for the browser's context, which the code under test only calls into.
  return { context: context as unknown as CanvasRenderingContext2D, calls };
}

/** Returns what a context is asked to paint a shape as `atlasFrameOf()` has a `Graphics` draw it on a canvas. */
async function graphicsCalls(command: DrawCommand): Promise<Call[]> {
  const run = await runBareScene();
  const graphics = run.scene.make.graphics({}, false);
  // A Graphics opens its buffer with its default styles, which paint nothing.
  graphics.commandBuffer.length = 0;
  atlasFrameOf({
    name: "shape",
    width: 10,
    height: 10,
    commands: [command],
  }).draw(graphics);
  const { context, calls } = recordingContext();
  const canvas = document.createElement("canvas");
  Object.defineProperty(canvas, "getContext", { value: () => context });
  graphics.generateTexture(canvas, 10, 10);
  run.destroy();
  // Phaser's renderer sets the context up and begins a fresh path before it
  // plays the shape, and restores the context after.
  const begun = calls.findIndex(([name]) => name === "beginPath");
  return calls.slice(begun + 1, -1);
}

/** Returns what a context is asked to paint commands. */
function paintedCalls(commands: readonly PaintCommand[]): Call[] {
  const { context, calls } = recordingContext();
  paintCommands(context, commands);
  return calls;
}

/**
 * Has each canvas the page makes from now on hand back a recording
 * context, and returns what each is asked, in the order they were made.
 */
function recordCanvases(): Call[][] {
  const made: Call[][] = [];
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => {
    const { context, calls } = recordingContext();
    made.push(calls);
    return context;
  });
  return made;
}

/** Returns calls with each canvas among their arguments written as its size, so they read as data. */
function sized(calls: readonly Call[]): Call[] {
  return calls.map(([name, ...args]) => [
    name,
    ...args.map((arg) =>
      arg instanceof HTMLCanvasElement
        ? `a canvas of ${String(arg.width)} × ${String(arg.height)}`
        : arg,
    ),
  ]);
}

/** The points of a polyline and a polygon. */
const POINTS = [
  { x: 1, y: 7 },
  { x: 4, y: 2 },
  { x: 9, y: 6 },
] as const;

/** A shape of each kind. */
const SHAPES: readonly [string, DrawCommand][] = [
  [
    "a rectangle",
    rect({ x: 1, y: 2, width: 3, height: 4 }, { color: 0x112233 }),
  ],
  [
    "a rounded rectangle",
    roundRect({ x: 1, y: 2, width: 9, height: 7 }, 3, { color: 0x112233 }),
  ],
  ["a circle", circle({ x: 5, y: 6 }, 3, { color: 0x112233 })],
  ["a ring", ring({ x: 5, y: 6 }, 3, { color: 0x112233, width: 2 })],
  [
    "a line",
    line({ x: 1, y: 2 }, { x: 7, y: 9 }, { color: 0x112233, width: 2 }),
  ],
  ["a polyline", polyline(POINTS, { color: 0x112233, width: 2 })],
  ["a polygon", polygon(POINTS, { color: 0x112233 })],
];

/** A wash about a middle, turned a little, fading from a color to nothing. */
const WASH = wash(
  { x: 20, y: 10, radiusX: 16, radiusY: 8, turn: 0.5 },
  {
    stops: [
      { at: 0, color: 0x336699, alpha: 0.75 },
      { at: 1, color: 0x336699, alpha: 0 },
    ],
    alpha: 0.4,
  },
);

describe("paintCommands", () => {
  it.each(SHAPES)(
    "paints %s as atlasFrameOf() has a Graphics draw one on a canvas",
    async (_name, command) => {
      const expected = await graphicsCalls(command);

      const calls = paintedCalls([command]);

      expect(calls).toEqual(expected);
    },
  );

  it.each(SHAPES)(
    "paints %s at its alpha as atlasFrameOf() has a Graphics draw one",
    async (_name, command) => {
      const faded = { ...command, alpha: 1 / 3 };
      const expected = await graphicsCalls(faded);

      const calls = paintedCalls([faded]);

      expect(calls).toEqual(expected);
    },
  );

  it("paints a wash as a circle stretched to its radii and turned about its middle, filled with a radial gradient of its stops, at its alpha", () => {
    const calls = paintedCalls([WASH]);

    expect(calls).toEqual([
      ["save"],
      ["translate", 20, 10],
      ["rotate", 0.5],
      ["scale", 16, 8],
      ["createRadialGradient", 0, 0, 0, 0, 0, 1],
      ["addColorStop", 0, "rgba(51,102,153,0.75)"],
      ["addColorStop", 1, "rgba(51,102,153,0)"],
      ["fillStyle=", GRADIENT],
      ["globalAlpha=", 0.4],
      ["beginPath"],
      ["arc", 0, 0, 1, 0, 2 * Math.PI, false],
      ["fill"],
      ["restore"],
    ]);
  });

  it("paints a wash at its alpha under the context's own", () => {
    const { context, calls } = recordingContext();
    context.globalAlpha = 0.5;

    paintCommands(context, [WASH]);

    expect(calls).toContainEqual(["globalAlpha=", 0.2]);
  });

  it("paints a wash with no alpha at the context's own", () => {
    const { alpha: _, ...whole } = WASH;
    const { context, calls } = recordingContext();
    context.globalAlpha = 0.5;

    paintCommands(context, [whole]);

    expect(calls).toContainEqual(["globalAlpha=", 0.5]);
  });

  it.each([
    ["no width", { ...WASH, radiusX: 0 }],
    ["no height", { ...WASH, radiusY: 0 }],
  ])("paints nothing of a wash of %s", (_name, flat) => {
    expect(paintedCalls([flat])).toEqual([]);
  });

  it("paints each command in turn, over those before it", () => {
    const square = rect({ x: 0, y: 0, width: 4, height: 4 }, { color: 1 });
    const dot = circle({ x: 2, y: 2 }, 1, { color: 2 });
    const apart = [square, WASH, dot].flatMap((command) =>
      paintedCalls([command]),
    );

    const calls = paintedCalls([square, WASH, dot]);

    expect(calls).toEqual(apart);
  });

  it("paints a path filled through a Path2D of its d, by its rule", () => {
    const d = "M0 0 H9 V9 Z M2 2 H6 V6 Z";

    const calls = paintedCalls([
      path(d, { fill: { color: 0x112233, rule: "evenodd" } }),
    ]);

    expect(calls).toEqual([
      ["save"],
      ["fillStyle=", "rgba(17,34,51,1)"],
      ["fill", new Path2D(d), "evenodd"],
      ["restore"],
    ]);
  });

  it("fills a path by the non-zero rule where it is given none", () => {
    const calls = paintedCalls([path("M0 0 H9 V9 Z", { fill: { color: 1 } })]);

    expect(calls).toContainEqual([
      "fill",
      new Path2D("M0 0 H9 V9 Z"),
      "nonzero",
    ]);
  });

  it("strokes a path round at its ends and its corners, dashed by its dash, leaving the context's line as it was", () => {
    const d = "M-98,-74 A98,16 0 0 0 98,-74";

    const calls = paintedCalls([
      path(d, { stroke: { color: 0xb79a78, width: 2.2, dash: [5, 6] } }),
    ]);

    expect(calls).toEqual([
      ["save"],
      ["strokeStyle=", "rgba(183,154,120,1)"],
      ["lineWidth=", 2.2],
      ["lineCap=", "round"],
      ["lineJoin=", "round"],
      ["setLineDash", [5, 6]],
      ["stroke", new Path2D(d)],
      ["restore"],
    ]);
  });

  it("strokes a path with no dash solid", () => {
    const calls = paintedCalls([
      path("M0 0 L9 9", { stroke: { color: 1, width: 2 } }),
    ]);

    expect(calls.map(([name]) => name)).not.toContain("setLineDash");
  });

  it("paints a path filled and stroked, its stroke over its fill, each at its alpha", () => {
    const d = "M0 0 L9 9 L0 9 Z";

    const calls = paintedCalls([
      path(d, {
        fill: { color: 0x112233 },
        stroke: { color: 0x445566, width: 4 },
        alpha: 0.5,
      }),
    ]);

    expect(
      calls.filter(([name]) => /Style=|^fill$|^stroke$/.test(name)),
    ).toEqual([
      ["fillStyle=", "rgba(17,34,51,0.5)"],
      ["fill", new Path2D(d), "nonzero"],
      ["strokeStyle=", "rgba(68,85,102,0.5)"],
      ["stroke", new Path2D(d)],
    ]);
  });

  it("paints nothing of a path neither filled nor stroked", () => {
    const calls = paintedCalls([path("M0 0 L9 9", {})]);

    expect(calls).toEqual([["save"], ["restore"]]);
  });

  it.each([
    ["no width", 0],
    ["a width below nothing", -2],
    ["a width that is no number", NaN],
  ])(
    "strokes nothing of a path made by hand with a stroke of %s, as svgOf() writes none",
    (_name, width) => {
      const byHand: PathCommand = {
        kind: "path",
        d: "M0 0 L9 9",
        fill: { color: 0x112233 },
        stroke: { color: 0x445566, width },
      };

      const calls = paintedCalls([byHand]);

      expect(calls).toEqual([
        ["save"],
        ["fillStyle=", "rgba(17,34,51,1)"],
        ["fill", new Path2D("M0 0 L9 9"), "nonzero"],
        ["restore"],
      ]);
    },
  );

  it("paints a group's commands on the context, moved by its transform and inside its clip, then sets the context back", () => {
    const dot = circle({ x: 2, y: 3 }, 1, { color: 0x112233 });
    const clip = { d: "M0 0 H9 V9 Z M2 2 H6 V6 Z", rule: "evenodd" } as const;

    const calls = paintedCalls([
      group([dot], { transform: "translate(4 5) scale(2)", clip }),
    ]);

    expect(calls).toEqual([
      ["save"],
      ["transform", 2, 0, 0, 2, 4, 5],
      ["clip", new Path2D(clip.d), "evenodd"],
      ...paintedCalls([dot]),
      ["restore"],
    ]);
  });

  it("clips a group by the non-zero rule where its clip gives none, and not at all where it has none", () => {
    const clipped = paintedCalls([group([], { clip: { d: "M0 0 H9 V9 Z" } })]);
    const whole = paintedCalls([group([], {})]);

    expect({ clipped, whole }).toEqual({
      clipped: [
        ["save"],
        ["transform", 1, 0, 0, 1, 0, 0],
        ["clip", new Path2D("M0 0 H9 V9 Z"), "nonzero"],
        ["restore"],
      ],
      whole: [["save"], ["transform", 1, 0, 0, 1, 0, 0], ["restore"]],
    });
  });

  it("paints a group at part alpha on a canvas apart, the context's size, cleared and where the context stands, and lays that down at its alpha", () => {
    const dot = circle({ x: 2, y: 3 }, 1, { color: 0x112233 });
    const canvases = recordCanvases();
    const { context, calls } = recordingContext();

    paintCommands(context, [
      group([dot], { transform: "translate(4 5)", alpha: 0.5 }),
    ]);

    expect({ context: sized(calls), apart: canvases }).toEqual({
      context: [
        ["getTransform"],
        ["save"],
        ["setTransform", 1, 0, 0, 1, 0, 0],
        ["globalAlpha=", 0.5],
        ["drawImage", "a canvas of 64 × 48", 0, 0],
        ["restore"],
      ],
      apart: [
        [
          ["save"],
          ["clearRect", 0, 0, 64, 48],
          ["setTransform", TRANSFORM],
          ["transform", 1, 0, 0, 1, 4, 5],
          ...paintedCalls([dot]),
          ["restore"],
        ],
      ],
    });
  });

  it("paints groups at part alpha side by side on the one canvas apart, cleared for each and set back after", () => {
    const dot = circle({ x: 2, y: 3 }, 1, { color: 0x112233 });
    const square = rect({ x: 1, y: 1, width: 4, height: 4 }, { color: 1 });
    const canvases = recordCanvases();

    paintedCalls([
      group([dot], { alpha: 0.5 }),
      group([square], { clip: { d: "M0 0 H9 V9 Z" }, alpha: 0.25 }),
    ]);

    expect(canvases).toEqual([
      [
        ["save"],
        ["clearRect", 0, 0, 64, 48],
        ["setTransform", TRANSFORM],
        ["transform", 1, 0, 0, 1, 0, 0],
        ...paintedCalls([dot]),
        ["restore"],
        ["save"],
        ["clearRect", 0, 0, 64, 48],
        ["setTransform", TRANSFORM],
        ["transform", 1, 0, 0, 1, 0, 0],
        ["clip", new Path2D("M0 0 H9 V9 Z"), "nonzero"],
        ...paintedCalls([square]),
        ["restore"],
      ],
    ]);
  });

  it("makes one canvas apart for each depth of groups at part alpha inside one another, however many lie at each", () => {
    const dot = circle({ x: 2, y: 3 }, 1, { color: 0x112233 });
    const faded = (commands: readonly PaintCommand[]): PaintCommand =>
      group(commands, { alpha: 0.5 });
    const canvases = recordCanvases();

    paintedCalls([
      faded([faded([dot]), faded([dot])]),
      group([faded([dot])], {}),
      faded([group([faded([dot])], {})]),
    ]);

    expect(canvases).toHaveLength(2);
  });

  it("lays a group at part alpha inside another down on the other's canvas apart", () => {
    const dot = circle({ x: 2, y: 3 }, 1, { color: 0x112233 });
    const canvases = recordCanvases();

    paintedCalls([group([group([dot], { alpha: 0.5 })], { alpha: 0.5 })]);

    expect(canvases.map(sized)).toEqual([
      [
        ["save"],
        ["clearRect", 0, 0, 64, 48],
        ["setTransform", TRANSFORM],
        ["transform", 1, 0, 0, 1, 0, 0],
        ["getTransform"],
        ["save"],
        ["setTransform", 1, 0, 0, 1, 0, 0],
        ["globalAlpha=", 0.5],
        ["drawImage", "a canvas of 64 × 48", 0, 0],
        ["restore"],
        ["restore"],
      ],
      [
        ["save"],
        ["clearRect", 0, 0, 64, 48],
        ["setTransform", TRANSFORM],
        ["transform", 1, 0, 0, 1, 0, 0],
        ...paintedCalls([dot]),
        ["restore"],
      ],
    ]);
  });

  it.each([
    ["no alpha", 0],
    ["an alpha below nothing", -0.5],
  ])("paints nothing of a group at %s, as SVG draws none", (_name, alpha) => {
    const canvases = recordCanvases();
    const dot = circle({ x: 2, y: 3 }, 1, { color: 1 });

    const calls = paintedCalls([group([dot], { alpha })]);

    expect({ calls, canvases }).toEqual({ calls: [], canvases: [] });
  });

  it("lays a group at part alpha down at its alpha under the context's own", () => {
    recordCanvases();
    const { context, calls } = recordingContext();
    context.globalAlpha = 0.5;

    paintCommands(context, [group([], { alpha: 0.4 })]);

    expect(calls).toContainEqual(["globalAlpha=", 0.2]);
  });

  it("throws where the page gives a group's canvas no 2D context", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    expect(() => paintedCalls([group([], { alpha: 0.5 })])).toThrow(
      "The page gave a canvas no 2D context.",
    );
  });
});

describe("paintedCanvas", () => {
  /** A square picture of a dot. */
  const DOT = {
    width: 40,
    height: 40,
    commands: [circle({ x: 20, y: 20 }, 8, { color: 0x112233 })],
  };

  it("returns a new canvas of the size given", () => {
    const canvas = paintedCanvas(DOT, 96, 64);

    expect([
      canvas instanceof HTMLCanvasElement,
      canvas.width,
      canvas.height,
    ]).toEqual([true, 96, 64]);
  });

  it.each([
    [
      "of its shape, scaled to fill it",
      80,
      80,
      [
        ["translate", 0, 0],
        ["scale", 2, 2],
      ],
    ],
    [
      "wider, as large as fits and in its middle",
      120,
      80,
      [
        ["translate", 20, 0],
        ["scale", 2, 2],
      ],
    ],
    [
      "taller, as large as fits and in its middle",
      40,
      80,
      [
        ["translate", 0, 20],
        ["scale", 1, 1],
      ],
    ],
  ])(
    "paints a picture on a canvas %s, as SVG draws one",
    (_name, width, height, placed) => {
      const canvases = recordCanvases();

      paintedCanvas(DOT, width, height);

      expect(canvases).toEqual([[...placed, ...paintedCalls(DOT.commands)]]);
    },
  );

  it.each([
    ["no width", { ...DOT, width: 0 }],
    ["no height", { ...DOT, height: 0 }],
  ])("paints nothing of a picture of %s", (_name, picture) => {
    const canvases = recordCanvases();

    paintedCanvas(picture, 80, 80);

    expect(canvases).toEqual([[]]);
  });
});
