// The stand-ins that let every layer run before the one it stands in for is
// whole. Each is marked in its doc comment, "Stand-in (V1):" and what it
// stands in for, with the package that replaces it. An owner who replaces
// one strikes it from STAND_INS_LEFT here; the orchestrator lists G1 in
// GATES_PASSED as the build passes it, and from then this spec fails while
// any is left.

import { readFileSync, readdirSync } from "node:fs";
import { join, sep } from "node:path";

/** The game's folder, which the stand-ins' files are named from. */
const GAME = join(import.meta.dirname, "..", "..");

/** Each stand-in left, as the package that replaces it and its file, a line for each. */
const STAND_INS_LEFT: readonly string[] = [
  "R1 src/rules/beats/beats.ts",
  "R1 src/rules/game/game.ts",
  "R1 src/rules/game/shown.ts",
  "R1 src/rules/timing.ts",
  "R2 src/rules/play/field.ts",
  "A1 src/view/art/frames.ts",
  "V1 src/view/board/frame.ts",
  "V1 src/view/board/layout.ts",
  "V2 src/view/timeline/feel.ts",
  "V2 src/view/timeline/sample.ts",
  "V2 src/view/timeline/timeline.ts",
  "V3 src/view/life/moods.ts",
  "V3 src/view/life/moods.ts",
  "S1 src/scene/fuzz_dump_scene.ts",
  "U2 src/app/app.component.ts",
  "U2 src/app/app.component.ts",
  "U2 src/app/play/game.service.ts",
  "U3 src/app/bar/waiting.component.ts",
  "U4 src/app/app.component.ts",
];

/** The build's gates passed, such as "G1". */
const GATES_PASSED: readonly string[] = [];

/** What marks a stand-in, and names the package that replaces it. */
const MARK = /Stand-in \(([A-Z][0-9])\):/g;

/** Returns each stand-in marked in the game's code, as its package and its file, in order. */
function standInsMarked(): readonly string[] {
  const src = join(GAME, "src");
  return readdirSync(src, { recursive: true, encoding: "utf8" })
    .map((file) => file.split(sep))
    .filter(isCode)
    .flatMap((parts) =>
      [...readFileSync(join(src, ...parts), "utf8").matchAll(MARK)].map(
        ([, owner]) => `${owner ?? ""} src/${parts.join("/")}`,
      ),
    )
    .sort();
}

/** Returns whether a file, by its path's parts under `src/`, is the game's own code: TypeScript, no spec, and no helper of the specs. */
function isCode(parts: readonly string[]): boolean {
  const name = parts.at(-1) ?? "";
  return (
    name.endsWith(".ts") &&
    !name.endsWith(".spec.ts") &&
    !parts.includes("testing")
  );
}

describe("the stand-ins", () => {
  it("are those left on the list, each struck as its owner replaces it", () => {
    expect(standInsMarked()).toEqual([...STAND_INS_LEFT].sort());
  });

  it.runIf(GATES_PASSED.includes("G1"))(
    "are all replaced once the build passes G1",
    () => {
      expect(standInsMarked()).toEqual([]);
    },
  );
});
