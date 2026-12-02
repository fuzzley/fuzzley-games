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

// Every look and room the sketch's judge answered, judged by the game's
// for the game's own visits, read from files visit_files.spec.ts holds to
// the design's, each golden line beside the game's answer in place of the
// sketch's.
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
    "judge each look for the request $id as the sketch did",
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
    "judge each room for the guest $id as the sketch did",
    (guest) => {
      const lines = goldenLines(goldenOf(GOLDENS.guests, guest.id));

      const judged = lines.map((line) =>
        answered(line, judgeRoom(guest.wishes, roomIn(line))),
      );

      expect(judged).toEqual(lines);
    },
  );
});
