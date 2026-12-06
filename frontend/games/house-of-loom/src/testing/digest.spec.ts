import { canonicalDigest } from "./digest";

describe("canonicalDigest", () => {
  it("produces the known SHA-256 hex digest of canonical JSON", () => {
    // SHA-256 of '{"a":1,"b":2}'
    expect(canonicalDigest([{ b: 2, a: 1 }])).toBe(
      "43258cff783fe7036d8a43033f830adfc60ec037382473548ac742b888292777",
    );
  });

  it("hashes records with the same entries identically regardless of key order", () => {
    expect(canonicalDigest([{ a: 1, b: { c: 2, d: 3 } }])).toBe(
      canonicalDigest([{ b: { d: 3, c: 2 }, a: 1 }]),
    );
  });

  it("canonicalizes records nested inside arrays for both key order and explicit undefined", () => {
    expect(canonicalDigest([[{ b: 2, a: 1 }]])).toBe(
      canonicalDigest([[{ a: 1, b: 2 }]]),
    );
    expect(canonicalDigest([[{ a: 1 }]])).not.toBe(
      canonicalDigest([[{ a: 1, b: undefined }]]),
    );
  });

  it("distinguishes an omitted key from an explicit undefined property", () => {
    expect(canonicalDigest([{ a: 1 }])).not.toBe(
      canonicalDigest([{ a: 1, b: undefined }]),
    );
  });

  it("distinguishes top-level and array undefined from empty lists and null", () => {
    expect(canonicalDigest([undefined])).not.toBe(canonicalDigest([]));
    expect(canonicalDigest([[undefined]])).not.toBe(canonicalDigest([[null]]));
  });

  it("hashes every element in multi-element lists with line boundaries preserved", () => {
    expect(canonicalDigest([1, 2])).not.toBe(canonicalDigest([1, 3]));
    expect(canonicalDigest([1, 2])).not.toBe(canonicalDigest([2, 1]));
    expect(canonicalDigest(["a", "b"])).not.toBe(canonicalDigest(["ab"]));
  });

  it("preserves list element order", () => {
    expect(canonicalDigest([[1, 2]])).not.toBe(canonicalDigest([[2, 1]]));
  });
});
