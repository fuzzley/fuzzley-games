import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import {
  answered,
  goldenLines,
  goldenOf,
  goldens,
  lookIn,
  roomIn,
} from "../../../testing/golden";
import { judgeLook, judgeRoom } from "../../judge/judge";
import { visitorOf } from "../../judge/look_wishes";
import { GUESTS } from "../guests";
import { REQUESTS } from "../requests";

/** The goldens, read once. */
const GOLDENS = goldens();

// Every look and room in the pinned judgment baseline, judged by the game's
// judge for the game's visits (held to catalogs.json by visit_files.spec.ts),
// each golden line beside the game's answer in place of the pinned one.
describe("the judge's goldens", { timeout: SIM_TIMEOUT_MS }, () => {
  it("hold every request of the game's, in order", () => {
    expect(GOLDENS.requests.map(({ id }) => id)).toEqual(
      REQUESTS.map(({ data }) => data.id),
    );
  });

  it("hold every guest of the game's, in order", () => {
    expect(GOLDENS.guests.map(({ id }) => id)).toEqual(
      GUESTS.map(({ data }) => data.id),
    );
  });

  it.each(REQUESTS.map(({ data }) => data))(
    "judge each look for the request $id matching the pinned goldens",
    (request) => {
      const visitor = visitorOf(request, request.arrives);
      const lines = goldenLines(goldenOf(GOLDENS.requests, request.id));

      const judged = lines.map((line) =>
        answered(line, judgeLook(request.wishes, lookIn(line), visitor)),
      );

      expect(judged).toEqual(lines);
    },
  );

  it.each(GUESTS.map(({ data }) => data))(
    "judge each room for the guest $id matching the pinned goldens",
    (guest) => {
      const lines = goldenLines(goldenOf(GOLDENS.guests, guest.id));

      const judged = lines.map((line) =>
        answered(line, judgeRoom(guest.wishes, roomIn(line))),
      );

      expect(judged).toEqual(lines);
    },
  );
});
