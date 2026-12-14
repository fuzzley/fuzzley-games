import { Injectable, computed, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { recordOf } from "@fz/core/records";
import { installFakeViewport } from "@fz/game-ui/testing";
import { fireEvent, render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { SHAPE_IDS } from "../../rules/clumps/shapes";
import { newGame } from "../../rules/game/game";
import {
  type ShownGame,
  canPocket,
  canShake,
  shownGame,
} from "../../rules/game/shown";
import { paintArt } from "../../testing/art_roles";
import type { BoardCommand } from "../../view/input/commands";
import { ClumpPicturesService } from "../clump_pictures/clump_pictures.service";
import { GameService } from "../play/game.service";
import type { TouchWay } from "../../view/input/touch";
import { SettingsService } from "../settings/settings.service";
import { ControlsComponent } from "./controls.component";

/** A clump in play, as the rules show one coming in. */
const IN_PLAY: Pick<ShownGame, "clump"> = {
  clump: { shape: "tee", turn: 0, at: { x: 3, y: 0 } },
};

/**
 * The game service, showing whatever game a spec gives it, and keeping each
 * command it is handed, as the rules' stand-in takes none yet.
 */
@Injectable()
class SeenGame extends GameService {
  /** The game shown, which a spec sets. */
  readonly showing = signal<ShownGame>(shownGame(newGame(1)));
  /** Each command handed to the game, in order. */
  readonly heard: BoardCommand[] = [];

  override readonly shown = this.showing.asReadonly();
  override readonly canPocket = computed(
    () => this.moving() && canPocket(this.shown()),
  );
  override readonly canShake = computed(
    () => this.moving() && canShake(this.shown()),
  );

  override command(command: BoardCommand): void {
    this.heard.push(command);
    super.command(command);
  }

  /** Starts the game, its board drawn, showing it with some of it changed. */
  startWith(change: Partial<ShownGame> = {}): void {
    this.setDrawn(true);
    this.command("go");
    this.heard.length = 0;
    this.show(change);
  }

  /** Pauses the game and resumes it, so it counts back into play. */
  countBack(): void {
    this.pause();
    this.command("go");
    this.heard.length = 0;
  }

  /** Shows the game with some of it changed. */
  show(change: Partial<ShownGame>): void {
    this.showing.set({ ...shownGame(newGame(1)), ...change });
  }
}

/** What a spec gets back from rendering the controls. */
interface RenderedControls {
  readonly game: SeenGame;
  readonly handBack: ReturnType<typeof vi.fn>;
  readonly destroy: () => void;
}

/** Renders the controls over a game a spec can set. */
async function renderControls(): Promise<RenderedControls> {
  const handBack = vi.fn();
  const { fixture } = await render(ControlsComponent, {
    providers: [SeenGame, { provide: GameService, useExisting: SeenGame }],
    on: { handBack },
  });
  return {
    game: TestBed.inject(SeenGame),
    handBack,
    destroy: () => {
      fixture.destroy();
    },
  };
}

/** Renders the controls for a way to play by touch, and returns them. */
async function renderFor(touch: TouchWay): Promise<RenderedControls> {
  const rendered = await renderControls();
  TestBed.inject(SettingsService).update({ touch });
  TestBed.tick();
  return rendered;
}

/** Renders the controls for the touch buttons, a clump in play, and returns them. */
async function renderInPlay(): Promise<RenderedControls> {
  const rendered = await renderFor("buttons");
  rendered.game.startWith(IN_PLAY);
  TestBed.tick();
  return rendered;
}

/** Returns Pocket, by its name, whatever is in it. */
function pocketButton(): HTMLElement {
  return screen.getByRole("button", { name: /^Pocket, / });
}

describe("ControlsComponent's Pocket", () => {
  it("is dim until the game is in play", async () => {
    await renderControls();

    expect(pocketButton()).toHaveAttribute("aria-disabled", "true");
  });

  it("is offered while the clump in play may go into it", async () => {
    const { game } = await renderControls();

    game.startWith(IN_PLAY);
    TestBed.tick();

    expect(pocketButton()).toHaveAttribute("aria-disabled", "false");
  });

  it("is dim once used, until the clump comes to rest", async () => {
    const { game } = await renderControls();

    game.startWith({ ...IN_PLAY, pocket: "elbow", pocketUsed: true });
    TestBed.tick();

    expect(pocketButton()).toHaveAttribute("aria-disabled", "true");
  });

  it("is named for the clump in it", async () => {
    const { game } = await renderControls();

    game.show({ pocket: "hook-left" });
    TestBed.tick();

    expect(
      screen.getByRole("button", { name: "Pocket, left hook" }),
    ).toBeInTheDocument();
  });

  it("is named empty while nothing is in it", async () => {
    await renderControls();

    expect(
      screen.getByRole("button", { name: "Pocket, empty" }),
    ).toBeInTheDocument();
  });

  it("shows the clump in it", async () => {
    paintArt();
    const { game } = await renderControls();

    game.show({ pocket: "square" });
    TestBed.tick();

    expect(pocketButton().querySelector("img")?.src).toBe(
      TestBed.inject(ClumpPicturesService).pictures()?.square.src,
    );
  });

  it("tucks the clump in play into the pocket as a finger lands on it", async () => {
    const { game } = await renderControls();
    game.startWith(IN_PLAY);
    TestBed.tick();

    fireEvent.pointerDown(pocketButton(), { button: 0 });

    expect(game.heard).toEqual([{ type: "pocket" }]);
  });

  it("keeps the focus off itself as a finger lands, and hands it to the board", async () => {
    const { handBack } = await renderControls();

    const kept = !fireEvent.pointerDown(pocketButton(), { button: 0 });

    expect({ kept, handedBack: handBack.mock.calls.length }).toEqual({
      kept: true,
      handedBack: 1,
    });
  });

  it("ignores a press of another mouse button", async () => {
    const { game } = await renderControls();
    game.startWith(IN_PLAY);
    TestBed.tick();

    fireEvent.pointerDown(pocketButton(), { button: 2 });

    expect(game.heard).toEqual([]);
  });

  it("ignores the click after a finger's press, which pressed it already", async () => {
    const { game } = await renderControls();
    game.startWith(IN_PLAY);
    TestBed.tick();

    fireEvent.click(pocketButton(), { detail: 1 });

    expect(game.heard).toEqual([]);
  });

  it("tucks the clump in at Enter, keeping the focus", async () => {
    const { game } = await renderControls();
    game.startWith(IN_PLAY);
    TestBed.tick();
    pocketButton().focus();

    await userEvent.keyboard("{Enter}");

    expect({ heard: game.heard, focused: document.activeElement }).toEqual({
      heard: [{ type: "pocket" }],
      focused: pocketButton(),
    });
  });

  it("does nothing at a press while dim", async () => {
    const { game } = await renderControls();
    game.startWith({ ...IN_PLAY, pocketUsed: true });
    TestBed.tick();

    fireEvent.pointerDown(pocketButton(), { button: 0 });
    fireEvent.click(pocketButton(), { detail: 0 });

    expect(game.heard).toEqual([]);
  });

  it("keeps its keys, so Space presses it rather than reaching what holds it", async () => {
    await renderControls();
    const heard = vi.fn();
    document.addEventListener("keydown", heard);

    fireEvent.keyDown(pocketButton(), { code: "Space" });
    document.removeEventListener("keydown", heard);

    expect(heard).not.toHaveBeenCalled();
  });
});

describe("ControlsComponent's Shake", () => {
  /** Returns Shake, by its name, however full its meter. */
  function shakeButton(): HTMLElement {
    return screen.getByRole("button", { name: /^Shake/ });
  }

  it("is dim until the meter is full", async () => {
    const { game } = await renderControls();

    game.startWith({ ...IN_PLAY, static: 11 });
    TestBed.tick();

    expect(shakeButton()).toHaveAttribute("aria-disabled", "true");
  });

  it("is named for the static in the meter", async () => {
    const { game } = await renderControls();

    game.startWith({ ...IN_PLAY, static: 5 });
    TestBed.tick();

    expect(
      screen.getByRole("button", { name: "Shake, static 5 of 12" }),
    ).toBeInTheDocument();
  });

  it("fills its meter as far as the static goes", async () => {
    const { game } = await renderControls();

    game.startWith({ ...IN_PLAY, static: 3 });
    TestBed.tick();

    expect(shakeButton().style.getPropertyValue("--fill")).toBe("0.25");
  });

  it("says Shake ready once the meter is full, offered", async () => {
    const { game } = await renderControls();

    game.startWith({ ...IN_PLAY, static: 12, meterFull: true });
    TestBed.tick();

    expect(screen.getByRole("button", { name: "Shake ready" })).toHaveAttribute(
      "aria-disabled",
      "false",
    );
  });

  it("is dim while the game isn't in play, full as the meter is", async () => {
    const { game } = await renderControls();

    game.show({ static: 12, meterFull: true });
    TestBed.tick();

    expect(shakeButton()).toHaveAttribute("aria-disabled", "true");
  });

  it("says how full the meter is, not ready, while the game isn't in play", async () => {
    const { game } = await renderControls();

    game.show({ static: 12, meterFull: true });
    TestBed.tick();

    expect(
      screen.getByRole("button", { name: "Shake, static 12 of 12" }),
    ).toBeInTheDocument();
  });

  it("takes the warning's tone once the meter is full", async () => {
    const { game } = await renderControls();

    game.startWith({ ...IN_PLAY, static: 12, meterFull: true });
    TestBed.tick();

    expect(shakeButton()).toHaveClass("fz-button-warning");
  });

  it("keeps the quiet tone until the meter is full", async () => {
    const { game } = await renderControls();

    game.startWith({ ...IN_PLAY, static: 11 });
    TestBed.tick();

    expect(shakeButton()).toHaveClass("fz-button-secondary");
  });

  it("shakes the pile as a finger lands on it", async () => {
    const { game } = await renderControls();
    game.startWith({ ...IN_PLAY, static: 12, meterFull: true });
    TestBed.tick();

    fireEvent.pointerDown(shakeButton(), { button: 0 });

    expect(game.heard).toEqual([{ type: "shake" }]);
  });

  it("does nothing at a press until the meter is full", async () => {
    const { game } = await renderControls();
    game.startWith({ ...IN_PLAY, static: 11 });
    TestBed.tick();

    fireEvent.pointerDown(shakeButton(), { button: 0 });
    fireEvent.click(shakeButton(), { detail: 0 });

    expect(game.heard).toEqual([]);
  });

  it("shakes the pile at Enter, keeping the focus", async () => {
    const { game } = await renderControls();
    game.startWith({ ...IN_PLAY, static: 12, meterFull: true });
    TestBed.tick();
    shakeButton().focus();

    await userEvent.keyboard("{Enter}");

    expect({ heard: game.heard, focused: document.activeElement }).toEqual({
      heard: [{ type: "shake" }],
      focused: shakeButton(),
    });
  });

  it("keeps its keys, so Space presses it rather than reaching what holds it", async () => {
    await renderControls();
    const heard = vi.fn();
    document.addEventListener("keydown", heard);

    fireEvent.keyDown(shakeButton(), { code: "Space" });
    document.removeEventListener("keydown", heard);

    expect(heard).not.toHaveBeenCalled();
  });
});

describe("ControlsComponent's touch buttons", () => {
  /** Returns the names of the touch buttons, in their order: each its label, or else its word. */
  function moveNames(): string[] {
    const moves = within(screen.getByRole("group", { name: "Moves" }));
    return moves
      .getAllByRole("button")
      .map(
        (button) =>
          button.getAttribute("aria-label") ?? button.textContent.trim(),
      );
  }

  it("shows none beside a swipe", async () => {
    await renderFor("swipe");

    expect(screen.queryByRole("group", { name: "Moves" })).toBeNull();
  });

  it("shows every one for Buttons, in the order they stand", async () => {
    await renderFor("buttons");

    expect(moveNames()).toEqual([
      "Move left",
      "Move right",
      "Move down",
      "Turn back",
      "Turn",
      "Drop",
    ]);
  });

  it("shows Turn and Drop beside tapping a column", async () => {
    await renderFor("tap");

    expect(moveNames()).toEqual(["Turn", "Drop"]);
  });

  it("is dim until the game is in play", async () => {
    await renderFor("buttons");

    expect(screen.getByRole("button", { name: "Move left" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("is offered in play", async () => {
    await renderInPlay();

    expect(screen.getByRole("button", { name: "Drop" })).toHaveAttribute(
      "aria-disabled",
      "false",
    );
  });

  it.each(["Turn back", "Turn", "Drop"])(
    "dims %s while the game counts back into play",
    async (name) => {
      const { game } = await renderInPlay();

      game.countBack();
      TestBed.tick();

      expect(screen.getByRole("button", { name })).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    },
  );

  it.each(["Move left", "Move right", "Move down"])(
    "offers %s while the game counts back into play",
    async (name) => {
      const { game } = await renderInPlay();

      game.countBack();
      TestBed.tick();

      expect(screen.getByRole("button", { name })).toHaveAttribute(
        "aria-disabled",
        "false",
      );
    },
  );

  it("holds the clump going at ← pressed while the game counts back into play", async () => {
    const { game } = await renderInPlay();
    game.countBack();
    TestBed.tick();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Move left" }), {
      button: 0,
    });

    expect(game.heard).toEqual([{ type: "hold", way: "left" }]);
  });

  it("does nothing at a press on Drop while the game counts back into play", async () => {
    const { game } = await renderInPlay();
    game.countBack();
    TestBed.tick();
    const drop = screen.getByRole("button", { name: "Drop" });

    fireEvent.pointerDown(drop, { button: 0 });
    fireEvent.click(drop, { detail: 0 });

    expect(game.heard).toEqual([]);
  });

  it("holds the clump going left while a finger stays on ←", async () => {
    const { game } = await renderInPlay();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Move left" }), {
      button: 0,
    });

    expect(game.heard).toEqual([{ type: "hold", way: "left" }]);
  });

  it("lets go of ↓ as the finger lifts", async () => {
    const { game } = await renderInPlay();
    const down = screen.getByRole("button", { name: "Move down" });

    fireEvent.pointerDown(down, { button: 0 });
    fireEvent.pointerUp(down);

    expect(game.heard).toEqual([
      { type: "hold", way: "down" },
      { type: "letGo", way: "down" },
    ]);
  });

  it("lets go of → as a mouse slides off it", async () => {
    const { game } = await renderInPlay();
    const right = screen.getByRole("button", { name: "Move right" });

    fireEvent.pointerDown(right, { button: 0, pointerType: "mouse" });
    fireEvent.pointerLeave(right, { pointerType: "mouse" });

    expect(game.heard).toEqual([
      { type: "hold", way: "right" },
      { type: "letGo", way: "right" },
    ]);
  });

  it("lets go of ← as the browser takes the finger", async () => {
    const { game } = await renderInPlay();
    const left = screen.getByRole("button", { name: "Move left" });

    fireEvent.pointerDown(left, { button: 0 });
    fireEvent.pointerCancel(left);

    expect(game.heard).toEqual([
      { type: "hold", way: "left" },
      { type: "letGo", way: "left" },
    ]);
  });

  it("moves the clump once at Enter on ←, keeping the focus", async () => {
    const { game } = await renderInPlay();
    const left = screen.getByRole("button", { name: "Move left" });
    left.focus();

    await userEvent.keyboard("{Enter}");

    expect({ heard: game.heard, focused: document.activeElement }).toEqual({
      heard: [
        { type: "hold", way: "left" },
        { type: "letGo", way: "left" },
      ],
      focused: left,
    });
  });

  it("turns the clump as a finger lands on Turn", async () => {
    const { game } = await renderInPlay();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Turn" }), {
      button: 0,
    });

    expect(game.heard).toEqual([{ type: "turn", way: 1 }]);
  });

  it("turns the clump back as a finger lands on ↺", async () => {
    const { game } = await renderInPlay();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Turn back" }), {
      button: 0,
    });

    expect(game.heard).toEqual([{ type: "turn", way: -1 }]);
  });

  it("drops the clump as a finger lands on Drop", async () => {
    const { game } = await renderInPlay();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Drop" }), {
      button: 0,
    });

    expect(game.heard).toEqual([{ type: "drop" }]);
  });

  it("hands the focus to the board as a finger lands on one", async () => {
    const { handBack } = await renderInPlay();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Drop" }), {
      button: 0,
    });

    expect(handBack).toHaveBeenCalledOnce();
  });

  it("does nothing at a press while dim", async () => {
    const { game } = await renderFor("buttons");
    const left = screen.getByRole("button", { name: "Move left" });

    fireEvent.pointerDown(left, { button: 0 });
    fireEvent.click(left, { detail: 0 });

    expect(game.heard).toEqual([]);
  });

  it("keeps its keys, so Space presses it rather than reaching what holds it", async () => {
    await renderFor("buttons");
    const heard = vi.fn();
    document.addEventListener("keydown", heard);

    fireEvent.keyDown(screen.getByRole("button", { name: "Drop" }), {
      code: "Space",
    });
    document.removeEventListener("keydown", heard);

    expect(heard).not.toHaveBeenCalled();
  });
});

describe("ControlsComponent's Waiting", () => {
  it("shows under the board on a compact screen, where the bar has no room for it", async () => {
    installFakeViewport(390, 844);
    const { game } = await renderControls();

    game.show({ waiting: { ...recordOf(SHAPE_IDS, () => 0), tee: 2 } });
    TestBed.tick();

    expect(
      screen.getByRole("img", { name: "Waiting: 2 tees" }),
    ).toBeInTheDocument();
  });

  it("is left to the bar on a roomy screen", async () => {
    await renderControls();

    expect(
      screen.queryByRole("img", { name: /^Waiting: / }),
    ).not.toBeInTheDocument();
  });
});

describe("ControlsComponent's ways held", () => {
  it("lets go of a way held as the game stops, as a finger's lifting may never come", async () => {
    const { game } = await renderInPlay();
    fireEvent.pointerDown(screen.getByRole("button", { name: "Move left" }), {
      button: 0,
    });

    game.pause();
    TestBed.tick();

    expect(game.heard).toEqual([
      { type: "hold", way: "left" },
      { type: "letGo", way: "left" },
    ]);
  });

  it("lets go of a way held as the controls go", async () => {
    const { game, destroy } = await renderInPlay();
    fireEvent.pointerDown(screen.getByRole("button", { name: "Move left" }), {
      button: 0,
    });

    destroy();

    expect(game.heard).toEqual([
      { type: "hold", way: "left" },
      { type: "letGo", way: "left" },
    ]);
  });

  it("lets go of a way held as its button goes, the way to play by touch changing", async () => {
    const { game } = await renderInPlay();
    fireEvent.pointerDown(screen.getByRole("button", { name: "Move down" }), {
      button: 0,
    });

    TestBed.inject(SettingsService).update({ touch: "tap" });
    TestBed.tick();

    expect(game.heard).toEqual([
      { type: "hold", way: "down" },
      { type: "letGo", way: "down" },
    ]);
  });
});
