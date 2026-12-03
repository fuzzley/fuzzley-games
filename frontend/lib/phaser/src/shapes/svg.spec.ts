import { group, path } from "./paths";
import {
  type DrawCommand,
  type GroupCommand,
  type PaintCommand,
  type PathCommand,
  circle,
  line,
  polygon,
  polyline,
  rect,
  ring,
  roundRect,
  wash,
} from "./shapes";
import { type Painting, svgCssImageOf, svgImageOf, svgOf } from "./svg";

/** Returns a drawing written as SVG, read back by the browser's parser. */
function parsed(drawing: Painting): SVGSVGElement {
  const xml = new DOMParser().parseFromString(svgOf(drawing), "image/svg+xml");
  const root = xml.documentElement;
  if (!(root instanceof SVGSVGElement)) {
    throw new Error(`Not an SVG document: ${root.outerHTML}`);
  }
  return root;
}

/** Returns an element's attributes by name. */
function attributesOf(element: Element): Record<string, string> {
  return Object.fromEntries(
    Array.from(element.attributes, ({ name, value }) => [name, value]),
  );
}

/** Returns the one shape a picture of one command is written as: its name and its attributes. */
function shapeOf(drawing: Painting): {
  readonly name: string;
  readonly attributes: Record<string, string>;
} {
  const shapes = Array.from(parsed(drawing).children);
  const [shape] = shapes;
  if (shapes.length !== 1 || !shape) {
    throw new Error(`Not one shape: ${String(shapes.length)}`);
  }
  return { name: shape.localName, attributes: attributesOf(shape) };
}

/** Returns the opacities a command is written with, each its name and its value. */
function opacitiesOf(command: DrawCommand): [string, string][] {
  const { attributes } = shapeOf(drawingOf(command));
  return Object.entries(attributes).filter(([name]) =>
    name.endsWith("opacity"),
  );
}

/** Returns a square picture of one command. */
function drawingOf(command: PaintCommand): Painting {
  return { width: 40, height: 40, commands: [command] };
}

describe("svgOf", () => {
  it.each([
    ["square", 40, 40],
    ["twice as wide as tall", 80, 40],
  ])(
    "writes a %s drawing as an SVG document of its size, its box its own",
    (_, width, height) => {
      const svg = parsed({ width, height, commands: [] });

      expect([
        svg.namespaceURI,
        svg.getAttribute("width"),
        svg.getAttribute("height"),
        svg.getAttribute("viewBox"),
      ]).toEqual([
        "http://www.w3.org/2000/svg",
        String(width),
        String(height),
        `0 0 ${String(width)} ${String(height)}`,
      ]);
    },
  );

  it("writes each shape in turn, so each lies over those before it", () => {
    const svg = parsed({
      width: 80,
      height: 40,
      commands: [
        rect({ x: 0, y: 0, width: 80, height: 40 }, { color: 0x112233 }),
        circle({ x: 60, y: 20 }, 10, { color: 0x445566 }),
        line({ x: 0, y: 0 }, { x: 80, y: 40 }, { color: 0x778899, width: 2 }),
      ],
    });

    expect(Array.from(svg.children, (shape) => shape.localName)).toEqual([
      "rect",
      "circle",
      "line",
    ]);
  });

  it("fills a rectangle over its area", () => {
    const shape = shapeOf(
      drawingOf(
        rect({ x: 2, y: 3, width: 30, height: 10 }, { color: 0xff8000 }),
      ),
    );

    expect(shape).toEqual({
      name: "rect",
      attributes: {
        x: "2",
        y: "3",
        width: "30",
        height: "10",
        fill: "#ff8000",
      },
    });
  });

  it("rounds a rounded rectangle's corners by its radius", () => {
    const shape = shapeOf(
      drawingOf(
        roundRect({ x: 2, y: 3, width: 30, height: 10 }, 4, {
          color: 0x0000ff,
        }),
      ),
    );

    expect(shape).toEqual({
      name: "rect",
      attributes: {
        x: "2",
        y: "3",
        width: "30",
        height: "10",
        rx: "4",
        fill: "#0000ff",
      },
    });
  });

  it("fills a circle about its middle", () => {
    const shape = shapeOf(
      drawingOf(circle({ x: 12, y: 30 }, 5, { color: 0x10 })),
    );

    expect(shape).toEqual({
      name: "circle",
      attributes: { cx: "12", cy: "30", r: "5", fill: "#000010" },
    });
  });

  it("strokes a ring about its middle, filling nothing", () => {
    const shape = shapeOf(
      drawingOf(ring({ x: 12, y: 30 }, 5, { color: 0xabcdef, width: 3 })),
    );

    expect(shape).toEqual({
      name: "circle",
      attributes: {
        cx: "12",
        cy: "30",
        r: "5",
        fill: "none",
        stroke: "#abcdef",
        "stroke-width": "3",
      },
    });
  });

  it("strokes a line from a point to another, its ends cut straight across as SVG cuts them unless told", () => {
    const shape = shapeOf(
      drawingOf(
        line({ x: 1, y: 30 }, { x: 35, y: 4 }, { color: 0x123456, width: 2 }),
      ),
    );

    expect(shape).toEqual({
      name: "line",
      attributes: {
        x1: "1",
        y1: "30",
        x2: "35",
        y2: "4",
        stroke: "#123456",
        "stroke-width": "2",
      },
    });
  });

  it("strokes a polyline through its points, filling nothing, its corners mitred as far as a canvas mitres them", () => {
    const points = [
      { x: 1, y: 2 },
      { x: 20, y: 30 },
      { x: 39, y: 2 },
    ];

    const shape = shapeOf(
      drawingOf(polyline(points, { color: 0xff0000, width: 4 })),
    );

    expect(shape).toEqual({
      name: "polyline",
      attributes: {
        points: "1,2 20,30 39,2",
        fill: "none",
        stroke: "#ff0000",
        "stroke-width": "4",
        "stroke-miterlimit": "10",
      },
    });
  });

  it("fills a polygon within its points", () => {
    const points = [
      { x: 20, y: 2 },
      { x: 38, y: 38 },
      { x: 2, y: 38 },
    ];

    const shape = shapeOf(drawingOf(polygon(points, { color: 0x00ff00 })));

    expect(shape).toEqual({
      name: "polygon",
      attributes: { points: "20,2 38,38 2,38", fill: "#00ff00" },
    });
  });

  it.each<[string, string, DrawCommand]>([
    [
      "a rectangle",
      "fill-opacity",
      rect({ x: 2, y: 3, width: 30, height: 10 }, { color: 1, alpha: 1 / 3 }),
    ],
    [
      "a rounded rectangle",
      "fill-opacity",
      roundRect({ x: 2, y: 3, width: 30, height: 10 }, 4, {
        color: 1,
        alpha: 1 / 3,
      }),
    ],
    [
      "a circle",
      "fill-opacity",
      circle({ x: 12, y: 30 }, 5, { color: 1, alpha: 1 / 3 }),
    ],
    [
      "a ring",
      "stroke-opacity",
      ring({ x: 12, y: 30 }, 5, { color: 1, width: 3, alpha: 1 / 3 }),
    ],
    [
      "a line",
      "stroke-opacity",
      line(
        { x: 1, y: 30 },
        { x: 35, y: 4 },
        { color: 1, width: 2, alpha: 1 / 3 },
      ),
    ],
    [
      "a polyline",
      "stroke-opacity",
      polyline(
        [
          { x: 1, y: 2 },
          { x: 20, y: 30 },
        ],
        { color: 1, width: 4, alpha: 1 / 3 },
      ),
    ],
    [
      "a polygon",
      "fill-opacity",
      polygon(
        [
          { x: 20, y: 2 },
          { x: 38, y: 38 },
          { x: 2, y: 38 },
        ],
        { color: 1, alpha: 1 / 3 },
      ),
    ],
  ])(
    "writes %s at its alpha as its %s alone, to a thousandth",
    (_name, opacity, command) => {
      expect(opacitiesOf(command)).toEqual([[opacity, "0.333"]]);
    },
  );

  it.each<[string, string, DrawCommand]>([
    [
      "a rectangle",
      "fill-opacity",
      rect({ x: 2, y: 3, width: 30, height: 10 }, { color: 1, alpha: 0 }),
    ],
    [
      "a line",
      "stroke-opacity",
      line({ x: 1, y: 30 }, { x: 35, y: 4 }, { color: 1, width: 2, alpha: 0 }),
    ],
  ])(
    "writes %s at an alpha of 0 as its %s of 0, unseen",
    (_name, opacity, command) => {
      expect(opacitiesOf(command)).toEqual([[opacity, "0"]]);
    },
  );

  it("writes each number to a thousandth of a pixel, and never as -0", () => {
    const shape = shapeOf(
      drawingOf(circle({ x: 1 / 3, y: -0.0001 }, 2.0006, { color: 0 })),
    );

    expect(shape.attributes).toEqual({
      cx: "0.333",
      cy: "0",
      r: "2.001",
      fill: "#000000",
    });
  });
});

describe("svgOf's washes", () => {
  /** A wash of two stops about a middle, unturned unless told. */
  const WASH = wash(
    { x: 20, y: 10, radiusX: 16, radiusY: 8, turn: 0 },
    {
      stops: [
        { at: 0, color: 0x336699, alpha: 0.75 },
        { at: 1, color: 0x336699, alpha: 0 },
      ],
    },
  );

  /** Returns the ellipses a drawing is written with, by their attributes. */
  function ellipsesOf(drawing: Painting): Record<string, string>[] {
    return Array.from(
      parsed(drawing).querySelectorAll("ellipse"),
      attributesOf,
    );
  }

  /** Returns the radial gradients a drawing's defs hold, each its id and its stops' attributes. */
  function gradientsOf(
    drawing: Painting,
  ): { readonly id: string; readonly stops: Record<string, string>[] }[] {
    return Array.from(
      parsed(drawing).querySelectorAll("defs > radialGradient"),
      (gradient) => ({
        id: gradient.id,
        stops: Array.from(gradient.querySelectorAll("stop"), attributesOf),
      }),
    );
  }

  it("writes a wash as an ellipse filled with a radial gradient of its stops", () => {
    const drawing = { width: 40, height: 20, commands: [WASH] };

    expect({
      ellipses: ellipsesOf(drawing),
      gradients: gradientsOf(drawing),
    }).toEqual({
      ellipses: [
        { cx: "20", cy: "10", rx: "16", ry: "8", fill: "url(#wash-0)" },
      ],
      gradients: [
        {
          id: "wash-0",
          stops: [
            { offset: "0", "stop-color": "#336699", "stop-opacity": "0.75" },
            { offset: "1", "stop-color": "#336699", "stop-opacity": "0" },
          ],
        },
      ],
    });
  });

  it("writes a wash at its alpha as its fill's opacity, and turned, in degrees, about its middle", () => {
    const turned = { ...WASH, turn: Math.PI / 6, alpha: 1 / 3 };

    const [ellipse] = ellipsesOf({ width: 40, height: 20, commands: [turned] });

    expect(ellipse).toMatchObject({
      "fill-opacity": "0.333",
      transform: "rotate(30 20 10)",
    });
  });

  it("gives each wash a gradient of its own, in the order they lie", () => {
    const drawing = {
      width: 40,
      height: 20,
      commands: [
        WASH,
        rect({ x: 0, y: 0, width: 4, height: 4 }, { color: 1 }),
        WASH,
      ],
    };

    expect({
      fills: ellipsesOf(drawing).map((ellipse) => ellipse["fill"]),
      ids: gradientsOf(drawing).map(({ id }) => id),
      shapes: Array.from(parsed(drawing).children, (child) => child.localName),
    }).toEqual({
      fills: ["url(#wash-0)", "url(#wash-1)"],
      ids: ["wash-0", "wash-1"],
      shapes: ["defs", "ellipse", "rect", "ellipse"],
    });
  });

  it("writes a drawing with no wash with no defs", () => {
    const svg = svgOf(drawingOf(circle({ x: 2, y: 2 }, 1, { color: 0 })));

    expect(svg).not.toContain("<defs>");
  });
});

describe("svgOf's paths", () => {
  it("writes a path filled as a <path> of its d as it is given", () => {
    const d = "M-48,-80 C-50,-138 50,-138 48,-80 Q0,-66 -48,-80 Z";

    const shape = shapeOf(drawingOf(path(d, { fill: { color: 0xecdaa4 } })));

    expect(shape).toEqual({
      name: "path",
      attributes: { d, fill: "#ecdaa4" },
    });
  });

  it("fills a path by the even-odd rule where it is given it", () => {
    const shape = shapeOf(
      drawingOf(
        path("M0 0 H9 V9 Z M2 2 H6 V6 Z", {
          fill: { color: 1, rule: "evenodd" },
        }),
      ),
    );

    expect(shape.attributes).toMatchObject({ "fill-rule": "evenodd" });
  });

  it("writes no rule for a path filled by the non-zero rule, SVG's own", () => {
    const shape = shapeOf(
      drawingOf(path("M0 0 H9 V9 Z", { fill: { color: 1, rule: "nonzero" } })),
    );

    expect(shape.attributes).not.toHaveProperty("fill-rule");
  });

  it("strokes a path filling nothing, round at its ends and its corners, dashed by its dash", () => {
    const shape = shapeOf(
      drawingOf(
        path("M-98,-74 A98,16 0 0 0 98,-74", {
          stroke: { color: 0xb79a78, width: 2.2, dash: [5, 6.5] },
        }),
      ),
    );

    expect(shape.attributes).toEqual({
      d: "M-98,-74 A98,16 0 0 0 98,-74",
      fill: "none",
      stroke: "#b79a78",
      "stroke-width": "2.2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "stroke-dasharray": "5 6.5",
    });
  });

  it.each([
    ["no width", 0],
    ["a width below nothing", -2],
    ["a width that is no number", NaN],
  ])(
    "writes no stroke for a path made by hand with a stroke of %s, as paint strokes none",
    (_name, width) => {
      const byHand: PathCommand = {
        kind: "path",
        d: "M0 0 L9 9",
        stroke: { color: 1, width },
      };

      const shape = shapeOf(drawingOf(byHand));

      expect(shape.attributes).toEqual({ d: "M0 0 L9 9", fill: "none" });
    },
  );

  it("writes a path's d made by hand as it is, its ampersands, angle brackets and quotes and all", () => {
    const d = 'M0 0 L9 9" fill="red" a="<b>&amp;';
    const byHand: PathCommand = { kind: "path", d, fill: { color: 1 } };

    const shape = shapeOf(drawingOf(byHand));

    expect(shape.attributes).toEqual({ d, fill: "#000001" });
  });

  it("writes a path filled and stroked at its alpha as each one's opacity", () => {
    const shape = shapeOf(
      drawingOf(
        path("M0 0 L9 9", {
          fill: { color: 1 },
          stroke: { color: 2, width: 4 },
          alpha: 1 / 3,
        }),
      ),
    );

    expect(shape.attributes).toMatchObject({
      "fill-opacity": "0.333",
      "stroke-opacity": "0.333",
    });
  });
});

describe("svgOf's groups", () => {
  /** A dot, for a group to hold. */
  const DOT = circle({ x: 2, y: 3 }, 1, { color: 0x112233 });

  /** Returns the groups a picture is written with, in order, by their attributes. */
  function groupsOf(painting: Painting): Record<string, string>[] {
    return Array.from(parsed(painting).querySelectorAll("g"), attributesOf);
  }

  /** Returns the clips a picture's defs hold, each its id and its path's attributes. */
  function clipsOf(
    painting: Painting,
  ): { readonly id: string; readonly path: Record<string, string> }[] {
    return Array.from(
      parsed(painting).querySelectorAll("defs > clipPath"),
      (clip) => {
        const [outline, ...rest] = Array.from(clip.children);
        if (!outline || rest.length > 0) throw new Error("Not one path.");
        return { id: clip.id, path: attributesOf(outline) };
      },
    );
  }

  it("writes a group as a <g> of its commands, with nothing of its own where it moves, clips and fades nothing", () => {
    const svg = parsed({ width: 40, height: 40, commands: [group([DOT], {})] });

    const [written] = Array.from(svg.children);
    expect({
      name: written?.localName,
      attributes: written && attributesOf(written),
      inside: Array.from(written?.children ?? [], (child) => child.localName),
    }).toEqual({ name: "g", attributes: {}, inside: ["circle"] });
  });

  it("writes a group's transform as its matrix, the move to a thousandth of a pixel and the rest to a millionth", () => {
    const turned = group([DOT], {
      transform: "translate(148.0004 114) rotate(30)",
    });

    const [written] = groupsOf({ width: 40, height: 40, commands: [turned] });

    expect(written).toEqual({
      transform: "matrix(0.866025 0.5 -0.5 0.866025 148 114)",
    });
  });

  it("writes a group's alpha as its opacity", () => {
    const [written] = groupsOf({
      width: 40,
      height: 40,
      commands: [group([DOT], { alpha: 0.72 })],
    });

    expect(written).toEqual({ opacity: "0.72" });
  });

  it("clips a group by a <clipPath> of its own, of a path of its clip's d by its rule", () => {
    const d = "M-60 0 A60 60 0 1 0 60 0 A60 60 0 1 0 -60 0 Z";
    const painting = {
      width: 40,
      height: 40,
      commands: [group([DOT], { clip: { d, rule: "evenodd" } })],
    } as const;

    expect({ groups: groupsOf(painting), clips: clipsOf(painting) }).toEqual({
      groups: [{ "clip-path": "url(#clip-0)" }],
      clips: [{ id: "clip-0", path: { d, "clip-rule": "evenodd" } }],
    });
  });

  it("writes a clip's d made by hand as it is, its ampersands, angle brackets and quotes and all", () => {
    const d = 'M0 0 H9 V9 Z" clip-rule="evenodd" a="<b>&amp;';
    const byHand: GroupCommand = {
      kind: "group",
      commands: [DOT],
      transform: [1, 0, 0, 1, 0, 0],
      clip: { d },
    };

    const [clip] = clipsOf({ width: 40, height: 40, commands: [byHand] });

    expect(clip?.path).toEqual({ d });
  });

  it("writes no rule for a clip by the non-zero rule, SVG's own", () => {
    const painting = {
      width: 40,
      height: 40,
      commands: [group([DOT], { clip: { d: "M0 0 H9 V9 Z" } })],
    };

    expect(clipsOf(painting)[0]?.path).toEqual({ d: "M0 0 H9 V9 Z" });
  });

  it("writes groups inside groups, each clip and each wash numbered in the order they lie, all in the one defs", () => {
    const shade = wash(
      { x: 4, y: 4, radiusX: 3, radiusY: 2, turn: 0 },
      { stops: [{ at: 0, color: 1, alpha: 1 }] },
    );
    const clip = { d: "M0 0 H9 V9 Z" };
    const painting = {
      width: 40,
      height: 40,
      commands: [
        shade,
        group([group([shade], { clip }), shade], { clip }),
        group([], { clip }),
      ],
    };

    const svg = parsed(painting);

    expect({
      defs: Array.from(svg.querySelectorAll("defs > *"), ({ id }) => id),
      fills: Array.from(svg.querySelectorAll("ellipse"), (ellipse) =>
        ellipse.getAttribute("fill"),
      ),
      clipped: groupsOf(painting).map((written) => written["clip-path"]),
      outer: Array.from(svg.children, (child) => child.localName),
    }).toEqual({
      defs: ["wash-0", "wash-1", "wash-2", "clip-0", "clip-1", "clip-2"],
      fills: ["url(#wash-0)", "url(#wash-1)", "url(#wash-2)"],
      clipped: ["url(#clip-0)", "url(#clip-1)", "url(#clip-2)"],
      outer: ["defs", "ellipse", "g", "g"],
    });
  });
});

/** A painting of one small square, filled. */
const SQUARE = drawingOf(
  rect({ x: 0, y: 0, width: 4, height: 4 }, { color: 0x112233 }),
);

describe("svgImageOf", () => {
  it("writes a painting's SVG into an image's address", () => {
    const address = svgImageOf(SQUARE);

    expect(address).toBe(
      `data:image/svg+xml,${encodeURIComponent(svgOf(SQUARE))}`,
    );
  });
});

describe("svgCssImageOf", () => {
  it("writes a painting's address as a CSS image", () => {
    const image = svgCssImageOf(SQUARE);

    expect(image).toBe(`url("${svgImageOf(SQUARE)}")`);
  });
});
