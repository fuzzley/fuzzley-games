import { keysOf, recordOf } from "@fz/core/records";
import { ROOM_THING_IDS } from "../../../rules/catalog/room_things";
import { ROOM_ART } from "../../art/room/room_art";
import { ROOM_VIEWS } from "./views";

describe("ROOM_VIEWS", () => {
  it("lists each room thing, in the catalog's order", () => {
    expect(keysOf(ROOM_VIEWS)).toEqual(ROOM_THING_IDS);
  });

  it("places each room thing's picture where the house's art draws it", () => {
    expect(ROOM_VIEWS).toEqual(
      recordOf(ROOM_THING_IDS, (id) => ROOM_ART[id].view),
    );
  });
});
