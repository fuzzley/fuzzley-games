#!/usr/bin/env node
/**
 * Prints each palette's shelf tints and how well the page's words read on them.
 *
 *   node docs/archive/gallery-categories/row-colors.mjs
 *
 * A shelf's tint is its row's hue mixed into the palette's raised panel, as
 * `color-mix(in srgb, <hue> <share>, var(--fz-panel-raised))` would paint it.
 * The palettes' own roles are copied from
 * `frontend/lib/style/src/tokens/_palettes.scss`; the four hues are this
 * design's.
 */

/**
 * @typedef {object} Palette
 * @property {string} name
 * @property {number} share How much of a hue its tint holds, from 0 to 1.
 * @property {string} raised The palette's `panel-raised`.
 * @property {string} text
 * @property {string} muted
 * @property {string} accent
 * @property {Record<string, string>} hues Each row's hue, by its name.
 */

/** @type {readonly Palette[]} */
const PALETTES = [
  {
    name: "Classic felt",
    share: 0.14,
    raised: "#ffffff",
    text: "#1b1f24",
    muted: "#5d6672",
    accent: "#2f7d4f",
    hues: {
      violet: "#6d3fc8",
      green: "#2f7d4f",
      blue: "#2f6fd0",
      coral: "#d9552f",
    },
  },
  {
    name: "Soft pastel",
    share: 0.14,
    raised: "#ffffff",
    text: "#2b2240",
    muted: "#6a6080",
    accent: "#6d3fc8",
    hues: {
      violet: "#6d3fc8",
      green: "#348275",
      blue: "#3a6fd8",
      coral: "#e8603f",
    },
  },
  {
    name: "Casino night",
    share: 0.1,
    raised: "#1f272e",
    text: "#eceff1",
    muted: "#9aa5af",
    accent: "#e0b13a",
    hues: {
      violet: "#a487f0",
      green: "#4fbf8a",
      blue: "#5b9bf5",
      coral: "#f0774f",
    },
  },
  {
    name: "Midnight blue",
    share: 0.1,
    raised: "#1a2c48",
    text: "#e6edf7",
    muted: "#93a4bd",
    accent: "#4cc3ff",
    hues: {
      violet: "#b095ff",
      green: "#58c9a3",
      blue: "#6aa8ff",
      coral: "#ff8a66",
    },
  },
];

/**
 * Returns a color's red, green and blue, each from 0 to 255.
 *
 * @param {string} hex
 * @returns {number[]}
 */
function channels(hex) {
  return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
}

/**
 * Returns a share of one color mixed into another, as a hex color.
 *
 * @param {string} hue
 * @param {number} share
 * @param {string} base
 * @returns {string}
 */
function mixed(hue, share, base) {
  const under = channels(base);
  return `#${channels(hue)
    .map((value, at) =>
      Math.round(value * share + (under.at(at) ?? 0) * (1 - share))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/**
 * Returns a color's relative luminance, as WCAG defines it.
 *
 * @param {string} hex
 * @returns {number}
 */
function luminance(hex) {
  const [red = 0, green = 0, blue = 0] = channels(hex).map((value) => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/**
 * Returns the contrast between two colors, as a label to 2 decimals, so a
 * ratio just under 4.5 doesn't round up to it.
 *
 * @param {string} one
 * @param {string} other
 * @returns {string}
 */
function contrast(one, other) {
  const [dark = 0, light = 0] = [luminance(one), luminance(other)].sort(
    (a, b) => a - b,
  );
  return ((light + 0.05) / (dark + 0.05)).toFixed(2);
}

for (const palette of PALETTES) {
  console.log(
    `\n${palette.name}, ${String(Math.round(palette.share * 100))}% of the hue`,
  );
  console.log("| Hue | Color | Tint | Text | Muted | Accent | Fuzzball |");
  console.log("| --- | --- | --- | --- | --- | --- | --- |");
  for (const [name, hue] of Object.entries(palette.hues)) {
    const tint = mixed(hue, palette.share, palette.raised);
    console.log(
      `| ${[
        name,
        hue,
        tint,
        contrast(palette.text, tint),
        contrast(palette.muted, tint),
        contrast(palette.accent, tint),
        contrast(hue, tint),
      ].join(" | ")} |`,
    );
  }
}
