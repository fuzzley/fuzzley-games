import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { waitedWords, waitingWords } from "@fz/dev/queue";
import { recordingPrinter } from "@fz/dev/script";
import { cssHex } from "@fz/phaser/color";
import { ROOM_IDS } from "../src/rules/catalog/rooms";
import { THING_IDS } from "../src/rules/catalog/wardrobe";
import { ART_PARITY_API } from "../src/testing/art_parity_api";
import { designFiles } from "../src/testing/design_files";
import { designPalette } from "../src/testing/design_palette";
import { isStandIn } from "../src/view/art/drawing";
import { THING_ART } from "../src/view/art/things";
import { WALL, quiet } from "../src/view/colors/deepen";
import {
  APART_LEVELS,
  type Apart,
  type ArtParityApi,
  type ArtParityIo,
  type Pair,
  apartIn,
  drawingsNamed,
  rowsOf,
  run,
  sheetFolder,
  tableOf,
} from "./art-parity.mjs";

/** The repository's folder. */
const REPOSITORY = join(import.meta.dirname, "../../../..");

/** The background the made-up pictures are drawn on, black. */
const BACKGROUND = [0, 0, 0] as const;

/**
 * Two made-up drawings, each a row of 4 pixels, each pixel a 1 px square:
 * the port's draws its third pixel 20 levels off the design's, which is
 * alike, and its fourth on its own, which lies apart.
 */
const PORT: Readonly<Record<string, string>> = {
  "made-up-one": pixelSvg(["#ff0000", "#000000", "#14ff00", "#ffffff"]),
  "made-up-two": pixelSvg(["#00ff00", "#000000", "#000000", "#000000"]),
};

/** The design's made-up files of the two drawings. */
const DESIGN: Readonly<Record<string, string>> = {
  "made-up-one": pixelSvg(["#ff0000", "#000000", "#00ff00", "#000000"]),
  "made-up-two": pixelSvg(["#00ff00", "#000000", "#000000", "#000000"]),
};

/** Returns a made-up SVG of a row of pixels, each a square of a color. */
function pixelSvg(colors: readonly string[]): string {
  const squares = colors.map(
    (color, x) =>
      `<rect x="${String(x)}" y="0" width="1" height="1" fill="${color}"/>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(colors.length)}" height="1">${squares.join("")}</svg>`;
}

/** Returns the pixels a made-up SVG draws, as a canvas holds them, 4 channels each, read from its squares' colors. */
function pixelsOf(svg: string): Uint8ClampedArray {
  const colors = [...svg.matchAll(/fill="#(\w{6})"/g)].map(
    ([, hex = ""]) => hex,
  );
  return Uint8ClampedArray.from(
    colors.flatMap((hex) => [
      ...[0, 2, 4].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)),
      255,
    ]),
  );
}

/**
 * Says what a run of the script did: the pairs it measured, the folder it
 * wrote the sheet to, what it did in the queue in turn, and what it
 * printed.
 */
interface Ran {
  readonly code: number;
  readonly measured: readonly Pair[];
  readonly sheets: readonly string[];
  readonly events: readonly string[];
  readonly out: readonly string[];
  readonly err: readonly string[];
}

/**
 * Runs the script on the made-up drawings, Chrome's part played by drawing
 * each made-up SVG's squares as pixels and measuring them with the
 * script's own `apartIn()`, the queue's by one that holds it for the runs
 * given ahead of it.
 */
async function runMadeUp(
  args: readonly string[],
  { ahead = [] }: { readonly ahead?: readonly number[] } = {},
): Promise<Ran> {
  const printer = recordingPrinter();
  const measured: Pair[] = [];
  const sheets: string[] = [];
  const events: string[] = [];
  let clock = 0;
  const api: ArtParityApi = {
    background: "#000000",
    drawings: Object.entries(PORT).map(([name, svg]) => ({ name, svg })),
  };
  const io: ArtParityIo = {
    load: () => Promise.resolve(api),
    readDesign: (name) => Promise.resolve(DESIGN[name] ?? ""),
    measure: (pairs) => {
      events.push("measured");
      measured.push(...pairs);
      return Promise.resolve({
        rows: pairs.map(({ port, design }) =>
          apartIn(
            pixelsOf(port),
            pixelsOf(design),
            BACKGROUND,
            APART_LEVELS,
            null,
          ),
        ),
        sheet: Buffer.from("png"),
      });
    },
    queue: (_, onWait) => {
      events.push("joined");
      for (const runs of ahead) onWait(runs);
      clock += 3000;
      return Promise.resolve(() => {
        events.push("left");
      });
    },
    writeSheet: (folder) => {
      sheets.push(folder);
      return Promise.resolve(join(folder, "art-parity.png"));
    },
    now: () => clock,
    ...printer,
  };
  const code = await run(args, io);
  return {
    code,
    measured,
    sheets,
    events,
    out: printer.out,
    err: printer.err,
  };
}

/** The name of the design's file of a thing worn, its slot then its id. */
const WORN = /^(?:hat|glasses|neck|face|clinger|seat)-(\w+)$/;

describe("ART_PARITY_API", () => {
  it("names each drawing by a file of the design's drawings, once", () => {
    const files = designFiles("art/svg");
    const api: ArtParityApi = ART_PARITY_API;

    const names = api.drawings.map(({ name }) => name);

    expect(names.filter((name) => !files.includes(`${name}.svg`))).toEqual([]);
    expect(new Set(names).size).toBe(names.length);
  });

  // So one run with no drawing named holds every one the design draws.
  it("draws every file of the design's drawings", () => {
    const files = designFiles("art/svg");

    const names = new Set(ART_PARITY_API.drawings.map(({ name }) => name));

    expect(files.filter((file) => !names.has(basename(file, ".svg")))).toEqual(
      [],
    );
  });

  it("draws each thing worn that is no stand-in, by its slot and its id, in the catalog's order", () => {
    const drawn = THING_IDS.filter((id) => !isStandIn(THING_ART[id]));

    const worn = ART_PARITY_API.drawings
      .map(({ name }) => WORN.exec(name)?.[1])
      .filter((id) => id !== undefined);

    expect(worn).toEqual(drawn);
  });

  it("draws each room of the house as a game finds it, in the catalog's order, each its own", () => {
    const rooms = ART_PARITY_API.drawings.filter(({ name }) =>
      name.startsWith("house-"),
    );

    const names = rooms.map(({ name }) => name);
    const svgs = new Set(rooms.map(({ svg }) => svg));

    expect(names).toEqual(ROOM_IDS.map((id) => `house-${id}`));
    expect(svgs.size).toBe(ROOM_IDS.length);
  });

  it("writes each drawing as an SVG document", () => {
    const svgs = ART_PARITY_API.drawings.map(({ svg }) => svg);

    expect(svgs.filter((svg) => !svg.startsWith("<svg "))).toEqual([]);
  });

  it("draws them on the design's stage, its dark well", () => {
    expect(ART_PARITY_API.background).toBe("#16253f");
  });

  it("draws each thing worn in the dye the design's wardrobe gives it", () => {
    const { dyes } = designPalette("dark");
    const drawn = (name: string): string =>
      ART_PARITY_API.drawings.find((drawing) => drawing.name === name)?.svg ??
      "";

    const [cape, scarf] = [drawn("neck-cape"), drawn("neck-scarf")];

    expect(cape).toContain(cssHex(dyes.violet.main));
    expect(cape).not.toContain(cssHex(dyes.coral.main));
    expect(scarf).toContain(cssHex(dyes.coral.main));
    expect(scarf).not.toContain(cssHex(dyes.violet.main));
  });

  it("draws each room thing in the dye the design's room plan gives it", () => {
    const palette = designPalette("dark");
    const wallOf = (dye: "lint" | "teal"): string =>
      cssHex(quiet(palette.dyes[dye], palette, WALL).base);
    const drawn = (name: string): string =>
      ART_PARITY_API.drawings.find((drawing) => drawing.name === name)?.svg ??
      "";

    const [paint, stripes] = [
      drawn("room-walls-paint"),
      drawn("room-walls-stripes"),
    ];

    expect(paint).toContain(wallOf("lint"));
    expect(paint).not.toContain(wallOf("teal"));
    expect(stripes).toContain(wallOf("teal"));
    expect(stripes).not.toContain(wallOf("lint"));
  });
});

describe("apartIn", () => {
  /** Two pictures of 3 pixels on black: alike, 24 levels apart in green, and 25 apart in blue. */
  const ONE = [0, 0, 0, 255, 9, 30, 9, 255, 9, 9, 40, 255];
  const OTHER = [0, 0, 0, 255, 9, 6, 9, 255, 9, 9, 15, 255];

  it("counts the pixels either inks, those more than its levels apart, and the most a channel lies apart", () => {
    const apart = apartIn(ONE, OTHER, BACKGROUND, 24, null);

    expect(apart).toEqual({ inked: 2, apart: 1, most: 25 });
  });

  it("marks each pixel white where the two are alike, red where they lie apart, and pink between", () => {
    const marks = new Uint8ClampedArray(12);

    apartIn(ONE, OTHER, BACKGROUND, 24, marks);

    expect([...marks]).toEqual([
      255, 255, 255, 255, 255, 159, 159, 255, 255, 0, 0, 255,
    ]);
  });
});

describe("drawingsNamed", () => {
  const DRAWINGS = [
    { name: "cut-round", svg: "" },
    { name: "cut-spiky", svg: "" },
    { name: "liana", svg: "" },
  ];

  it("gives every drawing where a command line names none", () => {
    expect(drawingsNamed(DRAWINGS, [])).toBe(DRAWINGS);
  });

  it("gives those named, in the API's order", () => {
    expect(drawingsNamed(DRAWINGS, ["liana", "cut-round"])).toEqual([
      DRAWINGS[0],
      DRAWINGS[2],
    ]);
  });

  it("stops at a name it has no drawing of, saying which", () => {
    expect(drawingsNamed(DRAWINGS, ["cut-round", "cut-wavy"])).toEqual({
      code: 2,
      message: expect.stringMatching(
        /^The port makes no drawing called "cut-wavy"\.\n\nUsage:/,
      ) as unknown,
    });
  });
});

describe("sheetFolder", () => {
  it("writes the sheet to a folder of the system's temp folder named for the repository's where none is given", () => {
    expect(sheetFolder(undefined)).toBe(
      join(tmpdir(), `house-of-loom-art-parity-${basename(REPOSITORY)}`),
    );
  });

  it("writes it to a folder given outside the repository", () => {
    expect(sheetFolder(join(tmpdir(), "parity"))).toBe(
      join(tmpdir(), "parity"),
    );
  });

  it("writes it to a folder beside the repository", () => {
    const beside = join(REPOSITORY, "..", "parity");

    expect(sheetFolder(beside)).toBe(beside);
  });

  it.each([
    ["the repository", REPOSITORY],
    ["a folder inside it", import.meta.dirname],
    [
      "a folder inside it whose name starts with two dots",
      join(REPOSITORY, "..cache"),
    ],
  ])("stops at %s", (_, folder) => {
    expect(sheetFolder(folder)).toEqual({
      code: 2,
      message: expect.stringMatching(
        /^--out takes a folder outside the repository/,
      ) as unknown,
    });
  });
});

describe("tableOf", () => {
  it("writes a row a drawing: its pixels, its share apart, the most apart, each SVG's bytes, and whether it is within the bound", () => {
    const pairs: readonly Pair[] = [
      { name: "cut-round", port: "<svg/>", design: "<svg></svg>" },
    ];
    const measures: readonly Apart[] = [{ inked: 4000, apart: 90, most: 140 }];

    const table = tableOf(rowsOf(pairs, measures), 0.02);

    expect(table.split("\n")).toEqual([
      "| Drawing | Inked px | Apart px | Apart | Most apart | Port bytes | Design bytes | Within |",
      "| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |",
      "| cut-round | 4000 | 90 | 2.25% | 140 | 6 | 11 | no |",
    ]);
  });
});

describe("rowsOf", () => {
  it("throws where a drawing went unmeasured", () => {
    const pairs: readonly Pair[] = [
      { name: "cut-round", port: "", design: "" },
      { name: "cut-spiky", port: "", design: "" },
    ];

    expect(() => rowsOf(pairs, [{ inked: 1, apart: 0, most: 0 }])).toThrow(
      "Chrome measured 1 of the 2 drawings.",
    );
  });
});

describe("run", () => {
  it("measures each drawing the port makes beside the design's file of its name", async () => {
    const ran = await runMadeUp([]);

    expect(ran.measured).toEqual([
      {
        name: "made-up-one",
        port: PORT["made-up-one"],
        design: DESIGN["made-up-one"],
      },
      {
        name: "made-up-two",
        port: PORT["made-up-two"],
        design: DESIGN["made-up-two"],
      },
    ]);
  });

  it("prints a row a drawing, and where the sheet went", async () => {
    const ran = await runMadeUp(["--out", join(tmpdir(), "parity")]);

    expect(ran.out).toEqual([
      [
        "| Drawing | Inked px | Apart px | Apart | Most apart | Port bytes | Design bytes | Within |",
        "| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |",
        "| made-up-one | 3 | 1 | 33.33% | 255 | 287 | 287 | no |",
        "| made-up-two | 1 | 0 | 0.00% | 0 | 287 | 287 | yes |",
      ].join("\n"),
      "",
      `Apart: a channel more than 24 levels of 255 apart, of the pixels either inks, at 256 px. Within: 2% or less. Sheet: ${join(tmpdir(), "parity", "art-parity.png")}`,
    ]);
    expect(ran.sheets).toEqual([join(tmpdir(), "parity")]);
  });

  it("exits with 1 where a drawing lies apart over the bound", async () => {
    const ran = await runMadeUp([]);

    expect(ran.code).toBe(1);
  });

  it("exits with 0 where every drawing it measures is within the bound", async () => {
    const ran = await runMadeUp(["made-up-two"]);

    expect({ code: ran.code, measured: ran.measured.length }).toEqual({
      code: 0,
      measured: 1,
    });
  });

  it("measures in its turn in the queue, then leaves it", async () => {
    const ran = await runMadeUp([]);

    expect(ran.events).toEqual(["joined", "measured", "left"]);
  });

  it("says where it waited its turn, and how long", async () => {
    const ran = await runMadeUp([], { ahead: [2, 1] });

    expect(ran.err).toEqual([
      waitingWords(2),
      waitingWords(1),
      waitedWords(3000),
    ]);
  });

  it.each([
    ["a drawing the port doesn't make", ["cut-wavy"]],
    ["a folder in the repository", ["--out", import.meta.dirname]],
    ["an option it doesn't take", ["--size", "128"]],
  ])(
    "exits with 2 for %s, measuring nothing",
    async (_, args: readonly string[]) => {
      const ran = await runMadeUp(args);

      expect({ code: ran.code, measured: ran.measured }).toEqual({
        code: 2,
        measured: [],
      });
    },
  );

  it("prints its usage for --help, and exits with 0", async () => {
    const ran = await runMadeUp(["--help"]);

    expect({ code: ran.code, out: ran.out }).toEqual({
      code: 0,
      out: [expect.stringMatching(/^Usage: yarn art:parity/) as unknown],
    });
  });
});
