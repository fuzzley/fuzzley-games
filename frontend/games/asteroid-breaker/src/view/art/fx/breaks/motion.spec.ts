import { itemAt } from "@fz/core/records";
import type { ArtScale } from "@fz/phaser/shapes";
import { ROCK_OUTLINES } from "../../../../rules/rocks/rocks";
import { ROCK_RADIUS } from "../../../../rules/tuning";
import { ART_PALETTE, ART_SCALE } from "../../../../testing/art_frames";
import { fourPlaces } from "../../../../testing/numbers";
import { DARK_PALETTE } from "../../../../testing/roles";
import { inLight } from "../../../colors/rock_light";
import { mixTone } from "../../../colors/tones";
import { BREAK_MS } from "../../../effects/flourishes/timing";
import { litBy } from "../../rocks/light";
import { turnedBy } from "../../rocks/space";
import { energyOf } from "../energy";
import {
  type Broken,
  GLINT_POINTS,
  type Round,
  dustAt,
  glintAt,
  puffAt,
  roundOf,
  shardAt,
  shardPushOf,
  sparkAt,
  tickAt,
  wholeAt,
} from "./motion";
import { type Break, breakOf } from "./shapes";
import {
  KINDS_AND_SIZES,
  STONE,
  UNPADDED,
  placed,
  streak,
} from "./testing/broken";

/** Returns a rock broken at a turn, by a blow along a way, as the scene keeps it. */
function brokenAt(
  made: Break,
  turn = 0,
  way: { readonly x: number; readonly y: number } = { x: 0, y: 0 },
): Broken {
  return { made, turn, push: shardPushOf(way.x, way.y, turn, { x: 0, y: 0 }) };
}

/**
 * Returns a record's entries with each number rounded to nine places, so
 * one worked out two ways reads the same.
 */
function ninePlaces(record: object): Readonly<Record<string, unknown>> {
  return Object.fromEntries(
    Object.entries(record).map(([key, value]) => [
      key,
      typeof value === "number" ? Math.round(value * 1e9) / 1e9 : value,
    ]),
  );
}

/** Returns a record a disc's or a ring's place is written into. */
function round(): Round {
  return { x: 0, y: 0, radius: 0, width: 0, color: 0, alpha: 0 };
}

/** The scale the art's specs draw at's rock radius for a large rock, in device pixels. */
const LARGE_PX = ROCK_RADIUS.large * ART_SCALE.unit;

/** Returns the latest time a break of a rock shows anything, in milliseconds after it broke. */
function lastShownAt(made: Break): number {
  return Math.max(
    ...made.shards.map(({ life }) => 30 + life),
    ...made.sparks.map(({ delay, life }) => delay + life),
    ...made.glints.map(({ delay }) => delay + 150),
  );
}

/** Returns whether anything of a break shows a time after it broke. */
function showsAt(made: Break, since: number, scale: ArtScale): boolean {
  const broken = brokenAt(made);
  const energy = energyOf(DARK_PALETTE.flame, DARK_PALETTE);
  return [
    wholeAt(broken, since, DARK_PALETTE, scale, placed()),
    dustAt(broken, since, DARK_PALETTE, scale, round()),
    ...made.shards.map((shard) =>
      shardAt(shard, broken, since, DARK_PALETTE, scale, placed()),
    ),
    ...made.puffs.map((puff) =>
      puffAt(puff, broken, since, DARK_PALETTE, scale, round()),
    ),
    ...made.sparks.map((tick) =>
      sparkAt(tick, broken, since, energy, scale, streak(), streak()),
    ),
    ...made.glints.map((glint) =>
      glintAt(glint, broken, since, DARK_PALETTE, scale, placed()),
    ),
  ].some(Boolean);
}

/** Returns how far from a break's middle anything of it is drawn a time after it broke, in field units, turned and pushed. */
function drawnReachAt(made: Break, since: number): number {
  const broken = brokenAt(made, 0.7, { x: 0.6, y: -0.8 });
  const energy = energyOf(DARK_PALETTE.flame, DARK_PALETTE);
  const reachOfPoints = (points: readonly { x: number; y: number }[]) =>
    Math.max(...points.map(({ x, y }) => Math.hypot(x, y)));
  const reaches: number[] = [];
  const shape = placed();
  if (wholeAt(broken, since, DARK_PALETTE, UNPADDED, shape)) {
    reaches.push(shape.scale * reachOfPoints(made.shape.outline));
  }
  for (const shard of made.shards) {
    if (shardAt(shard, broken, since, DARK_PALETTE, UNPADDED, shape)) {
      reaches.push(
        Math.hypot(shape.x, shape.y) +
          shape.scale * reachOfPoints(shard.points),
      );
    }
  }
  const disc = round();
  if (dustAt(broken, since, DARK_PALETTE, UNPADDED, disc)) {
    reaches.push(disc.radius + disc.width / 2);
  }
  for (const puff of made.puffs) {
    if (puffAt(puff, broken, since, DARK_PALETTE, UNPADDED, disc)) {
      reaches.push(Math.hypot(disc.x, disc.y) + disc.radius);
    }
  }
  const body = streak();
  for (const tick of made.sparks) {
    if (sparkAt(tick, broken, since, energy, UNPADDED, body, streak())) {
      reaches.push(Math.hypot(body.toX, body.toY) + body.width / 2);
    }
  }
  for (const glint of made.glints) {
    if (glintAt(glint, broken, since, DARK_PALETTE, UNPADDED, shape)) {
      reaches.push(Math.hypot(shape.x, shape.y) + shape.scale);
    }
  }
  return Math.max(0, ...reaches);
}

/** Returns how far from a break's middle anything of it is drawn at any time, in field units, a few milliseconds apart. */
function farthestDrawn(made: Break): number {
  return Math.max(
    ...Array.from({ length: BREAK_MS / 2 }, (_, i) =>
      drawnReachAt(made, i * 2),
    ),
  );
}

describe("a break's time", () => {
  it("is under half a second", () => {
    expect(BREAK_MS).toBeLessThan(500);
  });

  it.each(KINDS_AND_SIZES)(
    "leaves nothing of a %s rock %s's break, in any outline, by its time",
    (kind, size) => {
      const breaks = Array.from({ length: ROCK_OUTLINES }, (_, outline) =>
        breakOf({ kind, size, outline }),
      );

      expect({
        last: breaks.every((made) => lastShownAt(made) <= BREAK_MS),
        shown: breaks.map((made) => showsAt(made, BREAK_MS, ART_SCALE)),
      }).toEqual({
        last: true,
        shown: breaks.map(() => false),
      });
    },
  );

  it.each(KINDS_AND_SIZES)(
    "draws a %s rock %s's break no farther from its middle than its reach, and most of the way there",
    (kind, size) => {
      const made = breakOf({ kind, size, outline: 0 });

      const farthest = farthestDrawn(made);

      expect({
        within: farthest <= made.reach + 1e-9,
        most: farthest > made.reach * 0.8,
      }).toEqual({ within: true, most: true });
    },
  );

  it("shows the rock whole until it comes apart, then its shards", () => {
    const broken = brokenAt(STONE);
    const shardsAt = (since: number): number =>
      STONE.shards.filter((shard) =>
        shardAt(shard, broken, since, DARK_PALETTE, ART_SCALE, placed()),
      ).length;

    expect({
      whole: [0, 29, 30].map((since) =>
        wholeAt(broken, since, DARK_PALETTE, ART_SCALE, placed()),
      ),
      shards: [0, 29, 30].map(shardsAt),
    }).toEqual({
      whole: [true, true, false],
      shards: [0, 0, STONE.shards.length],
    });
  });

  it("flies most shards for a few frames and its heroes the whole time", () => {
    const broken = brokenAt(STONE);

    const left = STONE.shards.filter((shard) =>
      shardAt(shard, broken, 230, DARK_PALETTE, ART_SCALE, placed()),
    );

    expect(left).toEqual(STONE.shards.filter(({ hero }) => hero));
  });
});

describe("wholeAt()", () => {
  it("flashes the rock's ink toward white on a dark field as it breaks, unturned from where it lay", () => {
    const into = placed();
    const ink = DARK_PALETTE.rocks.stone;

    wholeAt(brokenAt(STONE, 0.5), 0, DARK_PALETTE, ART_SCALE, into);

    expect(into).toEqual({
      x: 0,
      y: 0,
      turn: 0.5,
      scale: LARGE_PX,
      color: mixTone(ink, mixTone(ink, 0xffffff, 0.9), 0.86),
      alpha: 1,
    });
  });

  it("flashes it toward a pale tint of its ink on a light field", () => {
    const into = placed();
    const ink = ART_PALETTE.rocks.stone;

    wholeAt(brokenAt(STONE), 0, ART_PALETTE, ART_SCALE, into);

    expect(into.color).toBe(mixTone(ink, mixTone(ink, 0xffffff, 0.62), 0.86));
  });

  it("fades the flash after its first frame or two", () => {
    const flashAt = (since: number): number => {
      const into = placed();
      wholeAt(brokenAt(STONE), since, DARK_PALETTE, ART_SCALE, into);
      return into.color;
    };

    expect(flashAt(29)).not.toBe(flashAt(0));
  });
});

describe("shardAt()", () => {
  /** A hero of the stone's that lies off its middle. */
  const hero = itemAt(
    STONE.shards.filter((shard) => shard.hero),
    0,
  );

  it("lays a shard where its facet lay, at its size, as the rock comes apart, turned with the rock", () => {
    const turn = 0.7;
    const into = placed();

    shardAt(hero, brokenAt(STONE, turn), 30, DARK_PALETTE, ART_SCALE, into);

    const at = turnedBy(hero.at, turn);
    expect({ ...into, color: 0 }).toEqual({
      x: at.x * LARGE_PX,
      y: at.y * LARGE_PX,
      turn,
      scale: LARGE_PX,
      color: 0,
      alpha: 1,
    });
  });

  it("flies it out along its way, pushed along the blow's, as far as its reach once its life is nearly run", () => {
    const blow = { x: 0, y: 1 };
    const into = placed();
    const broken = brokenAt(STONE, 0, blow);

    shardAt(
      hero,
      broken,
      30 + hero.life * 0.999,
      DARK_PALETTE,
      ART_SCALE,
      into,
    );

    const heading = Math.atan2(hero.out.y + 0.38, hero.out.x) + hero.sway;
    const far = hero.reach;
    expect([into.x / LARGE_PX, into.y / LARGE_PX]).toEqual([
      expect.closeTo(hero.at.x + Math.cos(heading) * far, 6),
      expect.closeTo(hero.at.y + Math.sin(heading) * far, 6),
    ]);
  });

  it("turns the blow's push back by the rock's turn, as the rock lay", () => {
    const push = shardPushOf(1, 0, Math.PI / 2, { x: 0, y: 0 });

    expect([push.x, push.y]).toEqual([
      expect.closeTo(0, 12),
      expect.closeTo(-0.38, 12),
    ]);
  });

  it("pushes nothing for a blow that came no way", () => {
    expect(shardPushOf(0, 0, 1, { x: 9, y: 9 })).toEqual({ x: 0, y: 0 });
  });

  it("tumbles it and shrinks it as it flies", () => {
    const into = placed();
    const half = 30 + hero.life / 2;

    shardAt(hero, brokenAt(STONE, 0.2), half, DARK_PALETTE, ART_SCALE, into);

    expect([into.turn, into.scale]).toEqual([
      0.2 + hero.spin / 2,
      (LARGE_PX * (1 + hero.shrink)) / 2,
    ]);
  });

  it("colors it as the field's light falls on the way it faces once its flash is over, fading toward the field's color", () => {
    const into = placed();
    const since = 30 + hero.life / 2;
    const turned = 0.2 + hero.spin / 2;

    shardAt(hero, brokenAt(STONE, 0.2), since, DARK_PALETTE, ART_SCALE, into);

    const lit = inLight(
      DARK_PALETTE.rocks.stone,
      litBy(hero.facing, turned, DARK_PALETTE.rockLight),
    );
    expect([into.color, into.alpha]).toEqual([
      mixTone(lit, DARK_PALETTE.field, 0.5 ** 1.6 * 0.85),
      1 - 0.5 ** 3,
    ]);
  });

  it("colors a crystal's gem in the crystal's ink, its body in a stone's", () => {
    const crystal = breakOf({ kind: "crystal", size: "large", outline: 0 });
    const inkOf = (part: "gem" | "body"): number => {
      const shard = itemAt(
        crystal.shards.filter((each) => each.part === part),
        0,
      );
      const into = placed();
      shardAt(
        shard,
        brokenAt(crystal),
        30 + 100,
        DARK_PALETTE,
        ART_SCALE,
        into,
      );
      const faced = litBy(
        shard.facing,
        shard.spin * (100 / shard.life),
        DARK_PALETTE.rockLight,
      );
      const lit = (ink: number): number =>
        mixTone(
          inLight(ink, faced),
          DARK_PALETTE.field,
          (100 / shard.life) ** 1.6 * 0.85,
        );
      return into.color === lit(DARK_PALETTE.rocks.crystal)
        ? DARK_PALETTE.rocks.crystal
        : into.color === lit(DARK_PALETTE.rocks.stone)
          ? DARK_PALETTE.rocks.stone
          : NaN;
    };

    expect([inkOf("gem"), inkOf("body")]).toEqual([
      DARK_PALETTE.rocks.crystal,
      DARK_PALETTE.rocks.stone,
    ]);
  });

  it("flashes it toward the flash's tone as it first flies", () => {
    const flashed = placed();
    const after = placed();
    const broken = brokenAt(STONE);

    shardAt(hero, broken, 31, DARK_PALETTE, ART_SCALE, flashed);
    shardAt(hero, broken, 95, DARK_PALETTE, ART_SCALE, after);

    const lit = inLight(
      DARK_PALETTE.rocks.stone,
      litBy(hero.facing, hero.spin * (65 / hero.life), DARK_PALETTE.rockLight),
    );
    expect({
      brighter: flashed.color !== after.color,
      over:
        after.color ===
        mixTone(lit, DARK_PALETTE.field, (65 / hero.life) ** 1.6 * 0.85),
    }).toEqual({ brighter: true, over: true });
  });

  it("is gone once its life has run", () => {
    expect(
      shardAt(
        hero,
        brokenAt(STONE),
        30 + hero.life,
        DARK_PALETTE,
        ART_SCALE,
        placed(),
      ),
    ).toBe(false);
  });
});

describe("dustAt() and puffAt()", () => {
  it("spreads the dust's ring from inside the rock to past its edge, thinning and fading, in its ink mixed toward the field", () => {
    const first = round();
    const later = round();
    const broken = brokenAt(STONE);

    dustAt(broken, 16, DARK_PALETTE, ART_SCALE, first);
    dustAt(broken, 400, DARK_PALETTE, ART_SCALE, later);

    expect({
      from: first.radius > 0.7 * LARGE_PX && first.radius < LARGE_PX,
      past: later.radius > 1.7 * LARGE_PX && later.radius < 1.75 * LARGE_PX,
      thins: later.width < first.width,
      fades: later.alpha < first.alpha,
      color: first.color,
    }).toEqual({
      from: true,
      past: true,
      thins: true,
      fades: true,
      color: mixTone(DARK_PALETTE.rocks.stone, DARK_PALETTE.field, 0.3),
    });
  });

  it("mixes the dust further toward a light field", () => {
    const into = round();

    dustAt(brokenAt(STONE), 100, ART_PALETTE, ART_SCALE, into);

    expect(into.color).toBe(
      mixTone(ART_PALETTE.rocks.stone, ART_PALETTE.field, 0.45),
    );
  });

  it("draws the ring a CSS pixel wide at least", () => {
    const into = round();
    const small = { unit: 1, pixelRatio: 3 };

    dustAt(brokenAt(STONE), 400, DARK_PALETTE, small, into);

    expect(into.width).toBe(3);
  });

  it("shows no dust before it starts or once it has spread", () => {
    const broken = brokenAt(STONE);

    expect(
      [15, BREAK_MS - 20].map((since) =>
        dustAt(broken, since, DARK_PALETTE, ART_SCALE, round()),
      ),
    ).toEqual([false, false]);
  });

  it("lays each puff on the ring, turned with the rock, swelling as it fades", () => {
    const puff = itemAt(STONE.puffs, 0);
    const ring = round();
    const into = round();
    const turn = 1.1;
    const broken = brokenAt(STONE, turn);

    dustAt(broken, 200, DARK_PALETTE, ART_SCALE, ring);
    puffAt(puff, broken, 200, DARK_PALETTE, ART_SCALE, into);

    const done = (200 - 15) / (BREAK_MS - 35);
    expect(ninePlaces(into)).toEqual(
      ninePlaces({
        x: Math.cos(puff.angle + turn) * ring.radius * puff.at,
        y: Math.sin(puff.angle + turn) * ring.radius * puff.at,
        radius: LARGE_PX * puff.r * (0.7 + 0.9 * done),
        width: 0,
        color: ring.color,
        alpha: 0.42 * (1 - done),
      }),
    );
  });

  it("shows no puff where no dust shows", () => {
    const puff = itemAt(STONE.puffs, 0);

    expect(
      puffAt(puff, brokenAt(STONE), 10, DARK_PALETTE, ART_SCALE, round()),
    ).toBe(false);
  });
});

describe("sparkAt() and tickAt()", () => {
  const energy = energyOf(DARK_PALETTE.flame, DARK_PALETTE);
  const tick = { angle: 0, reach: 2, length: 0.5, delay: 20, life: 200 };
  const start = { from: 0.5, width: 0.1 };

  it("throws a spark out from near the middle along its way once its delay is past, its head bright", () => {
    const body = streak();
    const hot = streak();

    tickAt(tick, 20, start, 0, energy, ART_SCALE, body, hot);

    const from = 0.5 * ART_SCALE.unit;
    expect({ body, hot }).toEqual({
      body: {
        fromX: from,
        fromY: 0,
        toX: from,
        toY: 0,
        width: 0.1 * ART_SCALE.unit,
        color: energy.body,
        alpha: 1,
      },
      hot: {
        fromX: from,
        fromY: 0,
        toX: from,
        toY: 0,
        width: 0.1 * ART_SCALE.unit * 0.6,
        color: energy.hot,
        alpha: 1,
      },
    });
  });

  it("flies its head out to its reach, its tail behind it, shortening and fading", () => {
    const body = streak();
    const hot = streak();

    tickAt(tick, 20 + 100, start, 0, energy, ART_SCALE, body, hot);

    const { unit } = ART_SCALE;
    const head = (0.5 + 2 * (1 - 0.5 ** 3)) * unit;
    const tail = head - 0.5 * unit * (1 - 0.5 * 0.7);
    expect([body.fromX, body.toX, hot.fromX, body.alpha]).toEqual([
      expect.closeTo(tail, 9),
      expect.closeTo(head, 9),
      expect.closeTo(tail + (head - tail) * 0.55, 9),
      0.75,
    ]);
  });

  it("turns it by the way it is thrown about, and draws it a CSS pixel wide at least", () => {
    const body = streak();

    tickAt(
      tick,
      120,
      start,
      Math.PI / 2,
      energy,
      { unit: 1, pixelRatio: 2 },
      body,
      streak(),
    );

    expect([body.fromX, body.width]).toEqual([expect.closeTo(0, 9), 2]);
  });

  it("shows nothing before its delay or after its life", () => {
    expect(
      [19, 220].map((since) =>
        tickAt(tick, since, start, 0, energy, ART_SCALE, streak(), streak()),
      ),
    ).toEqual([false, false]);
  });

  it("throws a break's sparks from near its middle, as wide as its kind's", () => {
    const iron = breakOf({ kind: "iron", size: "large", outline: 0 });
    const spark = itemAt(iron.sparks, 0);
    const body = streak();

    sparkAt(
      spark,
      brokenAt(iron),
      spark.delay,
      energy,
      ART_SCALE,
      body,
      streak(),
    );

    const from = ROCK_RADIUS.large * 0.45 * ART_SCALE.unit;
    expect([Math.hypot(body.fromX, body.fromY), body.width]).toEqual([
      expect.closeTo(from, 9),
      0.14 * ART_SCALE.unit,
    ]);
  });
});

describe("glintAt()", () => {
  const ice = breakOf({ kind: "ice", size: "large", outline: 0 });
  const glint = itemAt(ice.glints, 0);

  it("swells a glint where it shows, turned with the rock, padded, then lets it go", () => {
    const into = placed();
    const turn = 0.4;
    const peak = glint.delay + 0.35 * 150;

    glintAt(glint, brokenAt(ice, turn), peak, DARK_PALETTE, ART_SCALE, into);

    const at = turnedBy(glint.at, turn);
    expect(ninePlaces(into)).toEqual(
      ninePlaces({
        x: at.x * LARGE_PX,
        y: at.y * LARGE_PX,
        turn: glint.turn,
        scale: LARGE_PX * glint.r + 0.6 * ART_SCALE.pixelRatio,
        color: DARK_PALETTE.glint,
        alpha: 0.95,
      }),
    );
  });

  it("draws it in the rock's ink on a light field", () => {
    const into = placed();

    glintAt(
      glint,
      brokenAt(ice),
      glint.delay + 50,
      ART_PALETTE,
      ART_SCALE,
      into,
    );

    expect(into.color).toBe(ART_PALETTE.rocks.ice);
  });

  it("shows it as a speck as it starts, and nothing before its delay or after its time", () => {
    const into = placed();
    const broken = brokenAt(ice);

    const shown = [glint.delay - 1, glint.delay, glint.delay + 150].map(
      (since) => glintAt(glint, broken, since, DARK_PALETTE, ART_SCALE, into),
    );

    expect(shown).toEqual([false, true, false]);
  });

  it("draws a four-point star, its waist a fifth of its reach", () => {
    expect(
      GLINT_POINTS.map(({ x, y }) => fourPlaces(Math.hypot(x, y))),
    ).toEqual([1, 0.2, 1, 0.2, 1, 0.2, 1, 0.2]);
  });
});

describe("roundOf()", () => {
  it("draws a round in the fewest corners whose sides fall no further inside its circle than it may, or the finest there is", () => {
    const radii = [2, 5, 10, 20, 40, 80, 150];

    const corners = radii.map((radius) => roundOf(radius, 0.5, 1).sides.length);

    expect(corners).toEqual([6, 8, 12, 16, 24, 32, 48]);
  });

  it("draws a round of a size in CSS pixels in as many corners at any pixel ratio", () => {
    const corners = [1, 2, 3].map(
      (pixelRatio) => roundOf(20 * pixelRatio, 0.5, pixelRatio).sides.length,
    );

    expect(corners).toEqual([16, 16, 16]);
  });

  it("closes a round's sides on its circle, each meeting the next, and fans its inside from its first corner", () => {
    const { sides, fan } = roundOf(10, 0.5, 1);
    const text = ({ x, y }: { x: number; y: number }): string =>
      `${fourPlaces(x)},${fourPlaces(y)}`;

    const ends = sides.map(([, to]) => text(to));

    expect({
      ends,
      radii: new Set(
        sides.flat().map(({ x, y }) => fourPlaces(Math.hypot(x, y))),
      ),
      fan: fan.map((corners) => corners.map(text)),
    }).toEqual({
      ends: [...sides.slice(1), ...sides.slice(0, 1)].map(([from]) =>
        text(from),
      ),
      radii: new Set([1]),
      fan: Array.from({ length: sides.length - 2 }, (_, triangle) =>
        [0, triangle + 1, triangle + 2].map((corner) =>
          text(sides[corner]?.[0] ?? { x: Number.NaN, y: Number.NaN }),
        ),
      ),
    });
  });
});
