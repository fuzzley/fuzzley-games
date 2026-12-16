/**
 * The rules of the game as plain functions, with nothing drawn and no clock.
 *
 * The bots, the report and the playable page all play on these, so what the
 * sketch measures is what the page plays.
 */

/**
 * @typedef {object} Shape A clump's shape.
 * @property {string} id
 * @property {number} kind The fuzzball kind its fuzzballs are, 1 to 6.
 * @property {number} box The side of the square it turns in.
 * @property {readonly (readonly [number, number])[]} cells Its fuzzballs as
 *   [x, y] in the box, before any turn.
 */

/**
 * @typedef {object} Rules What a game is played by.
 * @property {number} width Columns.
 * @property {number} height Rows inside the board.
 * @property {number} sky Rows above the rim, where a clump comes in.
 * @property {'loose' | 'rows'} gravity What falls after a row clears: every
 *   group cut loose, or only the rows above.
 * @property {readonly (readonly string[])[]} arrivals Shape ids by the level
 *   they arrive at: `arrivals[0]` from level 1, `arrivals[1]` from level 2.
 * @property {'crowd' | 'bag' | 'random'} dealer How the next clump is
 *   chosen: at random from a crowd the player can see, which a new set of
 *   every shape joins when those left are all one shape; from a shuffled
 *   bag of every shape, refilled when empty; or any shape at any time.
 * @property {number} rowsPerLevel
 * @property {number} topLevel The level the speed stops rising at.
 * @property {readonly number[]} rowScore Points for 1, 2, 3 and 4 rows at once,
 *   before the level and the chain multiply them.
 * @property {readonly number[]} rowStatic Static for 1, 2, 3 and 4 rows.
 * @property {number} chainStatic Static for each wave of a chain after the
 *   first.
 * @property {number} shakeCost Static a shake takes, which is a full meter.
 * @property {number} shakeRowScore Points for each row a shake clears.
 * @property {number} dropScore Points for each row a clump is dropped.
 */

/**
 * @typedef {object} Cell A fuzzball at rest on the board.
 * @property {number} kind
 */

/**
 * @typedef {object} Active The clump in play.
 * @property {Shape} shape
 * @property {number} turn Quarter turns clockwise, 0 to 3.
 * @property {number} x The box's left column.
 * @property {number} y The box's top row.
 */

/**
 * @typedef {object} Placed A fuzzball with its place.
 * @property {number} x
 * @property {number} y
 * @property {number} kind
 */

/**
 * @typedef {object} Fall A group that fell together.
 * @property {Placed[]} cells Where each fuzzball was before it fell.
 * @property {number} by Rows fallen.
 */

/**
 * @typedef {object} Round One round of rows clearing and what fell after.
 * @property {number[]} rows The rows that cleared, top first.
 * @property {Placed[]} cleared
 * @property {Fall[]} falls
 */

/**
 * @typedef {Round & { score: number, static: number }} Wave A round of
 *   clearing, with what the game gave for it.
 */

/**
 * @typedef {object} LockRecord What happened when a clump came to rest.
 * @property {Placed[]} placed
 * @property {number} dropped Rows it was dropped.
 * @property {Wave[]} waves
 * @property {number} levelBefore
 * @property {number} levelAfter
 * @property {boolean} over
 */

/**
 * @typedef {object} ShakeRecord What a shake did.
 * @property {Fall[]} falls Each fuzzball that tumbled, one to a fall.
 * @property {number[]} rows
 * @property {Placed[]} cleared
 * @property {Fall[]} settle What fell once the rows had cleared.
 * @property {number} score
 * @property {number} holesBefore
 */

/**
 * @typedef {object} Game A game under way.
 * @property {Rules} rules
 * @property {(Cell | null)[][]} grid Rows top to bottom, the sky first.
 * @property {Active | null} active The clump in play. A game that is over
 *   keeps one only where it had no room to rest.
 * @property {Shape[]} queue The clump chosen to come in next, which no
 *   player is shown.
 * @property {Shape | null} pocket
 * @property {boolean} pocketUsed Whether the pocket was used since the last
 *   clump came to rest.
 * @property {number} score
 * @property {number} rows Rows cleared.
 * @property {number} level
 * @property {number} static
 * @property {number} clumps Clumps that have come to rest.
 * @property {number} shakes
 * @property {number} holesShaken Holes that shakes have closed.
 * @property {boolean} over
 * @property {() => number} random
 * @property {Shape[]} bag The shapes left to deal this round.
 */

/** @type {readonly Shape[]} */
export const SHAPES = [
  {
    id: "stick-3",
    kind: 4,
    box: 3,
    cells: [
      [0, 1],
      [1, 1],
      [2, 1],
    ],
  },
  {
    id: "stick-4",
    kind: 4,
    box: 4,
    cells: [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
    ],
  },
  {
    id: "elbow",
    kind: 2,
    box: 2,
    cells: [
      [0, 0],
      [0, 1],
      [1, 1],
    ],
  },
  {
    id: "square",
    kind: 6,
    box: 2,
    cells: [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ],
  },
  {
    id: "tee",
    kind: 3,
    box: 3,
    cells: [
      [1, 0],
      [0, 1],
      [1, 1],
      [2, 1],
    ],
  },
  {
    id: "hook-right",
    kind: 5,
    box: 3,
    cells: [
      [2, 0],
      [0, 1],
      [1, 1],
      [2, 1],
    ],
  },
  {
    id: "hook-left",
    kind: 5,
    box: 3,
    cells: [
      [0, 0],
      [0, 1],
      [1, 1],
      [2, 1],
    ],
  },
  {
    id: "zigzag-right",
    kind: 1,
    box: 3,
    cells: [
      [1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
    ],
  },
  {
    id: "zigzag-left",
    kind: 1,
    box: 3,
    cells: [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
    ],
  },
];

/** @type {Rules} */
export const RULES = {
  width: 8,
  height: 14,
  sky: 2,
  gravity: "loose",
  arrivals: [
    ["stick-3", "elbow", "square", "stick-4", "tee"],
    ["hook-right", "hook-left"],
    ["zigzag-right", "zigzag-left"],
  ],
  dealer: "crowd",
  rowsPerLevel: 10,
  topLevel: 15,
  rowScore: [100, 300, 600, 1000],
  rowStatic: [1, 3, 5, 8],
  chainStatic: 2,
  shakeCost: 12,
  shakeRowScore: 50,
  dropScore: 1,
};

/**
 * Returns a shape by its id.
 *
 * @param {string} id
 * @returns {Shape}
 */
export function shapeById(id) {
  const shape = SHAPES.find((s) => s.id === id);
  if (!shape) throw new Error(`No shape is called ${id}`);
  return shape;
}

/**
 * Returns a random number source that gives the same numbers for the same
 * seed.
 *
 * @param {number} seed
 * @returns {() => number}
 */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns where a clump's fuzzballs are in its box after some quarter turns.
 *
 * @param {Shape} shape
 * @param {number} turn
 * @returns {[number, number][]}
 */
export function turned(shape, turn) {
  /** @type {[number, number][]} */
  let cells = shape.cells.map(([x, y]) => [x, y]);
  for (let i = 0; i < ((turn % 4) + 4) % 4; i++) {
    cells = cells.map(([x, y]) => [shape.box - 1 - y, x]);
  }
  return cells;
}

/**
 * Returns the squares a clump covers on the board.
 *
 * @param {Active} active
 * @returns {[number, number][]}
 */
export function squares(active) {
  return turned(active.shape, active.turn).map(([x, y]) => [
    active.x + x,
    active.y + y,
  ]);
}

/**
 * Returns the turns of a shape that look different from each other.
 *
 * @param {Shape} shape
 * @returns {number[]}
 */
export function distinctTurns(shape) {
  /** @type {string[]} */
  const seen = [];
  /** @type {number[]} */
  const turns = [];
  for (let turn = 0; turn < 4; turn++) {
    const cells = turned(shape, turn);
    const left = Math.min(...cells.map((c) => c[0]));
    const top = Math.min(...cells.map((c) => c[1]));
    const key = cells
      .map(([x, y]) => `${x - left},${y - top}`)
      .sort()
      .join(" ");
    if (!seen.includes(key)) {
      seen.push(key);
      turns.push(turn);
    }
  }
  return turns;
}

/**
 * Returns the shapes dealt at a level.
 *
 * @param {Rules} rules
 * @param {number} level
 * @returns {Shape[]}
 */
export function shapesAt(rules, level) {
  return rules.arrivals
    .slice(0, level)
    .flat()
    .map((id) => shapeById(id));
}

/**
 * Starts a game.
 *
 * @param {Partial<Rules>} [changes] Rules that differ from {@link RULES}.
 * @param {number} [seed]
 * @returns {Game}
 */
export function newGame(changes = {}, seed = 1) {
  const rules = { ...RULES, ...changes };
  /** @type {Game} */
  const game = {
    rules,
    grid: Array.from({ length: rules.height + rules.sky }, () =>
      Array.from({ length: rules.width }, () => null),
    ),
    active: null,
    queue: [],
    pocket: null,
    pocketUsed: false,
    score: 0,
    rows: 0,
    level: 1,
    static: 0,
    clumps: 0,
    shakes: 0,
    holesShaken: 0,
    over: false,
    random: seeded(seed),
    bag: [],
  };
  game.queue.push(deal(game));
  bringIn(game);
  return game;
}

/**
 * Takes the next shape from the dealer.
 *
 * @param {Game} game
 * @returns {Shape}
 */
function deal(game) {
  const shapes = shapesAt(game.rules, game.level);
  if (game.rules.dealer === "random") {
    return shapes[Math.floor(game.random() * shapes.length)];
  }
  if (game.rules.dealer === "crowd") {
    // A crowd of one shape would tell the player which clump comes next.
    const left = new Set([...game.queue, ...game.bag]);
    if (left.size < 2) game.bag.push(...shapes);
    const at = Math.floor(game.random() * game.bag.length);
    return game.bag.splice(at, 1)[0];
  }
  if (game.bag.length === 0) {
    game.bag = [...shapes];
    for (let i = game.bag.length - 1; i > 0; i--) {
      const j = Math.floor(game.random() * (i + 1));
      [game.bag[i], game.bag[j]] = [game.bag[j], game.bag[i]];
    }
  }
  return /** @type {Shape} */ (game.bag.pop());
}

/**
 * Returns the clumps still to come this round, in the order the shapes are
 * listed in and not the order they will come in.
 *
 * @param {Game} game
 * @returns {Shape[]}
 */
export function waiting(game) {
  if (game.rules.dealer === "random") return [];
  return [...game.queue, ...game.bag].sort(
    (a, b) => SHAPES.indexOf(a) - SHAPES.indexOf(b),
  );
}

/**
 * Sets the level the rows cleared have reached, and has the shapes that
 * arrive at it join the crowd.
 *
 * @param {Game} game
 */
function levelUp(game) {
  const before = game.level;
  game.level = levelFor(game.rules, game.rows);
  if (game.rules.dealer !== "crowd") return;
  for (const ids of game.rules.arrivals.slice(before, game.level)) {
    game.bag.push(...ids.map((id) => shapeById(id)));
  }
}

/**
 * Returns where a shape comes in: centered, its lowest fuzzballs on the last
 * row of the sky.
 *
 * @param {Rules} rules
 * @param {Shape} shape
 * @returns {Active}
 */
export function entry(rules, shape) {
  const cells = turned(shape, 0);
  const left = Math.min(...cells.map((c) => c[0]));
  const right = Math.max(...cells.map((c) => c[0]));
  const bottom = Math.max(...cells.map((c) => c[1]));
  const wide = right - left + 1;
  return {
    shape,
    turn: 0,
    x: Math.floor((rules.width - wide) / 2) - left,
    y: rules.sky - 1 - bottom,
  };
}

/**
 * Brings the next clump in, and ends the game if it has no room.
 *
 * @param {Game} game
 * @param {Shape} [shape] A shape to bring in instead of the queue's next.
 */
function bringIn(game, shape) {
  const next = shape ?? /** @type {Shape} */ (game.queue.shift());
  if (game.queue.length === 0) game.queue.push(deal(game));
  const active = entry(game.rules, next);
  if (!fits(game, active)) {
    game.active = null;
    game.over = true;
    return;
  }
  game.active = active;
}

/**
 * Returns whether a clump has room where it is.
 *
 * @param {Game} game
 * @param {Active} active
 * @returns {boolean}
 */
export function fits(game, active) {
  const rows = game.grid.length;
  return squares(active).every(
    ([x, y]) =>
      x >= 0 &&
      x < game.rules.width &&
      y < rows &&
      (y < 0 || game.grid[y][x] === null),
  );
}

/**
 * Moves the clump sideways if it has room, and returns whether it moved.
 *
 * @param {Game} game
 * @param {number} dx
 * @returns {boolean}
 */
export function move(game, dx) {
  if (!game.active) return false;
  const moved = { ...game.active, x: game.active.x + dx };
  if (!fits(game, moved)) return false;
  game.active = moved;
  return true;
}

/**
 * Returns the nudges a turn tries, in order, as [dx, dy].
 *
 * A clump that has no room to turn where it is squeezes a square sideways,
 * then up, and a stick may squeeze 2.
 *
 * @param {Shape} shape
 * @returns {[number, number][]}
 */
export function nudges(shape) {
  /** @type {[number, number][]} */
  const tries = [
    [0, 0],
    [-1, 0],
    [1, 0],
    [0, -1],
    [-1, -1],
    [1, -1],
  ];
  if (shape.box >= 3 && shape.cells.every((c) => c[1] === shape.cells[0][1])) {
    tries.push([-2, 0], [2, 0], [0, -2]);
  }
  return tries;
}

/**
 * Turns the clump a quarter if it has room, squeezing if it must, and returns
 * the nudge it took or null.
 *
 * @param {Game} game
 * @param {1 | -1} way 1 for clockwise.
 * @returns {[number, number] | null}
 */
export function turn(game, way) {
  if (!game.active) return null;
  const { active } = game;
  for (const [dx, dy] of nudges(active.shape)) {
    const turnedTo = {
      ...active,
      turn: (active.turn + way + 4) % 4,
      x: active.x + dx,
      y: active.y + dy,
    };
    if (fits(game, turnedTo)) {
      game.active = turnedTo;
      return [dx, dy];
    }
  }
  return null;
}

/**
 * Returns how many rows the clump can still fall.
 *
 * @param {Game} game
 * @param {Active} [active]
 * @returns {number}
 */
export function fallRoom(game, active = game.active ?? undefined) {
  if (!active) return 0;
  let by = 0;
  while (fits(game, { ...active, y: active.y + by + 1 })) by++;
  return by;
}

/**
 * Lets the clump fall 1 row, and returns whether it did.
 *
 * @param {Game} game
 * @returns {boolean}
 */
export function fall(game) {
  if (!game.active) return false;
  const fallen = { ...game.active, y: game.active.y + 1 };
  if (!fits(game, fallen)) return false;
  game.active = fallen;
  return true;
}

/**
 * Swaps the clump with the one in the pocket, or pockets it and brings the
 * next in, and returns whether it did.
 *
 * The pocket can be used once for each clump that comes to rest.
 *
 * @param {Game} game
 * @returns {boolean}
 */
export function usePocket(game) {
  if (!game.active || game.pocketUsed || game.over) return false;
  const kept = game.pocket;
  game.pocket = game.active.shape;
  game.pocketUsed = true;
  bringIn(game, kept ?? undefined);
  return true;
}

/**
 * Drops the clump as far as it goes and brings it to rest.
 *
 * @param {Game} game
 * @returns {LockRecord | null}
 */
export function drop(game) {
  if (!game.active) return null;
  const by = fallRoom(game);
  game.active = { ...game.active, y: game.active.y + by };
  return rest(game, by);
}

/**
 * Brings the clump to rest where it is, clears what it filled and brings the
 * next clump in.
 *
 * A clump that would rest reaching above the sky has no room: it stays in
 * play where it is, and the game ends as it does when a clump has no room to
 * come in.
 *
 * @param {Game} game
 * @param {number} [dropped] Rows it was dropped, for points.
 * @returns {LockRecord | null}
 */
export function rest(game, dropped = 0) {
  if (!game.active) return null;
  const { active } = game;
  const cells = squares(active);
  if (cells.some(([, y]) => y < 0)) {
    game.over = true;
    return {
      placed: [],
      dropped,
      waves: [],
      levelBefore: game.level,
      levelAfter: game.level,
      over: true,
    };
  }
  /** @type {Placed[]} */
  const placed = [];
  for (const [x, y] of cells) {
    game.grid[y][x] = { kind: active.shape.kind };
    placed.push({ x, y, kind: active.shape.kind });
  }
  game.active = null;
  game.clumps++;
  game.pocketUsed = false;
  game.score += dropped * game.rules.dropScore;
  const levelBefore = game.level;
  const waves = settle(game);
  levelUp(game);
  bringIn(game);
  return {
    placed,
    dropped,
    waves,
    levelBefore,
    levelAfter: game.level,
    over: game.over,
  };
}

/**
 * Returns the level a count of rows has reached.
 *
 * @param {Rules} rules
 * @param {number} rows
 * @returns {number}
 */
export function levelFor(rules, rows) {
  return 1 + Math.floor(rows / rules.rowsPerLevel);
}

/**
 * Clears every full row of a grid, lets what is loose fall, and goes again
 * until nothing is full.
 *
 * @param {(Cell | null)[][]} grid
 * @param {'loose' | 'rows'} gravity
 * @returns {Round[]}
 */
export function clearFull(grid, gravity) {
  /** @type {Round[]} */
  const waves = [];
  for (;;) {
    const rows = fullRows(grid);
    if (rows.length === 0) return waves;
    /** @type {Placed[]} */
    const cleared = [];
    for (const y of rows) {
      for (let x = 0; x < grid[y].length; x++) {
        const cell = /** @type {Cell} */ (grid[y][x]);
        cleared.push({ x, y, kind: cell.kind });
        grid[y][x] = null;
      }
    }
    const falls = gravity === "loose" ? looseFall(grid) : rowFall(grid, rows);
    waves.push({ rows, cleared, falls });
  }
}

/**
 * Clears what a clump filled, and scores it.
 *
 * @param {Game} game
 * @returns {Wave[]}
 */
function settle(game) {
  return clearFull(game.grid, game.rules.gravity).map((wave, i) => {
    const chain = i + 1;
    const count = Math.min(wave.rows.length, 4);
    const score = game.rules.rowScore[count - 1] * game.level * chain;
    const gained =
      game.rules.rowStatic[count - 1] +
      (chain > 1 ? game.rules.chainStatic : 0);
    game.score += score;
    game.rows += wave.rows.length;
    game.static = Math.min(game.rules.shakeCost, game.static + gained);
    return { ...wave, score, static: gained };
  });
}

/**
 * Returns the rows with a fuzzball in every square, top first.
 *
 * @param {(Cell | null)[][]} grid
 * @returns {number[]}
 */
export function fullRows(grid) {
  /** @type {number[]} */
  const rows = [];
  grid.forEach((row, y) => {
    if (row.every((cell) => cell !== null)) rows.push(y);
  });
  return rows;
}

/**
 * Moves every row above a cleared row down, as the oldest games of the kind
 * do, and returns what fell.
 *
 * @param {(Cell | null)[][]} grid
 * @param {number[]} rows The cleared rows, top first.
 * @returns {Fall[]}
 */
export function rowFall(grid, rows) {
  /** @type {Fall[]} */
  const falls = [];
  const width = grid[0].length;
  for (let y = grid.length - 1; y >= 0; y--) {
    const by = rows.filter((r) => r > y).length;
    if (by === 0 || rows.includes(y)) continue;
    /** @type {Placed[]} */
    const cells = [];
    for (let x = 0; x < width; x++) {
      const cell = grid[y][x];
      if (cell) cells.push({ x, y, kind: cell.kind });
    }
    if (cells.length > 0) falls.push({ cells, by });
  }
  const kept = grid.filter((_, y) => !rows.includes(y));
  for (let y = grid.length - 1; y >= 0; y--) {
    const from = kept.length - (grid.length - y);
    grid[y] =
      from >= 0 ? kept[from] : Array.from({ length: width }, () => null);
  }
  return falls;
}

/**
 * Returns the groups of fuzzballs that touch side to side or top to bottom.
 *
 * @param {(Cell | null)[][]} grid
 * @returns {Placed[][]}
 */
export function groups(grid) {
  const height = grid.length;
  const width = grid[0].length;
  const seen = grid.map((row) => row.map(() => false));
  /** @type {Placed[][]} */
  const found = [];
  for (let y = height - 1; y >= 0; y--) {
    for (let x = 0; x < width; x++) {
      if (!grid[y][x] || seen[y][x]) continue;
      /** @type {Placed[]} */
      const group = [];
      const stack = [[x, y]];
      seen[y][x] = true;
      while (stack.length > 0) {
        const [cx, cy] = /** @type {[number, number]} */ (stack.pop());
        group.push({
          x: cx,
          y: cy,
          kind: /** @type {Cell} */ (grid[cy][cx]).kind,
        });
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          if (!grid[ny][nx] || seen[ny][nx]) continue;
          seen[ny][nx] = true;
          stack.push([nx, ny]);
        }
      }
      found.push(group);
    }
  }
  return found;
}

/**
 * Lets every group that nothing holds up fall as one, until all are at rest,
 * and returns what fell.
 *
 * Fuzzballs cling to the ones they touch, so a group keeps its shape as it
 * falls.
 *
 * @param {(Cell | null)[][]} grid
 * @returns {Fall[]}
 */
export function looseFall(grid) {
  const height = grid.length;
  /** @type {Fall[]} */
  const falls = [];
  for (;;) {
    let moved = false;
    const found = groups(grid).sort(
      (a, b) => Math.max(...b.map((c) => c.y)) - Math.max(...a.map((c) => c.y)),
    );
    for (const group of found) {
      for (const c of group) grid[c.y][c.x] = null;
      let by = 0;
      while (
        group.every(
          (c) => c.y + by + 1 < height && grid[c.y + by + 1][c.x] === null,
        )
      ) {
        by++;
      }
      for (const c of group) grid[c.y + by][c.x] = { kind: c.kind };
      if (by > 0) {
        falls.push({ cells: group, by });
        moved = true;
        break;
      }
    }
    if (!moved) return falls;
  }
}

/**
 * Returns how many empty squares have a fuzzball somewhere above them.
 *
 * @param {(Cell | null)[][]} grid
 * @returns {number}
 */
export function holes(grid) {
  let count = 0;
  for (let x = 0; x < grid[0].length; x++) {
    let roofed = false;
    for (let y = 0; y < grid.length; y++) {
      if (grid[y][x]) roofed = true;
      else if (roofed) count++;
    }
  }
  return count;
}

/**
 * Returns each column's height: the rows from its highest fuzzball down to
 * the floor, holes and all.
 *
 * @param {(Cell | null)[][]} grid
 * @returns {number[]}
 */
export function heights(grid) {
  return grid[0].map((_, x) => {
    const top = grid.findIndex((row) => row[x] !== null);
    return top < 0 ? 0 : grid.length - top;
  });
}

/**
 * Returns whether the meter is full, so a shake can be used.
 *
 * @param {Game} game
 * @returns {boolean}
 */
export function canShake(game) {
  return !game.over && game.static >= game.rules.shakeCost;
}

/**
 * Shakes the board: every fuzzball lets go and tumbles straight down, and
 * every row that fills clears.
 *
 * The clump in play stays where it is unless the settled pile now covers it,
 * in which case it is lifted clear.
 *
 * @param {Game} game
 * @returns {ShakeRecord | null}
 */
export function shake(game) {
  if (!canShake(game)) return null;
  const { grid } = game;
  const height = grid.length;
  const holesBefore = holes(grid);
  /** @type {Fall[]} */
  const falls = [];
  for (let x = 0; x < game.rules.width; x++) {
    let floor = height - 1;
    for (let y = height - 1; y >= 0; y--) {
      const cell = grid[y][x];
      if (!cell) continue;
      if (floor !== y) {
        falls.push({ cells: [{ x, y, kind: cell.kind }], by: floor - y });
        grid[floor][x] = cell;
        grid[y][x] = null;
      }
      floor--;
    }
  }
  const rows = fullRows(grid);
  /** @type {Placed[]} */
  const cleared = [];
  for (const y of rows) {
    for (let x = 0; x < game.rules.width; x++) {
      cleared.push({ x, y, kind: /** @type {Cell} */ (grid[y][x]).kind });
      grid[y][x] = null;
    }
  }
  const settleFalls = rows.length > 0 ? rowFall(grid, rows) : [];
  const score = rows.length * game.rules.shakeRowScore * game.level;
  game.score += score;
  game.rows += rows.length;
  levelUp(game);
  game.static = 0;
  game.shakes++;
  game.holesShaken += holesBefore;
  if (game.active) {
    while (!fits(game, game.active)) {
      game.active = { ...game.active, y: game.active.y - 1 };
    }
  }
  return { falls, rows, cleared, settle: settleFalls, score, holesBefore };
}

/**
 * Returns the milliseconds a clump takes to fall 1 row at a level.
 *
 * @param {Rules} rules
 * @param {number} level
 * @returns {number}
 */
export function fallTime(rules, level) {
  const step = Math.min(level, rules.topLevel) - 1;
  return Math.round(1000 * Math.pow(0.84, step));
}
