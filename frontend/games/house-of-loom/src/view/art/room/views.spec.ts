import { keysOf } from "@fz/core/records";
import { ROOM_THING_IDS } from "../../../rules/catalog/room_things";
import { ROOM_VIEWS } from "./views";

describe("ROOM_VIEWS", () => {
  it("lists each room thing, in the catalog's order", () => {
    expect(keysOf(ROOM_VIEWS)).toEqual(ROOM_THING_IDS);
  });
});
