/**
 * Writes the design's pictures: text as SVG, and an SVG picture as a WebP file.
 */

import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { load } from "../tidy.mjs";

const sharp = load("sharp");
const FONT = "Inter, DejaVu Sans, sans-serif";

/**
 * Returns a line of text as SVG.
 *
 * @param {number} x
 * @param {number} y
 * @param {string} words
 * @param {string} color
 * @param {number} size
 * @param {{weight?: number, anchor?: string}} [more]
 * @returns {string}
 */
export function text(
  x,
  y,
  words,
  color,
  size,
  { weight = 400, anchor = "start" } = {},
) {
  return `<text x="${x}" y="${y}" fill="${color}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}">${words.replace(/&/g, "&amp;")}</text>`;
}

/**
 * Writes an SVG picture as a WebP file, at twice its size unless told otherwise.
 *
 * @param {string} path
 * @param {number} width
 * @param {number} height
 * @param {string} inner The picture's contents.
 * @param {string} page The color behind it.
 * @param {number} [scale] How many pixels each unit of the picture gets.
 * @returns {Promise<void>}
 */
export async function webp(path, width, height, inner, page, scale = 2) {
  const picture = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${page}"/>${inner}</svg>`;
  mkdirSync(dirname(path), { recursive: true });
  await sharp(Buffer.from(picture)).webp({ quality: 92 }).toFile(path);
}
