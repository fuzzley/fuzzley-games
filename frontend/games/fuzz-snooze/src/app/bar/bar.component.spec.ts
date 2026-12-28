import { TestBed } from "@angular/core/testing";
import {
  installFakeViewport,
  openBarMenu,
  shellSpecProviders,
} from "@fz/game-ui/testing";
import { ConfirmService } from "@fz/ui/confirm";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { startPlay } from "../../testing/start_play";
import { GameService } from "../play/game.service";
import { BarComponent } from "./bar.component";

/** What a spec gets back from rendering the bar. */
interface RenderedBar {
  readonly user: UserEvent;
  readonly openSettings: ReturnType<typeof vi.fn>;
  readonly openHelp: ReturnType<typeof vi.fn>;
  readonly handBack: ReturnType<typeof vi.fn>;
}

/** Renders the bar, How to play loading or not, and listens to what it asks for. */
async function renderBar(helpLoading = false): Promise<RenderedBar> {
  const openSettings = vi.fn();
  const openHelp = vi.fn();
  const handBack = vi.fn();
  await render(BarComponent, {
    inputs: { helpLoading },
    on: { openSettings, openHelp, handBack },
  });
  return { user: userEvent.setup(), openSettings, openHelp, handBack };
}

/** Returns the page's one heading, which names the game. */
function title(): HTMLElement {
  return screen.getByRole("heading", { level: 1, name: "Fuzz Snooze" });
}

describe("BarComponent", () => {
  renderOnceFirst(() => renderBar(), shellSpecProviders());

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

  it("dims Pause until the game is under way", async () => {
    await renderBar();

    expect(screen.getByRole("button", { name: "Pause" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("pauses the game under way", async () => {
    const { user } = await renderBar();
    const game = TestBed.inject(GameService);
    startPlay(game);
    TestBed.tick();

    await user.click(screen.getByRole("button", { name: "Pause" }));

    expect(game.outcome()).toBe("paused");
  });

  it("goes on with the paused game, handing the board the focus", async () => {
    const { user, handBack } = await renderBar();
    const game = TestBed.inject(GameService);
    startPlay(game);
    game.pause();
    TestBed.tick();

    await user.click(screen.getByRole("button", { name: "Resume" }));

    expect({
      outcome: game.outcome(),
      handedBack: handBack.mock.calls.length,
    }).toEqual({ outcome: "playing", handedBack: 1 });
  });

  it("holds Settings, How to play and New game in the menu", async () => {
    const { user } = await renderBar();

    const items = await openBarMenu(user);

    expect(items).toEqual(["Settings", "How to play", "New game"]);
  });

  it("asks for the settings from the menu", async () => {
    const { user, openSettings } = await renderBar();
    await openBarMenu(user);

    await user.click(screen.getByRole("menuitem", { name: "Settings" }));

    expect(openSettings).toHaveBeenCalledOnce();
  });

  it("asks for How to play from the menu", async () => {
    const { user, openHelp } = await renderBar();
    await openBarMenu(user);

    await user.click(screen.getByRole("menuitem", { name: "How to play" }));

    expect(openHelp).toHaveBeenCalledOnce();
  });

  it("shows the menu's button busy while How to play loads", async () => {
    await renderBar(true);

    expect(
      screen.getByRole("button", { name: "More actions" }),
    ).toHaveAttribute("aria-busy", "true");
  });

  it("starts a new game from the menu", async () => {
    const { user } = await renderBar();
    await openBarMenu(user);

    await user.click(screen.getByRole("menuitem", { name: "New game" }));

    expect(TestBed.inject(GameService).runs()).toBe(1);
  });

  it("asks before New game throws away the game under way", async () => {
    const { user } = await renderBar();
    startPlay(TestBed.inject(GameService));
    await openBarMenu(user);

    await user.click(screen.getByRole("menuitem", { name: "New game" }));

    expect(TestBed.inject(ConfirmService).prompt()).toMatchObject({
      title: "Start a new game?",
    });
  });

  it("moves the link home into the menu where there is no room for it", async () => {
    installFakeViewport(340, 700);
    const { user } = await renderBar();

    const items = await openBarMenu(user);

    expect(items).toEqual([
      "Fuzzley Games",
      "Settings",
      "How to play",
      "New game",
    ]);
  });
});
