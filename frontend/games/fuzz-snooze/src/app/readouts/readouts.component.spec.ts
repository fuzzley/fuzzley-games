import { figures } from "@fz/ui/testing";
import { render } from "@testing-library/angular";
import { ReadoutsComponent } from "./readouts.component";

describe("ReadoutsComponent", () => {
  it("shows the score, the wave and the best as a player reads them", async () => {
    await render(ReadoutsComponent, {
      inputs: { score: 16_200, wave: 12, best: 21_350 },
    });

    expect(figures()).toEqual([
      ["Score", "16,200"],
      ["Wave", "12"],
      ["Best", "21,350"],
    ]);
  });

  it("raises the best with the score once past it", async () => {
    await render(ReadoutsComponent, {
      inputs: { score: 21_400, wave: 12, best: 21_350 },
    });

    expect(figures()).toContainEqual(["Best", "21,400"]);
  });

  it("leaves the best out while there is none", async () => {
    await render(ReadoutsComponent, {
      inputs: { score: 0, wave: 1, best: null },
    });

    expect(figures()).toEqual([
      ["Score", "0"],
      ["Wave", "1"],
    ]);
  });
});
