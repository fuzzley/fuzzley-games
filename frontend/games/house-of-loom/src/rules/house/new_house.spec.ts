import { designCall } from "../../testing/design_files";
import { NEW_HOUSE } from "./new_house";

describe("NEW_HOUSE", () => {
  it("decorates each room as the design's house starts", async () => {
    const house = await designCall("sketch/house.mjs", "newHouse");

    expect(NEW_HOUSE).toStrictEqual(house);
  });
});
