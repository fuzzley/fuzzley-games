import { itemAt } from "@fz/core/records";
import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import type { RoomThingId } from "../rules/catalog/room_things";
import { judgeRoom } from "../rules/judge/judge";
import { GUESTS } from "../rules/visits/guests";
import { REQUESTS } from "../rules/visits/requests";
import type { GuestVisit, RequestVisit } from "../rules/visits/visit";
import solverFixture from "./fixtures/solver.json";
import { roomThingsAt, tilesAt } from "./owned_at";
import { playGuest, randomDresser } from "./solver";

/** Returns a request of the game's, by its number. */
function request(number: number): RequestVisit {
  return itemAt(REQUESTS, number - 1).data;
}

/** Returns a guest of the game's, by its number. */
function guest(number: number): GuestVisit {
  return itemAt(GUESTS, number - 1).data;
}

/** Looks up a pinned fixture entry by request or guest number. */
function pinnedAt<T>(record: Readonly<Record<string, T>>, number: number): T {
  const value = record[String(number)];
  if (value === undefined) {
    throw new RangeError(`No pinned solver fixture for #${String(number)}.`);
  }
  return value;
}

describe("randomDresser", () => {
  it.each([1, 15, 20, 24, 28])(
    "earns request %i its pinned star shares over 300 looks",
    (number) => {
      expect(randomDresser(request(number), tilesAt(number), 300)).toEqual(
        pinnedAt(solverFixture.randomDresser.sample300, number),
      );
    },
  );

  it("throws where it is told to draw no looks, which no share can be taken of", () => {
    expect(() => randomDresser(request(1), tilesAt(1), 0)).toThrow(RangeError);
  });

  // 4,000 looks in one call no batch can split: it stays in `pure`, whose
  // coverage reaches the default count where none is given, which slows it
  // two or three times over.
  it(
    "draws 4,000 looks where it is told no number, matching the pinned shares",
    { timeout: SIM_TIMEOUT_MS },
    () => {
      expect(randomDresser(request(3), tilesAt(3))).toEqual(
        solverFixture.randomDresser.default4000,
      );
    },
  );
});

describe("playGuest", () => {
  it.each([1, 3])(
    "plays guest %i to its pinned decorator shares and fewest things over 200 rooms",
    (number) => {
      const { atLeast, fewest } = playGuest(
        guest(number),
        roomThingsAt(number),
        { rooms: 200 },
      );

      expect({ atLeast, fewest: fewest?.things }).toEqual(
        pinnedAt(solverFixture.playGuest.sample200, number),
      );
    },
  );

  it("finds a room with as many things as it says, which grants all 3 wishes", () => {
    const { fewest } = playGuest(guest(1), roomThingsAt(1), {
      rooms: 1,
      climbs: 4,
      steps: 200,
    });

    expect(
      fewest && {
        things: Object.keys(fewest.decor).length - 2,
        stars: judgeRoom(guest(1).wishes, fewest.decor).stars,
      },
    ).toEqual({ things: fewest?.things, stars: 3 });
  });

  it("throws where it is told to try no rooms at random, which no share can be taken of", () => {
    expect(() =>
      playGuest(guest(1), roomThingsAt(1), { rooms: 0, climbs: 0 }),
    ).toThrow(RangeError);
  });

  it("finds no room where the player owns none that grants all 3 wishes", () => {
    const owned: ReadonlySet<RoomThingId> = new Set(
      [...roomThingsAt(6)].filter((id) => id !== "loom"),
    );

    expect(
      playGuest(guest(6), owned, { rooms: 10, climbs: 2, steps: 100 }).fewest,
    ).toBeUndefined();
  });

  // 4,000 rooms in one search no batch can split, which takes a second alone:
  // it stays in `pure`, whose coverage reaches the default count where none
  // is given, which slows it two or three times over.
  it(
    "plays 4,000 rooms where it is told no number, matching the pinned baseline",
    { timeout: SIM_TIMEOUT_MS },
    () => {
      const { atLeast, fewest } = playGuest(guest(4), roomThingsAt(4));

      expect({ atLeast, fewest: fewest?.things }).toEqual(
        solverFixture.playGuest.default4000,
      );
    },
  );
});
