import { certificatesText, jsonFileText, sorted } from "./format.ts";

describe("certificatesText", () => {
  it("sorts the levels and the depths, and lays a line of pairs out as Prettier does, a shot on each line but in a line of one", () => {
    const text = certificatesText({
      zap: { "12": [[5, 1]], "11": [[4, 0]] },
      bricks: {
        "11": [
          [100, 3],
          [656, 0],
        ],
      },
    });

    expect(text).toBe(`{
  "bricks": {
    "11": [
      [100, 3],
      [656, 0]
    ]
  },
  "zap": {
    "11": [[4, 0]],
    "12": [[5, 1]]
  }
}
`);
  });

  it("lays a line of aims out as Prettier does, on one line where it fits in 80 columns with the comma after it, and as many to a line as fit where it doesn't", () => {
    const aims = Array.from({ length: 14 }, (_, shot) => 100 + 37 * shot);

    const text = certificatesText({ arc: { "11": aims, "12": aims } });

    expect(text).toBe(`{
  "arc": {
    "11": [
      100, 137, 174, 211, 248, 285, 322, 359, 396, 433, 470, 507, 544, 581
    ],
    "12": [100, 137, 174, 211, 248, 285, 322, 359, 396, 433, 470, 507, 544, 581]
  }
}
`);
  });

  it("fills a line of aims too long for one line of its own onto as many as it takes", () => {
    const aims = Array.from({ length: 30 }, (_, shot) => 600 + shot);

    const text = certificatesText({ arc: { "22": aims } });

    expect(text).toBe(`{
  "arc": {
    "22": [
      600, 601, 602, 603, 604, 605, 606, 607, 608, 609, 610, 611, 612, 613, 614,
      615, 616, 617, 618, 619, 620, 621, 622, 623, 624, 625, 626, 627, 628, 629
    ]
  }
}
`);
  });

  it("keeps a list of lists on one line where any of them holds one item", () => {
    const text = certificatesText({
      arc: { "11": [[1], [2]], "12": [[1, 2], [3]] },
    });

    expect(text).toBe(`{
  "arc": {
    "11": [[1], [2]],
    "12": [[1, 2], [3]]
  }
}
`);
  });

  it("breaks a line whose shots are objects with keys, a shot and a key a line, as Prettier keeps an object written broken", () => {
    const text = certificatesText({ arc: { "11": [{ aim: 4, charge: 1 }] } });

    expect(text).toBe(`{
  "arc": {
    "11": [
      {
        "aim": 4,
        "charge": 1
      }
    ]
  }
}
`);
  });

  it("writes a set of no certificates as an empty object", () => {
    expect(certificatesText({})).toBe("{}\n");
  });
});

describe("jsonFileText and sorted", () => {
  it("formats sorted records with Prettier-compatible spacing", () => {
    const text = jsonFileText(sorted({ b: 2, a: 1 }));

    expect(text).toBe('{\n  "a": 1,\n  "b": 2\n}\n');
  });

  it("drops undefined object properties and writes undefined array items as null, matching JSON.stringify", () => {
    expect({
      dropped: jsonFileText({ a: 1, b: undefined }),
      allDropped: jsonFileText({ only: undefined }),
      arrayItem: jsonFileText([1, undefined, 2]),
      nestedArray: jsonFileText({ list: [{ a: 1 }, undefined] }),
    }).toEqual({
      dropped: '{\n  "a": 1\n}\n',
      allDropped: "{}\n",
      arrayItem: "[1, null, 2]\n",
      nestedArray:
        '{\n  "list": [\n    {\n      "a": 1\n    },\n    null\n  ]\n}\n',
    });
  });
});
