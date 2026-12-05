// The drag of C21 through the whole page: a tile's picture lifted from the
// shelf and let go on the fuzzball the stage lays out, or anywhere else,
// and a tap on a tile, which stays a tap.

import {
  type EnvironmentProviders,
  type Provider,
  inject,
  provideEnvironmentInitializer,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import {
  provideFakePhaserCanvas,
  resize,
  watchResizes,
} from "@fz/phaser/testing";
import { paintRoles } from "@fz/style/testing";
import { fireEvent, render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { provideChunksAtHand } from "../../testing/chunks_at_hand";
import { renderPageOnceFirst } from "../../testing/page_once_first";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { WELCOME_CLOSED } from "../../testing/welcomed";
import { STAGE_ROLES } from "../../view/colors/palette";
import { AppComponent } from "../app.component";
import { provideHouseOfLoomBugReports } from "../bug_report/house_of_loom_bug_reports";
import { GameService } from "../play/game.service";
import { SavedGameService } from "../play/saved_game.service";
import { SettingsService } from "../play/settings.service";
import { ViewKitService } from "../play/view_kit.service";
import { LIFT_CSS_PX, TileDragService } from "./tile_drag.service";

/** Describes where a part of the page lies on it, and its size, in CSS px. */
interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Where the page lays out the stage: a phone's, under the top panel. */
const STAGE_BOX: Box = { x: 12, y: 144, width: 366, height: 456 };

/** Where the page lays out the shelves: a phone's 4 tiles across, and room for 2 rows of them, under the stage. */
const SHELVES_BOX: Box = { x: 12, y: 600, width: 366, height: 240 };

/** Where a spec's finger presses a tile: on the shelves. */
const ON_TILE = [60, 650] as const;

/** A point of the page far from the fuzzball, over the top panel. */
const ELSEWHERE = [200, 20] as const;

/** Lays out a part of the page, by its element's name, where a box says. */
function layOut(name: string, { x, y, width, height }: Box): void {
  const part = document.querySelector(name);
  if (part === null) throw new Error(`No ${name} on the page.`);
  resize(part, width, height);
  vi.spyOn(part, "getBoundingClientRect").mockReturnValue(
    new DOMRect(x, y, width, height),
  );
}

/**
 * Returns what the page is rendered with: the bug reports main.ts
 * provides, every chunk it loads on demand at hand, the stage on a fake
 * canvas, and Liana's welcome answered.
 */
function pageProviders(): (Provider | EnvironmentProviders)[] {
  return [
    provideHouseOfLoomBugReports(),
    ...provideChunksAtHand(),
    provideFakePhaserCanvas(),
    // Liana's welcome waits as every page loads: answered as the game is
    // taken up, before the page renders, it never loads.
    provideEnvironmentInitializer(() => {
      inject(SavedGameService);
      inject(GameService).play(WELCOME_CLOSED);
    }),
  ];
}

/**
 * Renders the game, with {@link pageProviders}, in the dressing room, the
 * hats' shelf open, on a page painted in a dark palette, at full motion,
 * the stage and the shelves laid out as a phone lays them out, and the
 * shelf's pictures shown.
 */
async function renderApp(): Promise<void> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  const { fixture } = await render(AppComponent, {
    providers: pageProviders(),
  });
  TestBed.inject(SettingsService).update({ lessMotion: false });
  await TestBed.inject(ViewKitService).arrived;
  layOut("app-stage", STAGE_BOX);
  layOut("app-shelves", SHELVES_BOX);
  await fixture.whenStable();
}

/** Returns the picture on a tile of the shelf, by the tile's name. */
function pictureOn(name: string): HTMLElement {
  const tile = within(screen.getByRole("grid")).getByRole("button", { name });
  return within(tile).getByRole("presentation");
}

/** Returns the middle of the fuzzball's button on the page, where the stage places it from the stage's corner. */
function fuzzballMiddle(): readonly [number, number] {
  const { style } = screen.getByRole("button", { name: "Fuzzball" });
  return [
    STAGE_BOX.x + parseFloat(style.left) + parseFloat(style.width) / 2,
    STAGE_BOX.y + parseFloat(style.top) + parseFloat(style.height) / 2,
  ];
}

/** Presses a tile's picture with a finger, drags it past a tap's wobble to a point of the page, and lets go there. */
function dragTo(picture: HTMLElement, [x, y]: readonly [number, number]): void {
  const [fromX, fromY] = ON_TILE;
  fireEvent.pointerDown(picture, {
    pointerId: 1,
    clientX: fromX,
    clientY: fromY,
  });
  fireEvent.pointerMove(window, {
    pointerId: 1,
    clientX: fromX + LIFT_CSS_PX + 1,
    clientY: fromY,
  });
  fireEvent.pointerMove(window, { pointerId: 1, clientX: x, clientY: y });
  fireEvent.pointerUp(window, { pointerId: 1, clientX: x, clientY: y });
}

/** Returns the hat the fuzzball wears, or null for none. */
function hatWorn(): string | null {
  return TestBed.inject(GameService).game().look.hat?.id ?? null;
}

describe("dragging a tile through the page (C21)", () => {
  watchResizes();
  renderPageOnceFirst(pageProviders());

  it("puts its thing on, let go on the fuzzball, its picture lifted no more", async () => {
    await renderApp();

    dragTo(pictureOn("Earmuffs"), fuzzballMiddle());

    expect([hatWorn(), TestBed.inject(TileDragService).lifted()]).toEqual([
      "earmuffs",
      null,
    ]);
  });

  it("flies its picture home, let go anywhere else, leaving the look as it was", async () => {
    await renderApp();
    const { FEEL } = await TestBed.inject(ViewKitService).arrived;

    dragTo(pictureOn("Earmuffs"), ELSEWHERE);

    expect([
      hatWorn(),
      TestBed.inject(TileDragService).lifted()?.homeMs,
    ]).toEqual([null, FEEL.flyBackMs]);
  });

  it("puts nothing on at the click of a drag let go back on its tile", async () => {
    await renderApp();
    const picture = pictureOn("Earmuffs");

    dragTo(picture, ON_TILE);
    fireEvent.click(picture, { detail: 1 });

    expect(hatWorn()).toBeNull();
  });

  it("puts a tile's thing on at a tap after a drag let go elsewhere", async () => {
    await renderApp();
    dragTo(pictureOn("Earmuffs"), ELSEWHERE);

    await userEvent.click(pictureOn("Earmuffs"));

    expect(hatWorn()).toBe("earmuffs");
  });
});
