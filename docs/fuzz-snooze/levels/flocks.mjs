/**
 * The flocks of the design, one for each of the first 20 waves, as rows of
 * letters with the top row first.
 *
 * A letter is a kind of sleepyhead: `s` a light sleeper, `y` a yawner, `d` a deep
 * sleeper, `t` a tumbler, `k` a sinker. A dot is an empty place.
 */

/** @typedef {keyof typeof ARRIVES} Kind */
/** @typedef {"together" | "ripple" | "counter"} Sway */
/**
 * @typedef {object} Flock
 * @property {string} name The line shown when the wave starts.
 * @property {readonly string[]} rows The flock, top row first, 7 letters a row.
 * @property {Sway} sway How its rows sway against each other.
 * @property {number} amp How far a row sways to each side, in widths.
 * @property {number} period How long one sway there and back takes, in seconds.
 */

/** The widest a flock may be, in places. */
export const FLOCK_COLUMNS = 7;

/** The tallest a flock may be, in rows. */
export const FLOCK_ROWS = 5;

/** The most sleepyheads of one kind that may touch in a flock, so a jolt never wakes a whole one. */
export const MOST_TOUCHING = 7;

/** The fewest a flock's biggest group of one kind may hold, so every flock has a run worth a jolt. */
export const FEWEST_TOUCHING = 4;

/** The first wave each kind may appear in. */
export const ARRIVES = /** @type {const} */ ({ s: 1, y: 2, d: 3, t: 4, k: 6 });

/** The wave the flocks start to come round again from, once all 20 are played. */
export const LOOP_FROM = 9;

/** @type {readonly Flock[]} */
export const FLOCKS = [
  {
    name: "Two pillows",
    rows: [".ss.ss.", "sss.sss", ".ss.ss."],
    sway: "together",
    amp: 0.8,
    period: 5,
  },
  {
    name: "First yawn",
    rows: ["..y.y..", ".ss.ss.", "sss.sss"],
    sway: "together",
    amp: 0.8,
    period: 5,
  },
  {
    name: "Bunk beds",
    rows: ["ss...ss", "dd...dd", "ss...ss", "ss...ss"],
    sway: "together",
    amp: 0.8,
    period: 4.6,
  },
  {
    name: "Rolling over",
    rows: ["t.....t", ".sssss.", "..sys..", "...s..."],
    sway: "ripple",
    amp: 0.7,
    period: 5,
  },
  {
    name: "The big yawn",
    rows: ["..yyy..", ".s...s.", ".s...s.", ".ds.sd.", "..sss.."],
    sway: "together",
    amp: 0.8,
    period: 4.6,
  },
  {
    name: "Lead weight",
    rows: ["sssksss", ".ss.ss.", "..s.s..", "..t.t.."],
    sway: "ripple",
    amp: 0.7,
    period: 4.6,
  },
  {
    name: "Patchwork quilt",
    rows: ["ss.dd.s", "ss.dd.s", ".y.ss.y", "t..ss.t"],
    sway: "counter",
    amp: 0.5,
    period: 5,
  },
  {
    name: "Hammock",
    rows: ["s.....s", "ss...ss", ".sdkds.", "..yty.."],
    sway: "together",
    amp: 0.8,
    period: 4.2,
  },
  {
    name: "Heart of the night",
    rows: [".ss.ss.", "sysssys", ".sdkds.", "..sts..", "...s..."],
    sway: "together",
    amp: 0.8,
    period: 4.2,
  },
  {
    name: "Stairs to bed",
    rows: ["s......", "ds.....", "ydss...", "sksst.."],
    sway: "ripple",
    amp: 0.8,
    period: 4.2,
  },
  {
    name: "Two clouds",
    rows: [".ss.ss.", "sss.sss", ".dy.yd.", ".kt.tk."],
    sway: "counter",
    amp: 0.5,
    period: 4.6,
  },
  {
    name: "Tossing and turning",
    rows: ["ss...yy", ".ss.dd.", "..tkt..", ".dd.ss.", "yy...ss"],
    sway: "counter",
    amp: 0.6,
    period: 4.2,
  },
  {
    name: "New moon",
    rows: ["..ssss.", ".sdd...", ".sk....", ".sdd...", "..ytss."],
    sway: "together",
    amp: 0.8,
    period: 4,
  },
  {
    name: "Curtains",
    rows: ["yssdssy", "kssdssk", "tssdsst"],
    sway: "ripple",
    amp: 0.8,
    period: 4,
  },
  {
    name: "Diamond in the fluff",
    rows: ["...y...", "..sds..", ".sskss.", "..sds..", "...t..."],
    sway: "ripple",
    amp: 0.8,
    period: 4,
  },
  {
    name: "Picket fence",
    rows: ["ddd.ddd", "sss.sss", "sss.sss", "k.y.y.k", "t.....t"],
    sway: "counter",
    amp: 0.5,
    period: 4.2,
  },
  {
    name: "Down we go",
    rows: ["ddddddd", ".ykyky.", "..ttt..", "...s..."],
    sway: "together",
    amp: 0.8,
    period: 3.8,
  },
  {
    name: "Bookends",
    rows: ["kd...dk", "ys...sy", "ts...st", "ss...ss", "dd...dd"],
    sway: "counter",
    amp: 0.5,
    period: 4,
  },
  {
    name: "Snore choir",
    rows: ["yyyyyyy", "sdsdsds", ".k.t.k."],
    sway: "ripple",
    amp: 0.8,
    period: 3.8,
  },
  {
    name: "The whole dorm",
    rows: ["ydkykdy", "dssdssd", "tssdsst", "sk.y.ks", "sss.sss"],
    sway: "ripple",
    amp: 0.8,
    period: 3.8,
  },
];

/**
 * Returns the flock a wave brings, coming round again once all are played.
 *
 * @param {number} wave The wave's number, from 1.
 * @returns {Flock}
 */
export function flockOfWave(wave) {
  if (wave <= FLOCKS.length) {
    return /** @type {Flock} */ (FLOCKS[wave - 1]);
  }
  const span = FLOCKS.length - LOOP_FROM + 1;
  const index = LOOP_FROM - 1 + ((wave - FLOCKS.length - 1) % span);
  return /** @type {Flock} */ (FLOCKS[index]);
}

/**
 * Returns the size of the largest group of one kind in a flock whose places
 * touch side to side or one above the other, which is the most a jolt wakes
 * when the rows are in line.
 *
 * @param {Flock} flock
 * @returns {number}
 */
export function biggestGroup(flock) {
  const grid = flock.rows.map((row) => [...row]);
  const seen = new Set();
  let most = 0;
  grid.forEach((row, r) => {
    row.forEach((letter, c) => {
      if (letter === "." || seen.has(`${r},${c}`)) return;
      let size = 0;
      const todo = [[r, c]];
      seen.add(`${r},${c}`);
      while (todo.length > 0) {
        const [a, b] = /** @type {[number, number]} */ (todo.pop());
        size += 1;
        for (const [da, db] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const next = `${a + /** @type {number} */ (da)},${b + /** @type {number} */ (db)}`;
          if (
            grid[a + /** @type {number} */ (da)]?.[
              b + /** @type {number} */ (db)
            ] === letter &&
            !seen.has(next)
          ) {
            seen.add(next);
            todo.push([
              a + /** @type {number} */ (da),
              b + /** @type {number} */ (db),
            ]);
          }
        }
      }
      most = Math.max(most, size);
    });
  });
  return most;
}

/**
 * Lists what is wrong with the flocks, which is nothing when they are sound.
 *
 * @returns {string[]}
 */
export function faults() {
  /** @type {string[]} */
  const found = [];
  FLOCKS.forEach((flock, index) => {
    const wave = index + 1;
    if (flock.rows.length > FLOCK_ROWS) {
      found.push(`wave ${wave}: ${flock.rows.length} rows`);
    }
    for (const row of flock.rows) {
      if (row.length !== FLOCK_COLUMNS) {
        found.push(`wave ${wave}: a row of ${row.length}`);
      }
      for (const letter of row) {
        if (letter === ".") continue;
        const first = ARRIVES[/** @type {Kind} */ (letter)];
        if (first === undefined) {
          found.push(`wave ${wave}: no kind "${letter}"`);
        } else if (first > wave) {
          found.push(`wave ${wave}: "${letter}" comes at wave ${first}`);
        }
      }
    }
    if (flock.amp > (9 - FLOCK_COLUMNS) / 2 - 0.1) {
      found.push(`wave ${wave}: sways off the screen`);
    }
    const most = biggestGroup(flock);
    if (most > MOST_TOUCHING) {
      found.push(`wave ${wave}: ${most} of a kind touch`);
    }
    if (most < FEWEST_TOUCHING) {
      found.push(`wave ${wave}: only ${most} of a kind touch`);
    }
  });
  return found;
}
