import { expectDefined, mustGet } from "./expect_defined";

describe("expectDefined", () => {
  it("returns a value that is there, falsy or not", () => {
    expect([expectDefined(0), expectDefined(""), expectDefined(false)]).toEqual(
      [0, "", false],
    );
  });

  it.each([undefined, null])("fails on %s", (missing) => {
    expect(() => expectDefined(missing)).toThrow(
      `Expected a value, but found ${String(missing)}.`,
    );
  });
});

describe("mustGet", () => {
  const map = new Map([["a", 0]]);

  it("returns what the map holds for a key, falsy or not", () => {
    expect(mustGet(map, "a")).toBe(0);
  });

  it("fails on a key the map doesn't hold", () => {
    expect(() => mustGet(map, "b")).toThrow(
      "Expected an entry for b, but found none.",
    );
  });
});
