import { type Tap, act, gameBegun } from "../../rules/game/act";
import type { Game } from "../../rules/game/game";
import { tapRulesOf } from "../../rules/game/tap_rules";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { BARE } from "../../rules/look/look";
import type { VisitKey } from "../../rules/visits/visit";
import { announcement } from "../../view/words/announce";
import { visitAnnouncement } from "./visit_announcement";

/** Returns a game begun in the dressing room, a request in play as it arrived plain, or none. */
function gameWith(visit?: VisitKey): Game {
  const begun = gameBegun(NEW_HOUSE);
  return visit === undefined
    ? begun
    : { ...begun, visit: { visit, arrived: BARE } };
}

/** Returns a game with the first guest staying in the guest room as it is handed, its big spot's shelf open. */
function guestStaying(): Game {
  return {
    ...gameBegun(NEW_HOUSE),
    place: { kind: "room", room: "guestRoom", part: "big" },
    visit: { visit: "guest:first-guest", arrived: BARE },
  };
}

/** Returns what the announcer says of taps played on a game in turn, of the last. */
function saidOf(game: Game, ...taps: readonly [Tap, ...Tap[]]): string | null {
  let was = game;
  let said: string | null = null;
  for (const tap of taps) {
    const tapped = act(
      was,
      tap,
      tapRulesOf(was, () => 0),
    );
    if (tapped === null) throw new Error(`${tap.kind} did nothing`);
    said = visitAnnouncement(
      announcement(tapped.change),
      tapped.change,
      was,
      tapped.game,
    );
    was = tapped.game;
  }
  return said;
}

describe("visitAnnouncement", () => {
  it("says only the change where no visit is in play", () => {
    expect(saidOf(gameWith(), { kind: "thing", id: "beanie" })).toBe(
      "Beanie on.",
    );
  });

  it("says the change, then the wish it granted and how many are granted", () => {
    expect(
      saidOf(gameWith("request:first-customer"), {
        kind: "thing",
        id: "beanie",
      }),
    ).toBe("Beanie on. A hat: granted. 1 of 3.");
  });

  it("says the change, then the wish it broke", () => {
    expect(
      saidOf(
        gameWith("request:nothing-silly"),
        { kind: "thing", id: "crown" },
        { kind: "thing", id: "mustache" },
      ),
    ).toBe("Mustache on. Nothing silly: no longer granted.");
  });

  it("says only the change where it turned no wish", () => {
    expect(
      saidOf(gameWith("request:first-customer"), {
        kind: "cut",
        id: "spiky",
      }),
    ).toBe("Cut: Spiky.");
  });

  it("says the request the house card's Dressing room tile ended, back where the card was opened", () => {
    expect(
      saidOf(
        gameWith("request:beach-day"),
        { kind: "house" },
        { kind: "dressingRoom" },
      ),
    ).toBe("Request 2 ended.");
  });

  it("says the room, then the request that going into it ended", () => {
    expect(
      saidOf(
        gameWith("request:beach-day"),
        { kind: "house" },
        { kind: "room", room: "parlor" },
      ),
    ).toBe("Parlor. Request 2 ended.");
  });

  it("says a thing put in the guest room, then the guest's wish it granted", () => {
    expect(saidOf(guestStaying(), { kind: "roomThing", id: "bed" })).toBe(
      "Bed in. A bed: granted. 1 of 3.",
    );
  });

  it("says the room, then the guest that going into it ended", () => {
    expect(
      saidOf(
        guestStaying(),
        { kind: "house" },
        { kind: "room", room: "parlor" },
      ),
    ).toBe("Parlor. Guest 1 ended.");
  });

  it("says nothing where neither the change nor the visit says anything", () => {
    expect(saidOf(gameWith("request:first-customer"), { kind: "hop" })).toBe(
      null,
    );
  });
});
