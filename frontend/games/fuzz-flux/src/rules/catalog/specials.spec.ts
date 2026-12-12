import { BLAST_IDS, MADE_IDS, SPECIAL_IDS } from "./specials";

describe("MADE_IDS", () => {
  it("lists every special, then the frizzball, the five things a bunch leaves", () => {
    expect(MADE_IDS).toEqual([...SPECIAL_IDS, "frizzball"]);
  });
});

describe("BLAST_IDS", () => {
  it("lists what a bunch leaves going off alone, first", () => {
    expect(BLAST_IDS.slice(0, MADE_IDS.length)).toEqual(MADE_IDS);
  });

  // Any two of a dasher, a puffer, a wisp and the frizzball, or two alike,
  // swapped together make a blast: ten pairs, but a wisp and a dasher make
  // two, one for each way the dasher runs.
  it("lists each pair swapped together after them", () => {
    expect(BLAST_IDS.slice(MADE_IDS.length)).toHaveLength(11);
  });

  it("names each blast once", () => {
    expect(new Set(BLAST_IDS).size).toBe(BLAST_IDS.length);
  });

  it.each(BLAST_IDS)(
    "names %s in lower case, its words joined by hyphens",
    (id) => {
      expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
    },
  );
});
