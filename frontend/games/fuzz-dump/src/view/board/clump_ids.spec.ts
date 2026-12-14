import { clumpFuzzballId } from "./clump_ids";

describe("clumpFuzzballId()", () => {
  it("gives the clump's fuzzballs ids of their own, none a fuzzball at rest takes", () => {
    const ids = [0, 1, 2, 3].map(clumpFuzzballId);

    expect({
      distinct: new Set(ids).size,
      atRest: ids.filter((id) => id >= 1),
    }).toEqual({
      distinct: 4,
      atRest: [],
    });
  });
});
