import { DrawnPool } from "./drawn_pool";

/** Stands for a game object a pool holds: its place in the order they were made, and whether it shows. */
interface Item {
  readonly made: number;
  visible: boolean;
}

/** Returns a pool of so many items, each made hidden. */
function poolOf(count: number): DrawnPool<Item> {
  let made = 0;
  return new DrawnPool(
    count,
    (): Item => ({ made: made++, visible: false }),
    (item) => {
      item.visible = false;
    },
  );
}

/** Draws a frame of so many items, and returns them as the pool handed them out. */
function drawFrame(pool: DrawnPool<Item>, count: number): readonly Item[] {
  pool.begin();
  const drawn = Array.from({ length: count }, () => {
    const item = pool.next();
    item.visible = true;
    return item;
  });
  pool.end();
  return drawn;
}

/** Returns which of a pool's items show, by the order they were made in. */
function shownIn(pool: DrawnPool<Item>): readonly number[] {
  return pool.all.filter(({ visible }) => visible).map(({ made }) => made);
}

describe("DrawnPool", () => {
  it("makes so many before any frame", () => {
    const pool = poolOf(3);

    expect(pool.all.map(({ made }) => made)).toEqual([0, 1, 2]);
  });

  it("hands out the same ones in the same order each frame", () => {
    const pool = poolOf(3);
    const first = drawFrame(pool, 2);

    const second = drawFrame(pool, 2);

    expect(second.map(({ made }) => made)).toEqual([0, 1]);
    expect(second[0]).toBe(first[0]);
  });

  it("makes more for a frame that draws more than it holds, and keeps them", () => {
    const pool = poolOf(1);
    drawFrame(pool, 3);

    drawFrame(pool, 3);

    expect(pool.all.map(({ made }) => made)).toEqual([0, 1, 2]);
  });

  it("hides what the last frame drew and this one doesn't", () => {
    const pool = poolOf(3);
    drawFrame(pool, 3);

    drawFrame(pool, 1);

    expect(shownIn(pool)).toEqual([0]);
  });

  it("hides everything at a frame that draws nothing", () => {
    const pool = poolOf(3);
    drawFrame(pool, 2);

    drawFrame(pool, 0);

    expect(shownIn(pool)).toEqual([]);
  });

  it("hides only what the last frame drew, so what hides already costs a frame nothing", () => {
    const hidden: number[] = [];
    let made = 0;
    const pool = new DrawnPool(
      5,
      () => made++,
      (item) => hidden.push(item),
    );
    for (const count of [3, 1, 1]) {
      pool.begin();
      for (let index = 0; index < count; index++) pool.next();
      pool.end();
    }

    expect(hidden).toEqual([1, 2]);
  });
});
