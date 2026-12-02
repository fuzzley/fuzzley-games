import { type Tap, act, gameBegun } from "../../rules/game/act";
import type { Game } from "../../rules/game/game";
import { tapRulesOf } from "../../rules/game/tap_rules";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { BARE } from "../../rules/look/look";
import type { VisitKey } from "../../rules/visits/visit";
import { guestStaying } from "../../testing/guest_stays";
import { announcement } from "../../view/words/announce";
import { visitAnnouncement } from "./visit_announcement";

/** Returns a game begun in the dressing room, a request in play as it arrived plain, or none. */
function gameWith(visit?: VisitKey): Game {
  const begun = gameBegun(NEW_HOUSE);
  return visit === undefined
    ? begun
    : { ...begun, visit: { visit, arrived: BARE } };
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
    expect(
      saidOf(guestStaying("guest:first-guest"), {
        kind: "roomThing",
        id: "bed",
      }),
    ).toBe("Bed in. A bed: granted. 1 of 3.");
  });

  it("says a thing taken out of the guest room, then the guest's wish it broke", () => {
    expect(
      saidOf(
        guestStaying("guest:first-guest"),
        { kind: "roomThing", id: "bed" },
        { kind: "nothing" },
      ),
    ).toBe("Bed out. A bed: no longer granted.");
  });

  it("says a thing the guest minds put in, then the wish it broke", () => {
    expect(
      saidOf(guestStaying("guest:team-colors"), {
        kind: "roomThing",
        id: "tapestry",
      }),
    ).toBe("Tapestry in. Nothing fancy: no longer granted.");
  });

  it("says a thing dyed in the guest room, then the guest's wish its color granted", () => {
    expect(
      saidOf(
        guestStaying("guest:stargazer"),
        { kind: "roomThing", id: "roundRug" },
        { kind: "spotShelf", spot: "rug" },
        { kind: "swatch", dye: "lint" },
      ),
    ).toBe("Rug: Lint gray. Walls and rug in one color: granted. 1 of 3.");
  });

  it("says Undo in the guest room, the room as it stands, then the guest's wish it broke", () => {
    expect(
      saidOf(
        guestStaying("guest:first-guest"),
        { kind: "roomThing", id: "bed" },
        { kind: "undo" },
      ),
    ).toBe(
      "Undone. The guest room: painted walls, floorboards. A bed: no longer granted.",
    );
  });

  it("says the room, then the guest that going into it ended", () => {
    expect(
      saidOf(
        guestStaying("guest:first-guest"),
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
