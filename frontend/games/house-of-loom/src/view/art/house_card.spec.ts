import type { ColorMode } from "@fz/style/themes";
import { referencePalette } from "../../testing/reference_palette";
import ART_MARKS from "../../testing/fixtures/art_marks.json";
import { portMarks } from "../../testing/svg_marks";
import {
  type CutawayPlace,
  cutaway,
  doorParts,
  floorTops,
  frontDoor,
} from "./house_card";
import { ovalPath, roundBoxPath } from "./kit";

/** Describes a house card layout mode and tile placement. */
interface Card {
  readonly mode: ColorMode;
  readonly place: CutawayPlace;
}

/** The phone-dark and wide-light house card layouts. */
const CARDS = [
  {
    mode: "dark",
    place: { left: 40, top: 120, size: 98, gap: 8 },
  },
  {
    mode: "light",
    place: { left: 437, top: 120, size: 130, gap: 8 },
  },
] as const satisfies readonly Card[];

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

/** Returns the port's marks with each disc or box it fills and then outlines read as one combined mark. */
function strokedAsOne(lines: readonly string[]): readonly string[] {
  return lines.reduce<readonly string[]>((marks, line) => {
    const last = marks.at(-1) ?? "";
    const outlined = `path d=${outlineOf(last) ?? "?"} fill=none `;
    return line.startsWith(outlined)
      ? [...marks.slice(0, -1), `${last} ${line.slice(outlined.length)}`]
      : [...marks, line];
  }, []);
}

describe("floorTops", () => {
  it("lays the floor below the top one an attic below it, and the bottom floor a tile and its name below that", () => {
    expect(floorTops(CARDS[0].place)).toEqual([120, 250, 372]);
  });
});

describe("cutaway", () => {
  it.each(CARDS)(
    "draws the chimney, the roof and the walls in $mode mode matching its pinned marks",
    ({ mode, place }) => {
      const palette = referencePalette(mode);

      const drawn = strokedAsOne(portMarks(cutaway(palette, place)));

      expect(drawn).toEqual(ART_MARKS.houseCard.cutaway[mode]);
    },
  );
});

describe("frontDoor", () => {
  it.each(CARDS)(
    "draws the door in $mode mode matching its pinned marks",
    ({ mode }) => {
      const palette = referencePalette(mode);

      const drawn = strokedAsOne(portMarks(frontDoor(palette)));

      expect(drawn).toEqual(ART_MARKS.houseCard.frontDoor[mode]);
    },
  );
});

describe("doorParts", () => {
  it("parts the door whole, in order, into the door, the bell, its clapper and the mat", () => {
    const palette = referencePalette("light");
    const { door, bell, clapper, mat } = doorParts(palette);

    expect([...door, ...bell, ...clapper, ...mat]).toEqual(frontDoor(palette));
  });

  it("draws the bell as its hook and its body, and the clapper as a disc", () => {
    const { bell, clapper } = doorParts(referencePalette("light"));

    expect({
      bell: portMarks(bell).map((mark) => mark.split(" ")[0]),
      clapper: portMarks(clapper).map((mark) => mark.split(" ")[0]),
    }).toEqual({
      bell: ["path", "path"],
      clapper: ["disc"],
    });
  });
});
