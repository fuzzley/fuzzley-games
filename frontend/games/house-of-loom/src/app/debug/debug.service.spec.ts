import { TestBed } from "@angular/core/testing";
import { ROOM_THING_IDS } from "../../rules/catalog/room_things";
import { START } from "../../rules/catalog/start";
import { WARDROBE_IDS, type WardrobeId } from "../../rules/catalog/wardrobe";
import { gameBegun } from "../../rules/game/act";
import { tapRulesOf } from "../../rules/game/tap_rules";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { FEEL } from "../../view/moment/feel";
import { DebugService } from "./debug.service";

/** What a game starts out owning. */
const STARTING: ReadonlySet<WardrobeId> = new Set(START.things);

/** Returns the debug menu's service. */
function debug(): DebugService {
  return TestBed.inject(DebugService);
}

describe("DebugService", () => {
  it("plays the feel it is given until the menu is made", () => {
    expect(debug().feelOr(FEEL)).toBe(FEEL);
  });

  it("plays the feel the menu tunes once it is made", () => {
    debug().tuningFrom(FEEL).tune("flyMs", 480);

    expect(debug().feelOr(FEEL)).toEqual({ ...FEEL, flyMs: 480 });
  });

  it("makes the menu's tuning once, keeping what it tuned", () => {
    debug().tuningFrom(FEEL).tune("flyMs", 480);

    expect(debug().tuningFrom(FEEL).tuning().flyMs).toBe(480);
  });

  it("opens only the tiles given until the menu owns everything", () => {
    expect(debug().tilesOwned(STARTING)).toBe(STARTING);
  });

  it("opens every tile of the wardrobe once the menu owns everything", () => {
    debug().ownEverything(true);

    expect([...debug().tilesOwned(STARTING)]).toEqual(WARDROBE_IDS);
  });

  it("opens only the room things given until the menu owns everything", () => {
    const given = new Set(START.roomThings);

    expect(debug().roomThingsOwned(given)).toBe(given);
  });

  it("opens every room thing once the menu owns everything", () => {
    debug().ownEverything(true);

    expect([...debug().roomThingsOwned(new Set())]).toEqual(ROOM_THING_IDS);
  });

  it("plays a tap by the rules given until the menu owns everything", () => {
    const rules = tapRulesOf(gameBegun(NEW_HOUSE), Math.random);

    expect(debug().rulesOf(rules)).toBe(rules);
  });

  it("plays a tap owning every tile and every room thing once the menu owns everything", () => {
    const rules = tapRulesOf(gameBegun(NEW_HOUSE), Math.random);
    debug().ownEverything(true);

    const { owned, ownedRoomThings } = debug().rulesOf(rules);

    expect([[...owned], [...ownedRoomThings]]).toEqual([
      WARDROBE_IDS,
      ROOM_THING_IDS,
    ]);
  });

  it("owns only what the player was given again once the menu says so", () => {
    debug().ownEverything(true);

    debug().ownEverything(false);

    expect(debug().ownsEverything()).toBe(false);
  });
});
