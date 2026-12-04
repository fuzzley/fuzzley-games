import { isRecord } from "@fz/core/json";
import type { ColorMode } from "@fz/style/themes";
import { designExport, isFunction } from "../../testing/design_files";
import { designPalette } from "../../testing/design_palette";
import { marksOf, portMarks } from "../../testing/design_svg";
import {
  type CutawayPlace,
  cutaway,
  doorParts,
  floorTops,
  frontDoor,
} from "./house_card";
import { ovalPath, roundBoxPath } from "./kit";

/** Describes a mock of the design's that shows the house card: its screen, its palette's mode, and where the sketch lays the card's tiles on it. */
interface Card {
  readonly screen: string;
  readonly mode: ColorMode;
  readonly place: CutawayPlace;
}

/** The design's mocks of the house card, on a phone in the dark palette and wide in the light one, each card 20 units in from its edges. */
const CARDS = [
  {
    screen: "house-phone-dark",
    mode: "dark",
    place: { left: 40, top: 120, size: 98, gap: 8 },
  },
  {
    screen: "house-wide-light",
    mode: "light",
    place: { left: 437, top: 120, size: 130, gap: 8 },
  },
] as const satisfies readonly Card[];

/**
 * Returns the marks the design's sketch draws of one of its mocks' screens,
 * as at a second in, without the clips it keeps for its tiles.
 *
 * @throws {TypeError} Where the mocks, the sketch's game or its screen give
 *   no such screen.
 */
async function sketchMarks(screen: string): Promise<readonly string[]> {
  const screens = await designExport("mocks/stories.mjs", "SCREENS");
  const roomOf = await designExport("sketch/room/game.mjs", "roomOf");
  const drawScreen = await designExport("sketch/room/screen.mjs", "drawScreen");
  const story = isRecord(screens) ? screens[screen] : undefined;
  if (!isFunction(story) || !isFunction(roomOf) || !isFunction(drawScreen)) {
    throw new TypeError(`The design draws no ${screen} screen.`);
  }
  const drawn = drawScreen(roomOf(story(), 1000));
  const svg = isRecord(drawn) ? drawn["svg"] : undefined;
  if (typeof svg !== "string") {
    throw new TypeError(`The sketch's ${screen} screen wrote no SVG.`);
  }
  // The tiles' clips, round rectangles, which marksOf() reads no outline of,
  // are the shell's, so they are left out.
  return marksOf(svg.replaceAll(/<clipPath\b.*?<\/clipPath>/g, ""));
}

/** Returns the outline the kit strokes about a disc's or a box's mark, or nothing for any other mark. */
function outlineOf(line: string): string | undefined {
  const disc = /^disc at=(\S+) (\S+) r=(\S+) fill=\S+$/.exec(line);
  if (disc !== null) {
    const [x = 0, y = 0, r = 0] = disc.slice(1).map(Number);
    return ovalPath(x, y, r, r);
  }
  const box = /^box area=(\S+) (\S+) (\S+) (\S+) corner=(\S+) fill=\S+$/.exec(
    line,
  );
  if (box === null) return undefined;
  const [x = 0, y = 0, width = 0, height = 0, corner = 0] = box
    .slice(1)
    .map(Number);
  return roundBoxPath(x, y, width, height, corner);
}

/** Returns the port's marks with each disc or box it fills and then outlines read as the one mark the sketch fills and strokes at once. */
function strokedAsOne(lines: readonly string[]): readonly string[] {
  return lines.reduce<readonly string[]>((marks, line) => {
    const last = marks.at(-1) ?? "";
    const outlined = `path d=${outlineOf(last) ?? "?"} fill=none `;
    return line.startsWith(outlined)
      ? [...marks.slice(0, -1), `${last} ${line.slice(outlined.length)}`]
      : [...marks, line];
  }, []);
}

/** Returns the marks inside the first group a list of marks holds that is moved by a matrix, each as if it lay outside it. */
function insideGroup(
  lines: readonly string[],
  matrix: string,
): readonly string[] {
  const at = lines.findIndex((line) =>
    line.trimStart().startsWith(`group transform=${matrix}`),
  );
  const depth = (line: string): number => line.length - line.trimStart().length;
  const own = depth(lines[at] ?? "");
  const end = lines.findIndex((line, i) => i > at && depth(line) <= own);
  return lines.slice(at + 1, end).map((line) => line.slice(own + 2));
}

describe("floorTops", () => {
  it("lays the floor below the top one an attic below it, and the bottom floor a tile and its name below that", () => {
    expect(floorTops(CARDS[0].place)).toEqual([120, 250, 372]);
  });
});

describe("cutaway", () => {
  it.each(CARDS)(
    "draws the chimney, the roof and the walls as the sketch's $screen does",
    async ({ screen, mode, place }) => {
      const palette = designPalette(mode);

      const drawn = strokedAsOne(portMarks(cutaway(palette, place)));

      const sketch = (await sketchMarks(screen)).map((line) =>
        line.trimStart(),
      );
      const at = sketch.indexOf(drawn[0] ?? "");
      expect(sketch.slice(at, at + drawn.length)).toEqual(drawn);
    },
  );
});

describe("frontDoor", () => {
  it.each(CARDS)(
    "draws the door as the sketch's $screen draws it on the Front door's tile, but the stars on its mat",
    async ({ screen, mode, place }) => {
      const palette = designPalette(mode);
      const { left, size, gap } = place;
      const scale = Math.round((size / 400) * 1000) / 1000;
      const middle = `${String(left + (3 * size + 2 * gap) / 2)} ${String(floorTops(place)[2] + size / 2)}`;

      const drawn = strokedAsOne(portMarks(frontDoor(palette)));

      const tile = insideGroup(
        await sketchMarks(screen),
        `${String(scale)} 0 0 ${String(scale)} ${middle}`,
      );
      expect(tile.slice(0, drawn.length)).toEqual(drawn);
      expect(
        tile.slice(drawn.length).map((line) => line.trimStart().split(" ")[0]),
      ).toEqual(["group", "path", "text"]);
    },
  );
});

describe("doorParts", () => {
  it("parts the door whole, in the order the sketch draws it, into the door, the bell, its clapper and the mat", () => {
    const palette = designPalette("light");
    const { door, bell, clapper, mat } = doorParts(palette);

    expect([...door, ...bell, ...clapper, ...mat]).toEqual(frontDoor(palette));
  });

  it("draws the bell as its hook and its body, and the clapper as a disc", () => {
    const { bell, clapper } = doorParts(designPalette("light"));

    expect({
      bell: portMarks(bell).map((mark) => mark.split(" ")[0]),
      clapper: portMarks(clapper).map((mark) => mark.split(" ")[0]),
    }).toEqual({
      bell: ["path", "path"],
      clapper: ["disc"],
    });
  });
});
