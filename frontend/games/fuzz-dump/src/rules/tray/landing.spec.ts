import { trayFrom } from "../../testing/board_picture";
import type { Clump } from "../clumps/clump";
import { fallRoomOf, fits, landingOf } from "./landing";
import { emptyTray, placeAt } from "./tray";

/** A stick of 3 lying flat over columns 3 to 5, in the sky. */
const STICK: Clump = { shape: "stick-3", turn: 0, at: { x: 3, y: 0 } };

describe("fits()", () => {
  const TRAY = trayFrom(["....4..."]);

  it.each<[string, Clump, boolean]>([
    ["in open squares", STICK, true],
    ["above the sky", { ...STICK, at: { x: 3, y: -2 } }, true],
    ["past the left wall", { ...STICK, at: { x: -1, y: 0 } }, false],
    ["past the right wall", { ...STICK, at: { x: 6, y: 0 } }, false],
    ["under the floor", { ...STICK, at: { x: 3, y: 15 } }, false],
    ["over a fuzzball", { ...STICK, at: { x: 3, y: 14 } }, false],
  ])("says a clump %s has room: %s", (_, clump, room) => {
    expect(fits(TRAY, clump)).toBe(room);
  });

  it.each([
    [13, true],
    [14, false],
  ])("says whether a clump would have room %i rows down: %s", (rows, room) => {
    expect(fits(TRAY, STICK, rows)).toBe(room);
  });
});

describe("fits() across the sky's top", () => {
  // A stick of 3 standing in column 4, from 2 rows above the sky to its top row.
  const STANDING: Clump = { shape: "stick-3", turn: 1, at: { x: 3, y: -2 } };

  it("gives a clump room where its square in the sky is empty", () => {
    expect(fits(emptyTray(), STANDING)).toBe(true);
  });

  it("gives a clump no room where its square in the sky holds a fuzzball", () => {
    const tray = emptyTray();
    placeAt(tray, { x: 4, y: 0 }, { kind: "blue", id: 1 });

    expect(fits(tray, STANDING)).toBe(false);
  });
});

describe("fallRoomOf()", () => {
  it("counts the rows down to the floor on an empty tray", () => {
    expect(fallRoomOf(emptyTray(), STICK)).toBe(14);
  });

  it("counts the rows down to the first fuzzball under any of its squares", () => {
    expect(fallRoomOf(trayFrom(["....4...", "....4..."]), STICK)).toBe(12);
  });
});

describe("landingOf()", () => {
  it("rests on every fuzzball of a flat run, leaving no empty square under it", () => {
    const landing = landingOf(trayFrom(["...444.."]), STICK);

    expect(landing).toEqual({
      by: 13,
      restsOn: [
        { at: { x: 3, y: 15 }, cell: { kind: "green", id: 1 } },
        { at: { x: 4, y: 15 }, cell: { kind: "green", id: 2 } },
        { at: { x: 5, y: 15 }, cell: { kind: "green", id: 3 } },
      ],
      snug: true,
    });
  });

  it("perches on a bump, leaving empty squares under its other columns", () => {
    const landing = landingOf(trayFrom(["....4..."]), STICK);

    expect(landing).toEqual({
      by: 13,
      restsOn: [{ at: { x: 4, y: 15 }, cell: { kind: "green", id: 1 } }],
      snug: false,
    });
  });

  it("looks under each column's own lowest square", () => {
    // A tee pointing down: its stem reaches the floor, its arms don't.
    const tee: Clump = { shape: "tee", turn: 2, at: { x: 2, y: 0 } };

    expect(landingOf(emptyTray(), tee)).toEqual({
      by: 13,
      restsOn: [],
      snug: false,
    });
  });

  it("rests on nothing on the floor, and leaves no empty square under it", () => {
    expect(landingOf(emptyTray(), STICK)).toEqual({
      by: 14,
      restsOn: [],
      snug: true,
    });
  });

  it("counts a square above the sky under a column as empty", () => {
    // A tee pointing down, its stem on a fuzzball in the sky's top row.
    const tee: Clump = { shape: "tee", turn: 2, at: { x: 2, y: -3 } };
    const tray = emptyTray();
    placeAt(tray, { x: 3, y: 0 }, { kind: "red", id: 9 });

    expect(landingOf(tray, tee)).toEqual({
      by: 0,
      restsOn: [{ at: { x: 3, y: 0 }, cell: { kind: "red", id: 9 } }],
      snug: false,
    });
  });
});
