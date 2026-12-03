import { ROOMS } from "../../rules/catalog/rooms";
import { roomPanel } from "./room_panel";

describe("roomPanel", () => {
  it("says the room is in the house, its name and its line, with Dress up and no Looks", () => {
    expect(roomPanel("kitchen")).toEqual({
      place: "The house",
      name: "Kitchen",
      line: ROOMS.kitchen.line,
      dressUp: true,
      looks: false,
      picture: false,
    });
  });
});
