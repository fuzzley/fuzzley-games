import { TestBed } from "@angular/core/testing";
import { fireEvent, render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { GameService } from "../play/game.service";
import { ArrowsComponent } from "./arrows.component";

/** Renders the arrows, and returns the game they steer. */
async function renderArrows(): Promise<GameService> {
  await render(ArrowsComponent);
  return TestBed.inject(GameService);
}

describe("ArrowsComponent", () => {
  it("offers an arrow for each way, in a group", async () => {
    await renderArrows();

    const group = screen.getByRole("group", { name: "Arrows" });
    expect(
      [...group.querySelectorAll("button")].map((b) => b.ariaLabel),
    ).toEqual(["Up", "Left", "Right", "Down"]);
  });

  it("turns the snake as a finger lands on an arrow", async () => {
    const game = await renderArrows();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Up" }), {
      button: 0,
    });

    expect(game.run()).toMatchObject({ outcome: "playing", turns: ["up"] });
  });

  it("keeps the focus where it was as a finger lands", async () => {
    await renderArrows();

    const kept = !fireEvent.pointerDown(
      screen.getByRole("button", { name: "Up" }),
      { button: 0 },
    );

    expect(kept).toBe(true);
  });

  it("ignores a press of another mouse button", async () => {
    const game = await renderArrows();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Up" }), {
      button: 2,
    });

    expect(game.outcome()).toBe("ready");
  });

  it("turns the snake at Enter on an arrow with the focus", async () => {
    const game = await renderArrows();
    screen.getByRole("button", { name: "Down" }).focus();

    await userEvent.keyboard("{Enter}");

    expect(game.run()).toMatchObject({ outcome: "playing", turns: ["down"] });
  });

  it("ignores a pointer click so pointerdown does not turn twice", async () => {
    const game = await renderArrows();

    fireEvent.click(screen.getByRole("button", { name: "Up" }), { detail: 1 });

    expect(game.outcome()).toBe("ready");
  });
});

describe("ArrowsComponent with the focus on an arrow", () => {
  it("turns the snake at an arrow key, as the board does", async () => {
    const game = await renderArrows();
    game.turn("up");

    fireEvent.keyDown(screen.getByRole("button", { name: "Up" }), {
      code: "ArrowLeft",
    });

    expect(game.run().turns).toEqual(["up", "left"]);
  });

  it("pauses at Space, without pressing the arrow", async () => {
    const game = await renderArrows();
    game.turn("up");
    const up = screen.getByRole("button", { name: "Up" });

    const pressed = fireEvent.keyDown(up, { code: "Space" });
    fireEvent.keyUp(up, { code: "Space" });

    expect(pressed).toBe(false);
    expect(game.outcome()).toBe("paused");
  });

  it("leaves Enter to press the arrow", async () => {
    await renderArrows();

    const pressed = fireEvent.keyDown(
      screen.getByRole("button", { name: "Up" }),
      { code: "Enter" },
    );

    expect(pressed).toBe(true);
  });

  it("ignores a key held down", async () => {
    const game = await renderArrows();
    game.turn("up");

    fireEvent.keyDown(screen.getByRole("button", { name: "Up" }), {
      code: "ArrowLeft",
      repeat: true,
    });

    expect(game.run().turns).toEqual(["up"]);
  });

  it.each([
    ["Ctrl", { ctrlKey: true }],
    ["Alt", { altKey: true }],
    ["Meta", { metaKey: true }],
  ])("leaves the browser a key pressed with %s", async (_, modifiers) => {
    const game = await renderArrows();
    game.turn("up");

    const pressed = fireEvent.keyDown(
      screen.getByRole("button", { name: "Up" }),
      { code: "ArrowLeft", ...modifiers },
    );

    expect({ pressed, turns: game.run().turns }).toEqual({
      pressed: true,
      turns: ["up"],
    });
  });

  it("ignores a key that is not a game command", async () => {
    const game = await renderArrows();
    game.turn("up");
    const up = screen.getByRole("button", { name: "Up" });

    const down = fireEvent.keyDown(up, { code: "KeyQ" });
    const released = fireEvent.keyUp(up, { code: "KeyQ" });

    expect({ down, released, turns: game.run().turns }).toEqual({
      down: true,
      released: true,
      turns: ["up"],
    });
  });
});

describe("ArrowsComponent before the board is drawn", () => {
  it("does nothing at a press", async () => {
    const game = await renderArrows();
    game.setDrawn(false);

    fireEvent.pointerDown(screen.getByRole("button", { name: "Up" }), {
      button: 0,
    });

    expect(game.outcome()).toBe("ready");
  });

  it("says each arrow is unavailable", async () => {
    const game = await renderArrows();

    game.setDrawn(false);
    TestBed.tick();

    expect(
      screen
        .getAllByRole("button")
        .map((arrow) => arrow.getAttribute("aria-disabled")),
    ).toEqual(["true", "true", "true", "true"]);
  });

  it("offers each arrow once it is", async () => {
    const game = await renderArrows();
    game.setDrawn(false);
    TestBed.tick();

    game.setDrawn(true);
    TestBed.tick();

    expect(
      screen
        .getAllByRole("button")
        .some((arrow) => arrow.hasAttribute("aria-disabled")),
    ).toBe(false);
  });
});
