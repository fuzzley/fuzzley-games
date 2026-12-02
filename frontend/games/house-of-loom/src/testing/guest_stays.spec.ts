import { visiting } from "../rules/game/act_visits";
import { ROOMS } from "../rules/catalog/rooms";
import { GUEST_ROOM } from "../rules/house/guest_room";
import { guestStaying } from "./guest_stays";

describe("guestStaying", () => {
  it("has the guest in play in the guest room, the furniture's shelf open", () => {
    const { place, visit } = guestStaying("guest:stargazer");

    expect([place, visit?.visit]).toEqual([
      { kind: "room", room: GUEST_ROOM, part: "big" },
      "guest:stargazer",
    ]);
  });

  it("has the guest room as it starts, so none of the first guest's wishes is granted", () => {
    const game = guestStaying("guest:first-guest");

    expect([game.house[GUEST_ROOM], visiting(game)?.judged.granted]).toEqual([
      ROOMS[GUEST_ROOM].decor,
      [false, false, false],
    ]);
  });
});
