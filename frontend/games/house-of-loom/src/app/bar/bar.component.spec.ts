import { TestBed } from "@angular/core/testing";
import { installFakeViewport, openBarMenu } from "@fz/game-ui/testing";
import { ThemeService } from "@fz/ui/theme";
import type { ThemeId } from "@fz/style/themes";
import { render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { VIEW_KIT } from "../play/view_kit";
import { ViewKitService } from "../play/view_kit.service";
import { LOAD_VIEW_KIT } from "../tokens";
import { BarComponent } from "./bar.component";

/** Describes how a spec renders the bar: Hint pressed or not, or left out with no visit in play, the sound on or off, How to play and the settings loading or not, the view's parts arrived or still loading, and the palette chosen. */
interface BarState {
  readonly hints?: boolean | null;
  readonly soundOn?: boolean;
  readonly helpLoading?: boolean;
  readonly settingsLoading?: boolean;
  readonly kit?: "arrived" | "loading";
  readonly theme?: ThemeId;
}

/** Renders the bar, no visit in play, the sound on, nothing loading, the view's parts arrived and the system's palette unless a spec says otherwise, and returns what it asks for. */
async function renderBar({
  hints = null,
  soundOn = true,
  helpLoading = false,
  settingsLoading = false,
  kit = "arrived",
  theme,
}: BarState = {}): Promise<string[]> {
  const asked: string[] = [];
  const { fixture } = await render(BarComponent, {
    inputs: { hints, soundOn, helpLoading, settingsLoading },
    on: {
      toggleHints: () => asked.push("toggleHints"),
      toggleSound: () => asked.push("toggleSound"),
      openHelp: () => asked.push("openHelp"),
      openSettings: () => asked.push("openSettings"),
    },
    providers: [
      {
        provide: LOAD_VIEW_KIT,
        useValue: () =>
          kit === "arrived"
            ? Promise.resolve(VIEW_KIT)
            : new Promise<never>(() => undefined),
      },
    ],
  });
  if (theme !== undefined) TestBed.inject(ThemeService).select(theme);
  if (kit === "arrived") await TestBed.inject(ViewKitService).arrived;
  await fixture.whenStable();
  return asked;
}

/** Returns the bar's picture of Liana, or null where it shows none. */
function lianasMark(): HTMLImageElement | null {
  return document.querySelector(".mark img");
}

describe("BarComponent", () => {
  it("names the game in the page's one heading, shown in a roomy window", async () => {
    await renderBar();

    expect(
      screen.getByRole("heading", { level: 1, name: "Liana's House of Loom" }),
    ).not.toHaveClass("fz-visually-hidden");
  });

  it("shows Liana's mark beside the name, a picture with no name of its own", async () => {
    await renderBar();

    expect(lianasMark()).toHaveAttribute("alt", "");
  });

  it.each([
    ["dark", "midnight"],
    ["light", "classic"],
  ] as const)("shows her mark in the palette's mode: %s", async (mode, id) => {
    await renderBar({ theme: id });

    expect(lianasMark()?.getAttribute("src")).toBe(VIEW_KIT.LIANA_MARKS[mode]);
  });

  it("shows no picture of her while the view's parts load", async () => {
    await renderBar({ kit: "loading" });

    expect(lianasMark()).toBeNull();
  });

  it.each([
    ["the sound", "Sound", "toggleSound"],
    ["How to play", "How to play", "openHelp"],
    ["the settings", "Settings", "openSettings"],
  ])("asks for %s", async (_, name, output) => {
    const asked = await renderBar();

    await userEvent.click(screen.getByRole("button", { name }));

    expect(asked).toEqual([output]);
  });

  it("asks for the hints at Hint", async () => {
    const asked = await renderBar({ hints: false });

    await userEvent.click(screen.getByRole("button", { name: "Hint" }));

    expect(asked).toEqual(["toggleHints"]);
  });

  it.each([
    [true, "true"],
    [false, "false"],
  ])(
    "shows Hint pressed while the hints are on: %s",
    async (hints, pressed) => {
      await renderBar({ hints });

      expect(screen.getByRole("button", { name: "Hint" })).toHaveAttribute(
        "aria-pressed",
        pressed,
      );
    },
  );

  it("offers Hint first while a visit is in play, its tooltip saying what it shows", async () => {
    await renderBar({ hints: false });

    expect(screen.getAllByRole("button").map((button) => button.title)).toEqual(
      ["Show the styles on each tile", "Sound", "How to play", "Settings"],
    );
  });

  it.each([
    [true, "true"],
    [false, "false"],
  ])(
    "shows Sound pressed while the sound is on: %s",
    async (soundOn, pressed) => {
      await renderBar({ soundOn });

      expect(screen.getByRole("button", { name: "Sound" })).toHaveAttribute(
        "aria-pressed",
        pressed,
      );
    },
  );

  it.each([
    [true, "true"],
    [false, null],
  ])("shows How to play busy while it loads: %s", async (helpLoading, busy) => {
    await renderBar({ helpLoading });

    expect(
      screen
        .getByRole("button", { name: "How to play" })
        .getAttribute("aria-busy"),
    ).toBe(busy);
  });

  it.each([
    [true, "true"],
    [false, null],
  ])(
    "shows Settings busy while the settings load: %s",
    async (settingsLoading, busy) => {
      await renderBar({ settingsLoading });

      expect(
        screen
          .getByRole("button", { name: "Settings" })
          .getAttribute("aria-busy"),
      ).toBe(busy);
    },
  );

  it("offers Sound, How to play and Settings in a roomy window, House being the stage's", async () => {
    await renderBar();

    expect(screen.getAllByRole("button").map((button) => button.title)).toEqual(
      ["Sound", "How to play", "Settings"],
    );
  });

  describe("on a phone held upright", () => {
    beforeEach(() => {
      installFakeViewport(390, 844);
    });

    it("leaves the name to a screen reader, for the buttons' room", async () => {
      await renderBar();

      expect(screen.getByRole("heading", { level: 1 })).toHaveClass(
        "fz-visually-hidden",
      );
    });

    it("keeps Sound and How to play in the bar, beside the menu", async () => {
      await renderBar();

      expect(
        screen.getAllByRole("button").map((button) => button.title),
      ).toEqual(["Sound", "How to play", "More actions"]);
    });

    it("moves Settings into the menu", async () => {
      await renderBar();

      const items = await openBarMenu(userEvent.setup());

      expect(items).toEqual(["Settings"]);
    });

    it("asks for the settings from the menu", async () => {
      const asked = await renderBar();
      const user = userEvent.setup();
      await openBarMenu(user);

      await user.click(screen.getByRole("menuitem", { name: "Settings" }));

      expect(asked).toEqual(["openSettings"]);
    });

    it("shows the menu's button busy while the settings load", async () => {
      await renderBar({ settingsLoading: true });

      expect(
        screen.getByRole("button", { name: "More actions" }),
      ).toHaveAttribute("aria-busy", "true");
    });

    it("moves the link home into the menu where there is no room for it", async () => {
      installFakeViewport(340, 700);
      await renderBar();

      const items = await openBarMenu(userEvent.setup());

      expect(items).toEqual(["Fuzzley Games", "Settings"]);
    });
  });

  it("leaves the name to a screen reader on a rail, on a phone on its side", async () => {
    installFakeViewport(844, 390);

    await renderBar();

    expect(screen.getByRole("heading", { level: 1 })).toHaveClass(
      "fz-visually-hidden",
    );
  });
});
