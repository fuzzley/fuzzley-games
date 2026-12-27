/**
 * Writes `play.html`: the sketch as one page to play, with the rules, the
 * drawing, the sounds and the words it runs on all inside it.
 *
 * Run it as `node mocks/make-play.mjs`. The page needs no server and no
 * network, so it opens from the file.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { LOOKS, PALETTES, fuzzball, svg } from "../art/fuzz.mjs";
import { tidy } from "../tidy.mjs";
import {
  CONTROLS,
  HELP_SCORE,
  HELP_SECTIONS,
  HELP_TOP,
  KIND_WORDS,
  LABELS,
  NAME,
  SETTINGS,
  SPOKEN,
} from "../words.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");

/** The modules the page runs, each after the ones it imports. */
const MODULES = [
  "levels/flocks.mjs",
  "sketch/exact.mjs",
  "sketch/engine.mjs",
  "art/fuzz.mjs",
  "sound/synth.mjs",
  "sound/sounds.mjs",
  "words.mjs",
  "mocks/view.mjs",
  "mocks/play.mjs",
];

/**
 * Returns a module as a function's body that hands back what it exports, with
 * its imports taken from the modules before it.
 *
 * @param {string} path The module, from the design's folder.
 * @returns {string}
 */
function packed(path) {
  let source = readFileSync(join(root, path), "utf8");
  source = source.replace(/\/\*\*[\s\S]*?\*\//g, "");
  source = source.replace(
    /^import\s*\{([^}]*)\}\s*from\s*"([^"]+)";?[ \t]*$/gm,
    (_, names, from) => {
      const target = relative(root, resolve(root, dirname(path), from));
      if (!MODULES.includes(target))
        throw new Error(
          `${path} imports ${target}, which the page does not hold`,
        );
      const taken = String(names)
        .split(",")
        .map((name) => name.trim().replace(/\s+as\s+/, ": "))
        .filter(Boolean);
      return `const { ${taken.join(", ")} } = M[${JSON.stringify(target)}];`;
    },
  );
  if (/^import\s/m.test(source))
    throw new Error(`${path} has an import the page cannot take`);
  /** @type {string[]} */
  const exported = [];
  source = source.replace(
    /^export\s+(async\s+function|function|const|let)\s+([A-Za-z0-9_$]+)/gm,
    (_, sort, name) => {
      exported.push(name);
      return `${sort} ${name}`;
    },
  );
  if (/^export\s/m.test(source))
    throw new Error(`${path} has an export the page cannot take`);
  return `M[${JSON.stringify(path)}] = (() => {\n${source}\nreturn { ${exported.join(", ")} };\n})();\n`;
}

const palette = PALETTES.midnight;
const inks = { eye: palette.eye, glint: palette.glint };

/**
 * Returns text made safe to put in the page.
 *
 * @param {string} words
 * @returns {string}
 */
function safe(words) {
  return words.replace(/&/g, "&amp;").replace(/</g, "&lt;");
}

const kinds = KIND_WORDS.map(({ kind, name, does }) => {
  const picture = svg(
    fuzzball({
      look: LOOKS[kind],
      color: palette.fur[kind],
      inks,
      mood: "asleep",
    }),
    { x: 22, y: 22, size: 36 },
  );
  return `<li><svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">${picture}</svg><div><b>${safe(name)}</b><br />${safe(does)}</div></li>`;
}).join("\n");

const controls = CONTROLS.map(
  ([does, keys, touch]) =>
    `<tr><th scope="row">${does}</th><td>${safe(keys)}</td><td>${safe(touch)}</td></tr>`,
).join("\n");

const sections = [...HELP_SECTIONS, HELP_SCORE]
  .map(({ lead, words }) => `<p><b>${safe(lead)}</b> ${safe(words)}</p>`)
  .join("\n");

const scores = HELP_SCORE.rows
  .map(
    ([wakes, score]) =>
      `<tr><th scope="row">${safe(wakes)}</th><td>${safe(score)}</td></tr>`,
  )
  .join("\n");

/**
 * Returns a switch of the page, with the line under it where it has one.
 *
 * @param {string} id The switch's id in the page.
 * @param {string} label
 * @param {string} under The line under it, which describes the switch without being part of its name.
 * @returns {string}
 */
function toggle(id, label, under) {
  const described = under ? ` aria-describedby="${id}-note"` : "";
  const note = under
    ? `<p class="note" id="${id}-note">${safe(under)}</p>`
    : "";
  return `<div class="setting"><label><input id="${id}" type="checkbox"${described} /> ${safe(label)}</label>${note}</div>`;
}

/**
 * Returns a switch of the page for one of the design's settings.
 *
 * @param {string} id The switch's id in the page.
 * @param {string} name The setting's name.
 * @param {string} [choice] The choice the switch turns on, where its name does not say.
 * @returns {string}
 */
function setting(id, name, choice) {
  const words = SETTINGS.find((each) => each.name === name);
  if (!words) throw new Error(`no setting "${name}"`);
  const label = choice ? `${words.name}: ${choice}` : words.name;
  return toggle(id, label, words.under);
}

const style = `
  :root {
    color-scheme: dark;
    --page: ${palette.page};
    --text: ${palette.text};
    --edge: ${palette.edge};
    --panel: ${palette.panel};
    --static: ${palette.static};
    --onStatic: ${palette.onStatic};
    --muted: ${palette.muted};
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--page); color: var(--text); font: 15px/1.45 Inter, system-ui, sans-serif; -webkit-tap-highlight-color: transparent; }
  main { margin: 0 auto; padding: 10px 0 40px; min-width: 240px; }
  .bar { display: flex; align-items: center; justify-content: space-between; padding: 6px 4px 6px 12px; border: 1.5px solid var(--edge); border-radius: 18px; }
  h1 { font-size: 19px; margin: 0; }
  h2 { font-size: 22px; margin: 0 0 8px; }
  h3 { font-size: 16px; margin: 26px 0 8px; }
  button { font: inherit; font-weight: 600; color: inherit; background: transparent; border: 1.5px solid var(--edge); border-radius: 999px; min-height: 44px; padding: 0 18px; cursor: pointer; }
  button.lit { background: var(--static); border-color: var(--static); color: var(--onStatic); }
  button:focus-visible, input:focus-visible { outline: 3px solid var(--static); outline-offset: 2px; }
  canvas:focus-visible { outline: 2px solid var(--muted); outline-offset: 2px; }
  .stats { display: flex; justify-content: space-between; padding: 8px 10px; }
  .stats span { display: block; font-size: 12px; opacity: 0.7; }
  .stats b { font-size: 21px; font-variant-numeric: tabular-nums; }
  .stage { position: relative; }
  canvas { display: block; border-radius: 14px; border: 1.5px solid var(--edge); touch-action: none; }
  #card { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(300px, 92%); padding: 22px; text-align: center; border: 1.5px solid var(--edge); border-radius: 22px; background: var(--panel); color: var(--text); }
  #card[hidden] { display: none; }
  #card p { margin: 0 0 4px; opacity: 0.8; }
  #card button { display: block; width: 100%; margin-top: 12px; }
  #line { min-height: 22px; margin: 6px 0; text-align: center; font-weight: 600; opacity: 0.85; }
  .thumb { display: flex; gap: 10px; height: 96px; }
  #strip { flex: 1; display: grid; place-items: center; border: 1.5px dashed var(--edge); border-radius: 18px; opacity: 0.8; touch-action: none; user-select: none; }
  #jolt { width: 34%; border-radius: 18px; font-size: 19px; background: linear-gradient(to top, color-mix(in srgb, var(--static) 35%, transparent) var(--full, 0%), transparent var(--full, 0%)); }
  #jolt.lit { background: var(--static); }
  #said { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  label { display: flex; align-items: center; gap: 10px; min-height: 44px; }
  input[type="checkbox"] { width: 22px; height: 22px; }
  table { border-collapse: collapse; width: 100%; }
  th, td { text-align: left; padding: 7px 4px; border-top: 1px solid var(--edge); }
  ul { list-style: none; padding: 0; margin: 0; }
  li { display: flex; gap: 10px; align-items: center; margin: 6px 0; }
  .note { opacity: 0.7; font-size: 13px; }
  .setting .note { margin: -6px 0 8px 32px; }
  section { padding: 0 6px; }
`;

const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${NAME}: a sketch to play</title>
    <style>${style}</style>
  </head>
  <body>
    <main id="page">
      <header class="bar">
        <h1>${NAME}</h1>
        <button id="pause" type="button">${LABELS.pause}</button>
      </header>
      <div class="stats">
        <div><span>${LABELS.score}</span><b id="score">0</b></div>
        <div><span>${LABELS.wave}</span><b id="wave">1</b></div>
        <div><span>${LABELS.best}</span><b id="best">0</b></div>
      </div>
      <div class="stage">
        <canvas id="sky" tabindex="0" role="application" aria-label="${safe(SPOKEN.board)}"></canvas>
        <div id="card" role="dialog" aria-label="${NAME}" hidden></div>
      </div>
      <p id="line"></p>
      <div class="thumb">
        <div id="strip">&lsaquo;&nbsp; ${LABELS.strip} &nbsp;&rsaquo;</div>
        <button id="jolt" type="button">${LABELS.jolt}</button>
      </div>
      <p id="said" aria-live="polite"></p>
      <section>
        <h3>${LABELS.settings}</h3>
        ${setting("set-sound", "Play sounds")}
        ${setting("set-slow", "Speed", "Slow")}
        ${setting("set-always", "Always spark")}
        ${setting("set-less", "Less motion")}
        ${toggle("set-light", "Classic felt palette", "Shows this page in the other palette.")}
      </section>
      <section id="help">
        <h3>${LABELS.help}</h3>
        <p>${safe(HELP_TOP)}</p>
        <table>
          <tr><td></td><th scope="col">${LABELS.keys}</th><th scope="col">${LABELS.touch}</th></tr>
          ${controls}
        </table>
        <h3>${LABELS.kinds}</h3>
        <ul>
          ${kinds}
        </ul>
        ${sections}
        <table>
          ${scores}
        </table>
        <p class="note">
          This page is a sketch of the design, made to feel the rules with. It is not the game. It leaves out the Buttons and Tap ways to
          slide, the Drag speed setting and the wide layout.
        </p>
      </section>
    </main>
    <script type="module">
const M = {};
${MODULES.map(packed).join("\n")}
    </script>
  </body>
</html>
`;

writeFileSync(
  join(here, "play.html"),
  await tidy(page, join(here, "play.html")),
);
console.log(
  `wrote mocks/play.html, ${Math.round(readFileSync(join(here, "play.html")).length / 1024)} KB`,
);
