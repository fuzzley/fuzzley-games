import { recordOf } from "@fz/core/records";
import { render, screen } from "@testing-library/angular";
import { SHAPE_IDS } from "../../rules/clumps/shapes";
import { WaitingComponent } from "./waiting.component";

describe("WaitingComponent", () => {
  it("is a picture named for the counts", async () => {
    await render(WaitingComponent, {
      inputs: {
        counts: {
          ...recordOf(SHAPE_IDS, () => 0),
          "stick-3": 2,
          elbow: 1,
          square: 1,
        },
      },
    });

    expect(
      screen.getByRole("img", {
        name: "Waiting: 2 sticks of 3, 1 elbow, 1 square",
      }),
    ).toBeInTheDocument();
  });
});
