import { TestBed } from "@angular/core/testing";
import { shellSpecProviders } from "@fz/game-ui/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { fireEvent, render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { PINNED_TUNING } from "../../rules/tuning";
import { TUNING_SLIDERS } from "../../view/debug/tuning_menu";
import { DebugMenuComponent } from "./debug_menu.component";
import { TuningService } from "./tuning.service";

/** Renders the debug menu. */
async function renderMenu(): Promise<void> {
  await render(DebugMenuComponent);
}

/** Returns the slider of a number, by the label it shows, not its role and name, which would work out every slider's name. */
function slider(name: string): HTMLInputElement {
  return screen.getByLabelText<HTMLInputElement>(name);
}

/** Returns the numbers the game plays by. */
function tuning(): TuningService {
  return TestBed.inject(TuningService);
}

describe("DebugMenuComponent", () => {
  renderOnceFirst(renderMenu, shellSpecProviders());

  it("offers a slider for each number, at the design's", async () => {
    await renderMenu();

    expect({
      sliders: screen.getAllByRole("slider").length,
      slide: slider("Slide: speed").valueAsNumber,
    }).toEqual({
      sliders: TUNING_SLIDERS.length,
      slide: PINNED_TUNING.slideSpeed,
    });
  });

  it("hands a number to those the game plays by as its slider moves", async () => {
    await renderMenu();

    fireEvent.input(slider("Slide: speed"), { target: { value: "7" } });

    expect(tuning().rules().slideSpeed).toBe(7);
  });

  it("shows a number in its unit as its slider moves", async () => {
    await renderMenu();

    fireEvent.input(slider("Slide: speed"), { target: { value: "7" } });
    TestBed.tick();

    expect(slider("Slide: speed")).toHaveAttribute(
      "aria-valuetext",
      "7 widths/s",
    );
  });

  it("puts every number back at Reset the numbers", async () => {
    await renderMenu();
    fireEvent.input(slider("Slide: speed"), { target: { value: "7" } });

    await userEvent.click(
      screen.getByRole("button", { name: "Reset the numbers" }),
    );

    expect(tuning().rules()).toEqual(PINNED_TUNING);
  });

  it("writes the numbers moved as the lines of the pinned records they would replace", async () => {
    await renderMenu();

    fireEvent.input(slider("Slide: speed"), { target: { value: "7" } });

    expect(
      screen.getByText(/^\/\/ src\/rules\/tuning\.ts, PINNED_TUNING/),
    ).toHaveTextContent("slideSpeed: 7,");
  });
});
