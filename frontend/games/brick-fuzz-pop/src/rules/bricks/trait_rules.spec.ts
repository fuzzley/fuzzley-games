import { AIMS_PER_DEGREE, FIRST_AIM_DEGREES } from "@fz/brick-wall/rules/aims";
import { RADIUS } from "@fz/brick-wall/rules/field";
import { wallFrom } from "@fz/brick-wall/rules/level_picture";
import { eventsOf, flyPicture, near } from "../../testing/flights";
import { struckOf } from "../../testing/stand_ins";
import { BRICK_KINDS } from "../catalog/bricks";
import { fly } from "../flight/flight";
import { WALL_LEGEND } from "../levels/legend";
import { RULES, flightRulesOf } from "../round/round";
import { MOST_CHARGE, ZAP_DELAY } from "../tuning";
import { TRAIT_RULES } from "./trait_rules";

/** A wall's lowest row with three cages out of the way of a fuzzball straight up the middle, which number a cage over them 3, whatever its row. */
const THREE_CAGES = "C.C.....C";

/** A portal's twin, its pair's other portal, 3 rows over it and 4 columns right. */
const PORTAL_PAIR = ["......@..", ".........", ".........", "..@......"];

describe("TRAIT_RULES, directly", () => {
  describe("earths", () => {
    it.each([
      ["a plain fuzzball", {}],
      ["a charged fuzzball", { charge: 3 }],
      [
        "a hot shot, whose charge strike() keeps",
        { charge: MOST_CHARGE, hot: true },
      ],
    ] as const)("has its brick earth %s, leaving it hurt", (_, given) => {
      const struck = struckOf(given);

      TRAIT_RULES.earths.struck?.(struck, { kind: "earths" });

      expect([struck.hurts, struck.earths]).toEqual([true, true]);
    });
  });

  describe("never", () => {
    it.each([
      ["a plain fuzzball", {}],
      ["a charged fuzzball", { charge: 3 }],
      ["a hot shot", { charge: MOST_CHARGE, hot: true }],
      ["a zap", { by: "zap", side: 0 }],
      ["a blast", { by: "blast", side: 0 }],
    ] as const)("shields its brick from %s, earthing nothing", (_, given) => {
      const struck = struckOf(given);

      TRAIT_RULES.never.struck?.(struck, { kind: "never" });

      expect([struck.hurts, struck.earths]).toEqual([false, false]);
    });
  });

  describe("shelled", () => {
    it("shields its brick from a plain fuzzball, earthing nothing", () => {
      const struck = struckOf();

      TRAIT_RULES.shelled.struck?.(struck, { kind: "shelled" });

      expect([struck.hurts, struck.earths]).toEqual([false, false]);
    });

    it.each([
      ["a charged fuzzball", { charge: 1 }],
      ["a hot shot", { charge: MOST_CHARGE, hot: true }],
      ["a zap", { by: "zap", side: 0 }],
      ["a blast", { by: "blast", side: 0 }],
    ] as const)("leaves its brick hurt by %s, earthing nothing", (_, given) => {
      const struck = struckOf(given);

      TRAIT_RULES.shelled.struck?.(struck, { kind: "shelled" });

      expect([struck.hurts, struck.earths]).toEqual([true, false]);
    });
  });

  describe("recharges", () => {
    it.each([
      ["a plain fuzzball", {}],
      ["a charged fuzzball", { charge: 2 }],
    ] as const)("charges %s striking it to the most", (_, given) => {
      const struck = struckOf(given);

      TRAIT_RULES.recharges.struck?.(struck, { kind: "recharges" });

      expect(struck.charge).toBe(MOST_CHARGE);
    });

    it.each([
      ["a zap", { by: "zap", side: 0 }],
      ["a blast", { by: "blast", side: 0 }],
    ] as const)("charges nothing for %s", (_, given) => {
      const struck = struckOf(given);

      TRAIT_RULES.recharges.struck?.(struck, { kind: "recharges" });

      expect(struck.charge).toBe(0);
    });
  });

  describe("regrows", () => {
    it("has no rule for any moment of a flight, so moss takes hits as any brick", () => {
      expect(TRAIT_RULES.regrows).toEqual({});
    });
  });
});

describe("the bricks' own rules, flown", () => {
  // A fuzzball straight up from the floor meets a brick in field row 3 at
  // 2.5.
  it("earths a charged fuzzball's charge on steel, which turns it", () => {
    const flown = flyPicture({ picture: ["....#...."], charge: 3 });

    expect([
      eventsOf(flown, "strike"),
      eventsOf(flown, "turn").map(({ at, off }) => [at, off]),
    ]).toEqual([
      [
        {
          at: 2.5,
          kind: "strike",
          ball: 0,
          cell: 4,
          took: 0,
          left: 0,
          charge: 0,
          earthed: true,
        },
      ],
      [[2.5, "face"]],
    ]);
  });

  it("turns a plain fuzzball off a shell, which takes no hit", () => {
    const flown = flyPicture({ picture: ["....S...."] });

    expect([
      eventsOf(flown, "strike").map(({ took, left }) => [took, left]),
      eventsOf(flown, "turn").map(({ at, off }) => [at, off]),
    ]).toEqual([[[0, 2]], [[2.5, "face"]]]);
  });

  it("has a charged fuzzball spend its charge on a shell", () => {
    const flown = flyPicture({
      picture: ["....S...."],
      charge: 1,
    });

    expect(
      eventsOf(flown, "strike").map(({ took, left, charge }) => [
        took,
        left,
        charge,
      ]),
    ).toEqual([[1, 1, 0]]);
  });

  // Aimed at 45° into the pocket under one shell and left of another a row
  // lower, it meets both faces at once, and spends its charge on the first.
  it("turns a fuzzball off a shell met plain once a strike at the same moment spent its charge", () => {
    const picture = ["....S....", ".....S..."];

    const flown = flyPicture({
      picture,
      lowestRow: 2,
      x: 2.25,
      degrees: 45,
      charge: 2,
    });

    expect(
      eventsOf(flown, "strike").map(({ cell, took, left }) => [
        cell,
        took,
        left,
      ]),
    ).toEqual([
      [5, 2, 0],
      [13, 0, 2],
    ]);
  });

  // Straight up, it strikes the shell at 2.5 and turns down to land at 5.
  it.each([
    [
      "counts a strike a shell shields as a touch, which keeps a fuzzball from boredom",
      8,
      [],
    ],
    [
      "counts it as no hit, so the most a fuzzball flies without one still brings it home",
      4.5,
      [4.5],
    ],
  ])("%s", (_, mostIdle, yawned) => {
    const flown = fly(
      {
        wall: wallFrom(["....S...."], WALL_LEGEND, { lowestRow: 3 }),
        depth: 11,
        x: 4.5,
        aim: (90 - FIRST_AIM_DEGREES) * AIMS_PER_DEGREE,
        charge: 0,
        hot: false,
        mates: 0,
        friends: 0,
      },
      { bored: 4, mostIdle, kinds: BRICK_KINDS, traits: TRAIT_RULES },
    );

    expect(eventsOf(flown, "yawn").map(({ at }) => at)).toEqual(yawned);
  });

  it("has a zap break a shell", () => {
    const flown = flyPicture({ picture: ["..S.-...."] });

    expect(eventsOf(flown, "break").map(({ cell, by }) => [cell, by])).toEqual([
      [4, "fuzzball"],
      [2, "zap"],
    ]);
  });

  it("has a plain fuzzball wear moss, as any brick, in a flight", () => {
    const flown = flyPicture({ picture: ["....M...."] });

    expect(
      eventsOf(flown, "strike").map(({ took, left }) => [took, left]),
    ).toEqual([[1, 1]]);
  });

  it("leaves a hot shot its charge on steel, unearthed", () => {
    const flown = flyPicture({ picture: ["....#...."], hot: true });

    expect(
      eventsOf(flown, "strike").map(({ charge, earthed }) => [charge, earthed]),
    ).toEqual([[MOST_CHARGE, false]]);
  });

  // Aimed at 45° into the pocket under one tough brick and left of another
  // a row lower, it meets both faces at once.
  it("spends the charge on the bricks met at once from the floor up", () => {
    const picture = ["....2....", ".....2..."];

    const flown = flyPicture({
      picture,
      lowestRow: 2,
      x: 2.25,
      degrees: 45,
      charge: 2,
    });

    expect([
      eventsOf(flown, "strike").map(({ cell, took, left }) => [
        cell,
        took,
        left,
      ]),
      eventsOf(flown, "turn").map(({ dx, dy, off }) => [
        Math.sign(dx),
        Math.sign(dy),
        off,
      ]),
    ]).toEqual([
      [
        [5, 2, 0],
        [13, 1, 1],
      ],
      [[1, -1, "face"]],
    ]);
  });

  describe("frees", () => {
    it("frees the friend a cage holds, in its tint, as a fuzzball breaks it", () => {
      const flown = flyPicture({
        picture: ["....C....", ".........", THREE_CAGES],
        charge: 2,
      });

      expect(eventsOf(flown, "free")).toEqual([
        { at: 4.5, kind: "free", cell: 22, ink: 3 },
      ]);
    });

    it("frees nothing from a cage a fuzzball only strikes", () => {
      const flown = flyPicture({ picture: ["....C...."] });

      expect([eventsOf(flown, "free"), flown.wall.bricks[4]?.hits]).toEqual([
        [],
        1,
      ]);
    });

    // The cage stands two cells left of the row zapper.
    it("frees the friend, in its cage's tint, as a zap breaks the cage", () => {
      const flown = flyPicture({
        picture: ["..C.-....", ".........", THREE_CAGES],
      });

      expect(eventsOf(flown, "free")).toEqual([
        { at: 4.5 + ZAP_DELAY, kind: "free", cell: 20, ink: 3 },
      ]);
    });
  });

  // The bumper's middle stands at (4.5, 3.5). Straight up half the reach of
  // its disc to the right of its middle, a fuzzball meets it 30° round from
  // straight below, where a mirror would send it off at 30° over the floor.
  describe("kicks", () => {
    const reach = BRICK_KINDS.bumper.traits[2].radius + RADIUS;
    const x = 4.5 + reach / 2;
    const half = Math.sqrt(3) / 2;

    it("kicks a fuzzball meeting a bumper's disc straight away from its middle", () => {
      const flown = flyPicture({ picture: ["....B...."], x });

      expect(
        eventsOf(flown, "turn")
          .slice(0, 1)
          .map(({ x: atX, y, dx, dy, off }) => ({ atX, y, dx, dy, off })),
      ).toEqual([
        near({
          atX: x,
          y: 3.5 - reach * half,
          dx: 0.5,
          dy: -half,
          off: "bumper",
        }),
      ]);
    });

    it("kicks a charged fuzzball without its charge, the bumper whole", () => {
      const flown = flyPicture({ picture: ["....B...."], x, charge: 3 });

      expect([
        eventsOf(flown, "strike").map(({ took, left, charge, earthed }) => [
          took,
          left,
          charge,
          earthed,
        ]),
        flown.wall.bricks[4]?.kind,
      ]).toEqual([[[0, 0, 0, true]], "bumper"]);
    });
  });

  // A fuzzball straight up from the floor meets a prism in field row 3 at 2.5.
  // A plain one turns straight down off it; one of charge 2 breaks it and
  // flies on straight up, with 1 left.
  describe("splits", () => {
    const half = Math.sqrt(3) / 2;

    it.each([
      ["turns to", 0, -1],
      ["flies on with", 2, 1],
    ])(
      "sends two more fuzzballs off plain, 30° either side of the heading a fuzzball %s, its charge %i",
      (_, charge, up) => {
        const flown = flyPicture({ picture: ["....P...."], charge });

        expect([
          eventsOf(flown, "split"),
          eventsOf(flown, "launch")
            .slice(1)
            .map(({ role, dx, dy, charge: carried }) => [
              role,
              dx,
              dy,
              carried,
            ]),
        ]).toEqual([
          [{ at: 2.5, kind: "split", ball: 0, cell: 4, into: [1, 2] }],
          near([
            ["split", -0.5 * up, half * up, 0],
            ["split", 0.5 * up, half * up, 0],
          ]),
        ]);
      },
    );

    // The row zapper's zap breaks the prism two cells to its left.
    it("only breaks a prism a zap breaks", () => {
      const flown = flyPicture({ picture: ["..P.-...."] });

      expect([
        eventsOf(flown, "split"),
        eventsOf(flown, "break").map(({ cell, by }) => [cell, by]),
      ]).toEqual([
        [],
        [
          [4, "fuzzball"],
          [2, "zap"],
        ],
      ]);
    });
  });

  // A fuzzball straight up from the floor meets a brick in field row 3 at 2.5.
  describe("recharges", () => {
    it("charges the fuzzball that strikes wool to the most, and again as it breaks it, which it punches on with", () => {
      const flown = flyPicture({
        picture: ["....o....", "....o....", "....W...."],
        charge: 1,
      });

      expect([
        eventsOf(flown, "recharge"),
        eventsOf(flown, "strike").map(({ cell, took, charge }) => [
          cell,
          took,
          charge,
        ]),
      ]).toEqual([
        [{ at: 2.5, kind: "recharge", ball: 0, cell: 4 }],
        [
          [4, 1, MOST_CHARGE - 1],
          [13, 1, MOST_CHARGE - 1],
          [22, 1, MOST_CHARGE - 2],
        ],
      ]);
    });

    it("punches a plain fuzzball through wool, which flies on through the bricks behind it charged", () => {
      const flown = flyPicture({
        picture: ["....o....", "....o....", "....W...."],
      });

      expect([
        eventsOf(flown, "turn").map(({ off }) => off),
        eventsOf(flown, "strike").map(({ cell, charge }) => [cell, charge]),
        flown.punched,
      ]).toEqual([
        ["ceiling"],
        [
          [4, MOST_CHARGE - 1],
          [13, MOST_CHARGE - 1],
          [22, MOST_CHARGE - 2],
        ],
        [4, 13, 22],
      ]);
    });

    it("charges a hot shot that breaks wool, though it is full", () => {
      const flown = flyPicture({ picture: ["....W...."], hot: true });

      expect(eventsOf(flown, "recharge")).toEqual([
        { at: 2.5, kind: "recharge", ball: 0, cell: 4 },
      ]);
    });

    // The wool stands over a plain brick the player's fuzzball breaks and
    // turns off; its friend flies on up through the cell.
    it("charges a friend that breaks wool", () => {
      const flown = flyPicture({
        picture: ["....W....", "....o...."],
        friends: 1,
      });

      expect(eventsOf(flown, "recharge")).toEqual([
        expect.objectContaining({ ball: 1, cell: 13 }),
      ]);
    });

    it("charges nothing as a zap breaks wool", () => {
      const flown = flyPicture({ picture: ["..W.-...."] });

      expect([
        eventsOf(flown, "recharge"),
        eventsOf(flown, "break").map(({ cell, by }) => [cell, by]),
      ]).toEqual([
        [],
        [
          [4, "fuzzball"],
          [2, "zap"],
        ],
      ]);
    });
  });

  // Straight up from 2.5, its lowest row in field row 4: the fuzzball's
  // middle crosses into the lower portal's cell 3.75 on.
  describe("teleports", () => {
    // It comes out of the upper one's middle, turns off the ceiling, crosses
    // into the upper one's cell at 9.75, and comes out of the lower one's.
    it("sends a fuzzball crossing into a portal out of its twin, and back again once it has turned", () => {
      const flown = flyPicture({ picture: PORTAL_PAIR, lowestRow: 4, x: 2.5 });

      expect(
        eventsOf(flown, "portal").map(({ at, from, to }) => [at, from, to]),
      ).toEqual([
        [3.75, 2, 33],
        [9.75, 33, 2],
      ]);
    });

    it("lets a fuzzball through a portal whose twin waits over the ceiling, there and back", () => {
      const picture = [
        "......@..",
        ".........",
        ".........",
        ".........",
        ".........",
        ".........",
        ".........",
        ".........",
        "..@......",
      ];

      const flown = flyPicture({ picture, lowestRow: 4, x: 2.5 });

      expect([
        eventsOf(flown, "portal"),
        eventsOf(flown, "turn").map(({ off }) => off),
        eventsOf(flown, "land").map(({ x }) => x),
      ]).toEqual(near([[], ["ceiling"], [2.5]]));
    });

    // No level lays a portal out alone, but a wall handed in may hold one.
    it("lets a fuzzball through a portal with no twin, there and back", () => {
      const wall = wallFrom(PORTAL_PAIR, WALL_LEGEND, { lowestRow: 4 });
      const bricks = wall.bricks.map((brick) =>
        brick === null ? null : { ...brick, twin: null },
      );
      const aim = (90 - FIRST_AIM_DEGREES) * AIMS_PER_DEGREE;

      const flown = fly(
        {
          wall: { ...wall, bricks },
          depth: 11,
          x: 2.5,
          aim,
          charge: 0,
          hot: false,
          mates: 0,
          friends: 0,
        },
        flightRulesOf(RULES),
      );

      expect([
        eventsOf(flown, "portal"),
        eventsOf(flown, "turn").map(({ off }) => off),
        eventsOf(flown, "land").map(({ x }) => x),
      ]).toEqual(near([[], ["ceiling"], [2.5]]));
    });
  });
});
