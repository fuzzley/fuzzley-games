import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import {
  answered,
  designGuest,
  designRequest,
  designVisitIds,
  goldenLines,
  goldens,
  lookIn,
  roomIn,
} from "../../../testing/golden";
import { judgeLook, judgeRoom } from "../../judge/judge";

/** The goldens, read once. */
const GOLDENS = goldens();

// Every look and room the sketch's judge answered, judged by the game's,
// each golden line beside the game's answer in place of the sketch's.
describe("the judge's goldens", { timeout: SIM_TIMEOUT_MS }, () => {
  it("hold every request of the design's, in order", () => {
    expect(GOLDENS.requests.map(({ id }) => id)).toEqual(
      designVisitIds("requests"),
    );
  });

  it("hold every guest of the design's, in order", () => {
    expect(GOLDENS.guests.map(({ id }) => id)).toEqual(
      designVisitIds("guests"),
    );
  });

  it.each(GOLDENS.requests)(
    "judge each look for the request $id as the sketch did",
    (golden) => {
      const { wishes, visitor } = designRequest(golden.id);
      const lines = goldenLines(golden);

      const judged = lines.map((line) =>
        answered(line, judgeLook(wishes, lookIn(line), visitor)),
      );

      expect(judged).toEqual(lines);
    },
  );

  it.each(GOLDENS.guests)(
    "judge each room for the guest $id as the sketch did",
    (golden) => {
      const wishes = designGuest(golden.id);
      const lines = goldenLines(golden);

      const judged = lines.map((line) =>
        answered(line, judgeRoom(wishes, roomIn(line))),
      );

      expect(judged).toEqual(lines);
    },
  );
});
