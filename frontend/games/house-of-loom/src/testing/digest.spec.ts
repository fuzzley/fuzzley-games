import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MARKS_OUT, canonicalDigest } from "./digest";

/** Has MARKS_OUT name a folder of the test's own until it finishes, the folder then taken away, and returns the folder. */
function marksOutForTest(): string {
  const folder = mkdtempSync(join(tmpdir(), "digested-"));
  vi.stubEnv(MARKS_OUT, folder);
  onTestFinished(() => {
    vi.unstubAllEnvs();
    rmSync(folder, { recursive: true, force: true });
  });
  return folder;
}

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

  it("writes the values a digest is made of, each as indented JSON, to the folder MARKS_OUT names, as the digest's file", () => {
    const folder = marksOutForTest();

    const digest = canonicalDigest([
      ["disc at=0 0 r=10", "  path d=M0 0"],
      { b: 2, a: undefined },
    ]);

    expect(readFileSync(join(folder, `${digest}.txt`), "utf8")).toBe(
      [
        "[",
        '  "disc at=0 0 r=10",',
        '  "  path d=M0 0"',
        "]",
        "",
        "{",
        '  "a": {',
        '    "__undefined__": true',
        "  },",
        '  "b": 2',
        "}",
        "",
      ].join("\n"),
    );
  });

  it("gives the same digest whether or not MARKS_OUT names a folder", () => {
    const values = [["disc at=0 0 r=10"], { b: 2, a: 1 }];
    const unwritten = canonicalDigest(values);
    marksOutForTest();

    const written = canonicalDigest(values);

    expect(written).toBe(unwritten);
  });

  it("writes nothing, and gives the same digest, where MARKS_OUT is empty", () => {
    const values = [["disc at=0 0 r=10"], { b: 2, a: 1 }];
    const unwritten = canonicalDigest(values);
    vi.stubEnv(MARKS_OUT, "");
    onTestFinished(() => {
      vi.unstubAllEnvs();
    });

    const empty = canonicalDigest(values);

    expect(empty).toBe(unwritten);
  });
});
