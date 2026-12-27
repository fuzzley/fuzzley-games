import { Drawn } from "./drawn";

/** Returns an empty list of things that hold a number. */
function numbers(): Drawn<{ value: number }> {
  return new Drawn(() => ({ value: 0 }));
}

describe("Drawn", () => {
  it("lists what a frame adds, in the order it is added", () => {
    const drawn = numbers();

    drawn.add().value = 5;
    drawn.add().value = 6;

    expect([drawn.count, drawn.at(0).value, drawn.at(1).value]).toEqual([
      2, 5, 6,
    ]);
  });

  it("writes a new frame over the last one's records", () => {
    const drawn = numbers();
    const first = drawn.add();

    drawn.clear();

    expect(drawn.add()).toBe(first);
  });

  it("empties a record's own list as it is handed out again", () => {
    const lists = new Drawn(numbers, (list) => {
      list.clear();
    });
    lists.add().add();
    lists.clear();

    expect(lists.add().count).toBe(0);
  });

  it("holds nothing of the last frame's once cleared", () => {
    const drawn = numbers();
    drawn.add();

    drawn.clear();

    expect(drawn.count).toBe(0);
    expect(() => drawn.at(0)).toThrow(RangeError);
  });
});
