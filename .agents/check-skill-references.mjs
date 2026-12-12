#!/usr/bin/env node
// Checks that the skills, the repository's under `.agents/skills` and each
// workspace's under its own, the agent definitions under `.agents/agents` and
// every `AGENTS.md` still describe the code as it is: every relative markdown
// link resolves, every backticked path exists, every backticked `@fz/…` entry
// is one its library has, and every backticked `name()` is a name the code
// holds. It holds each `AGENTS.md` to its budget of bytes and requires a
// sibling `CLAUDE.md` importing it (outside `.agents/AGENTS.md`, which the
// root's imports as well), holds each skill's description to its cap of
// characters and the commit reviewer's definition to the stamp of the rules
// it condenses, requires each workspace skill to start with its workspace's
// folder name (`<workspace>-`), and fails on any `docs/archive` path
// appearing in a live file under `frontend/` or `.agents/` (outside
// `.agents/AGENTS.md` and this script). Outside CI, it also warns about a
// skill or a definition Claude Code can't load, whose link in the
// `.claude/skills` beside it, or in the repository's `.claude/agents`, is
// missing or leads nowhere.
//
// Usage: node .agents/check-skill-references.mjs

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  AGENT_DEFINITIONS,
  REPO_ROOT,
  agentDefinitions,
  skillBases,
  skillsIn,
} from "./skill-roots.mjs";

/** @import { SkillRoot } from "./skill-roots.mjs" */

// Skills pulled from another project, whose backticked paths point into its
// source tree and whose descriptions are its own to write, so neither is
// checked: the vendored Angular one.
//
// A skill about this repository needs no entry here, so it is checked.
const UPSTREAM_SKILLS = new Set(["angular-developer"]);

// In the repository's skills, a backticked token is treated as a path when it
// starts with one of these. Anything else in backticks is prose, an
// identifier, or a command.
const REPO_PREFIXES = [
  "frontend/",
  "docker-entrypoint.d/",
  ".agents/",
  ".github/",
  "docs/",
];

// Root files worth checking by name, since they are the ones skills cite.
const ROOT_FILES = new Set([
  "Dockerfile",
  "nginx.conf.template",
  "README.md",
  "skills-lock.json",
]);

// What the code's names are read from: the files git tracks, or would, under
// these. A live design's scripts under `docs/` count, since a skill may send
// an agent to run one. An archived one's don't: it keeps the names the code
// had, so it would pass a mention of one the code has since renamed.
const CODE_ROOTS = [
  "frontend",
  "docs",
  ":(exclude)docs/archive",
  ".agents",
  ".github",
  "docker-entrypoint.d",
];

// A file whose names count, by its extension: source, a template, a
// stylesheet or a script. Data and configs call nothing.
const CODE_FILE = /\.(ts|mts|mjs|cjs|js|py|html|scss|sh)$/;

// A backticked token that calls a name with nothing handed in, such as
// `storedSignal()` or `ConfirmService.ask()`: its last name is the one held
// to the code.
const NAME_CALLED = /^(?:[A-Za-z_$][\w$]*\.)*([A-Za-z_$][\w$]*)\(\)$/;

// A backticked token that names a library, or an entry of one, such as
// `@fz/ui/dialog`.
const LIBRARY_ENTRY = /^@fz\/([a-z-]+)(?:\/([\w./-]+))?$/;

/**
 * @typedef {object} Condensed Rules that an agent definition condenses.
 * @property {string} file The `AGENTS.md` that holds them.
 * @property {string} heading Their section's heading.
 * @property {readonly string[]} [bullets] The words that open each bullet
 *   condensed, where that isn't the whole section.
 */

// The agent definition that condenses rules of the `AGENTS.md` files, since
// its agent is given none of them, and the rules it condenses. Its last line
// is a stamp of those rules as it last read them.
const CONDENSER = ".agents/agents/commit-reviewer.md";
/** @type {readonly Condensed[]} */
const CONDENSED = [
  { file: ".agents/AGENTS.md", heading: "Coding Best Practices" },
  { file: ".agents/AGENTS.md", heading: "Writing Documentation" },
  { file: ".agents/AGENTS.md", heading: "Writing Unit Tests" },
  {
    file: ".agents/AGENTS.md",
    heading: "Agent Configuration",
    bullets: [
      "A rule is written once",
      "A skill, an agent definition and an `AGENTS.md` describe code",
    ],
  },
  {
    file: "frontend/AGENTS.md",
    heading: "Workspaces",
    bullets: ["Imports go one way"],
  },
  { file: "frontend/AGENTS.md", heading: "Angular and Sass" },
];

// Folders the search for `AGENTS.md` files never enters: installed packages,
// and what builds and tests write. Hidden folders are skipped too, but for
// `.agents`.
const SKIPPED_FOLDERS = new Set(["node_modules", "dist", "coverage", "public"]);

// Top-level folders whose live files may not cite `docs/archive`.
const LIVE_ROOTS = ["frontend", ".agents"];

// Files allowed to name `docs/archive` because they state or enforce the
// rule against citing it.
const ARCHIVE_REF_EXEMPT = new Set([
  ".agents/AGENTS.md",
  ".agents/check-skill-references.mjs",
]);

// Binary file extensions skipped without reading when scanning for
// `docs/archive` references.
const BINARY_EXTENSIONS = new Set([
  ".gif",
  ".gz",
  ".ico",
  ".jpeg",
  ".jpg",
  ".m4a",
  ".mp3",
  ".ogg",
  ".otf",
  ".pdf",
  ".png",
  ".ttf",
  ".wasm",
  ".wav",
  ".webp",
  ".woff",
  ".woff2",
  ".zip",
]);

// Matches a `docs/archive` path or bare folder citation without matching
// kebab-case siblings such as `docs/archive-policy.md`: parted by slashes or
// backslashes, as an escaped `docs\/archive` is, or built from a string that
// ends at `docs` and the next, which starts at `archive`, as
// `join("docs", "archive")` and `"docs/" + "archive"` are, even where the
// call runs over several lines. A backtick counts as a quote, for a
// template's pieces, so prose that lists `docs`, `archive` as code is
// flagged too.
const ARCHIVE_PATH =
  /(?<![\w-])docs(?:[\\/]+|[\\/]*["'`]\s*[,+]\s*["'`][\\/]*)archive(?![\w-])/;

/**
 * @typedef {object} ArchiveCases Texts a pattern must flag, and texts it must
 *   let by.
 * @property {readonly string[]} flagged The texts it flags.
 * @property {readonly string[]} passed The texts it lets by.
 */

// Texts ARCHIVE_PATH flags, and texts it lets by, each checked as a live
// file is, before the live files are, so a change to it that loses a catch
// fails the lint.
/** @type {Readonly<ArchiveCases>} */
const ARCHIVE_CASES = {
  flagged: [
    "See docs/archive/plan.md.",
    "the docs/archive folder",
    String.raw`const archived = /docs\/archive\//;`,
    String.raw`const plan = "docs\\archive\\plan.md";`,
    'join(root, "docs", "archive", "plan.md")',
    "['docs', 'archive'].join('/')",
    '"docs/" + "archive/plan.md"',
    '"docs" + "/archive"',
    'join(\n  REPO_ROOT,\n  "docs",\n  "archive",\n  "plan.md",\n)',
    "the folders `docs`, `archive` and `src`",
  ],
  passed: [
    "docs/archive-policy.md",
    "mydocs/archive",
    'join("docs", "archived")',
    "docs/operations.md",
  ],
};

// The most bytes each `AGENTS.md` that many workspaces read may hold, by its
// path from the repository's root: the repository's, every workspace's and
// every game's. An agent loads each one whole with the first file it opens
// beneath it.
const SHARED_LAYER_BUDGETS = new Map([
  [".agents/AGENTS.md", 20_000],
  ["frontend/AGENTS.md", 20_000],
  ["frontend/games/AGENTS.md", 12_000],
]);

// The most bytes any other `AGENTS.md` may hold.
const OWN_BUDGET = 8_000;

// The most characters the description in a skill's frontmatter may hold. Every
// request of every agent carries every skill's, in a list that is itself
// capped, so a long one crowds the others out.
const DESCRIPTION_CAP = 400;

/**
 * Returns every markdown file under a directory.
 *
 * @param {string} dir
 * @returns {string[]}
 */
function markdownFilesIn(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return markdownFilesIn(full);
    return entry.name.endsWith(".md") ? [full] : [];
  });
}

/**
 * Returns every `AGENTS.md` under a directory.
 *
 * @param {string} dir
 * @returns {string[]}
 */
function agentsFilesIn(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const hidden = entry.name.startsWith(".") && entry.name !== ".agents";
      return hidden || SKIPPED_FOLDERS.has(entry.name)
        ? []
        : agentsFilesIn(full);
    }
    return entry.name === "AGENTS.md" ? [full] : [];
  });
}

/**
 * Returns every repository-relative file git tracks, or would once added,
 * under the given roots or pathspecs.
 *
 * @param {readonly string[]} roots
 * @returns {string[]}
 */
function gitFilesIn(roots) {
  return execFileSync(
    "git",
    [
      "ls-files",
      "-z",
      "--cached",
      "--others",
      "--exclude-standard",
      "--",
      ...roots,
    ],
    { cwd: REPO_ROOT, encoding: "utf8", maxBuffer: 2 ** 28 },
  )
    .split("\0")
    .filter(Boolean);
}

/**
 * Returns every existing regular non-binary-extension live file under the
 * given roots, following `.gitignore`.
 *
 * @param {readonly string[]} roots
 * @returns {string[]}
 */
function liveFilesIn(roots) {
  /** @type {string[]} */
  const files = [];
  for (const rel of gitFilesIn(roots)) {
    const ext = path.extname(rel).toLowerCase();
    if (BINARY_EXTENSIONS.has(ext)) continue;
    const full = path.join(REPO_ROOT, rel);
    if (!fs.existsSync(full) || !fs.lstatSync(full).isFile()) continue;
    files.push(full);
  }
  return files;
}

/**
 * Adds a problem for each line in a live file under `frontend/` or
 * `.agents/` that references `docs/archive`, outside the files that state
 * or enforce the rule.
 *
 * @param {string} file
 * @param {string[]} problems
 */
function checkArchiveReferences(file, problems) {
  const rel = repoRelative(file);
  if (ARCHIVE_REF_EXEMPT.has(rel)) return;
  const raw = fs.readFileSync(file);
  // Skip binary files whose extension is not in BINARY_EXTENSIONS.
  if (raw.includes(0)) return;
  for (const line of archiveLinesOf(raw.toString("utf8"))) {
    problems.push(`${rel}:${line}: references docs/archive`);
  }
}

/**
 * Returns the number of each line of a text on which a `docs/archive` path
 * that ARCHIVE_PATH matches starts, though the path may run on over the
 * lines after it.
 *
 * @param {string} text
 * @returns {number[]}
 */
function archiveLinesOf(text) {
  const normal = text.replace(/\r\n?/g, "\n");
  /** @type {Set<number>} */
  const lines = new Set();
  for (const match of normal.matchAll(new RegExp(ARCHIVE_PATH, "g"))) {
    lines.add(normal.slice(0, match.index).split("\n").length);
  }
  return [...lines];
}

/**
 * Adds a problem for each of {@link ARCHIVE_CASES} that ARCHIVE_PATH reads
 * otherwise than the case says.
 *
 * @param {string[]} problems
 */
function checkArchivePattern(problems) {
  for (const text of ARCHIVE_CASES.flagged) {
    if (archiveLinesOf(text).length === 0) {
      problems.push(
        `ARCHIVE_PATH lets by a text it must flag: ${JSON.stringify(text)}`,
      );
    }
  }
  for (const text of ARCHIVE_CASES.passed) {
    if (archiveLinesOf(text).length > 0) {
      problems.push(
        `ARCHIVE_PATH flags a text it must let by: ${JSON.stringify(text)}`,
      );
    }
  }
}

/**
 * Returns the folder an `AGENTS.md` cites paths from: its own, or for the
 * repository's `.agents/AGENTS.md`, the repository's root.
 *
 * @param {string} file
 * @returns {string}
 */
function baseOfAgentsFile(file) {
  const dir = path.dirname(file);
  return path.basename(dir) === ".agents" ? path.dirname(dir) : dir;
}

/**
 * Returns whether git ignores a path, as it does what a build or a script
 * writes, which a fresh checkout doesn't have yet.
 *
 * @param {string} candidate
 * @returns {boolean}
 */
function isIgnored(candidate) {
  try {
    execFileSync("git", ["check-ignore", "-q", candidate], {
      cwd: REPO_ROOT,
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns whether a path exists, where its last part may be a `*` glob, as in
 * the Solitaire Collection's atlas page imports.
 *
 * @param {string} candidate
 * @returns {boolean}
 */
function pathExists(candidate) {
  if (!candidate.includes("*")) return fs.existsSync(candidate);

  const dir = path.dirname(candidate);
  if (!fs.existsSync(dir)) return false;
  const pattern = new RegExp(
    `^${path
      .basename(candidate)
      .replace(/[.+^${}()|[\]\\]/g, "\\$&")
      .replace(/\*/g, ".*")}$`,
  );
  return fs.readdirSync(dir).some((name) => pattern.test(name));
}

/**
 * Returns the folders a backticked token may be a path in, none if it is
 * prose, an identifier or a command.
 *
 * The repository's skills and `AGENTS.md` cite paths from its root. A
 * workspace's cite paths from the workspace's folder, when the first part
 * names something at its top level (`src/`, `vite.config.ts`), or from the
 * repository's root. Where both readings fit, as `.agents/` and `docs/` can,
 * either folder may hold it.
 *
 * @param {string} candidate
 * @param {string} base The folder the file cites paths from.
 * @param {Set<string>} topLevel The names at the top of that folder.
 * @returns {string[]}
 */
function foldersOfPath(candidate, base, topLevel) {
  const folders = [];
  if (base !== REPO_ROOT && topLevel.has(candidate.split("/")[0] ?? "")) {
    folders.push(base);
  }
  if (
    REPO_PREFIXES.some((prefix) => candidate.startsWith(prefix)) ||
    ROOT_FILES.has(candidate)
  ) {
    folders.push(REPO_ROOT);
  }
  return folders;
}

/**
 * Adds a problem for each relative link in a file that leads nowhere: a
 * markdown link's target, or a `./` or `../` path to a markdown file anywhere
 * in the text.
 *
 * @param {string} file
 * @param {string} text The file's contents.
 * @param {string[]} problems
 */
function checkRelativeLinks(file, text, problems) {
  const dir = path.dirname(file);
  const targets = [
    ...[...text.matchAll(/\]\(([^)\s]+)\)/g)].map(([, target]) => target),
    ...[...text.matchAll(/(\.\.?\/[A-Za-z0-9_./-]+\.md)/g)].map(
      ([, target]) => target,
    ),
  ];
  for (const target of new Set(targets)) {
    // An address, an anchor on the same page, a path from a server's root or
    // a placeholder, none of which is a file here.
    if (!target || /^([a-z][a-z0-9+.-]*:|#|\/)|[<{]/i.test(target)) continue;
    const link = target.replace(/#.*$/, "");
    if (!fs.existsSync(path.resolve(dir, link))) {
      problems.push(
        `${path.relative(REPO_ROOT, file)}: broken link -> ${target}`,
      );
    }
  }
}

/**
 * Adds a problem for each backticked path in a file that does not exist.
 *
 * @param {string} file
 * @param {string} text The file's contents.
 * @param {string} base The folder the file cites paths from.
 * @param {string[]} problems
 */
function checkPaths(file, text, base, problems) {
  const topLevel = new Set(fs.readdirSync(base));
  for (const [, token = ""] of text.matchAll(/`([^`\n]+)`/g)) {
    const candidate = token.trim().replace(/[.,;:)]+$/, "");
    // Skip prose and placeholder paths -- `src/games/<variant>/` names a
    // shape, not a file, and is meant to stand for any of them.
    if (/[\s<>]/.test(candidate)) continue;
    const folders = foldersOfPath(candidate, base, topLevel);
    if (folders.length === 0) continue;

    const paths = folders.map((folder) => path.join(folder, candidate));
    if (!paths.some((full) => pathExists(full) || isIgnored(full))) {
      problems.push(
        `${path.relative(REPO_ROOT, file)}: no such path -> ${candidate}`,
      );
    }
  }
}

/**
 * Returns every name the code holds: each identifier in a file of code that
 * git tracks, or would once it is added.
 *
 * @returns {Set<string>}
 */
function namesInCode() {
  const files = gitFilesIn(CODE_ROOTS).filter((file) => CODE_FILE.test(file));
  /** @type {Set<string>} */
  const names = new Set();
  for (const file of files) {
    const full = path.join(REPO_ROOT, file);
    // A file git still lists and the working tree has lost holds no name.
    if (!fs.existsSync(full)) continue;
    for (const [name] of fs
      .readFileSync(full, "utf8")
      .matchAll(/[A-Za-z_$][\w$]*/g)) {
      names.add(name);
    }
  }
  return names;
}

/**
 * Adds a problem for each backticked `name()` in a file whose name the code
 * doesn't hold, as one renamed or removed since.
 *
 * A name the code still holds anywhere passes, in a comment as in a call, so
 * this catches the name that is gone, not the one that moved.
 *
 * @param {string} file
 * @param {string} text The file's contents.
 * @param {ReadonlySet<string>} names Every name the code holds.
 * @param {string[]} problems
 */
function checkNames(file, text, names, problems) {
  for (const [, token = ""] of text.matchAll(/`([^`\n]+)`/g)) {
    const name = NAME_CALLED.exec(token.trim())?.[1];
    if (name !== undefined && !names.has(name)) {
      problems.push(
        `${path.relative(REPO_ROOT, file)}: no such name in the code -> ${token}`,
      );
    }
  }
}

/** @typedef {Record<string, unknown>} Exports A `package.json`'s `exports`. */

/** @type {Map<string, Exports | undefined>} */
const exportsRead = new Map();

/**
 * Returns the `exports` of a library's `package.json`, read once, or
 * undefined where it has none.
 *
 * @param {string} folder The library's folder.
 * @returns {Exports | undefined}
 */
function exportsOf(folder) {
  if (!exportsRead.has(folder)) {
    /** @type {{exports?: Exports}} */
    const manifest = JSON.parse(
      fs.readFileSync(path.join(folder, "package.json"), "utf8"),
    );
    exportsRead.set(folder, manifest.exports);
  }
  return exportsRead.get(folder);
}

/**
 * Returns whether a library has an entry: one its `package.json` exports
 * whose file is there, or, in a library that exports nothing by name, any
 * path inside it.
 *
 * @param {string} folder The library's folder.
 * @param {string} entry The entry's path from the library's name, such as
 *   `view/aiming`.
 * @returns {boolean}
 */
function hasEntry(folder, entry) {
  const exported = exportsOf(folder);
  if (exported === undefined) return fs.existsSync(path.join(folder, entry));

  const wanted = `./${entry}`;
  for (const [key, target] of Object.entries(exported)) {
    const [before = "", after] = key.split("*");
    /** @type {string} */
    let starred;
    if (after === undefined) {
      if (key !== wanted) continue;
      starred = "";
    } else {
      const fits =
        wanted.length > before.length + after.length &&
        wanted.startsWith(before) &&
        wanted.endsWith(after);
      if (!fits) continue;
      starred = wanted.slice(before.length, wanted.length - after.length);
    }
    // A target is a path, or a path for each condition, such as `sass`.
    const targets =
      typeof target === "string" ? [target] : Object.values(target ?? {});
    if (
      targets.some(
        (to) =>
          typeof to === "string" &&
          fs.existsSync(path.join(folder, to.replaceAll("*", starred))),
      )
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Adds a problem for each backticked `@fz/…` in a file that names a library
 * that isn't there, or an entry its library doesn't have.
 *
 * @param {string} file
 * @param {string} text The file's contents.
 * @param {string[]} problems
 */
function checkEntries(file, text, problems) {
  for (const [, token = ""] of text.matchAll(/`([^`\n]+)`/g)) {
    const candidate = token.trim().replace(/[.,;:)]+$/, "");
    const [, library, entry] = LIBRARY_ENTRY.exec(candidate) ?? [];
    if (library === undefined) continue;
    const folder = path.join(REPO_ROOT, "frontend", "lib", library);
    const there =
      fs.existsSync(path.join(folder, "package.json")) &&
      (entry === undefined || hasEntry(folder, entry));
    if (!there) {
      problems.push(
        `${path.relative(REPO_ROOT, file)}: no such library entry -> ${candidate}`,
      );
    }
  }
}

/**
 * Returns a section of a Markdown file, from its `## ` heading to the next
 * one, or undefined where the file has no such heading.
 *
 * @param {string} text The file's contents.
 * @param {string} heading
 * @returns {string | undefined}
 */
function sectionOf(text, heading) {
  const lines = text.split("\n");
  const start = lines.indexOf(`## ${heading}`);
  if (start < 0) return undefined;
  const length = lines.slice(start + 1).findIndex((line) => /^## /.test(line));
  return lines
    .slice(start, length < 0 ? undefined : start + 1 + length)
    .join("\n");
}

/**
 * Returns the bullet of a section that opens with the words given, down to
 * the next bullet, or undefined where the section has none.
 *
 * @param {string} section
 * @param {string} opening The bullet's first words, inside its `**`.
 * @returns {string | undefined}
 */
function bulletOf(section, opening) {
  const lines = section.split("\n");
  const start = lines.findIndex((line) => line.startsWith(`- **${opening}`));
  if (start < 0) return undefined;
  // A blank line may part a bullet's paragraphs, each of them indented.
  const length = lines
    .slice(start + 1)
    .findIndex((line) => line !== "" && !line.startsWith("  "));
  return lines
    .slice(start, length < 0 ? undefined : start + 1 + length)
    .join("\n");
}

/**
 * Adds a problem where the rules the commit reviewer's definition condenses
 * are no longer the ones its stamp was taken from, one of them is gone, or
 * the definition doesn't end with a stamp.
 *
 * The stamp is a hash of the rules' words, so a paragraph wrapped another
 * way keeps it.
 *
 * @param {string[]} problems
 */
function checkCondensed(problems) {
  const hash = createHash("sha256");
  for (const { file, heading, bullets } of CONDENSED) {
    const text = fs.readFileSync(path.join(REPO_ROOT, file), "utf8");
    const section = sectionOf(text, heading);
    const rules =
      section === undefined
        ? [undefined]
        : (bullets?.map((opening) => bulletOf(section, opening)) ?? [section]);
    for (const [index, rule] of rules.entries()) {
      if (rule === undefined) {
        const lost = section === undefined ? "" : `"${bullets?.[index]}" of `;
        problems.push(
          `${CONDENSER}: condenses ${lost}"${heading}", which ${file} no longer has`,
        );
        return;
      }
      hash.update(`${rule.replace(/\s+/g, " ").trim()}\n`);
    }
  }
  const stamp = `<!-- rules: ${hash.digest("hex").slice(0, 12)} -->`;
  const definition = fs.readFileSync(path.join(REPO_ROOT, CONDENSER), "utf8");
  const held = definition.match(/<!-- rules: [0-9a-f]{12} -->/g)?.at(-1);
  if (held === undefined) {
    problems.push(`${CONDENSER}: has no stamp. End it with ${stamp}`);
    return;
  }
  if (!definition.trimEnd().endsWith(held)) {
    problems.push(`${CONDENSER}: its stamp is not its last line`);
  }
  if (held !== stamp) {
    const rules = CONDENSED.map(
      ({ file, heading, bullets }) =>
        `${file}, ${heading}${bullets ? ` ("${bullets.join('", "')}")` : ""}`,
    ).join("; ");
    problems.push(
      `${CONDENSER}: a rule it condenses has changed. Read them again (${rules}), bring its own rules in line, then end it with ${stamp}`,
    );
  }
}

/**
 * Returns a path relative to the repository root with `/` separators.
 *
 * @param {string} file
 * @returns {string}
 */
function repoRelative(file) {
  return path.relative(REPO_ROOT, file).split(path.sep).join("/");
}

/**
 * Adds a problem for an `AGENTS.md` that holds more bytes than its budget.
 *
 * @param {string} file
 * @param {string} text The file's contents.
 * @param {string[]} problems
 */
function checkSize(file, text, problems) {
  const name = repoRelative(file);
  const budget = SHARED_LAYER_BUDGETS.get(name) ?? OWN_BUDGET;
  const size = Buffer.byteLength(text);
  if (size > budget) {
    problems.push(`${name}: ${size} bytes, over its budget of ${budget}`);
  }
}

/**
 * Adds a problem for an `AGENTS.md` that has no sibling `CLAUDE.md` importing
 * it (`@AGENTS.md`), and for the repository root's where it doesn't import
 * `.agents/AGENTS.md` as well, which has no sibling of its own.
 *
 * @param {string} file
 * @param {string[]} problems
 */
function checkSiblingClaude(file, problems) {
  const rel = repoRelative(file);
  if (rel === ".agents/AGENTS.md") return;
  const dir = path.dirname(file);
  const claudeFile = path.join(dir, "CLAUDE.md");
  const claudeRel = repoRelative(claudeFile);
  const expected =
    dir === REPO_ROOT ? ["@AGENTS.md", "@.agents/AGENTS.md"] : ["@AGENTS.md"];
  if (!fs.existsSync(claudeFile)) {
    problems.push(
      `${rel}: missing sibling ${claudeRel} importing ${expected.join(" and ")}`,
    );
    return;
  }
  const lines = fs
    .readFileSync(claudeFile, "utf8")
    .replace(/^\uFEFF/, "")
    .split(/\r\n?|\n/)
    .map((line) => line.trim());
  for (const wanted of expected) {
    if (!lines.includes(wanted)) {
      problems.push(`${claudeRel}: missing ${wanted} import`);
    }
  }
}

/**
 * Returns the frontmatter of a `SKILL.md` with Unix line endings, or undefined
 * where the file has none.
 *
 * @param {string} text The `SKILL.md`'s contents.
 * @returns {string | undefined}
 */
function frontmatterOf(text) {
  // As a checkout has it, whatever wrote the working tree's copy.
  const unix = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  return /^---\n(.*?)\n---/s.exec(unix)?.[1];
}

/**
 * Returns the `name` in a skill's frontmatter, or undefined where none is set.
 *
 * @param {string} text The `SKILL.md`'s contents.
 * @returns {string | undefined}
 */
function skillNameOf(text) {
  return /^name:[ \t]*(.+?)[ \t]*$/m
    .exec(frontmatterOf(text) ?? "")?.[1]
    ?.replace(/^(["'])(.*)\1$/, "$2");
}

/**
 * Adds a problem for a per-workspace skill whose folder name does not start
 * with its workspace's folder name (`<workspace>-`).
 *
 * @param {SkillRoot} root
 * @param {string} skillName
 * @param {string[]} problems
 */
function checkSkillPrefix(root, skillName, problems) {
  if (root.base === REPO_ROOT) return;
  const workspace = path.basename(root.base);
  if (skillName.startsWith(`${workspace}-`)) return;
  const skillRel = repoRelative(path.join(root.skills, skillName));
  problems.push(
    `${skillRel}: workspace skill name must start with "${workspace}-"`,
  );
}

/**
 * Adds a problem for a per-workspace `SKILL.md` whose frontmatter `name` does
 * not match its skill folder's name.
 *
 * @param {SkillRoot} root
 * @param {string} skillName
 * @param {string} file The skill's `SKILL.md`.
 * @param {string} text The file's contents.
 * @param {string[]} problems
 */
function checkSkillFrontmatterName(root, skillName, file, text, problems) {
  if (root.base === REPO_ROOT) return;
  const declared = skillNameOf(text);
  if (declared === skillName) return;
  problems.push(
    `${repoRelative(file)}: frontmatter name "${declared ?? ""}" does not match folder "${skillName}"`,
  );
}

/**
 * Returns the description in a skill's frontmatter as one line, or undefined
 * where the file has no frontmatter or the frontmatter no description.
 *
 * @param {string} text The `SKILL.md`'s contents.
 * @returns {string | undefined}
 */
function descriptionOf(text) {
  // Up to the next key, so a description folded over several lines counts
  // whole.
  const value = /^description:(.*?)(?=\n[\w-]+:|$(?![^]))/ms.exec(
    frontmatterOf(text) ?? "",
  )?.[1];
  return value
    ?.replace(/^\s*[>|][1-9+-]*[ \t]*(#.*)?\n/, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(["'])(.*)\1$/, "$2");
}

/**
 * Adds a problem for a skill whose description is missing or over the cap.
 *
 * @param {string} file The skill's `SKILL.md`.
 * @param {string} text The file's contents.
 * @param {string[]} problems
 */
function checkDescription(file, text, problems) {
  const name = repoRelative(file);
  const description = descriptionOf(text);
  if (!description) {
    problems.push(`${name}: no description in its frontmatter`);
    return;
  }
  const size = [...description].length;
  if (size > DESCRIPTION_CAP) {
    problems.push(
      `${name}: a description of ${size} characters, over the cap of ${DESCRIPTION_CAP}`,
    );
  }
}

/**
 * Returns where a path leads once every link on the way is followed, or
 * null if it leads nowhere.
 *
 * @param {string} candidate
 * @returns {string | null}
 */
function realPath(candidate) {
  try {
    return fs.realpathSync(candidate);
  } catch {
    return null;
  }
}

/**
 * Returns a warning for each skill or agent definition that Claude Code
 * can't load: one its folder of links has no link to, and a link there that
 * leads nowhere, such as one to a skill since renamed.
 *
 * @param {string} links The folder of links, a `.claude/skills` or the
 *   repository's `.claude/agents`.
 * @param {string} sources The folder the links lead into.
 * @param {string[]} names The skills' or the definitions' names there.
 * @param {string} noun What a name is: a skill, or a definition.
 * @returns {string[]}
 */
function linkWarnings(links, sources, names, noun) {
  const where = (/** @type {string} */ name) =>
    path.relative(REPO_ROOT, path.join(links, name));
  const unlinked = names
    .filter(
      (name) =>
        realPath(path.join(links, name)) !== realPath(path.join(sources, name)),
    )
    .map((name) => `${where(name)}: no link to the ${noun}`);
  const dangling = fs.existsSync(links)
    ? fs
        .readdirSync(links)
        .filter(
          (name) =>
            !names.includes(name) &&
            fs.lstatSync(path.join(links, name)).isSymbolicLink() &&
            realPath(path.join(links, name)) === null,
        )
        .map((name) => `${where(name)}: leads nowhere`)
    : [];
  return [...unlinked, ...dangling];
}

/**
 * Returns the warnings for a folder's skills, against the `.claude/skills`
 * beside them: for a folder with no skill, a link left there that leads
 * nowhere.
 *
 * @param {SkillRoot} root
 * @returns {string[]}
 */
function skillWarnings(root) {
  const links = path.join(root.base, ".claude", "skills");
  return linkWarnings(links, root.skills, skillsIn(root.skills), "skill");
}

/**
 * Returns the warnings for the agent definitions, against the repository's
 * `.claude/agents`, where a session started inside the repository finds
 * them.
 *
 * @returns {string[]}
 */
function definitionWarnings() {
  const links = path.join(REPO_ROOT, ".claude", "agents");
  return linkWarnings(
    links,
    AGENT_DEFINITIONS,
    agentDefinitions(),
    "definition",
  );
}

/** @type {string[]} */
const problems = [];
/** @type {string[]} */
const longDescriptions = [];
/** @type {string[]} */
const skillNameProblems = [];
const bases = skillBases();
const names = namesInCode();
for (const root of bases.filter((base) => fs.existsSync(base.skills))) {
  for (const entry of fs.readdirSync(root.skills, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillDir = path.join(root.skills, entry.name);
    if (!UPSTREAM_SKILLS.has(entry.name)) {
      checkSkillPrefix(root, entry.name, skillNameProblems);
    }

    for (const file of markdownFilesIn(skillDir)) {
      const text = fs.readFileSync(file, "utf8");
      checkRelativeLinks(file, text, problems);
      if (!UPSTREAM_SKILLS.has(entry.name)) {
        checkPaths(file, text, root.base, problems);
        checkNames(file, text, names, problems);
        checkEntries(file, text, problems);
        if (file === path.join(skillDir, "SKILL.md")) {
          checkDescription(file, text, longDescriptions);
          checkSkillFrontmatterName(
            root,
            entry.name,
            file,
            text,
            skillNameProblems,
          );
        }
      }
    }
  }
}
for (const name of agentDefinitions()) {
  const file = path.join(AGENT_DEFINITIONS, name);
  const text = fs.readFileSync(file, "utf8");
  checkRelativeLinks(file, text, problems);
  checkPaths(file, text, REPO_ROOT, problems);
  checkNames(file, text, names, problems);
  checkEntries(file, text, problems);
}
/** @type {string[]} */
const outdated = [];
checkCondensed(outdated);
/** @type {string[]} */
const oversized = [];
/** @type {string[]} */
const claudeProblems = [];
for (const file of agentsFilesIn(REPO_ROOT)) {
  const text = fs.readFileSync(file, "utf8");
  checkRelativeLinks(file, text, problems);
  checkPaths(file, text, baseOfAgentsFile(file), problems);
  checkNames(file, text, names, problems);
  checkEntries(file, text, problems);
  checkSize(file, text, oversized);
  checkSiblingClaude(file, claudeProblems);
}
/** @type {string[]} */
const archiveProblems = [];
checkArchivePattern(archiveProblems);
for (const file of liveFilesIn(LIVE_ROOTS)) {
  checkArchiveReferences(file, archiveProblems);
}

// CI has no `.claude`, which is machine-local.
if (!process.env["CI"]) {
  const warnings = [...bases.flatMap(skillWarnings), ...definitionWarnings()];
  if (warnings.length) {
    console.warn(
      `Claude Code can't load ${warnings.length} skill or agent link(s); run node .agents/link-claude-skills.mjs:
`,
    );
    for (const warning of warnings) console.warn(`  ${warning}`);
    console.warn("");
  }
}

let failed = false;
if (problems.length) {
  failed = true;
  console.error(`Reference check failed (${problems.length}):\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  console.error(
    "\nA skill, an agent definition or an AGENTS.md that names a path, an entry or a name() which does not exist will be followed anyway.",
  );
}
if (outdated.length) {
  if (failed) console.error("");
  failed = true;
  console.error("Condensed rules check failed:\n");
  for (const problem of outdated) console.error(`  ${problem}`);
  console.error(
    "\nThe commit reviewer is given no AGENTS.md, so a rule its definition doesn't hold is one no review checks.",
  );
}
if (oversized.length) {
  if (failed) console.error("");
  failed = true;
  console.error(`AGENTS.md size check failed (${oversized.length}):\n`);
  for (const problem of oversized) console.error(`  ${problem}`);
  console.error(
    "\nAn AGENTS.md holds rules alone. Cut what a doc comment, a check or a skill already says, or move a task's steps into a skill.",
  );
}
if (claudeProblems.length) {
  if (failed) console.error("");
  failed = true;
  console.error(`CLAUDE.md sibling check failed (${claudeProblems.length}):\n`);
  for (const problem of claudeProblems) console.error(`  ${problem}`);
  console.error(
    "\nEvery AGENTS.md outside .agents/AGENTS.md needs a sibling CLAUDE.md importing it, and the root's imports .agents/AGENTS.md too, since Claude Code reads no AGENTS.md.",
  );
}
if (skillNameProblems.length) {
  if (failed) console.error("");
  failed = true;
  console.error(
    `Workspace skill naming check failed (${skillNameProblems.length}):\n`,
  );
  for (const problem of skillNameProblems) console.error(`  ${problem}`);
  console.error(
    "\nA skill in a workspace's .agents/skills/ must start with its workspace's folder name (<workspace>-).",
  );
}
if (longDescriptions.length) {
  if (failed) console.error("");
  failed = true;
  console.error(
    `Skill description check failed (${longDescriptions.length}):\n`,
  );
  for (const problem of longDescriptions) console.error(`  ${problem}`);
  console.error(
    "\nA description goes out with every request. Say the task, then `Triggers on:` and the words that call for it.",
  );
}
if (archiveProblems.length) {
  if (failed) console.error("");
  failed = true;
  console.error(
    `Archived plan reference check failed (${archiveProblems.length}):\n`,
  );
  for (const problem of archiveProblems) console.error(`  ${problem}`);
  console.error(
    "\nNothing live under frontend/ or .agents/ may import, read, run or cite docs/archive/.",
  );
}
if (failed) {
  process.exit(1);
}

console.log("Skill, agent definition and AGENTS.md references OK.");
console.log(
  "Every AGENTS.md is within its budget and has a sibling CLAUDE.md.",
);
console.log("Every workspace skill starts with its workspace's name.");
console.log("Every skill's description is within its cap.");
console.log(
  "The commit reviewer's rules carry the stamp of those they condense.",
);
console.log(
  "No live file under frontend/ or .agents/ references docs/archive.",
);
