import { type Key, byStart, valueAt } from "./keyframes";

/** The easings the specs' keys name: a straight line, and one twice as far along, as far as its end. */
type Easing = "linear" | "double";

/** Returns how far through its way each of the specs' easings has moved a number a share through its time. */
function eased(easing: Easing, done: number): number {
  return easing === "linear" ? done : Math.min(1, done * 2);
}

/** Returns a key that moves a number over 100 ms from a moment. */
function keyAt(
  atMs: number,
  to: number,
  easing: Easing = "linear",
): Key<Easing> {
  return { atMs, ms: 100, to, easing };
}

/** Returns a number from 0 at a moment, moved by keys by the specs' easings. */
function at(keys: readonly Key<Easing>[], ms: number): number {
  return valueAt(0, keys, ms, eased);
}

describe("byStart", () => {
  it("puts a list in the order its items start, those that start together in the order given", () => {
    const items = [
      { atMs: 30, name: "c" },
      { atMs: 10, name: "a" },
      { atMs: 30, name: "d" },
      { atMs: 20, name: "b" },
    ];

    expect(byStart(items).map(({ name }) => name)).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
  });

  it("leaves the list it is handed as it was", () => {
    const items = [{ atMs: 2 }, { atMs: 1 }];

    byStart(items);

    expect(items).toEqual([{ atMs: 2 }, { atMs: 1 }]);
  });
});

describe("valueAt", () => {
  it("stands a number where it stood with no keys", () => {
    expect(valueAt(3, [], 50, eased)).toBe(3);
  });

  it("stands it where it stood before its first key starts", () => {
    expect(valueAt(3, [keyAt(100, 8)], 99, eased)).toBe(3);
  });

  it("moves it from where it stood as far as its easing has gone, a share through its key's time", () => {
    expect(
      [25, 50, 75].map((ms) => valueAt(2, [keyAt(0, 6)], ms, eased)),
    ).toEqual([3, 4, 5]);
  });

  it("moves it by the easing its key names", () => {
    expect(at([keyAt(0, 4, "double")], 25)).toBe(2);
  });

  it.each([100, 250])(
    "holds it at its key's end %i ms in, once the key is over",
    (ms) => {
      expect(at([keyAt(0, 4)], ms)).toBe(4);
    },
  );

  it("moves it on from where the key before stopped as the next starts, though its time runs on", () => {
    const keys = [keyAt(0, 4), keyAt(50, 0)];

    expect([at(keys, 50), at(keys, 100)]).toEqual([2, 1]);
  });

  it("jumps it with a key of no time", () => {
    const keys: readonly Key<Easing>[] = [
      { atMs: 10, ms: 0, to: 3, easing: "linear" },
    ];

    expect([at(keys, 9), at(keys, 10)]).toEqual([0, 3]);
  });
});
