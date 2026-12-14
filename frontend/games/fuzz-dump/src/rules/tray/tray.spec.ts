import { indexOf } from "@fz/core/grid";
import {
  COLUMNS,
  ROWS,
  SKY_ROWS,
  TRAY_GRID,
  cellAt,
  cellOn,
  emptyTray,
  neighborsAt,
  placeAt,
  sameCells,
} from "./tray";

describe("the tray", () => {
  it("is 8 squares across and 16 down, 2 of them sky over the tray's 14", () => {
    expect({ COLUMNS, ROWS, SKY_ROWS, TRAY_GRID }).toEqual({
      COLUMNS: 8,
      ROWS: 16,
      SKY_ROWS: 2,
      TRAY_GRID: { width: 8, height: 16 },
    });
  });
});

describe("emptyTray()", () => {
  it("holds a place for every square, the floor's last, and no fuzzball", () => {
    const tray = emptyTray();

    expect({
      places: tray.length,
      last: indexOf({ x: COLUMNS - 1, y: ROWS - 1 }, COLUMNS),
      fuzzballs: tray.filter((cell) => cell !== null),
    }).toEqual({ places: 128, last: 127, fuzzballs: [] });
  });

  it("makes a tray of its own each time, for a game to fill in place", () => {
    const first = emptyTray();

    first[0] = { kind: "blue", id: 1 };

    expect(emptyTray()[0]).toBeNull();
  });
});

describe("cellAt() and placeAt()", () => {
  it("put a fuzzball on a square and read it back there", () => {
    const tray = emptyTray();

    placeAt(tray, { x: 7, y: 15 }, { kind: "violet", id: 3 });

    expect({
      there: cellAt(tray, { x: 7, y: 15 }),
      place: tray.findIndex((cell) => cell !== null),
    }).toEqual({ there: { kind: "violet", id: 3 }, place: 127 });
  });

  it.each([
    ["past the left wall", { x: -1, y: 5 }],
    ["past the right wall", { x: 8, y: 5 }],
    ["above the sky", { x: 3, y: -1 }],
    ["under the floor", { x: 3, y: 16 }],
  ])("refuse a square %s", (_, square) => {
    const tray = emptyTray();

    expect(() => cellAt(tray, square)).toThrow(RangeError);
    expect(() => {
      placeAt(tray, square, null);
    }).toThrow(RangeError);
  });
});

describe("sameCells()", () => {
  it("finds a tray and its copy the same", () => {
    const tray = emptyTray();
    placeAt(tray, { x: 6, y: 11 }, { kind: "violet", id: 3 });

    expect(sameCells(tray, [...tray])).toBe(true);
  });

  it("finds trays apart where a place holds another fuzzball", () => {
    const tray = emptyTray();
    placeAt(tray, { x: 6, y: 11 }, { kind: "violet", id: 3 });
    const other = [...tray];

    placeAt(other, { x: 6, y: 11 }, { kind: "violet", id: 4 });

    expect(sameCells(tray, other)).toBe(false);
  });

  it("finds a tray apart from one with more places, alike as far as it goes", () => {
    expect(sameCells(emptyTray().slice(1), emptyTray())).toBe(false);
  });

  it("finds trays apart where a fuzzball stands in another place", () => {
    const tray = emptyTray();
    const cell = { kind: "violet", id: 3 } as const;
    placeAt(tray, { x: 6, y: 11 }, cell);
    const other = emptyTray();

    placeAt(other, { x: 6, y: 12 }, cell);

    expect(sameCells(tray, other)).toBe(false);
  });
});

describe("neighborsAt()", () => {
  it("lists the places beside a place in the tray's middle, above, below and either side", () => {
    const place = indexOf({ x: 3, y: 5 }, COLUMNS);

    expect([...neighborsAt(place)].sort((a, b) => a - b)).toEqual([
      place - COLUMNS,
      place - 1,
      place + 1,
      place + COLUMNS,
    ]);
  });

  it("lists only the two places beside the floor's left corner that lie in the tray", () => {
    const corner = indexOf({ x: 0, y: ROWS - 1 }, COLUMNS);

    expect([...neighborsAt(corner)].sort((a, b) => a - b)).toEqual([
      corner - COLUMNS,
      corner + 1,
    ]);
  });

  it("hands back the same list for a place each time", () => {
    const place = indexOf({ x: 0, y: 5 }, COLUMNS);

    expect(neighborsAt(place)).toBe(neighborsAt(place));
  });
});

describe("cellOn()", () => {
  it("reads the fuzzball in a column and row, as on its square", () => {
    const tray = emptyTray();
    placeAt(tray, { x: 6, y: 11 }, { kind: "violet", id: 3 });

    expect([cellOn(tray, 6, 11), cellOn(tray, 5, 11)]).toEqual([
      { kind: "violet", id: 3 },
      null,
    ]);
  });

  it("refuses a place past the tray's end", () => {
    expect(() => cellOn(emptyTray(), 0, ROWS)).toThrow(RangeError);
  });
});
