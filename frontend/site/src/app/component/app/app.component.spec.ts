import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { appConfig } from "../../app.config";
import { AppComponent } from "./app.component";

/** Renders the site as main.ts boots it, at an address. */
async function renderAt(url: string): Promise<void> {
  const { navigate } = await render(AppComponent, {
    providers: appConfig.providers,
  });
  await navigate(url);
}

describe("AppComponent", () => {
  renderOnceFirst(() => renderAt("/"), []);

  it("shows the site header and footer around the routed page", async () => {
    await renderAt("/");

    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "All games" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });

  it("announces through a live region every page shares", async () => {
    await renderAt("/?q=no-such-game");

    expect(
      screen.getByText("No games match.", {
        selector: '[aria-live="polite"]',
      }),
    ).toBeInTheDocument();
  });
});
