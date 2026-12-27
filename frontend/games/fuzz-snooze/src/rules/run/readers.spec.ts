import { isCount } from "@fz/core/json";
import { listReader, nullOr, readerBy, recordReader } from "./readers";

/** Describes a record a spec reads. */
interface Bed {
  readonly pillows: number;
  readonly blanket: number | null;
}

const readCount = readerBy(isCount);

const readBed = recordReader<Bed>({
  pillows: readCount,
  blanket: nullOr(readCount),
});

/** A record that reads. */
const BED: Bed = { pillows: 2, blanket: null };

describe("readerBy", () => {
  it("takes what passes the check as it is", () => {
    expect(readCount(3, "game.pillows")).toBe(3);
  });

  it("names what doesn't by its path", () => {
    expect(() => readCount(-3, "game.pillows")).toThrow(
      "The game state's game.pillows doesn't fit this build.",
    );
  });
});

describe("recordReader", () => {
  it("reads a record into one of its own", () => {
    const read = readBed(BED, "game.bed");

    expect(read).toEqual(BED);
    expect(read).not.toBe(BED);
  });

  it.each([
    ["what is no record", [2, null], "game.bed"],
    ["a part it doesn't know", { ...BED, sheets: 1 }, "game.bed.sheets"],
    ["a part that is missing", { blanket: null }, "game.bed.pillows"],
    ["a part that doesn't read", { ...BED, blanket: "a" }, "game.bed.blanket"],
  ])("names %s", (_, value, part) => {
    expect(() => readBed(value, "game.bed")).toThrow(
      `The game state's ${part} doesn't fit this build.`,
    );
  });
});

describe("listReader", () => {
  const readBeds = listReader(readBed);

  it("reads each item in its order", () => {
    const beds = [BED, { pillows: 1, blanket: 4 }];

    expect(readBeds(beds, "game.beds")).toEqual(beds);
  });

  it.each([
    ["what is no list", { 0: BED }, "game.beds"],
    ["an item that doesn't read", [BED, 7], "game.beds.1"],
    [
      "an item's part that doesn't read",
      [BED, { ...BED, pillows: 0.5 }],
      "game.beds.1.pillows",
    ],
  ])("names %s", (_, value, part) => {
    expect(() => readBeds(value, "game.beds")).toThrow(
      `The game state's ${part} doesn't fit this build.`,
    );
  });
});

describe("nullOr", () => {
  const readMaybe = nullOr(readCount);

  it.each([null, 3])("reads %j", (value) => {
    expect(readMaybe(value, "game.pillows")).toBe(value);
  });

  it("names what is neither null nor reads", () => {
    expect(() => readMaybe(undefined, "game.pillows")).toThrow(
      "The game state's game.pillows doesn't fit this build.",
    );
  });
});
