import { indexOf } from "@fz/core/grid";
import { COLUMNS, ROWS, SKY_ROWS, TRAY_GRID, emptyTray } from "./tray";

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
