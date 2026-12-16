/**
 * Draws the design's art sheets from `fuzz.mjs`, writes each piece as an SVG
 * of its own, and measures how far apart the 6 kinds' colors stay for eyes
 * that see color differently.
 *
 * Run it as `node make-art.mjs`.
 */

/**
 * @import { Mood, Op, Palette, Pose } from './fuzz.mjs'
 * @import { Shape } from '../sketch/engine.mjs'
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { RULES, SHAPES, distinctTurns, turned } from "../sketch/engine.mjs";
import { sharp, tidy } from "../tidy.mjs";
import {
  KIND_NAMES,
  MIDNIGHT,
  PALETTES,
  bolt,
  fuzzball,
  silhouette,
  spark,
  toSvg,
  tuft,
} from "./fuzz.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const image = sharp();
const FONT = "Inter, 'DejaVu Sans', sans-serif";

/** What the design calls each shape. */
const SHAPE_NAMES = /** @type {Record<string, string>} */ ({
  "stick-3": "Stick of 3",
  "stick-4": "Stick of 4",
  elbow: "Elbow",
  square: "Square",
  tee: "Tee",
  "hook-right": "Hook, right",
  "hook-left": "Hook, left",
  "zigzag-right": "Zigzag, right",
  "zigzag-left": "Zigzag, left",
});

/** The poses the kinds sheet shows, each with its heading. */
const POSES = /** @type {[string, Pose][]} */ ([
  ["At rest", {}],
  ["Looking up", { look: [0, -1] }],
  ["Looking at a gap", { look: [1, 0] }],
  ["Blink", { mood: "blink" }],
  ["Smile", { mood: "happy" }],
  ["Wide", { mood: "wide" }],
  ["Worried", { mood: "worried", look: [0, -0.6] }],
  ["Asleep", { mood: "asleep" }],
  ["Fur on end", { mood: "wide", onEnd: true }],
]);

/**
 * Returns a line of text as SVG.
 *
 * @param {string} text
 * @param {number} x
 * @param {number} y
 * @param {string} fill
 * @param {number} [size]
 * @param {number} [weight]
 * @param {'start' | 'middle' | 'end'} [anchor]
 * @returns {string}
 */
function label(text, x, y, fill, size = 14, weight = 400, anchor = "start") {
  const safe = text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${safe}</text>`;
}

/**
 * Returns a whole SVG picture.
 *
 * @param {number} width
 * @param {number} height
 * @param {string} ground The color behind everything, or none.
 * @param {string[]} parts
 * @returns {string}
 */
function svg(width, height, ground, parts) {
  const back = ground
    ? `<rect width="${width}" height="${height}" fill="${ground}"/>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${FONT}">${back}${parts.join("")}</svg>`;
}

/**
 * Writes a picture as WebP, drawn at twice its size.
 *
 * @param {string} name
 * @param {string} picture SVG.
 * @returns {Promise<void>}
 */
async function sheet(name, picture) {
  await image(Buffer.from(picture), { density: 144 })
    .webp({ quality: 90 })
    .toFile(join(here, `${name}.webp`));
}

/**
 * Returns a shape's fuzzballs as SVG, its box's corner at a point.
 *
 * @param {Palette} palette
 * @param {Shape} shape
 * @param {number} turn
 * @param {number} x
 * @param {number} y
 * @param {number} cell
 * @returns {string}
 */
function clump(palette, shape, turn, x, y, cell) {
  const cells = turned(shape, turn);
  const left = Math.min(...cells.map((c) => c[0]));
  const top = Math.min(...cells.map((c) => c[1]));
  return cells
    .map(([cx, cy]) =>
      toSvg(
        fuzzball(palette, shape.kind, {}),
        x + (cx - left + 0.5) * cell,
        y + (cy - top + 0.5) * cell,
        cell * 0.96,
      ),
    )
    .join("");
}

/**
 * Returns how many squares wide and tall a shape is at a turn.
 *
 * @param {Shape} shape
 * @param {number} turn
 * @returns {[number, number]}
 */
function extent(shape, turn) {
  const cells = turned(shape, turn);
  const xs = cells.map((c) => c[0]);
  const ys = cells.map((c) => c[1]);
  return [
    Math.max(...xs) - Math.min(...xs) + 1,
    Math.max(...ys) - Math.min(...ys) + 1,
  ];
}

/**
 * Returns the level a shape is first dealt at.
 *
 * @param {Shape} shape
 * @returns {number}
 */
function arrives(shape) {
  return RULES.arrivals.findIndex((ids) => ids.includes(shape.id)) + 1;
}

/**
 * Draws the 6 kinds in every pose, small, and as a shape alone.
 *
 * @param {Palette} palette
 * @returns {string}
 */
function kindsSheet(palette) {
  const cell = 84;
  const left = 150;
  const top = 96;
  const small = [34, 22, 12];
  const width = left + (POSES.length + 1) * cell + 150 + 24;
  const height = top + 6 * cell + 150;
  const parts = [
    label(`The 6 kinds, ${palette.name}`, 24, 40, palette.ink, 24, 700),
  ];
  POSES.forEach(([name], i) => {
    parts.push(
      label(
        name,
        left + (i + 0.5) * cell,
        78,
        palette.faint,
        11,
        400,
        "middle",
      ),
    );
  });
  const aloneX = left + (POSES.length + 0.5) * cell;
  parts.push(
    label("Shape alone", aloneX, 78, palette.faint, 11, 400, "middle"),
  );
  const smallX = left + (POSES.length + 1) * cell + 10;
  parts.push(
    label(
      "At 34, 22 and 12 px",
      smallX + 64,
      78,
      palette.faint,
      11,
      400,
      "middle",
    ),
  );
  for (let kind = 1; kind <= 6; kind++) {
    const y = top + (kind - 0.5) * cell;
    parts.push(label(KIND_NAMES[kind - 1], 24, y + 5, palette.ink, 14, 600));
    POSES.forEach(([, pose], i) => {
      parts.push(
        toSvg(
          fuzzball(palette, kind, pose),
          left + (i + 0.5) * cell,
          y,
          cell * 0.8,
        ),
      );
    });
    parts.push(toSvg(silhouette(kind, palette.faint), aloneX, y, cell * 0.8));
    let x = smallX + 20;
    for (const size of small) {
      parts.push(toSvg(fuzzball(palette, kind, {}), x, y, size));
      x += size + 18;
    }
  }
  // Static and fluff, which every effect is made of.
  const y = top + 6 * cell + 60;
  parts.push(label("Static", 24, y + 5, palette.ink, 14, 600));
  parts.push(
    `<g transform="translate(${left} ${y}) scale(${cell})"><path d="${bolt(0, 0, 4.2, 0, 3, 0.22)}" fill="none" stroke="${palette.spark}" stroke-width="0.075" stroke-linecap="round" stroke-linejoin="round"/></g>`,
    toSvg(spark(palette, 0.22), left + 4.5 * cell, y, cell),
  );
  parts.push(label("Fluff", left + 5.4 * cell, y + 5, palette.ink, 14, 600));
  palette.kinds.forEach((color, i) => {
    for (let n = 0; n < 3; n++) {
      parts.push(
        toSvg(
          tuft(color, i * 7 + n),
          left + (6.2 + i * 0.62 + n * 0.16) * cell,
          y + (n - 1) * 9,
          cell,
        ),
      );
    }
  });
  return svg(width, height, palette.page, parts);
}

/**
 * Draws the 9 clumps, each in every turn that differs.
 *
 * @param {Palette} palette
 * @returns {string}
 */
function clumpsSheet(palette) {
  const cell = 26;
  const left = 250;
  const top = 96;
  const row = 4 * cell + 22;
  const step = 4 * cell + 34;
  const width = left + 4 * step + 10;
  const height = top + SHAPES.length * row + 10;
  const parts = [
    label(`The 9 clumps, ${palette.name}`, 24, 40, palette.ink, 24, 700),
    label(
      "Each as it comes in, then each turn that differs",
      left,
      78,
      palette.faint,
      12,
    ),
  ];
  SHAPES.forEach((shape, i) => {
    const y = top + i * row;
    parts.push(
      label(SHAPE_NAMES[shape.id], 24, y + 34, palette.ink, 15, 600),
      label(
        `${KIND_NAMES[shape.kind - 1].toLowerCase()} · from level ${arrives(shape)}`,
        24,
        y + 54,
        palette.faint,
        12,
      ),
    );
    distinctTurns(shape).forEach((turn, n) => {
      const [, tall] = extent(shape, turn);
      parts.push(
        clump(
          palette,
          shape,
          turn,
          left + n * step,
          y + ((4 - tall) * cell) / 2,
          cell,
        ),
      );
    });
  });
  return svg(width, height, palette.page, parts);
}

/** How eyes that lack one kind of cone see linear red, green and blue. */
const SIGHT = /** @type {[string, number[][]][]} */ ([
  [
    "Full color",
    [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  ],
  [
    "No red cones",
    [
      [0.152286, 1.052583, -0.204868],
      [0.114503, 0.786281, 0.099216],
      [-0.003882, -0.048116, 1.051998],
    ],
  ],
  [
    "No green cones",
    [
      [0.367322, 0.860646, -0.227968],
      [0.280085, 0.672501, 0.047413],
      [-0.01182, 0.04294, 0.968881],
    ],
  ],
  [
    "No blue cones",
    [
      [1.255528, -0.076749, -0.178779],
      [-0.078411, 0.930809, 0.147602],
      [0.004733, 0.691367, 0.3039],
    ],
  ],
  [
    "No color",
    [
      [0.2126, 0.7152, 0.0722],
      [0.2126, 0.7152, 0.0722],
      [0.2126, 0.7152, 0.0722],
    ],
  ],
]);

/**
 * Returns a color's linear red, green and blue.
 *
 * @param {string} hex
 * @returns {number[]}
 */
function linear(hex) {
  return [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
}

/**
 * Returns a color as eyes of one sort see it.
 *
 * @param {string} hex
 * @param {number[][]} matrix
 * @returns {string}
 */
function seen(hex, matrix) {
  const rgb = linear(hex);
  return `#${matrix
    .map((row) => {
      const v = Math.min(
        1,
        Math.max(0, row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]),
      );
      const s =
        v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
      return Math.round(s * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;
}

/**
 * Returns a color's place in CIE L*a*b*.
 *
 * @param {string} hex
 * @returns {number[]}
 */
function lab(hex) {
  const [r, g, b] = linear(hex);
  const xyz = [
    (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
    0.2126 * r + 0.7152 * g + 0.0722 * b,
    (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883,
  ].map((v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116));
  return [116 * xyz[1] - 16, 500 * (xyz[0] - xyz[1]), 200 * (xyz[1] - xyz[2])];
}

/**
 * Returns a palette as eyes of one sort see it.
 *
 * @param {Palette} palette
 * @param {number[][]} matrix
 * @returns {Palette}
 */
function paletteSeen(palette, matrix) {
  /** @type {Record<string, unknown>} */
  const out = {};
  for (const [key, value] of Object.entries(palette)) {
    out[key] =
      typeof value === "string" && value.startsWith("#")
        ? seen(value, matrix)
        : Array.isArray(value)
          ? value.map((v) => seen(v, matrix))
          : value;
  }
  return /** @type {Palette} */ (/** @type {unknown} */ (out));
}

/**
 * Draws the 6 kinds as each sort of eyes sees them, on both palettes.
 *
 * @returns {string}
 */
function sightSheet() {
  const cell = 64;
  const left = 170;
  const blockTall = SIGHT.length * cell + 50;
  const width = left + 6 * cell + 40;
  const height = 70 + PALETTES.length * blockTall;
  const parts = [];
  PALETTES.forEach((palette, p) => {
    const top = 70 + p * blockTall;
    parts.push(
      `<rect x="0" y="${top - 70 + (p === 0 ? 0 : 20)}" width="${width}" height="${blockTall + (p === 0 ? 20 : 0)}" fill="${palette.page}"/>`,
      label(
        p === 0 ? `The 6 kinds as other eyes see them` : "",
        24,
        40,
        palette.ink,
        22,
        700,
      ),
      label(palette.name, 24, top - 8 + (p === 0 ? 0 : 20), palette.faint, 12),
    );
    SIGHT.forEach(([name, matrix], i) => {
      const view = paletteSeen(palette, matrix);
      const y = top + (p === 0 ? 0 : 20) + (i + 0.5) * cell;
      parts.push(label(name, 24, y + 5, palette.ink, 14, 600));
      for (let kind = 1; kind <= 6; kind++) {
        parts.push(
          toSvg(
            fuzzball(view, kind, {}),
            left + (kind - 0.5) * cell,
            y,
            cell * 0.84,
          ),
        );
      }
    });
  });
  return svg(width, height, "", parts);
}

/**
 * Returns a table of how far apart the 6 kinds' colors stay for each sort
 * of eyes: the closest pair and its distance in L*a*b*.
 *
 * @returns {string}
 */
function sightTable() {
  const lines = [
    "# How far apart the 6 kinds' colors stay",
    "",
    "Written by `make-art.mjs`. Each line gives the 2 kinds whose colors come",
    "closest for one sort of eyes, and how far apart they are in CIE L\\*a\\*b\\*",
    "(the plain 1976 distance). About 2 is the least a careful eye can tell",
    "apart side by side, and a game wants far more. The colors are put",
    "through the matrices of Machado, Oliveira and Fernandes (2009) for eyes",
    "that lack one kind of cone altogether, which is the hardest case. Where",
    "a pair comes close, the 2 kinds' outlines are what tells them apart:",
    "`sight.webp` shows them.",
    "",
    "| Palette | Eyes | Closest pair | Distance |",
    "| --- | --- | --- | --- |",
  ];
  for (const palette of PALETTES) {
    for (const [name, matrix] of SIGHT) {
      const colors = palette.kinds.map((c) => lab(seen(c, matrix)));
      let best = { d: Infinity, a: 0, b: 0 };
      for (let a = 0; a < 6; a++) {
        for (let b = a + 1; b < 6; b++) {
          const d = Math.hypot(...colors[a].map((v, i) => v - colors[b][i]));
          if (d < best.d) best = { d, a, b };
        }
      }
      lines.push(
        `| ${palette.name} | ${name} | ${KIND_NAMES[best.a].toLowerCase()} and ${KIND_NAMES[best.b].toLowerCase()} | ${best.d.toFixed(0)} |`,
      );
    }
  }
  return lines.join("\n");
}

/**
 * Returns a drawing in a unit square as an SVG file of its own.
 *
 * @param {Op[]} ops
 * @param {number} [size]
 * @returns {string}
 */
function piece(ops, size = 128) {
  return svg(size, size, "", [toSvg(ops, size / 2, size / 2, size * 0.92)]);
}

await mkdir(join(here, "svg"), { recursive: true });
for (const palette of PALETTES) {
  const tag = palette === MIDNIGHT ? "midnight" : "felt";
  await sheet(`kinds-${tag}`, kindsSheet(palette));
  await sheet(`clumps-${tag}`, clumpsSheet(palette));
  for (let kind = 1; kind <= 6; kind++) {
    const name = KIND_NAMES[kind - 1].toLowerCase().replace(/[^a-z]+/g, "-");
    await writeFile(
      join(here, "svg", `kind-${kind}-${name}-${tag}.svg`),
      await tidy(piece(fuzzball(palette, kind, {})), "html"),
    );
    await writeFile(
      join(here, "svg", `kind-${kind}-${name}-on-end-${tag}.svg`),
      await tidy(
        piece(fuzzball(palette, kind, { mood: "wide", onEnd: true })),
        "html",
      ),
    );
  }
}
for (const shape of SHAPES) {
  const [wide, tall] = extent(shape, 0);
  const cell = 48;
  await writeFile(
    join(here, "svg", `clump-${shape.id}.svg`),
    await tidy(
      svg(wide * cell, tall * cell, "", [
        clump(MIDNIGHT, shape, 0, 0, 0, cell),
      ]),
      "html",
    ),
  );
}
await writeFile(
  join(here, "svg", "spark.svg"),
  await tidy(piece(spark(MIDNIGHT, 0.4)), "html"),
);
await sheet("sight", sightSheet());
await writeFile(join(here, "sight.md"), await tidy(sightTable(), "markdown"));
console.log("art written");
