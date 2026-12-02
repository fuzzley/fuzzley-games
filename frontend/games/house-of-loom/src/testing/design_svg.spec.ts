import { ROOM_THING_IDS } from "../rules/catalog/room_things";
import { THING_IDS } from "../rules/catalog/wardrobe";
import type { ThingDrawing } from "../view/art/drawing";
import { boxPath, disc, group, oval } from "../view/art/kit";
import { designText } from "./design_files";
import { designPalette } from "./design_palette";
import {
  designMarks,
  designSvg,
  designThingMarks,
  marksOf,
  portMarks,
  thingMarks,
} from "./design_svg";

describe("marksOf", () => {
  it("reads each mark of SVG text as a line, its paint in a fixed order", () => {
    const marks = marksOf(
      `<svg><path d="M0 0 L5 5" fill="none" stroke-width="2.0" stroke="#ff0000" stroke-linecap="round"/><circle cx="1" cy="2" r="3" fill="#00ff00"/><rect x="0" y="0" width="4" height="2" rx="0" fill="#0000ff"/></svg>`,
    );

    expect(marks).toEqual([
      "path d=M0 0 L5 5 fill=none stroke=#ff0000 width=2",
      "disc at=1 2 r=3 fill=#00ff00",
      "box area=0 0 4 2 fill=#0000ff",
    ]);
  });

  it("reads an ellipse as the path of the kit's oval", () => {
    const ellipse = `<svg><ellipse cx="-22" cy="-6" rx="13" ry="17" fill="#0d1524"/></svg>`;

    expect(marksOf(ellipse)).toEqual(
      portMarks(oval(-22, -6, 13, 17, 0x0d1524)),
    );
  });

  it("reads an opacity or a transform on a mark as a group about it, the transform as its matrix", () => {
    const marks = marksOf(
      `<svg><circle cx="0" cy="0" r="1" fill="#000000" opacity="0.5" transform="translate(2 3)"/></svg>`,
    );

    expect(marks).toEqual([
      "group transform=1 0 0 1 2 3 opacity=0.5",
      "  disc at=0 0 r=1 fill=#000000",
    ]);
  });

  it("reads a group clipped to a rectangle as the kit's group clipped to its box's path, wherever its clip path lies", () => {
    const marks = marksOf(
      `<svg><g clip-path="url(#low)"><circle cx="0" cy="0" r="1" fill="#000000"/></g><defs><clipPath id="low"><rect x="-140" y="20" width="280" height="140"/></clipPath></defs></svg>`,
    );

    expect(marks).toEqual(
      portMarks(
        group("", disc(0, 0, 1, 0x000000), {
          clip: { d: boxPath(-140, 20, 280, 140) },
        }),
      ),
    );
  });

  it("throws at a clip to a rectangle with round corners, which no outline of the kit's writes", () => {
    const rounded = `<svg><clipPath id="c"><rect x="0" y="0" width="9" height="9" rx="2"/></clipPath></svg>`;

    expect(() => marksOf(rounded)).toThrow(RangeError);
  });

  it("reads a group that moves, clips and fades nothing as its marks", () => {
    const marks = marksOf(
      `<svg><g opacity="1"><g><circle cx="0" cy="0" r="1" fill="#000000"/></g></g></svg>`,
    );

    expect(marks).toEqual(["disc at=0 0 r=1 fill=#000000"]);
  });

  it("reads a group whose transform moves nothing as its marks, as svgOf() writes none", () => {
    const marks = marksOf(
      `<svg><g transform="translate(0 100) rotate(0) scale(1 1) translate(0 -100)"><circle cx="0" cy="0" r="1" fill="#000000"/></g></svg>`,
    );

    expect(marks).toEqual(["disc at=0 0 r=1 fill=#000000"]);
  });
});

describe("portMarks", () => {
  it("reads paint commands as svgOf() writes them", () => {
    expect(portMarks(disc(1, 2, 3, 0x00ff00, { opacity: 0.4 }))).toEqual([
      "group opacity=0.4",
      "  disc at=1 2 r=3 fill=#00ff00",
    ]);
  });
});

describe("designSvg", () => {
  it("returns the SVG text a drawing of the design's writes", async () => {
    expect(await designSvg("art/kit.mjs", "disc", 1, 2, 3, "#00ff00")).toBe(
      `<circle cx="1" cy="2" r="3" fill="#00ff00"/>`,
    );
  });
});

describe("designMarks", () => {
  it("reads the marks a drawing of the design's draws", async () => {
    expect(
      await designMarks("art/kit.mjs", "disc", 1, 2, 3, "#00ff00"),
    ).toEqual(["disc at=1 2 r=3 fill=#00ff00"]);
  });

  it("throws where the design's function writes no SVG", async () => {
    await expect(designMarks("art/kit.mjs", "r1", 1.24)).rejects.toThrow(
      TypeError,
    );
  });
});

describe("thingMarks", () => {
  it("reads a drawing's part over the fuzzball, and none behind it where it has none", () => {
    const palette = designPalette("dark");
    const drawing: ThingDrawing = {
      view: [0, 0, 10],
      draw: (dye) => disc(0, 0, 8, dye.main),
    };

    const marks = thingMarks(drawing, palette.dyes.blue, palette);

    expect(marks).toEqual({
      over: portMarks(drawing.draw(palette.dyes.blue, palette)),
      behind: [],
    });
  });
});

describe("designThingMarks", () => {
  it("reads the marks a thing of the design's wardrobe draws over the fuzzball and behind it", async () => {
    const marks = await designThingMarks("cape", "violet", "dark");

    expect(marks).toEqual({
      over: [
        "path d=M-58,30 L-6,50 L-44,80 Z M58,30 L6,50 L44,80 Z fill=#b892ff stroke=#b892ff width=6",
        "disc at=0 52 r=8 fill=#f2c53a",
      ],
      behind: [
        "path d=M-70,10 C-146,52 -158,124 -132,152 Q-99,128 -66,152 Q-33,128 0,152 Q33,128 66,152 Q99,128 132,152 C158,124 146,52 70,10 Z fill=#8c73c8",
      ],
    });
  });

  it("reads no marks behind a thing the design draws nothing behind", async () => {
    const marks = await designThingMarks("scarf", "coral", "dark");

    expect(marks.behind).toEqual([]);
  });

  it("reads the marks a thing of the design's house draws in its spot, and none behind it", async () => {
    const marks = await designThingMarks("paint", "lint", "dark");

    expect(marks).toEqual({
      over: marksOf(designText("art/svg/room-walls-paint.svg")),
      behind: [],
    });
  });

  it("reads a thing by its id alone, which no thing worn shares with a room thing", () => {
    const rooms = new Set<string>(ROOM_THING_IDS);

    const shared = THING_IDS.filter((id) => rooms.has(id));

    expect(shared).toEqual([]);
  });
});
