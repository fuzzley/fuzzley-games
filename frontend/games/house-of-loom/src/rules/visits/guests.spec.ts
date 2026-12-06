import catalogs from "../../testing/fixtures/catalogs.json";
import { GUESTS } from "./guests";

describe("GUESTS", () => {
  it("number the guests 1 to 6 in their pinned order", () => {
    expect(GUESTS.map(({ number, data }) => [number, data.id])).toEqual(
      catalogs.guests,
    );
  });

  it("number each guest as the guests' file does", () => {
    expect(GUESTS.map(({ data }) => data.number)).toEqual(
      GUESTS.map(({ number }) => number),
    );
  });

  it("keep beside each guest the guests' list as read", () => {
    expect(GUESTS.every(({ set, data }) => set.guests.includes(data))).toBe(
      true,
    );
  });
});
