import catalogs from "../../testing/fixtures/catalogs.json";
import { NEW_HOUSE } from "./new_house";

describe("NEW_HOUSE", () => {
  it("decorates each room as pinned for a new house", () => {
    expect(NEW_HOUSE).toStrictEqual(catalogs.newHouse);
  });
});
