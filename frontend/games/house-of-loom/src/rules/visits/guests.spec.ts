import { isListOf, isRecord } from "@fz/core/json";
import { designExport } from "../../testing/design_files";
import { GUESTS } from "./guests";

/** Returns the ids of the guests the design's guests.mjs lists, in its order. */
async function designGuestIds(): Promise<readonly unknown[]> {
  const guests = await designExport("requests/guests.mjs", "GUESTS");
  return isListOf(guests, isRecord) ? guests.map(({ id }) => id) : [];
}

describe("GUESTS", () => {
  it("number the guests 1 to 6 in the order the design's guests.mjs has them", async () => {
    const ids = await designGuestIds();

    expect(GUESTS.map(({ number, data }) => [number, data.id])).toEqual(
      ids.map((id, place) => [place + 1, id]),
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
