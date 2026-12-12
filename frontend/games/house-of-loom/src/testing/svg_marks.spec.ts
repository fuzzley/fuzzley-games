import type { ThingDrawing } from "../view/art/drawing";
import { boxPath, disc, group, oval } from "../view/art/kit";
import { referencePalette } from "./reference_palette";
import { marksOf, portMarks, thingMarks } from "./svg_marks";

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

describe("thingMarks", () => {
  it("reads a drawing's over marks with both dye and palette forwarded, and no behind marks when omitted", () => {
    const palette = referencePalette("dark");
    const drawing: ThingDrawing = {
      view: [0, 0, 10],
      draw: (dye, inks) => [
        ...disc(0, 0, 8, dye.main),
        ...disc(4, 4, 2, inks.spark),
      ],
    };

    const marks = thingMarks(drawing, palette.dyes.blue, palette);

    expect(marks).toEqual({
      over: ["disc at=0 0 r=8 fill=#72aeff", "disc at=4 4 r=2 fill=#fff3a6"],
      behind: [],
    });
  });

  it("reads both over and behind marks with dye and palette forwarded when behind() is defined", () => {
    const palette = referencePalette("dark");
    const drawing: ThingDrawing = {
      view: [0, 0, 10],
      draw: (dye) => disc(0, 0, 8, dye.main),
      behind: (dye, inks) => [
        ...disc(0, 0, 12, dye.dark),
        ...disc(-3, 2, 1, inks.eye),
      ],
    };

    const marks = thingMarks(drawing, palette.dyes.blue, palette);

    expect(marks).toEqual({
      over: ["disc at=0 0 r=8 fill=#72aeff"],
      behind: [
        "disc at=0 0 r=12 fill=#5888c8",
        "disc at=-3 2 r=1 fill=#0d1524",
      ],
    });
  });
});
