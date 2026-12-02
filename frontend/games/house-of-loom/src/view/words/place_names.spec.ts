import { HOUSE_PLACES } from "../house/house_places";
import { placeName } from "./place_names";

describe("placeName", () => {
  it("names every place on the card as its tile says it, a room as the catalog does", () => {
    expect(HOUSE_PLACES.map(placeName)).toEqual([
      "Loom room",
      "Guest room",
      "Bedroom",
      "Dressing room",
      "Bath",
      "Parlor",
      "Front door",
      "Kitchen",
    ]);
  });
});
