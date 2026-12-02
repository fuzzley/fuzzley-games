import { itemAt } from "@fz/core/records";
import { gameBegun } from "../game/act";
import type { Progress } from "../game/game";
import { NEW_HOUSE } from "../house/new_house";
import { BARE } from "../look/look";
import { GUESTS } from "./guests";
import { REQUESTS } from "./requests";
import {
  VISITS,
  type VisitEntry,
  isVisitKey,
  isVisitOpen,
  nextOf,
  starsOf,
  visitEntry,
  visitInPlay,
} from "./visits";

/** Returns a request in its list by its number, from 1. */
function request(number: number): VisitEntry {
  return itemAt(REQUESTS, number - 1);
}

/** Returns a guest in its list by its number, from 1. */
function guest(number: number): VisitEntry {
  return itemAt(GUESTS, number - 1);
}

describe("VISITS", () => {
  it("are the requests, then the guests", () => {
    expect(VISITS).toEqual([...REQUESTS, ...GUESTS]);
  });
});

describe("visitEntry", () => {
  it.each([
    ["request:my-lucky-hat", request(20)],
    ["guest:stargazer", guest(4)],
  ] as const)("finds %s in its list", (key, entry) => {
    expect(visitEntry(key)).toBe(entry);
  });

  it.each(["request:stargazer", "guest:my-lucky-hat", "request:gone"] as const)(
    "finds nothing for %s, which the game has no visit of",
    (key) => {
      expect(visitEntry(key)).toBeUndefined();
    },
  );

  it("finds every request and every guest by its own key", () => {
    const entries = [...REQUESTS, ...GUESTS];

    expect(
      entries.map(({ data }) => visitEntry(`${data.kind}:${data.id}`)),
    ).toEqual(entries);
  });
});

describe("isVisitKey", () => {
  it.each(["request:my-lucky-hat", "guest:stargazer"])(
    "takes %s, a visit's key",
    (key) => {
      expect(isVisitKey(key)).toBe(true);
    },
  );

  it.each(["request:gone", "stargazer", "guest:", 3, undefined])(
    "refuses %j, no visit's key",
    (value) => {
      expect(isVisitKey(value)).toBe(false);
    },
  );
});

describe("visitInPlay", () => {
  it("finds the visit in play in its list", () => {
    const game = {
      ...gameBegun(NEW_HOUSE),
      visit: { visit: "guest:stargazer", arrived: BARE },
    } as const;

    expect(visitInPlay(game)).toBe(guest(4));
  });

  it("finds none where no visit is in play", () => {
    expect(visitInPlay(gameBegun(NEW_HOUSE))).toBeUndefined();
  });
});

describe("nextOf", () => {
  it.each([
    ["request 9", request(9), request(10)],
    ["guest 5", guest(5), guest(6)],
  ])("finds the visit after %s in its list", (_, entry, next) => {
    expect(nextOf(entry)).toBe(next);
  });

  it.each([request(36), guest(6)])(
    "finds none after the last of its list, $data.id",
    (entry) => {
      expect(nextOf(entry)).toBeUndefined();
    },
  );
});

describe("starsOf", () => {
  it("returns the most stars a visit has given", () => {
    const stars: Progress["stars"] = { "guest:stargazer": 2 };

    expect(starsOf(stars, guest(4).data)).toBe(2);
  });

  it("returns none for a visit never judged", () => {
    const stars: Progress["stars"] = { "request:stargazer": 2 };

    expect(starsOf(stars, guest(4).data)).toBe(0);
  });
});

describe("isVisitOpen", () => {
  it.each([request(1), guest(1)])(
    "opens the first of each list from the start: $data.id",
    (entry) => {
      expect(isVisitOpen({}, entry)).toBe(true);
    },
  );

  it.each([request(2), guest(2)])(
    "keeps the second of each list locked until the first has a star: $data.id",
    (entry) => {
      expect(isVisitOpen({}, entry)).toBe(false);
    },
  );

  it("opens a request once the one before has a star", () => {
    const stars: Progress["stars"] = { "request:game-day": 1 };

    expect(isVisitOpen(stars, request(4))).toBe(true);
  });

  it("opens the first request of a set once the last of the set before has a star", () => {
    const stars: Progress["stars"] = { "request:garden-party": 1 };

    expect(isVisitOpen(stars, request(10))).toBe(true);
  });

  it("keeps the first request of a set locked until the last of the set before has a star", () => {
    const stars: Progress["stars"] = { "request:game-day": 3 };

    expect(isVisitOpen(stars, request(10))).toBe(false);
  });

  it("keeps a request locked where the one before was judged with no star", () => {
    const stars: Progress["stars"] = { "request:game-day": 0 };

    expect(isVisitOpen(stars, request(4))).toBe(false);
  });

  it("keeps open a request that has a star itself", () => {
    const stars: Progress["stars"] = { "request:stuck-on-you": 2 };

    expect(isVisitOpen(stars, request(4))).toBe(true);
  });

  it("opens a guest by the guests' stars alone, not a request's of the same number", () => {
    const stars: Progress["stars"] = { "request:first-customer": 3 };

    expect(isVisitOpen(stars, guest(2))).toBe(false);
  });

  it("opens a guest once the guest before has a star", () => {
    const stars: Progress["stars"] = { "guest:first-guest": 1 };

    expect(isVisitOpen(stars, guest(2))).toBe(true);
  });
});
