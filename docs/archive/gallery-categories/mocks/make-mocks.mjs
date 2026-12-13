#!/usr/bin/env node
/**
 * Draws this design's mocks from the modules in `widgets/`.
 *
 *   node docs/archive/gallery-categories/mocks/make-mocks.mjs [name…]
 *   node docs/archive/gallery-categories/mocks/make-mocks.mjs --widget [name…]
 *
 * Each module is one picture, written as the JSX a Claude Docs widget takes,
 * so the same code draws the mock in the owner's doc and here. A module
 * that names `/* @base *\/` is given `widgets/_base.jsx` in its place, the
 * shapes the pictures share: the fuzzball, each row's mascot, the site's
 * header and a drawing of each game's picture. Before it, a module names
 * the palette it is drawn in, `/* @palette *\/` for Soft pastel or
 * `/* @palette-casino *\/` for Casino night. Each is drawn to a WebP beside
 * this script, on white, with the doc's own text colors stood in for. With
 * `--widget` nothing is drawn: each module is printed as the one line a
 * widget is made from.
 */
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(
  new URL("../../../../frontend/", import.meta.url),
);
/** @type {typeof import("esbuild")} */
const esbuild = require("esbuild");
/** @type {typeof import("sharp")} */
const sharp = require("sharp");

const HERE = import.meta.dirname;
const WIDGETS = join(HERE, "widgets");

/** How many pixels a mock has for each unit of its picture. */
const SCALE = 2;

/** The font the site is set in, then the nearest this machine has. */
const FONT = "Readex Pro, Figtree, Inter, sans-serif";

/**
 * Returns an attribute's name as SVG spells it, from the name JSX gives it.
 *
 * @param {string} name
 * @returns {string}
 */
function attributeName(name) {
  if (name === "viewBox" || name.startsWith("data-")) return name;
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

/**
 * Returns text safe inside an attribute or an element.
 *
 * @param {unknown} text
 * @returns {string}
 */
function escaped(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
}

/**
 * Returns an element as SVG text, as a JSX factory.
 *
 * @param {string} tag
 * @param {Record<string, unknown> | null} props
 * @param {...unknown} children
 * @returns {{ svg: string }}
 */
function h(tag, props, ...children) {
  const attributes = Object.entries(props ?? {})
    .filter(([name, value]) => name !== "key" && value != null)
    .map(([name, value]) => ` ${attributeName(name)}="${escaped(value)}"`)
    .join("");
  const inside = children
    .flat(Infinity)
    .filter((child) => child != null && child !== false)
    .map((child) =>
      typeof child === "object" && "svg" in child ? child.svg : escaped(child),
    )
    .join("");
  return { svg: `<${tag}${attributes}>${inside}</${tag}>` };
}

/**
 * Returns a module's picture as SVG text.
 *
 * @param {string} code The module, as a widget takes it.
 * @returns {Promise<string>}
 */
async function drawn(code) {
  const { code: built } = esbuild.transformSync(code, {
    loader: "jsx",
    jsxFactory: "mockElement",
    format: "esm",
  });
  const address = `data:text/javascript;base64,${Buffer.from(
    `const mockElement = globalThis.mockElement;\n${built}`,
  ).toString("base64")}`;
  const module = await import(address);
  const { svg } = module.default();
  return svg
    .replaceAll("var(--cds-text-primary)", "#16181d")
    .replaceAll("var(--cds-text-secondary)", "#5b6470")
    .replace(
      "<svg ",
      `<svg xmlns="http://www.w3.org/2000/svg" font-family="${FONT}" `,
    );
}

/**
 * Returns a module without the shared parts it never uses, on one line and
 * in single quotes, as a widget's code is sent.
 *
 * @param {string} code
 * @returns {string}
 */
function shaken(code) {
  const { outputFiles } = esbuild.buildSync({
    stdin: { contents: code, loader: "jsx" },
    bundle: true,
    write: false,
    format: "esm",
    jsx: "preserve",
    treeShaking: true,
    minifyWhitespace: true,
    minifySyntax: true,
  });
  const text = outputFiles[0]?.text.trim() ?? "";
  return (
    text
      // Bundled, the module names its picture and exports it by that name.
      .replace(/[,;]stdin_default=|(^|;)var stdin_default=/, ";export default ")
      .replace(/export\{stdin_default as default\};?$/, "")
      .replace(/(^|;)var /g, "$1const ")
      // A line's end is only ever inside JSX here, where it counts for
      // nothing beside a tag or a brace and for one space between words.
      .replace(/(?<=[>}])\s*\n\s*|\s*\n\s*(?=[<{])/g, "")
      .replace(/\s*\n\s*/g, " ")
      // A choice of a number under 1, which the doc's parser takes for an
      // optional chain where the bundler has dropped its zero.
      .replace(/\?\.(?=\d)/g, "?0.")
      // A space between two attributes, which the bundler leaves out.
      .replace(/([}'"])(?=[A-Za-z][\w-]*=[{'"])/g, "$1 ")
      // No string here holds a quote, so every double quote is a string's own.
      .replaceAll('"', "'")
  );
}

Object.assign(globalThis, { mockElement: h });
/** The parts the pictures share, each by the name a module asks for it by. */
const PARTS = ["palette", "palette-casino", "base"].map((part) => ({
  mark: `/* @${part} */`,
  code: readFileSync(join(WIDGETS, `_${part}.jsx`), "utf8").trim(),
}));
/** Whether the modules are printed as widgets rather than drawn. */
const asWidgets = process.argv.includes("--widget");
const asked = process.argv.slice(2).filter((word) => !word.startsWith("--"));
const pictures = readdirSync(WIDGETS)
  .filter((file) => file.endsWith(".jsx") && !file.startsWith("_"))
  .map((file) => file.slice(0, -".jsx".length));
const unknown = asked.filter((name) => !pictures.includes(name));
if (unknown.length > 0) {
  console.error(`No picture is named ${unknown.join(", ")}.`);
  process.exitCode = 1;
}
const names = pictures.filter(
  (name) => asked.length === 0 || asked.includes(name),
);

for (const name of names) {
  const code = PARTS.reduce(
    // A function, so nothing in a part is read as a replacement pattern.
    (text, { mark, code: part }) => text.replace(mark, () => part),
    readFileSync(join(WIDGETS, `${name}.jsx`), "utf8"),
  ).trim();
  if (asWidgets) {
    console.log(shaken(code));
    continue;
  }
  const svg = await drawn(code);
  const width = Number(/viewBox="0 0 (\d+)/.exec(svg)?.[1]);
  await sharp(Buffer.from(svg), { density: 72 * SCALE })
    .resize({ width: width * SCALE })
    .flatten({ background: "#ffffff" })
    .webp({ quality: 88 })
    .toFile(join(HERE, `${name}.webp`));
  console.log(`${name}: ${String(code.length)} characters`);
}
