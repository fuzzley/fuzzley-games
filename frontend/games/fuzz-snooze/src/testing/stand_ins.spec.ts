// The stand-ins that let every layer run before what it stands on is whole.
// Each is marked in its doc comment, "Stand-in:" and what it does for now.
// Whoever writes the real one drops the mark, and strikes it from the list
// here.

import { readFileSync, readdirSync } from "node:fs";
import { join, sep } from "node:path";

/** The game's code, which the stand-ins' files are named from. */
const SRC = join(import.meta.dirname, "..");

/** Each stand-in left, as its file and its name. */
const STAND_INS_LEFT: readonly string[] = [
  "app/board/board.component.ts BoardComponent",
  "app/play/game.service.ts GameService",
  "rules/field/field.ts layOut",
  "rules/field/field.ts stepField",
  "rules/flocks/flocks.ts flockOfWave",
  "scene/fuzz_snooze_scene.ts FuzzSnoozeScene",
  "scene/painters/disc_painter.ts DiscPainter",
  "view/board/field_drawing.ts FieldDrawing",
  "view/sounds/field_sounds.ts FieldSounds",
];

/** What marks a stand-in, and the name of what its doc comment is on, where that is exported: no mark is passed over for having none. */
const MARK =
  /Stand-in:(?:(?:[^*]|\*(?!\/))*\*\/\s*(?:@\w+\((?:[^)]*|[\s\S]*?\n\})\)\s*)?export (?:function|class|const) (\w+))?/g;

/** Returns each stand-in marked in the game's code, as its file and its name. */
function standInsMarked(): readonly string[] {
  return readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".ts") && !file.endsWith(".spec.ts"))
    .flatMap((file) =>
      [...readFileSync(join(SRC, file), "utf8").matchAll(MARK)].map(
        ([, name]) =>
          `${file.split(sep).join("/")} ${name ?? "(not exported)"}`,
      ),
    );
}

describe("the stand-ins", () => {
  it("are those left on the list, each struck as the real one replaces it", () => {
    expect([...standInsMarked()].sort()).toEqual([...STAND_INS_LEFT].sort());
  });
});
