import {
  designCall,
  designColors,
  designExport,
  designFiles,
  designFunction,
  designPart,
  designSeeded,
  designSetFiles,
  designSounds,
  designTable,
  designView,
  designVisit,
  designVisits,
  idsIn,
} from "./design_files";

describe("designPart", () => {
  it("returns a file's lines from the first that starts with one text to the next that starts with another, both kept", () => {
    const lines = designPart(
      "art/room-plan.mjs",
      "export const SPOTS",
      "});",
    ).split("\n");

    expect([lines[0], lines.length, lines.at(-1)]).toEqual([
      "export const SPOTS = /** @type {const} */ ({",
      10,
      "});",
    ]);
  });

  it("throws where no line starts with the first text", () => {
    expect(() =>
      designPart("art/room-plan.mjs", "export const NONE", "});"),
    ).toThrow(RangeError);
  });

  it("throws where no line after it starts with the second", () => {
    expect(() =>
      designPart("art/room-plan.mjs", "export const SPOTS", "<none>"),
    ).toThrow(RangeError);
  });
});

describe("designColors", () => {
  it.each([
    ["dark", 2, ["page", "#0e1a2b"], ["spark", "#fff3a6"]],
    ["light", 4, ["cream", "#f7ecd2"], ["glass", "#8fc9ee"]],
    ["light", 6, ["blue", "#266ed3"], ["cotton", "#fbfcfe"]],
  ] as const)(
    "returns the colors the design's %s palette lists at an indent of %i, from its first to its last",
    (mode, indent, first, last) => {
      const colors = designColors(mode, indent);

      expect([colors[0], colors.at(-1)]).toEqual([first, last]);
    },
  );
});

describe("idsIn", () => {
  it("returns each id a text names, in its order, repeats and all, but a key that only ends in id", () => {
    expect(
      idsIn('{ id: "b" }, { id: "a", other: "c" }, { kid: "x" }, { id: "b" }'),
    ).toEqual(["b", "a", "b"]);
  });
});

describe("designSounds", () => {
  it("returns the 74 names of the design's sprite, from its first to its last", () => {
    const sounds = designSounds();

    expect(sounds).toHaveLength(74);
    expect([sounds[0], sounds.at(-1)]).toEqual(["tab", "answer-clack"]);
  });
});

describe("designFiles", () => {
  it("returns the names of a folder's files, in order", () => {
    const files = designFiles("requests");

    expect(files).toContain("guests.json");
    expect(files).toEqual([...files].sort());
  });
});

describe("designSetFiles", () => {
  it("returns the sets' files, in the order the sets are played", () => {
    expect(designSetFiles()).toEqual([
      "set-1-opening-day.json",
      "set-2-static.json",
      "set-3-picky-customers.json",
      "set-4-the-fuzz-ball.json",
    ]);
  });
});

describe("designView", () => {
  it("returns the middle of a drawing's viewBox and half its width", () => {
    expect(designView("art/svg/hat-beanie.svg")).toEqual([0, -115.6, 93.6]);
  });

  it("throws where the file has no viewBox", () => {
    expect(() => designView("sound/sprite.json")).toThrow(RangeError);
  });
});

describe("designVisit", () => {
  it("returns a visit of a file's list by its id", () => {
    expect(
      designVisit("set-2-static", "requests", "anything-but-pink")?.["name"],
    ).toBe("Anything but pink");
  });

  it("returns none for an id the list doesn't hold", () => {
    expect(designVisit("guests", "guests", "nobody")).toBeUndefined();
  });
});

describe("designVisits", () => {
  it("returns the design's 36 requests, through its sets in turn", () => {
    const visits = designVisits("requests");

    expect([visits.length, visits[0]?.["id"], visits[35]?.["id"]]).toEqual([
      36,
      "first-customer",
      "the-fuzz-ball",
    ]);
  });

  it("returns the design's 6 guests", () => {
    const visits = designVisits("guests");

    expect([visits.length, visits[0]?.["id"]]).toEqual([6, "first-guest"]);
  });
});

describe("designExport", () => {
  it("returns what a module of the design's exports by a name", async () => {
    expect(await designExport("art/doll.mjs", "RADIUS")).toBe(100);
  });

  it("throws where the module exports nothing by that name", async () => {
    await expect(designExport("art/doll.mjs", "DIAMETER")).rejects.toThrow(
      RangeError,
    );
  });
});

describe("designFunction", () => {
  it("returns a function a module of the design's exports by a name", async () => {
    const r1 = await designFunction("art/kit.mjs", "r1");

    expect(r1(12.34)).toBe(12.3);
  });

  it("throws where the module's export of that name is no function", async () => {
    await expect(designFunction("art/doll.mjs", "RADIUS")).rejects.toThrow(
      TypeError,
    );
  });
});

describe("designCall", () => {
  it("returns what a function of the design's returns, called with some arguments", async () => {
    expect(await designCall("art/kit.mjs", "r1", 12.34)).toBe(12.3);
  });

  it("throws where the module's export of that name is no function", async () => {
    await expect(designCall("art/doll.mjs", "RADIUS")).rejects.toThrow(
      TypeError,
    );
  });
});

describe("designSeeded", () => {
  it("draws the design's seeded numbers for a seed, each from 0 up to 1", async () => {
    const random = await designSeeded(1017);

    expect([random(), random()]).toEqual([
      261839622 / 2 ** 32,
      4220421659 / 2 ** 32,
    ]);
  });
});

describe("designTable", () => {
  it("returns the lines of the table under a heading, its headings, its rule and its rows", () => {
    const lines = designTable("sketch/results.md", "House guests");

    expect([
      lines.length,
      lines[0]?.slice(0, 13),
      lines[1]?.slice(0, 7),
    ]).toEqual([8, "| #   | Guest", "| --- |"]);
  });

  it("returns every row of a table, the last too", () => {
    expect(designTable("sketch/results.md", "House guests").at(-1)).toMatch(
      /^\| 6 /,
    );
  });

  it("throws where the file has no such heading", () => {
    expect(() => designTable("sketch/results.md", "Guests")).toThrow(
      RangeError,
    );
  });

  it("throws where no table lies under the heading before the next", () => {
    expect(() =>
      designTable("sketch/results.md", "The requests and the guests, played"),
    ).toThrow(RangeError);
  });
});
