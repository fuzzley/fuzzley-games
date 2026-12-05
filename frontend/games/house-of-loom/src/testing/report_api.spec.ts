import { isListOf, isRecord } from "@fz/core/json";
import { itemAt } from "@fz/core/records";
import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import type { GuestEntry } from "../rules/visits/guests";
import { GUESTS } from "../rules/visits/guests";
import { REQUESTS } from "../rules/visits/requests";
import { REQUEST_SETS } from "../rules/visits/sets";
import { designCall, designExport, designTable } from "./design_files";
import { lookOf } from "./looks";
import {
  GUESTS_HEADING,
  GUEST_HEAD,
  REPORT_API,
  REQUEST_HEAD,
  guestPlayed,
  guestRow,
  reportApiOf,
  requestPlayed,
  requestRow,
  tableLines,
} from "./report_api";

/** The headings of results.md's tables, each set's and then the guests'. */
const HEADINGS = [...REQUEST_SETS.map(({ name }) => name), GUESTS_HEADING];

/** What a search found for a request in the specs' made-up plays: a look that took 3 changes. */
const FOUND = { changes: 3, look: lookOf({ hat: "crown" }) };

/** Returns the lines of results.md's table under a heading. */
function resultsTable(heading: string): readonly string[] {
  return designTable("sketch/results.md", heading);
}

/** Returns a line of a table's cells, each without the spaces that pad it. */
function cellsOf(line: string): readonly string[] {
  return line
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());
}

/** Returns the cells of a row of results.md's table under a heading, by the row's place, from 1. */
function resultsRow(heading: string, row: number): readonly string[] {
  return cellsOf(itemAt(resultsTable(heading), row + 1));
}

/** Returns a request in the game's list, by its number. */
function requestEntry(number: number): (typeof REQUESTS)[number] {
  return itemAt(REQUESTS, number - 1);
}

/** Returns a guest in the game's list, by its number. */
function guestEntry(number: number): GuestEntry {
  return itemAt(GUESTS, number - 1);
}

/** A guest who wishes for a chandelier, which no player owns on reaching the first guest, and so can't be pleased. */
const UNPLEASABLE: GuestEntry = {
  ...guestEntry(1),
  data: {
    ...guestEntry(1).data,
    wishes: [
      { words: "A chandelier", wish: { ask: "thing", id: "chandelier" } },
      { words: "A rug", wish: { ask: "spot", spot: "rug" } },
      { words: "A window", wish: { ask: "spot", spot: "window" } },
    ],
  },
};

describe("tableLines", () => {
  it.each(HEADINGS)(
    "lays out results.md's table of %s from its cells as results.md writes it",
    (heading) => {
      const [head = "", , ...rows] = resultsTable(heading);

      expect(tableLines(cellsOf(head), rows.map(cellsOf))).toEqual(
        resultsTable(heading),
      );
    },
  );

  it("rules a column 3 dashes wide at least", () => {
    expect(tableLines(["#"], [["1"]])).toEqual([
      "| #   |",
      "| --- |",
      "| 1   |",
    ]);
  });
});

describe("requestRow", () => {
  it("writes a request's number, name, wishes, fewest changes, shares and gift, as results.md does", () => {
    const row = requestRow(requestEntry(1), {
      found: FOUND,
      atLeast: [0.94, 0.648, 0.2],
    });

    expect(row).toEqual([
      "1",
      "First customer",
      "A hat; Glasses; Something for the neck.",
      "3",
      "94%",
      "65%",
      "20%",
      "Monocle",
    ]);
  });

  it("marks a secret wish so", () => {
    const [, , wishes] = requestRow(requestEntry(21), {
      found: FOUND,
      atLeast: [1, 1, 1],
    });

    expect(wishes).toBe("2 cozy things; A hat; Something starry (secret).");
  });

  it("says what a request keeps after its wishes", () => {
    const [, , wishes] = requestRow(requestEntry(20), {
      found: FOUND,
      atLeast: [1, 1, 1],
    });

    expect(wishes).toBe(
      "3 sunny things; A sunny backdrop; A seat. Keeps its hat.",
    );
  });

  it("says none found where the search found no look that grants all 3 wishes", () => {
    const [, , , changes] = requestRow(requestEntry(1), {
      found: undefined,
      atLeast: [0, 0, 0],
    });

    expect(changes).toBe("none found");
  });
});

describe("guestRow", () => {
  it("writes a guest's number, name, wishes, fewest things, shares and gift, as results.md does", () => {
    const row = guestRow(guestEntry(4), {
      fewest: {
        things: 2,
        decor: { walls: { id: "paint" }, floor: { id: "boards" } },
      },
      atLeast: [0.61, 0.04, 0],
    });

    expect(row).toEqual([
      "4",
      "Stargazer",
      "3 starry things; A window; Walls and rug in one color.",
      "2",
      "61%",
      "4%",
      "0%",
      "Telescope",
    ]);
  });

  it("writes a guest's secret wish by its words alone, as the sketch's report does", () => {
    const [first, second, third] = guestEntry(1).data.wishes;
    const entry: GuestEntry = {
      ...guestEntry(1),
      data: {
        ...guestEntry(1).data,
        wishes: [first, second, { ...third, secret: true, hint: "Light!" }],
      },
    };

    const [, , wishes] = guestRow(entry, {
      fewest: undefined,
      atLeast: [0, 0, 0],
    });

    expect(wishes).toBe("A bed; A rug; A window.");
  });

  it("says none found where the search found no room that grants all 3 wishes", () => {
    const [, , , things] = guestRow(guestEntry(1), {
      fewest: undefined,
      atLeast: [0, 0, 0],
    });

    expect(things).toBe("none found");
  });
});

describe("requestPlayed", () => {
  // A search and 4,000 looks, one play no batch can split: it stays in
  // `pure`, whose coverage reaches the number drawn where none is given,
  // which slows it two or three times over.
  it(
    "plays a request as the sketch's report does, its row results.md's",
    { timeout: SIM_TIMEOUT_MS },
    () => {
      const entry = requestEntry(3);

      expect(requestRow(entry, requestPlayed(entry))).toEqual(
        resultsRow("Opening day", 3),
      );
    },
  );

  it("draws as many looks at random as it is told, as the design's random dresser does", async () => {
    const requests = await designExport("requests/requests.mjs", "REQUESTS");
    const design = await designCall(
      "sketch/solve.mjs",
      "randomDresser",
      isListOf(requests, isRecord) ? requests[2]?.["request"] : undefined,
      await designCall("sketch/solve.mjs", "wardrobeAt", 3),
      50,
    );

    expect(requestPlayed(requestEntry(3), 50).atLeast).toEqual(design);
  });
});

describe("guestPlayed", () => {
  // 4,000 rooms and a search, one play no batch can split, which takes a
  // second alone: it stays in `pure`, whose coverage reaches the number
  // played where none is given, which slows it two or three times over.
  it(
    "plays a guest as the sketch's report does, its row results.md's",
    { timeout: SIM_TIMEOUT_MS },
    () => {
      const entry = guestEntry(3);

      expect(guestRow(entry, guestPlayed(entry))).toEqual(
        resultsRow(GUESTS_HEADING, 3),
      );
    },
  );

  it("plays a guest as hard as it is told", () => {
    const { fewest } = guestPlayed(guestEntry(1), { rooms: 1, climbs: 0 });

    expect(fewest).toBeUndefined();
  });
});

describe("reportApiOf", () => {
  it("heads a table of requests for each set, in their order, then the guests'", () => {
    expect(
      REPORT_API.tables.map(({ heading, kind }) => [heading, kind]),
    ).toEqual([
      ...REQUEST_SETS.map(({ name }) => [name, "request"]),
      [GUESTS_HEADING, "guest"],
    ]);
  });

  it("plays a set's requests in their order, those of its set alone, and counts those the search grants in full", () => {
    const api = reportApiOf(
      {
        sets: [itemAt(REQUEST_SETS, 0)],
        requests: [requestEntry(3), requestEntry(11), requestEntry(1)],
        guests: [],
      },
      { looks: 10 },
    );

    const { lines, played, granted } = itemAt(api.tables, 0).play();

    expect({
      head: lines.slice(0, 1).map(cellsOf),
      numbers: lines.slice(2).map((line) => cellsOf(line)[0]),
      played,
      granted,
    }).toEqual({
      head: [REQUEST_HEAD],
      numbers: ["3", "1"],
      played: 2,
      granted: 2,
    });
  });

  it("plays the guests in their order, as hard as it is told, and counts those the search pleases in full", () => {
    const api = reportApiOf(
      { sets: [], requests: [], guests: [UNPLEASABLE, guestEntry(3)] },
      { guests: { rooms: 10, climbs: 2, steps: 200 } },
    );

    const { lines, played, granted } = itemAt(api.tables, 0).play();

    expect({
      head: lines.slice(0, 1).map(cellsOf),
      things: lines.slice(2).map((line) => cellsOf(line)[3]),
      played,
      granted,
    }).toEqual({
      head: [GUEST_HEAD],
      things: ["none found", "2"],
      played: 2,
      granted: 1,
    });
  });
});
