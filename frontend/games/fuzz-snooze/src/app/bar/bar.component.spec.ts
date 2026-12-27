import { installFakeViewport, openBarMenu } from "@fz/game-ui/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { testProviders } from "../../testing/test_providers";
import { BarComponent } from "./bar.component";

/** What a spec gets back from rendering the bar. */
interface RenderedBar {
  readonly user: UserEvent;
  readonly openSettings: ReturnType<typeof vi.fn>;
}

/** Renders the bar, and listens to what it asks for. */
async function renderBar(): Promise<RenderedBar> {
  const openSettings = vi.fn();
  await render(BarComponent, { on: { openSettings } });
  return { user: userEvent.setup(), openSettings };
}

/** Returns the page's one heading, which names the game. */
function title(): HTMLElement {
  return screen.getByRole("heading", { level: 1, name: "Fuzz Snooze" });
}

describe("BarComponent", () => {
  renderOnceFirst(renderBar, testProviders());

  it.each([
    ["a roomy screen", 1280, 800],
    ["a phone held upright", 390, 844],
  ])("shows the game's name in the page's one heading on %s", async (...at) => {
    const [, width, height] = at;
    installFakeViewport(width, height);

    await renderBar();

    expect(title()).not.toHaveClass("fz-visually-hidden");
  });

  it("keeps the name in the heading, but out of sight, on a rail", async () => {
    installFakeViewport(844, 390);

    await renderBar();

    expect(title()).toHaveClass("fz-visually-hidden");
  });

  it("holds Settings in the menu", async () => {
    const { user } = await renderBar();

    const items = await openBarMenu(user);

    expect(items).toEqual(["Settings"]);
  });

  it("asks for the settings from the menu", async () => {
    const { user, openSettings } = await renderBar();
    await openBarMenu(user);

    await user.click(screen.getByRole("menuitem", { name: "Settings" }));

    expect(openSettings).toHaveBeenCalledOnce();
  });

  it("moves the link home into the menu where there is no room for it", async () => {
    installFakeViewport(340, 700);
    const { user } = await renderBar();

    const items = await openBarMenu(user);

    expect(items).toEqual(["Fuzzley Games", "Settings"]);
  });
});
