import { TestBed } from "@angular/core/testing";
import {
  type FakeViewport,
  installFakeViewport,
  openBarMenu,
} from "@fz/game-ui/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { testProviders } from "../../testing/test_providers";
import { SettingsService } from "../settings/settings.service";
import { BarComponent } from "./bar.component";

/** What a spec gets back from rendering the bar. */
interface RenderedBar {
  readonly user: UserEvent;
  readonly openSettings: ReturnType<typeof vi.fn>;
  readonly detectChanges: () => void;
}

/** Renders the bar, and listens to what it asks for. */
async function renderBar(): Promise<RenderedBar> {
  const openSettings = vi.fn();
  const { fixture } = await render(BarComponent, { on: { openSettings } });
  return {
    user: userEvent.setup(),
    openSettings,
    detectChanges: () => {
      fixture.detectChanges();
    },
  };
}

describe("BarComponent", () => {
  renderOnceFirst(renderBar, testProviders());

  describe("on a roomy screen", () => {
    it("names the page with one heading", async () => {
      await renderBar();

      expect(
        screen.getByRole("heading", { level: 1, name: "Fuzz Dump" }),
      ).toBeInTheDocument();
    });

    // A browser reads a tooltip that says what an `aria-label` says again,
    // as the description, so the round button is named by its tooltip.
    it("gives Settings no label beside its tooltip, so its name is read once", async () => {
      await renderBar();

      expect(
        screen.getByRole("button", { name: "Settings" }),
      ).not.toHaveAttribute("aria-label");
    });

    it("shows the sound pressed while it is on", async () => {
      await renderBar();

      expect(screen.getByRole("button", { name: "Sound" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    it("turns the sound off, which the settings keep", async () => {
      const { user } = await renderBar();

      await user.click(screen.getByRole("button", { name: "Sound" }));

      expect(TestBed.inject(SettingsService).settings().sound).toBe(false);
    });

    it("asks for the settings", async () => {
      const { user, openSettings } = await renderBar();

      await user.click(screen.getByRole("button", { name: "Settings" }));

      expect(openSettings).toHaveBeenCalledOnce();
    });
  });

  describe("on a compact screen", () => {
    let viewport: FakeViewport;

    beforeEach(() => {
      viewport = installFakeViewport(390, 844);
    });

    it("still shows the game's name in the page's one heading", async () => {
      await renderBar();

      expect(
        screen.getByRole("heading", { level: 1, name: "Fuzz Dump" }),
      ).not.toHaveClass("fz-visually-hidden");
    });

    it("keeps the name in the heading, but out of sight, on a rail", async () => {
      viewport.setSize(844, 390);
      await renderBar();

      expect(
        screen.getByRole("heading", { level: 1, name: "Fuzz Dump" }),
      ).toHaveClass("fz-visually-hidden");
    });

    it("moves the sound and the settings into the menu", async () => {
      const { user } = await renderBar();

      const items = await openBarMenu(user);

      expect(items).toEqual(["Turn sound off", "Settings"]);
    });

    it("turns the sound off from the menu", async () => {
      const { user } = await renderBar();
      await openBarMenu(user);

      await user.click(
        screen.getByRole("menuitem", { name: "Turn sound off" }),
      );

      expect(TestBed.inject(SettingsService).settings().sound).toBe(false);
    });

    it("offers to turn the sound back on from the menu", async () => {
      const { user, detectChanges } = await renderBar();
      TestBed.inject(SettingsService).update({ sound: false });
      detectChanges();

      const items = await openBarMenu(user);

      expect(items[0]).toBe("Turn sound on");
    });

    it("asks for the settings from the menu", async () => {
      const { user, openSettings } = await renderBar();
      await openBarMenu(user);

      await user.click(screen.getByRole("menuitem", { name: "Settings" }));

      expect(openSettings).toHaveBeenCalledOnce();
    });

    it("moves the link home into the menu where there is no room for it", async () => {
      viewport.setSize(340, 700);
      const { user } = await renderBar();

      const items = await openBarMenu(user);

      expect(items[0]).toBe("Fuzzley Games");
    });
  });
});
