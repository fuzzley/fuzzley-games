import type { ThingId } from "../../rules/catalog/wardrobe";
import { type PageRoom, pageShowing, pagesOf, thingsPerPage } from "./pages";

/** Eleven hats from the wardrobe, enough to spill onto a second phone page. */
const ELEVEN_HATS: readonly ThingId[] = [
  "beanie",
  "earmuffs",
  "nightcap",
  "partyHat",
  "propeller",
  "crown",
  "topHat",
  "beret",
  "sunHat",
  "witchHat",
  "pumpkin",
];

/** A phone's room: 4 tiles across, 2 rows. */
const PHONE: PageRoom = { columns: 4, rows: 2 };

/** A desk's room: 3 tiles across, 4 rows. */
const DESK: PageRoom = { columns: 3, rows: 4 };

describe("thingsPerPage", () => {
  it.each([
    [PHONE, 8],
    [DESK, 12],
  ])("holds as many as %o has room for: %i", (room, count) => {
    expect(thingsPerPage(room)).toBe(count);
  });

  it.each([
    { columns: 0, rows: 2 },
    { columns: 4, rows: 0 },
    { columns: 2.5, rows: 2 },
    { columns: 4, rows: 1.5 },
  ])("refuses a room of %o", (room) => {
    expect(() => thingsPerPage(room)).toThrow(RangeError);
  });
});

describe("pagesOf", () => {
  it("lays 11 hats out on 2 pages on a phone, the last left short", () => {
    const pages = pagesOf(ELEVEN_HATS, PHONE);

    expect(pages).toStrictEqual([
      {
        rows: [
          ["beanie", "earmuffs", "nightcap", "partyHat"],
          ["propeller", "crown", "topHat", "beret"],
        ],
        first: 0,
      },
      { rows: [["sunHat", "witchHat", "pumpkin"]], first: 8 },
    ]);
  });

  it("lays them out on 1 page at desk size, the last row left short", () => {
    const pages = pagesOf(ELEVEN_HATS, DESK);

    expect(pages).toStrictEqual([
      {
        rows: [
          ["beanie", "earmuffs", "nightcap"],
          ["partyHat", "propeller", "crown"],
          ["topHat", "beret", "sunHat"],
          ["witchHat", "pumpkin"],
        ],
        first: 0,
      },
    ]);
  });

  it("fills a page exactly, with no page after it", () => {
    const pages = pagesOf(ELEVEN_HATS.slice(0, 8), PHONE);

    expect(pages).toHaveLength(1);
  });

  it("gives a shelf with nothing on it 1 empty page", () => {
    const pages = pagesOf([], PHONE);

    expect(pages).toStrictEqual([{ rows: [], first: 0 }]);
  });

  it("refuses a room with no room in it", () => {
    expect(() => pagesOf(ELEVEN_HATS, { columns: 0, rows: 0 })).toThrow(
      RangeError,
    );
  });
});

describe("pageShowing", () => {
  /** Eleven hats laid across a phone's 2 pages. */
  const pages = pagesOf(ELEVEN_HATS, PHONE);

  it.each([
    [0, 0],
    [7, 0],
    [8, 8],
    [10, 8],
  ])("shows the thing at %i on the page that starts at %i", (place, first) => {
    expect(pageShowing(pages, place).first).toBe(first);
  });

  it("shows the last page for a place past the shelf's end", () => {
    expect(pageShowing(pages, 20)).toBe(pages[1]);
  });

  it("shows the first page for a place before the shelf's start", () => {
    expect(pageShowing(pages, -1)).toBe(pages[0]);
  });
});
