import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { provideLocationMocks } from "@angular/common/testing";
import { provideRouter } from "@angular/router";
import { GameCanvasComponent } from "./game_canvas.component";
import { GameCatalogService } from "@/ui/app/catalog/game_catalog.service";
import { PresentationSettingsService } from "@/ui/app/settings/presentation_settings.service";
import { KlondikeGame } from "@/games/klondike/klondike_game";
import { KLONDIKE_LAYOUT } from "@/games/klondike/klondike_layout";
import { DEFAULT_BACKGROUND_COLOR } from "@/engine/render/view/presentation";
import { designSize } from "@/engine/render/layout/table_layout";
import { BoardScene } from "@/engine/render/phaser/scene/board_scene";
import {
  type FakeCanvasHost,
  FakePhaserCanvas,
  type SceneRun,
  provideFakePhaserCanvas,
  runScene,
} from "@fz/phaser/testing";
import { query, queryAll, queryText } from "../../../testing/dom";
import { cardSpriteOf, click } from "../../../testing/board_run";
import { serveWorkspace } from "../../../testing/workspace_files";
import { expectDefined } from "../../../testing/expect_defined";

describe("GameCanvasComponent", () => {
  let fixture: ComponentFixture<GameCanvasComponent>;
  let catalog: GameCatalogService;
  /** The board a spec ran, as Phaser would have, if it ran one. */
  let run: SceneRun<BoardScene> | undefined;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GameCanvasComponent],
      providers: [
        GameCatalogService,
        provideFakePhaserCanvas({ readyAtOnce: false }),
        // A route for any game, on a location of the spec's own, so choosing
        // one routes there, rather than failing and logging it, and leaves
        // the page's URL alone.
        provideRouter([{ path: "**", children: [] }]),
        provideLocationMocks(),
      ],
    }).compileComponents();

    catalog = TestBed.inject(GameCatalogService);
    fixture = TestBed.createComponent(GameCanvasComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    run?.destroy();
    run = undefined;
    delete window.fsolitaire;
    vi.useRealTimers();
  });

  /** Returns every Phaser host the canvas has made. */
  function hosts(): readonly FakeCanvasHost[] {
    return TestBed.inject(FakePhaserCanvas).hosts;
  }

  /** Returns the one Phaser host the canvas has made. */
  function host(): FakeCanvasHost {
    return TestBed.inject(FakePhaserCanvas).host;
  }

  /** Reports the board ready, as a built scene does. */
  async function boardReady(): Promise<void> {
    host().latest.ready();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /**
   * Runs the latest board the canvas was shown in real Phaser, as its host
   * would, on a canvas of Klondike's design size.
   */
  async function runShownBoard(): Promise<SceneRun<BoardScene>> {
    const make = await host().latest.source();
    run = await runScene(
      (surroundings) => {
        const scene = make(surroundings);
        if (!(scene instanceof BoardScene)) {
          throw new Error("The canvas was shown no board");
        }
        return scene;
      },
      { ...designSize(KLONDIKE_LAYOUT), serve: serveWorkspace },
    );
    return run;
  }

  /**
   * Returns whether the loading overlay is covering the board, which the
   * canvas, whose styles jsdom doesn't have, does while it is loading.
   */
  function isLoading(): boolean {
    return (
      query(fixture, "fz-phaser-canvas")?.getAttribute("data-state") ===
      "loading"
    );
  }

  /** Returns the element the board is drawn in, as assistive technology sees it. */
  function board(): Element | null {
    return query(fixture, "[role=img]");
  }

  /**
   * Returns whether the loading badge stands aside, as it does for the
   * canvas's own card and once the board isn't loading.
   */
  function isBadgeAside(): boolean {
    return (
      query(fixture, ".loading-badge")?.classList.contains("hidden") === true
    );
  }

  /** Returns what each status region on the page says, trimmed. */
  function statuses(): string[] {
    return queryAll(fixture, "[role=status]").map((region) =>
      region.textContent.trim(),
    );
  }

  describe("the Phaser host", () => {
    it("starts exactly one game", () => {
      expect(hosts().length).toBe(1);
    });

    it("names the game, on the default felt until the board applies the player's", () => {
      expect(host().options).toEqual({
        title: "fSolitaire",
        background: DEFAULT_BACKGROUND_COLOR,
      });
    });

    it("loads the board scene asynchronously so Phaser stays out of the first download", async () => {
      const loading = host().latest.source();

      expect(loading).toBeInstanceOf(Promise);
      expect(typeof (await loading)).toBe("function");
    });

    it("builds the board of the game on the table", async () => {
      const game = catalog.session().game;
      if (!(game instanceof KlondikeGame)) throw new Error("Not Klondike");
      const board = await runShownBoard();
      board.advance(16);
      const top = expectDefined(game.stock.topCard);

      click(board, cardSpriteOf(board.scene, top.id));

      // A board of any other game would leave this one's stock alone.
      expect(game.waste.getCards()).toContain(top);
    });

    it("lets the board say it is ready", async () => {
      const board = await runShownBoard();

      board.advance(16);

      expect(board.ready).toBe(true);
    });

    it("destroys the game when the host is torn down", () => {
      fixture.destroy();

      expect(host().destroyed).toBe(true);
    });

    it("shows the next game's board in the same game", () => {
      catalog.select("spider");

      fixture.detectChanges();

      // One game for the component's life, so every deal reuses its WebGL
      // context instead of leaving the old one for the garbage collector.
      expect(
        hosts().map(({ destroyed, shown }) => ({
          destroyed,
          boardsShown: shown.length,
        })),
      ).toEqual([{ destroyed: false, boardsShown: 2 }]);
    });

    it("reads the chrome's insets again when the stock changes side", async () => {
      const before = host().insetsRefreshed;

      TestBed.inject(PresentationSettingsService).setStockSide("right");
      fixture.detectChanges();
      await fixture.whenStable();

      // The rail on a sideways phone moves to the other edge without a resize.
      expect(host().insetsRefreshed).toBeGreaterThan(before);
    });

    it("keeps the board when the player chooses another deck", () => {
      TestBed.inject(PresentationSettingsService).setDesktopCardDeck("classic");

      fixture.detectChanges();

      // The board swaps the deck in itself; a new board would deal again.
      expect(hosts().map(({ shown }) => shown.length)).toEqual([1]);
    });

    it("exposes the running game for console debugging in development", () => {
      expect(window.fsolitaire).toBe(catalog.session().game);
    });

    it("stops exposing the game once it is destroyed", () => {
      fixture.destroy();

      expect(window.fsolitaire).toBeUndefined();
    });
  });

  describe("the loading overlay", () => {
    it("covers the board until the scene reports itself ready", () => {
      expect(isLoading()).toBe(true);
    });

    it("uncovers it once the scene is ready", async () => {
      await boardReady();

      expect(isLoading()).toBe(false);
    });

    it("stands its badge aside once the scene is ready", async () => {
      await boardReady();

      // At once, rather than fading out, empty, with the overlay.
      expect(isBadgeAside()).toBe(true);
    });

    it("names the game being dealt", () => {
      expect(queryText(fixture, ".loading-text")).toContain("Loading Klondike");
    });

    it("shows its badge while the board is not yet slow", () => {
      expect(isBadgeAside()).toBe(false);
    });

    it("draws a placeholder for every pile the board will have", () => {
      expect(queryAll(fixture, ".skeleton-slot").length).toBe(
        KLONDIKE_LAYOUT.slots.length,
      );
    });

    it("describes the board as an image, not an application", () => {
      // `role="application"` suppresses a screen reader's browse mode and is
      // only honest once there is a keyboard interface to replace it with.
      expect(board()?.getAttribute("role")).toBe("img");
    });

    it("names the board after the game", () => {
      expect(board()?.getAttribute("aria-label")).toBe("Klondike board");
    });

    it("marks the board busy while it builds", () => {
      expect(board()?.getAttribute("aria-busy")).toBe("true");
    });

    it("stops marking it busy once it is ready", async () => {
      await boardReady();

      expect(board()?.getAttribute("aria-busy")).toBe("false");
    });

    it("returns when a different game is chosen", async () => {
      await boardReady();

      catalog.select("spider");
      fixture.detectChanges();

      expect(isLoading()).toBe(true);
      expect(queryText(fixture, ".loading-text")).toContain("Loading Spider");
    });
  });

  describe("the deck badge", () => {
    /** Returns whether the deck swap badge is showing. */
    function isSwappingDeck(): boolean {
      return (
        query(fixture, ".deck-badge")?.classList.contains("hidden") === false
      );
    }

    /** Says a deck is being fetched, as the board does. */
    function deckLoading(): void {
      TestBed.inject(PresentationSettingsService).reportCardDeckStatus({
        kind: "loading",
        deckId: "classic",
      });
      fixture.detectChanges();
    }

    it("stays out of the way while the table is up to date", () => {
      expect(isSwappingDeck()).toBe(false);
    });

    it("appears while a deck is on its way", () => {
      deckLoading();

      // The board stays playable through a swap, so this is a badge in the
      // corner rather than the overlay that covers the table for a deal.
      expect(isSwappingDeck()).toBe(true);
    });

    it("names the deck being fetched", () => {
      deckLoading();

      expect(queryText(fixture, ".deck-badge")).toContain("Loading Classic");
    });

    it("goes away once the board has drawn it", () => {
      const presentation = TestBed.inject(PresentationSettingsService);
      deckLoading();

      presentation.reportCardDeckStatus({ kind: "drawn", deckId: "classic" });
      fixture.detectChanges();

      expect(isSwappingDeck()).toBe(false);
    });

    it("goes away when the deck cannot be fetched at all", () => {
      const presentation = TestBed.inject(PresentationSettingsService);
      deckLoading();

      presentation.reportCardDeckStatus({
        kind: "unavailable",
        deckId: "classic",
      });
      fixture.detectChanges();

      // The drawer is where a player is told why; the badge only ever says
      // something is on its way, and by now nothing is.
      expect(isSwappingDeck()).toBe(false);
    });
  });

  describe("when a board is slow to report itself ready", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      // A fresh fixture, so the timers are armed while they are fake.
      fixture = TestBed.createComponent(GameCanvasComponent);
      fixture.detectChanges();
      vi.advanceTimersByTime(8000);
      fixture.detectChanges();
    });

    it("still covers the board", () => {
      expect(isLoading()).toBe(true);
    });

    it("says so in the canvas's own card, raising no alert", () => {
      expect(statuses()).toContain(
        "Still loading the board. It can take a while on a slow connection.",
      );
      expect(query(fixture, "[role=alert]")).toBeNull();
    });

    it("stands the loading badge aside for the card", () => {
      expect(isBadgeAside()).toBe(true);
    });

    it("keeps the badge aside as the board turns ready", () => {
      // Without `whenStable()`, which waits on the faked timers; the canvas
      // settles as the scene says it is ready.
      host().latest.ready();
      fixture.detectChanges();

      // It would otherwise show again for as long as the overlay fades.
      expect(isBadgeAside()).toBe(true);
    });
  });

  describe("when a board never reports itself ready", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      // A fresh fixture, so the timers are armed while they are fake.
      fixture = TestBed.createComponent(GameCanvasComponent);
      fixture.detectChanges();
      vi.advanceTimersByTime(60_000);
      fixture.detectChanges();
    });

    it("stops covering the board rather than spinning forever", () => {
      expect(isLoading()).toBe(false);
    });

    it("says so in an alert, outside the overlay the canvas hides", () => {
      // The canvas hides its placeholder once it has failed, so a word there
      // would go unseen and unheard.
      expect(queryText(fixture, "[role=alert]")).toContain(
        "The board couldn't be drawn",
      );
      expect(query(fixture, "[fzCanvasPlaceholder] [role=alert]")).toBeNull();
    });

    it("offers to reload the page", () => {
      expect(queryText(fixture, "[role=alert] button")).toBe("Reload");
    });
  });
});
