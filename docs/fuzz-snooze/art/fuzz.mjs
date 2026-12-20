/**
 * Draws every fuzzball, spark, yawn and tuft of the design from numbers, as
 * lists of flat shapes that become SVG or are painted on a canvas.
 *
 * A fuzzball is drawn in a square 1 wide with its middle at 0, 0, and y grows
 * downward as it does on a screen.
 */

/**
 * @typedef {object} Shape One flat shape: a disc, an oval, a filled outline or a stroked line.
 * @property {[number, number, number]} [c] A disc: its middle and its radius.
 * @property {[number, number, number, number]} [e] An oval: its middle and its 2 radii.
 * @property {string} [d] An outline, as SVG path data.
 * @property {string} [f] The color it is filled with.
 * @property {string} [s] The color it is stroked with.
 * @property {number} [w] The stroke's width.
 */

/** @typedef {"round" | "fringed" | "topknot" | "spiky" | "curly" | "tufts"} Look */
/**
 * @typedef {"open" | "wide" | "asleep" | "smile" | "blink" | "stir" | "squeeze" | "worried"} Mood
 */

/**
 * @typedef {object} Palette
 * @property {string} name
 * @property {string} page
 * @property {string} panel
 * @property {string} edge
 * @property {string} sky
 * @property {string} speck
 * @property {string} text
 * @property {string} muted
 * @property {string} static
 * @property {string} onStatic The ink of words on a button filled with the static color.
 * @property {string} yawn
 * @property {string} eye
 * @property {string} glint
 * @property {string} rug
 * @property {string} rugBand
 * @property {string} rugFringe
 * @property {string} shape The gray a look is drawn in to show its outline alone.
 * @property {Record<"s" | "y" | "d" | "t" | "k" | "you", string>} fur
 */

/** The site's dark and light palettes, with colors read off its pictures. */
export const PALETTES = /** @type {const} */ ({
  midnight: {
    name: "Midnight blue",
    page: "#0d1b2b",
    panel: "#182845",
    edge: "#2c4370",
    sky: "#14243e",
    speck: "#2a416b",
    text: "#f1f5fd",
    muted: "#92a4c0",
    static: "#fee267",
    onStatic: "#1b1503",
    yawn: "#c7d3e8",
    eye: "#0e1022",
    glint: "#ffffff",
    rug: "#3a3f7a",
    rugBand: "#5a5fa6",
    rugFringe: "#8f96d6",
    shape: "#8fa3c1",
    fur: {
      s: "#4cc4ff",
      y: "#a97bf1",
      d: "#f6af1c",
      t: "#f2635f",
      k: "#43c774",
      you: "#ef6bb3",
    },
  },
  felt: {
    name: "Classic felt",
    page: "#f3f5f7",
    panel: "#ffffff",
    edge: "#c9d1dc",
    sky: "#dde4ed",
    speck: "#c3cddb",
    text: "#171d2d",
    muted: "#5e6978",
    static: "#946400",
    onStatic: "#ffffff",
    yawn: "#6f7c93",
    eye: "#06151c",
    glint: "#ffffff",
    rug: "#fbf7ee",
    rugBand: "#cdbf9f",
    rugFringe: "#a89877",
    shape: "#5b6980",
    fur: {
      s: "#246fd1",
      y: "#8b55d2",
      d: "#a06e00",
      t: "#d1332f",
      k: "#288040",
      you: "#cc3187",
    },
  },
});

/** The look each kind of sleepyhead has, and yours. */
export const LOOKS = /** @type {const} */ ({
  s: "round",
  y: "fringed",
  d: "topknot",
  t: "spiky",
  k: "curly",
  you: "tufts",
});

/**
 * Rounds a number for SVG.
 *
 * @param {number} value
 * @returns {number}
 */
function r3(value) {
  return Math.round(value * 1000) / 1000;
}

/**
 * Returns the discs of a scalloped edge around a middle.
 *
 * @param {number} count How many scallops.
 * @param {number} ring How far from the middle they sit.
 * @param {number} size The radius of each.
 * @param {string} color
 * @param {number} [from] The angle of the first, in turns.
 * @param {number} [sweep] The share of the circle they cover.
 * @param {number} [cy] The middle's height.
 * @returns {Shape[]}
 */
function scallops(count, ring, size, color, from = 0, sweep = 1, cy = 0) {
  /** @type {Shape[]} */
  const shapes = [];
  for (let index = 0; index < count; index++) {
    const share = sweep === 1 ? index / count : index / (count - 1);
    const angle = 2 * Math.PI * (from + sweep * share);
    shapes.push({
      c: [r3(ring * Math.cos(angle)), r3(cy + ring * Math.sin(angle)), size],
      f: color,
    });
  }
  return shapes;
}

/**
 * Returns a fuzzball's body in its look, with no face.
 *
 * @param {Look} look
 * @param {string} color
 * @returns {Shape[]}
 */
export function body(look, color) {
  switch (look) {
    case "round":
      return [
        { c: [0, 0, 0.35], f: color },
        ...scallops(12, 0.35, 0.085, color, 1 / 24),
      ];
    case "tufts": {
      /** @type {Shape[]} */
      const shapes = [
        { c: [0, 0.02, 0.33], f: color },
        ...scallops(11, 0.33, 0.08, color, 0, 1, 0.02),
      ];
      for (const side of [-1, 1]) {
        for (const fan of [-27, -9, 9, 27]) {
          const angle = ((-90 + side * 38 + fan) * Math.PI) / 180;
          const from = 0.3;
          const to = 0.3 + (Math.abs(fan) > 10 ? 0.17 : 0.22);
          shapes.push({
            d: `M${r3(from * Math.cos(angle))} ${r3(0.02 + from * Math.sin(angle))}L${r3(to * Math.cos(angle))} ${r3(0.02 + to * Math.sin(angle))}`,
            s: color,
            w: 0.055,
          });
        }
      }
      return shapes;
    }
    case "topknot": {
      /** @type {Shape[]} */
      const shapes = [
        { c: [0, 0.03, 0.33], f: color },
        ...scallops(11, 0.33, 0.08, color, 1 / 22, 1, 0.03),
      ];
      const ends = [
        [0.31, -0.33],
        [0.27, -0.43],
        [0.18, -0.49],
        [0.07, -0.5],
      ];
      for (const [x, y] of ends) {
        shapes.push({
          d: `M0.02 -0.26Q${r3(/** @type {number} */ (x) * 0.25)} ${r3(/** @type {number} */ (y) - 0.04)} ${x} ${y}`,
          s: color,
          w: 0.055,
        });
      }
      return shapes;
    }
    case "spiky": {
      const points = [];
      for (let index = 0; index < 18; index++) {
        const angle = (2 * Math.PI * index) / 18 - Math.PI / 2;
        const far = index % 2 === 0 ? 0.47 : 0.3;
        points.push(
          `${r3(far * Math.cos(angle))} ${r3(far * Math.sin(angle))}`,
        );
      }
      const d = `M${points.join("L")}Z`;
      return [
        { d, f: color },
        { d, s: color, w: 0.035 },
      ];
    }
    case "curly":
      return [
        { c: [0, 0, 0.27], f: color },
        ...scallops(6, 0.235, 0.2, color, 1 / 12),
      ];
    case "fringed": {
      /** @type {Shape[]} */
      const shapes = [
        { c: [0, -0.09, 0.3], f: color },
        ...scallops(9, 0.3, 0.075, color, 0.46, 0.58, -0.09),
      ];
      const lengths = [0.34, 0.43, 0.38, 0.43, 0.34];
      lengths.forEach((length, index) => {
        const x = r3(-0.24 + 0.12 * index);
        shapes.push({ d: `M${x} 0.02L${x} ${length}`, s: color, w: 0.092 });
      });
      return shapes;
    }
  }
}

/**
 * Returns a fuzzball's fur standing on end, as strokes out from its middle.
 *
 * @param {string} color
 * @param {number} level How far it stands, from 0 to 1.
 * @param {number} [cy] The middle's height.
 * @returns {Shape[]}
 */
export function frizz(color, level, cy = 0) {
  /** @type {Shape[]} */
  const shapes = [];
  const count = 20;
  for (let index = 0; index < count; index++) {
    const angle = (2 * Math.PI * (index + 0.5)) / count;
    const reach = 0.36 + level * (index % 2 === 0 ? 0.2 : 0.12);
    shapes.push({
      d: `M${r3(0.26 * Math.cos(angle))} ${r3(cy + 0.26 * Math.sin(angle))}L${r3(reach * Math.cos(angle))} ${r3(cy + reach * Math.sin(angle))}`,
      s: color,
      w: 0.05,
    });
  }
  return shapes;
}

/**
 * Returns a fuzzball's 2 eyes in a mood.
 *
 * @param {Mood} mood
 * @param {{eye: string, glint: string}} inks
 * @param {number} [cy] The eyes' height.
 * @param {[number, number]} [gaze] How far the eyes look off their middle.
 * @returns {Shape[]}
 */
export function eyes(mood, inks, cy = -0.02, gaze = [0, 0]) {
  /** @type {Shape[]} */
  const shapes = [];
  for (const side of [-1, 1]) {
    const x = r3(side * 0.11 + gaze[0]);
    const y = r3(cy + gaze[1]);
    const lidded = mood === "stir" && side === 1;
    if (mood === "open" || mood === "wide" || mood === "worried" || lidded) {
      const wide = mood === "wide";
      const rx = wide ? 0.062 : 0.05;
      const ry = lidded ? 0.036 : wide ? 0.085 : 0.07;
      shapes.push({ e: [x, lidded ? r3(y + 0.02) : y, rx, ry], f: inks.eye });
      if (!lidded) {
        shapes.push({
          c: [r3(x + 0.017), r3(y - 0.03), wide ? 0.024 : 0.018],
          f: inks.glint,
        });
      } else {
        shapes.push({
          d: `M${r3(x - 0.06)} ${r3(y - 0.015)}L${r3(x + 0.06)} ${r3(y - 0.015)}`,
          s: inks.eye,
          w: 0.028,
        });
      }
      if (mood === "worried") {
        shapes.push({
          d: `M${r3(x - side * 0.065)} ${r3(y - 0.1)}L${r3(x + side * 0.03)} ${r3(y - 0.135)}`,
          s: inks.eye,
          w: 0.026,
        });
      }
    } else if (mood === "asleep" || mood === "stir") {
      shapes.push({
        d: `M${r3(x - 0.055)} ${y}Q${x} ${r3(y + 0.065)} ${r3(x + 0.055)} ${y}`,
        s: inks.eye,
        w: 0.03,
      });
    } else if (mood === "smile") {
      shapes.push({
        d: `M${r3(x - 0.055)} ${r3(y + 0.025)}Q${x} ${r3(y - 0.05)} ${r3(x + 0.055)} ${r3(y + 0.025)}`,
        s: inks.eye,
        w: 0.03,
      });
    } else if (mood === "blink") {
      shapes.push({
        d: `M${r3(x - 0.05)} ${y}L${r3(x + 0.05)} ${y}`,
        s: inks.eye,
        w: 0.03,
      });
    } else {
      shapes.push({
        d: `M${r3(x + side * 0.045)} ${r3(y - 0.045)}L${r3(x - side * 0.03)} ${y}L${r3(x + side * 0.045)} ${r3(y + 0.045)}`,
        s: inks.eye,
        w: 0.03,
      });
    }
  }
  return shapes;
}

/**
 * Returns a whole fuzzball.
 *
 * @param {object} how
 * @param {Look} how.look
 * @param {string} how.color
 * @param {{eye: string, glint: string}} how.inks
 * @param {Mood} [how.mood]
 * @param {number} [how.frizz] How far its fur stands on end, from 0 to 1.
 * @param {[number, number]} [how.gaze]
 * @param {boolean} [how.faceless] Whether to leave its eyes out, to show its outline alone.
 * @returns {Shape[]}
 */
export function fuzzball({
  look,
  color,
  inks,
  mood = "open",
  frizz: level = 0,
  gaze = [0, 0],
  faceless = false,
}) {
  const eyeY =
    look === "fringed"
      ? -0.1
      : look === "tufts" || look === "topknot"
        ? 0.0
        : -0.02;
  const middle = look === "fringed" ? -0.09 : 0;
  /** @type {Shape[]} */
  const shapes =
    level >= 1
      ? [{ c: [0, middle, 0.29], f: color }, ...frizz(color, 1, middle)]
      : [
          ...(level > 0 ? frizz(color, level, middle) : []),
          ...body(look, color),
        ];
  if (!faceless) shapes.push(...eyes(mood, inks, eyeY, gaze));
  return shapes;
}

/**
 * Returns a spark of static, which is what you send up.
 *
 * @param {string} color
 * @returns {Shape[]}
 */
export function spark(color) {
  return [
    {
      d: "M0.02 0.26L-0.07 0.08L0.06 0.02L-0.05 -0.14L0.03 -0.27",
      s: color,
      w: 0.075,
    },
  ];
}

/**
 * Returns a yawn, which is a soft ring with its breath trailing above it.
 *
 * @param {string} color
 * @param {number} [turn] Where it is in its wobble, in turns.
 * @returns {Shape[]}
 */
export function yawn(color, turn = 0) {
  const squeeze = 0.03 * Math.sin(2 * Math.PI * turn);
  const rx = r3(0.2 + squeeze);
  const ry = r3(0.2 - squeeze);
  return [
    {
      d: `M${-rx} 0.04A${rx} ${ry} 0 1 0 ${rx} 0.04A${rx} ${ry} 0 1 0 ${-rx} 0.04Z`,
      s: color,
      w: 0.06,
    },
    { d: "M-0.12 -0.3L-0.12 -0.38", s: color, w: 0.045 },
    { d: "M0 -0.33L0 -0.44", s: color, w: 0.045 },
    { d: "M0.12 -0.3L0.12 -0.38", s: color, w: 0.045 },
  ];
}

/**
 * Returns a tuft of fluff, which a woken fuzzball leaves behind.
 *
 * @param {string} color
 * @returns {Shape[]}
 */
export function tuft(color) {
  return [
    { d: "M0 0.08L-0.09 -0.07", s: color, w: 0.05 },
    { d: "M0 0.08L0 -0.11", s: color, w: 0.05 },
    { d: "M0 0.08L0.09 -0.07", s: color, w: 0.05 },
  ];
}

/**
 * Returns a bolt of static from one place to another, in a zigzag that a
 * number picks.
 *
 * @param {number} x0
 * @param {number} y0
 * @param {number} x1
 * @param {number} y1
 * @param {string} color
 * @param {number} pick Any number: the same one draws the same zigzag.
 * @param {number} [width]
 * @returns {Shape[]}
 */
export function bolt(x0, y0, x1, y1, color, pick, width = 0.09) {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(3, Math.round(length / 0.3));
  const nx = -(y1 - y0) / (length || 1);
  const ny = (x1 - x0) / (length || 1);
  let d = `M${r3(x0)} ${r3(y0)}`;
  for (let index = 1; index < steps; index++) {
    const share = index / steps;
    const wild =
      0.6 + 0.4 * Math.abs(Math.sin(pick * 12.9898 + index * 78.233));
    const jag = 0.13 * wild * (index % 2 === 0 ? 1 : -1);
    d += `L${r3(x0 + (x1 - x0) * share + nx * jag)} ${r3(y0 + (y1 - y0) * share + ny * jag)}`;
  }
  d += `L${r3(x1)} ${r3(y1)}`;
  return [{ d, s: color, w: width }];
}

/**
 * @typedef {object} Placing Where and how a list of shapes is drawn.
 * @property {number} x
 * @property {number} y
 * @property {number} size The width of the square the shapes are drawn in.
 * @property {number} [turn] A turn about the middle, in degrees.
 * @property {number} [sx] A stretch sideways.
 * @property {number} [sy] A stretch up and down.
 * @property {number} [alpha]
 */

/**
 * Returns shapes as an SVG group, set in its place.
 *
 * @param {Shape[]} shapes
 * @param {Placing} placing
 * @returns {string}
 */
export function svg(
  shapes,
  { x, y, size, turn = 0, sx = 1, sy = 1, alpha = 1 },
) {
  const parts = shapes.map((shape) => {
    if (shape.c)
      return `<circle cx="${shape.c[0]}" cy="${shape.c[1]}" r="${shape.c[2]}" fill="${shape.f}"/>`;
    if (shape.e) {
      return `<ellipse cx="${shape.e[0]}" cy="${shape.e[1]}" rx="${shape.e[2]}" ry="${shape.e[3]}" fill="${shape.f}"/>`;
    }
    if (shape.s) {
      return `<path d="${shape.d}" fill="none" stroke="${shape.s}" stroke-width="${shape.w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    return `<path d="${shape.d}" fill="${shape.f}"/>`;
  });
  const transform =
    `translate(${r3(x)} ${r3(y)})` +
    (turn ? ` rotate(${r3(turn)})` : "") +
    ` scale(${r3(size * sx)} ${r3(size * sy)})`;
  const fade = alpha < 1 ? ` opacity="${r3(alpha)}"` : "";
  return `<g transform="${transform}"${fade}>${parts.join("")}</g>`;
}

/**
 * Paints shapes on a canvas, set in their place.
 *
 * @param {CanvasRenderingContext2D} ctx
 * @param {Shape[]} shapes
 * @param {Placing} placing
 */
export function paint(
  ctx,
  shapes,
  { x, y, size, turn = 0, sx = 1, sy = 1, alpha = 1 },
) {
  ctx.save();
  ctx.translate(x, y);
  if (turn) ctx.rotate((turn * Math.PI) / 180);
  ctx.scale(size * sx, size * sy);
  ctx.globalAlpha *= alpha;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const shape of shapes) {
    if (shape.c) {
      ctx.fillStyle = shape.f ?? "#000";
      ctx.beginPath();
      ctx.arc(shape.c[0], shape.c[1], shape.c[2], 0, 2 * Math.PI);
      ctx.fill();
    } else if (shape.e) {
      ctx.fillStyle = shape.f ?? "#000";
      ctx.beginPath();
      ctx.ellipse(
        shape.e[0],
        shape.e[1],
        shape.e[2],
        shape.e[3],
        0,
        0,
        2 * Math.PI,
      );
      ctx.fill();
    } else if (shape.d && shape.s) {
      ctx.strokeStyle = shape.s;
      ctx.lineWidth = shape.w ?? 0.05;
      ctx.stroke(new Path2D(shape.d));
    } else if (shape.d) {
      ctx.fillStyle = shape.f ?? "#000";
      ctx.fill(new Path2D(shape.d));
    }
  }
  ctx.restore();
}
