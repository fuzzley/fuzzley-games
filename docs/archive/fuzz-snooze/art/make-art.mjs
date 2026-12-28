/**
 * Draws the design's sheets and its SVG files from `fuzz.mjs`.
 *
 * Run it as `node art/make-art.mjs`.
 */

/** @import { Mood, Palette, Shape } from "./fuzz.mjs" */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tidy } from "../tidy.mjs";
import { text, webp } from "./picture.mjs";
import {
  LOOKS,
  PALETTES,
  bolt,
  fuzzball,
  spark,
  svg,
  tuft,
  yawn,
} from "./fuzz.mjs";
import { KIND_WORDS } from "../words.mjs";

const here = dirname(fileURLToPath(import.meta.url));

/** How each kind looks, in the few words the sheets show under its name. */
const LOOK_WORDS = /** @type {const} */ ({
  s: "blue, round",
  y: "purple, fringed",
  d: "yellow, top-knot",
  t: "red, spiky",
  k: "green, curly",
});

/** The kinds in the order the sheets show them, with the words for each. */
const KINDS = KIND_WORDS.map(
  ({ kind, name }) => /** @type {const} */ ([kind, name, LOOK_WORDS[kind]]),
);

/**
 * Draws the sheet of every kind and of you, in one palette.
 *
 * @param {Palette} palette
 * @returns {{width: number, height: number, inner: string}}
 */
function sheet(palette) {
  const inks = { eye: palette.eye, glint: palette.glint };
  /** @type {[string, Mood, number, [number, number]][]} */
  const columns = [
    ["Asleep", "asleep", 0, [0, 0]],
    ["Yawning", "squeeze", 0, [0, 0]],
    ["Stirring", "stir", 0.45, [0, 0]],
    ["Woken", "wide", 1, [0, 0]],
    ["Floating off", "smile", 0, [0, 0]],
  ];
  const left = 250;
  const step = 104;
  const top = 150;
  const row = 104;
  let inner = text(
    32,
    52,
    `Sleepyheads and you, ${palette.name}`,
    palette.text,
    30,
    { weight: 700 },
  );
  columns.forEach(([label], index) => {
    inner += text(left + step * index, 96, label, palette.muted, 15, {
      anchor: "middle",
    });
  });
  inner += text(left + step * 5, 96, "Shape alone", palette.muted, 15, {
    anchor: "middle",
  });
  inner += text(
    left + step * 6 + 44,
    96,
    "At 40, 28 and 16 px",
    palette.muted,
    15,
    { anchor: "middle" },
  );
  KINDS.forEach(([kind, name, looks], index) => {
    const y = top + row * index;
    const look = LOOKS[kind];
    const color = palette.fur[kind];
    inner += text(32, y - 2, name, palette.text, 19, { weight: 600 });
    inner += text(32, y + 20, looks, palette.muted, 14);
    columns.forEach(([, mood, frizz], column) => {
      const squash =
        mood === "asleep"
          ? { sx: 1.04, sy: 0.93 }
          : mood === "squeeze"
            ? { sx: 0.95, sy: 1.08 }
            : {};
      inner += svg(fuzzball({ look, color, inks, mood, frizz }), {
        x: left + step * column,
        y,
        size: 84,
        ...squash,
      });
    });
    inner += svg(
      fuzzball({ look, color: palette.shape, inks, faceless: true }),
      { x: left + step * 5, y, size: 84 },
    );
    /** @type {[number, number][]} */
    const sizes = [
      [40, 0],
      [28, 46],
      [16, 80],
    ];
    for (const [size, along] of sizes) {
      inner += svg(fuzzball({ look, color, inks, mood: "asleep" }), {
        x: left + step * 6 + along,
        y,
        size,
      });
    }
  });
  const youY = top + row * 5 + 34;
  inner += text(32, youY - 66, "You", palette.muted, 15);
  /** @type {[string, Mood, number, [number, number]][]} */
  const yours = [
    ["Awake", "open", 0, [0, -0.02]],
    ["Static 1/3", "open", 0.33, [0, -0.02]],
    ["Static 2/3", "open", 0.66, [0, -0.02]],
    ["Static full", "wide", 1, [0, -0.02]],
    ["Drowsy", "stir", 0, [0, 0.01]],
    ["Wide awake", "wide", 0, [0, -0.02]],
  ];
  inner += text(32, youY - 2, "Your fuzzball", palette.text, 19, {
    weight: 600,
  });
  inner += text(32, youY + 20, "pink, two tufts", palette.muted, 14);
  yours.forEach(([label, mood, frizz, gaze], column) => {
    const x = left + step * column;
    const full = frizz >= 1;
    const shapes = full
      ? [
          ...fuzzball({
            look: "tufts",
            color: palette.fur.you,
            inks,
            mood,
            frizz: 0.99,
            gaze,
          }),
        ]
      : fuzzball({
          look: "tufts",
          color: palette.fur.you,
          inks,
          mood,
          frizz,
          gaze,
        });
    inner += svg(shapes, {
      x,
      y: youY,
      size: 84,
      ...(mood === "stir" ? { sx: 1.04, sy: 0.93 } : {}),
    });
    inner += text(x, youY + 66, label, palette.muted, 14, { anchor: "middle" });
  });
  const thingsY = youY + 150;
  inner += text(32, thingsY + 6, "Static", palette.text, 19, { weight: 600 });
  inner += svg(spark(palette.static), { x: left, y: thingsY, size: 70 });
  inner += text(left, thingsY + 58, "A spark", palette.muted, 14, {
    anchor: "middle",
  });
  inner += svg(bolt(-1.6, 0.25, 1.6, -0.25, palette.static, 3, 0.1), {
    x: left + step * 1.9,
    y: thingsY,
    size: 70,
  });
  inner += text(
    left + step * 1.9,
    thingsY + 58,
    "A jolt, running from one to the next",
    palette.muted,
    14,
    { anchor: "middle" },
  );
  inner += svg(yawn(palette.yawn), {
    x: left + step * 4,
    y: thingsY,
    size: 70,
  });
  inner += text(left + step * 4, thingsY + 58, "A yawn", palette.muted, 14, {
    anchor: "middle",
  });
  KINDS.forEach(([kind], index) => {
    inner += svg(tuft(palette.fur[kind]), {
      x: left + step * 5 + index * 34,
      y: thingsY,
      size: 60,
    });
  });
  inner += text(
    left + step * 5 + 68,
    thingsY + 58,
    "Fluff",
    palette.muted,
    14,
    { anchor: "middle" },
  );
  return { width: 1010, height: thingsY + 96, inner };
}

/**
 * Returns a color as its red, green and blue, each from 0 to 1 in linear light.
 *
 * @param {string} hex
 * @returns {[number, number, number]}
 */
function linear(hex) {
  const part = (/** @type {number} */ at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return [part(1), part(3), part(5)];
}

/**
 * Returns a color in linear light as a hex string.
 *
 * @param {[number, number, number]} rgb
 * @returns {string}
 */
function hex(rgb) {
  return `#${rgb
    .map((value) => {
      const clipped = Math.max(0, Math.min(1, value));
      const curved =
        clipped <= 0.0031308
          ? clipped * 12.92
          : 1.055 * clipped ** (1 / 2.4) - 0.055;
      return Math.round(curved * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;
}

/**
 * Returns a color in linear light as CIE L*a*b*.
 *
 * @param {[number, number, number]} rgb
 * @returns {[number, number, number]}
 */
function lab([r, g, b]) {
  const curve = (/** @type {number} */ value) =>
    value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116;
  const x = curve((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = curve(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = curve((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** How 4 kinds of eyes see a color, as matrices over linear light. */
const EYES = /** @type {const} */ ({
  "Full color": [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  "No red cones": [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  "No green cones": [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  "No blue cones": [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  "No color": [
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
    [0.2126, 0.7152, 0.0722],
  ],
});

/**
 * Draws the things of the game as other eyes see them, and measures how far
 * apart their colors stay.
 *
 * @returns {{width: number, height: number, inner: string, md: string}}
 */
function sight() {
  const names = /** @type {const} */ (["s", "y", "d", "t", "k", "you"]);
  let inner = text(
    32,
    52,
    "The kinds as other eyes see them",
    PALETTES.midnight.text,
    30,
    { weight: 700 },
  );
  let md =
    "# How far apart the colors stay\n\nWritten by `node art/make-art.mjs`. Each number is the smallest distance between 2 of the 6 fur colors, or between the spark and the yawn, as that kind of eye sees them. The distance is CIE76: about 2 is the least a good eye can see, and under 10 is hard to tell at a glance. Outline, not color, is what tells the kinds apart.\n\n| Palette | Eyes | Nearest 2 furs | Their distance | Spark and yawn |\n| --- | --- | --- | --- | --- |\n";
  let y = 96;
  for (const palette of [PALETTES.midnight, PALETTES.felt]) {
    inner += `<rect x="0" y="${y - 10}" width="760" height="402" fill="${palette.page}"/>`;
    inner += text(32, y + 22, palette.name, palette.text, 19, { weight: 600 });
    Object.entries(EYES).forEach(([eye, matrix], row) => {
      const see = (/** @type {string} */ color) => {
        const [r, g, b] = linear(color);
        return hex(
          /** @type {[number, number, number]} */ (
            matrix.map((m) => m[0] * r + m[1] * g + m[2] * b)
          ),
        );
      };
      const rowY = y + 74 + row * 68;
      inner += text(32, rowY + 6, eye, palette.muted, 15);
      const inks = { eye: see(palette.eye), glint: palette.glint };
      names.forEach((name, column) => {
        inner += svg(
          fuzzball({
            look: LOOKS[name],
            color: see(palette.fur[name]),
            inks,
            mood: name === "you" ? "open" : "asleep",
          }),
          {
            x: 220 + column * 70,
            y: rowY,
            size: 56,
          },
        );
      });
      inner += svg(spark(see(palette.static)), { x: 660, y: rowY, size: 46 });
      inner += svg(yawn(see(palette.yawn)), { x: 710, y: rowY, size: 46 });
      let least = Infinity;
      let pair = "";
      names.forEach((a, i) => {
        names.slice(i + 1).forEach((b) => {
          const [la, lb] = [
            lab(linear(see(palette.fur[a]))),
            lab(linear(see(palette.fur[b]))),
          ];
          const far = Math.hypot(la[0] - lb[0], la[1] - lb[1], la[2] - lb[2]);
          if (far < least) {
            least = far;
            pair = `${a} and ${b}`;
          }
        });
      });
      const [sp, ya] = [
        lab(linear(see(palette.static))),
        lab(linear(see(palette.yawn))),
      ];
      const apart = Math.hypot(sp[0] - ya[0], sp[1] - ya[1], sp[2] - ya[2]);
      md += `| ${palette.name} | ${eye} | ${pair} | ${Math.round(least)} | ${Math.round(apart)} |\n`;
    });
    y += 402;
  }
  md +=
    "\nThe letters are the kinds: `s` sleepyhead, `y` yawner, `d` deep sleeper, `t` tumbler, `k` sinker, and `you`.\n";
  return { width: 760, height: y - 10, inner, md };
}

for (const [key, palette] of Object.entries(PALETTES)) {
  const drawn = sheet(palette);
  await webp(
    join(here, `kinds-${key}.webp`),
    drawn.width,
    drawn.height,
    drawn.inner,
    palette.page,
  );
  const inks = { eye: palette.eye, glint: palette.glint };
  /** @type {[string, Shape[]][]} */
  const files = [
    ...KINDS.flatMap(([kind]) => [
      /** @type {[string, Shape[]]} */ ([
        `${kind}-asleep`,
        fuzzball({
          look: LOOKS[kind],
          color: palette.fur[kind],
          inks,
          mood: "asleep",
        }),
      ]),
      /** @type {[string, Shape[]]} */ ([
        `${kind}-woken`,
        fuzzball({
          look: LOOKS[kind],
          color: palette.fur[kind],
          inks,
          mood: "wide",
          frizz: 1,
        }),
      ]),
    ]),
    ["you", fuzzball({ look: "tufts", color: palette.fur.you, inks })],
    [
      "you-drowsy",
      fuzzball({ look: "tufts", color: palette.fur.you, inks, mood: "stir" }),
    ],
    ["spark", spark(palette.static)],
    ["yawn", yawn(palette.yawn)],
  ];
  mkdirSync(join(here, "svg"), { recursive: true });
  for (const [name, shapes] of files) {
    const file = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-0.6 -0.6 1.2 1.2">${svg(shapes, { x: 0, y: 0, size: 1 })}</svg>\n`;
    writeFileSync(join(here, "svg", `${name}-${key}.svg`), file);
  }
}
const seen = sight();
await webp(
  join(here, "sight.webp"),
  seen.width,
  seen.height,
  seen.inner,
  PALETTES.midnight.page,
);

/**
 * Returns the contrast of 2 colors as WCAG measures it, from 1 to 21.
 *
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
function contrast(a, b) {
  const light = [a, b].map((color) => {
    const [red, green, blue] = linear(color);
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  });
  const more = Math.max(...light);
  const less = Math.min(...light);
  return Math.round(10 * ((more + 0.05) / (less + 0.05))) / 10;
}

let contrasts =
  "\n## Contrast\n\nWCAG asks 4.5 of words against what is behind them, and 3 of a thing a player has to see. The specks in the sky and the rug's own bands are decoration, and are not held to it.\n\n| Palette | What | Against | Contrast | Asked |\n| --- | --- | --- | --- | --- |\n";
/** @type {string[]} */
const short = [];
for (const palette of Object.values(PALETTES)) {
  /** @type {[string, string, string, number][]} */
  const pairs = [
    ["Words", palette.text, "the page", 4.5],
    ["Words", palette.text, "a panel", 4.5],
    ["Quiet words", palette.muted, "the page", 4.5],
    ["Quiet words", palette.muted, "a panel", 4.5],
    ["The Jolt ready line", palette.static, "the page", 4.5],
    ["Words on a lit button", palette.onStatic, "the static color", 4.5],
    ["A spark", palette.static, "the sky", 3],
    ["A yawn", palette.yawn, "the sky", 3],
    ...Object.entries(palette.fur).flatMap(([kind, fur]) => [
      /** @type {[string, string, string, number]} */ ([
        `Fur, ${kind}`,
        fur,
        "the sky",
        3,
      ]),
      /** @type {[string, string, string, number]} */ ([
        `Fur, ${kind}`,
        fur,
        "the rug",
        3,
      ]),
      /** @type {[string, string, string, number]} */ ([
        `Eyes on fur, ${kind}`,
        palette.eye,
        fur,
        3,
      ]),
    ]),
  ];
  for (const [what, color, against, asked] of pairs) {
    const behind =
      against === "the page"
        ? palette.page
        : against === "a panel"
          ? palette.panel
          : against === "the sky"
            ? palette.sky
            : against === "the rug"
              ? palette.rug
              : against === "the static color"
                ? palette.static
                : against;
    const got = contrast(color, behind);
    if (got < asked)
      short.push(`${palette.name}: ${what} against ${against} is ${got}`);
    contrasts += `| ${palette.name} | ${what} | ${against.startsWith("#") ? "its fur" : against} | ${got} | ${asked} |\n`;
  }
}
contrasts +=
  short.length === 0
    ? "\nEvery pair meets what is asked.\n"
    : `\nShort of what is asked: ${short.join("; ")}.\n`;
writeFileSync(
  join(here, "sight.md"),
  await tidy(seen.md + contrasts, "sight.md"),
);
for (const line of short) console.log(`contrast is short: ${line}`);
console.log("wrote the sheets, sight.md and the SVG files");
