// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { figures } from "@fz/ui/testing";
import { within } from "@testing-library/dom";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { VictoryOverlayComponent } from "@/ui/app/component/victory_overlay/victory_overlay.component";
import { GameBrowserService } from "@/ui/app/service/game_browser.service";
import { configureUiTestBed, type UiHarness } from "@test/support/ui/testbed";
import { rootElement } from "@test/support/dom";
import { flushMicrotasks } from "@test/support/async";
import { isDialogOpen } from "@test/support/dialog";

describe("VictoryOverlayComponent", () => {
  let fixture: ComponentFixture<VictoryOverlayComponent>;
  let harness: UiHarness;
  let user: UserEvent;

  beforeEach(async () => {
    harness = await configureUiTestBed(VictoryOverlayComponent, {
      score: 500,
      moves: 45,
    });

    fixture = TestBed.createComponent(VictoryOverlayComponent);
    fixture.detectChanges();
    user = userEvent.setup();
  });

  /** Wins the game the way the engine reports it, and renders the result. */
  async function win(): Promise<void> {
    harness.model.emit("game-won");
    fixture.detectChanges();
    await fixture.whenStable();
  }

  /** Returns the element of the card with a role and a name. */
  function byRole(role: string, name: string): HTMLElement {
    return within(rootElement(fixture)).getByRole(role, { name });
  }

  it("stays closed while the game is still being played", () => {
    expect(isDialogOpen(fixture)).toBe(false);
  });

  it("opens once the game is won, saying the player won", async () => {
    await win();

    expect(byRole("alertdialog", "You won!")).toBeTruthy();
  });

  it("shows the headline as no tooltip", async () => {
    await win();

    expect(within(rootElement(fixture)).queryByTitle("You won!")).toBeNull();
  });

  it("reports the final score, time and moves", async () => {
    await win();

    expect(figures(rootElement(fixture))).toEqual([
      ["Score", "500"],
      ["Time", "0:00"],
      ["Moves", "45"],
    ]);
  });

  // So a Space still held from play can't press a button.
  it("opens with focus on the headline", async () => {
    await win();

    expect(document.activeElement).toBe(byRole("heading", "You won!"));
  });

  it("deals a new game on Enter from the headline", async () => {
    await win();

    await user.keyboard("{Enter}");
    await flushMicrotasks();

    expect(harness.model.startNewGame).toHaveBeenCalledOnce();
  });

  it("deals a new game at New game", async () => {
    await win();

    await user.click(byRole("button", "New game"));
    await flushMicrotasks();

    expect(harness.model.startNewGame).toHaveBeenCalledOnce();
  });

  it("offers another game in the game browser", async () => {
    await win();

    await user.click(byRole("button", "Choose another game"));

    expect(TestBed.inject(GameBrowserService).isOpen()).toBe(true);
  });
});
