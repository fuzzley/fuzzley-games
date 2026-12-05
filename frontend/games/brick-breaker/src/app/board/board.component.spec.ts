import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { FRAME_MS, playUntil } from "@fz/core/testing";
import { readRect } from "@fz/dev/board-page";
import { type FakeViewport, installFakeViewport } from "@fz/game-ui/testing";
import { PICTURES_SETTLE_MS } from "@fz/phaser/canvas";
import type { HostedScene } from "@fz/phaser/host";
import {
  cssRectOf,
  cssRectStyle,
  namedRectsAttribute,
  rectAttribute,
  roomInside,
} from "@fz/phaser/layout";
import {
  type FakeCanvasOptions,
  FakePhaserCanvas,
  FakeResizeObserver,
  type SceneRun,
  browserKey,
  collectErrors,
  provideFakePhaserCanvas,
  resize,
  runShownScene,
  watchResizes,
} from "@fz/phaser/testing";
import { viewport } from "@fz/phaser/testing/pure";
import { fireEvent, render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { AnnouncerService } from "@fz/ui/announcer";
import { figures } from "@fz/ui/testing";
import {
  SPEC_LEVEL,
  SPEC_LEVELS,
  STILL,
  TWO_PLACES,
  loseBall,
  playToClear,
  provideSpecLevels,
} from "../../testing/play";
import { brickKind } from "../../rules/catalog/bricks";
import type { LevelEntry } from "../../rules/levels/levels";
import { paddleTopOf } from "../../rules/paddle/paddle";
import {
  BALL_RADIUS,
  FIELD_HEIGHT,
  FIELD_WIDTH,
  FIRST_LIVES,
  TALLEST_FIELD,
} from "../../rules/tuning";
import { paintRoles } from "@fz/style/testing";
import { starsHeard } from "../../testing/heard";
import { ROLES } from "../../testing/roles";
import { FIELD_ROLES } from "./field_roles";
import {
  FINGER_ROOM_CSS_PX,
  WALL_CSS_PX,
  fieldMetrics,
} from "../../view/field/field_metrics";
import { STAR } from "../../rules/run/stars";
import { RIM, rimWidth } from "../../view/field/rim";
import { backdropStyle } from "../../view/places/backdrop";
import { GUIDE_DELAY_MS, type PlayerSteer } from "../../view/steering/steering";
import { GameService } from "../play/game.service";
import { SettingsService } from "../settings/settings.service";
import { StarsService } from "../stats/stars.service";
import { BoardComponent } from "./board.component";

const SPACE = browserKey("Space", " ");

/** The steering of a launch key held to aim the serve, the guide shown. */
const AIMING: PlayerSteer = { ...STILL, aim: 20, showsGuide: true };

/** What a query passes over to find only what a screen reader hears: what is hidden from it, and scripts and styles. */
const HEARD_ONLY =
  "script, style, [aria-hidden='true'], [aria-hidden='true'] *";

/** The longest the scene plays a level for before a spec gives up on it. */
const LEVEL_LIMIT_MS = 10_000;

/** A wide canvas, 1280 by 720 CSS px, which spares the panels room beside the field. */
const WIDE = { width: 1280, height: 720 } as const;

/** An upright phone's canvas, 390 by 772 CSS px, which spares the panels none. */
const UPRIGHT = { width: 390, height: 772 } as const;

/** Renders the board beside a button outside it, on a fake canvas, its game playing some levels. */
async function renderBoard(
  options: FakeCanvasOptions = {},
  levels: readonly LevelEntry[] = SPEC_LEVELS,
): Promise<{
  /** The board's element, `app-board`, which Phaser hears the keys on and the layout check reads. */
  board: HTMLElement;
  /** The application inside it, which takes the focus. */
  application: HTMLElement;
  component: BoardComponent;
  game: GameService;
  fake: FakePhaserCanvas;
  detectChanges: () => void;
  destroy: () => void;
}> {
  const view = await render(
    `<app-board /><button type="button">Elsewhere</button>`,
    {
      imports: [BoardComponent],
      providers: [
        provideFakePhaserCanvas(options),
        ...provideSpecLevels(levels),
      ],
    },
  );
  const debug = view.fixture.debugElement.query(By.directive(BoardComponent));
  return {
    board: debug.nativeElement as HTMLElement,
    application: screen.getByRole("application"),
    component: debug.injector.get(BoardComponent),
    game: TestBed.inject(GameService),
    fake: TestBed.inject(FakePhaserCanvas),
    detectChanges: () => {
      view.detectChanges();
    },
    destroy: () => {
      view.fixture.destroy();
    },
  };
}

/** Advances the scene a frame at a time while a level is in play, for `LEVEL_LIMIT_MS` at most. */
function advanceWhilePlaying(
  run: SceneRun<HostedScene>,
  game: GameService,
): void {
  for (
    let ms = 0;
    ms < LEVEL_LIMIT_MS && game.outcome() === "playing";
    ms += FRAME_MS
  ) {
    run.advance(FRAME_MS);
  }
}

/** Returns the board's game with its run at one of the specs' levels. */
async function renderAt(level: number): Promise<{
  board: HTMLElement;
  application: HTMLElement;
  game: GameService;
  detectChanges: () => void;
}> {
  const rendered = await renderBoard();
  await rendered.game.startAt(level);
  rendered.detectChanges();
  return rendered;
}

/** Returns the board's game with a run at the steel level that has lost every life. */
async function endedBoard(): Promise<{
  game: GameService;
  detectChanges: () => void;
}> {
  const rendered = await renderAt(SPEC_LEVEL.steel);
  for (let life = 0; life < FIRST_LIVES; life++) loseBall(rendered.game);
  return rendered;
}

describe("BoardComponent", () => {
  beforeEach(() => {
    paintRoles(FIELD_ROLES, ROLES);
  });

  describe("the board", () => {
    it("is named for the level on it, and described by its keys", async () => {
      await renderBoard();

      const board = screen.getByRole("application", {
        name: "Brick Breaker, level 1: Blasts",
      });
      expect(board).toHaveAccessibleDescription(
        "Left and Right, or A and D: move the paddle. Space: launch the ball, or fire. Hold Space, then Left or Right: aim the launch. P: pause and resume. Esc: pause. Enter: resume, or go to the next level.",
      );
    });

    it("hears the keys on its own element, through Phaser", async () => {
      const { board, fake } = await renderBoard();

      expect(fake.host.options.config?.input).toMatchObject({
        keyboard: { target: board },
      });
    });

    it("takes the focus for a press on it", async () => {
      const { application } = await renderBoard();

      fireEvent.pointerDown(application);

      expect(application).toHaveFocus();
    });

    it("hides the pointer while a ball is in play", async () => {
      const { board, game, detectChanges } = await renderAt(SPEC_LEVEL.steel);
      game.launch();

      game.tick(FRAME_MS, STILL);
      detectChanges();

      expect(board).toHaveClass("in-play");
    });

    it("shows the pointer while a ball waits on the paddle", async () => {
      const { board } = await renderAt(SPEC_LEVEL.steel);

      expect(board).not.toHaveClass("in-play");
    });

    it("keeps its cards outside the application, read as a page is", async () => {
      const { application } = await renderBoard();

      expect({
        cards: screen.queryAllByText("Level 1: Blasts").length,
        inApplication: within(application).queryByText("Level 1: Blasts"),
      }).toEqual({ cards: 1, inApplication: null });
    });
  });

  describe("the field's height", () => {
    watchResizes();

    it("is all an upright board has room for, with room for a finger under it", async () => {
      const { board, game, detectChanges } = await renderBoard();

      resize(board, 390, 772);
      detectChanges();

      expect({
        height: game.fieldHeight(),
        down: board.style.getPropertyValue("--down"),
        finger: board.style.getPropertyValue("--finger-room"),
      }).toEqual({
        height: TALLEST_FIELD,
        down: String(TALLEST_FIELD),
        finger: String(FINGER_ROOM_CSS_PX),
      });
    });

    it("is all the board has room for as it is first drawn, before the browser reports its size", async () => {
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, 0, 390, 772),
      );

      const { game } = await renderBoard();

      expect(game.fieldHeight()).toBe(TALLEST_FIELD);
    });

    it("is all the canvas has room for at the ratio the host renders it at, which holds a large canvas to its budget above 2x", async () => {
      vi.spyOn(window, "devicePixelRatio", "get").mockReturnValue(2.5);
      const { board, game, detectChanges } = await renderBoard();

      resize(board, 700, 1100);
      detectChanges();

      // The budget holds the canvas to 2.417x, whose unit leaves room for 38
      // units down; at the display's 2.5, it would leave room for 39.
      expect(game.fieldHeight()).toBe(38);
    });

    it("is the least on a wide board, with no room under it", async () => {
      const { board, game, detectChanges } = await renderBoard();

      resize(board, 1280, 720);
      detectChanges();

      expect({
        height: game.fieldHeight(),
        finger: board.style.getPropertyValue("--finger-room"),
      }).toEqual({ height: FIELD_HEIGHT, finger: "0" });
    });

    it("counts the insets the board declares for the canvas out of its room", async () => {
      const { board, game, detectChanges } = await renderBoard();
      board.style.setProperty("--fz-canvas-inset-bottom", "200px");

      resize(board, 390, 772);
      detectChanges();

      // 772 less the inset, a finger's room, the pixel in hand and the walls
      // leaves 503: 35 units of 14.
      expect(game.fieldHeight()).toBe(35);
    });

    it("draws the waiting paddle in the placeholder as far above a taller field's floor", async () => {
      const { board, detectChanges } = await renderBoard();

      resize(board, 390, 772);
      detectChanges();

      // The placeholder is only drawn, so it has no role to find it by.
      const paddle = board.querySelector<HTMLElement>(".paddle");
      expect(paddle?.style.getPropertyValue("--paddle-top")).toBe(
        String(paddleTopOf(TALLEST_FIELD)),
      );
    });

    it("keeps the Ready card's foot a ball's width above the ball waiting on a taller field's paddle", async () => {
      const { board, detectChanges } = await renderBoard();

      resize(board, 390, 772);
      detectChanges();

      // From the field's middle, in units: the ball, two radii, over the
      // paddle, and the card's foot as far again above it.
      expect(Number(board.style.getPropertyValue("--card-foot"))).toBeCloseTo(
        paddleTopOf(TALLEST_FIELD) - 4 * BALL_RADIUS - TALLEST_FIELD / 2,
      );
    });

    it("stops watching the board once it is gone", async () => {
      const { fixture } = await render(BoardComponent, {
        providers: [provideFakePhaserCanvas(), ...provideSpecLevels()],
      });

      fixture.destroy();

      expect(FakeResizeObserver.made.map((made) => made.watched.size)).toEqual([
        0,
      ]);
    });
  });

  describe("the placeholder's pixel ratio", () => {
    watchResizes();

    it("is the display's where the browser can't watch the board", async () => {
      vi.stubGlobal("ResizeObserver", undefined);
      vi.spyOn(window, "devicePixelRatio", "get").mockReturnValue(2);

      const { board } = await renderBoard();

      expect(board.style.getPropertyValue("--pixel-ratio")).toBe("2");
    });

    it("is the one the canvas renders at, which holds a large canvas to its budget above 2x", async () => {
      vi.spyOn(window, "devicePixelRatio", "get").mockReturnValue(2.5);
      const { board, detectChanges } = await renderBoard();

      resize(board, 1707, 960);
      detectChanges();

      expect(board.style.getPropertyValue("--pixel-ratio")).toBe("2");
    });

    it("follows a change of zoom", async () => {
      const { board, detectChanges } = await renderBoard();
      resize(board, 1280, 720);
      detectChanges();

      vi.spyOn(window, "devicePixelRatio", "get").mockReturnValue(2);
      resize(board, 640, 360);
      detectChanges();

      expect(board.style.getPropertyValue("--pixel-ratio")).toBe("2");
    });

    describe("as the page is zoomed", () => {
      let viewport: FakeViewport;

      beforeEach(() => {
        viewport = installFakeViewport(1280, 720);
      });

      it("follows a change of zoom that leaves the board's device pixels as they were", async () => {
        const { board, detectChanges } = await renderBoard();
        resize(board, 1280, 720, { width: 1280, height: 720 });
        detectChanges();

        // A zoom to 200% halves the board in CSS pixels and leaves its device
        // pixels as they were, which the browser doesn't report.
        vi.spyOn(board, "getBoundingClientRect").mockReturnValue(
          new DOMRect(0, 0, 640, 360),
        );
        viewport.setPixelRatio(2);
        detectChanges();

        expect(board.style.getPropertyValue("--pixel-ratio")).toBe("2");
      });
    });
  });

  describe("the rim round the field", () => {
    watchResizes();

    it("is the wall's, square, until the board is measured", async () => {
      vi.stubGlobal("ResizeObserver", undefined);

      const { board } = await renderBoard();

      expect({
        width: board.style.getPropertyValue("--rim-width"),
        corner: board.style.getPropertyValue("--rim-corner"),
      }).toEqual({ width: "", corner: "" });
    });

    it("is handed the stylesheet as wide and as round as the scene will draw it, in CSS px at the ratio the canvas renders at", async () => {
      vi.spyOn(window, "devicePixelRatio", "get").mockReturnValue(2);
      const { board, detectChanges } = await renderBoard();

      resize(board, WIDE.width, WIDE.height);
      detectChanges();

      const width =
        rimWidth(
          fieldMetrics(viewport(WIDE.width, WIDE.height, 2), FIELD_HEIGHT),
        ) / 2;
      expect({
        width: board.style.getPropertyValue("--rim-width"),
        corner: board.style.getPropertyValue("--rim-corner"),
      }).toEqual({
        width: String(width),
        corner: String(RIM.corner * width),
      });
    });
  });

  describe("the cards", () => {
    it("name the level, and say how to launch and how to aim, while the ball waits", async () => {
      await renderBoard();

      expect(screen.getByText("Level 1: Blasts")).toBeInTheDocument();
      expect(
        screen.getByText("Press Space or click to launch."),
      ).toBeInTheDocument();
      expect(screen.getByText("Hold to aim.")).toBeInTheDocument();
    });

    it("step aside while the player aims, hidden from a screen reader", async () => {
      const { game, detectChanges } = await renderAt(SPEC_LEVEL.steel);

      game.tick(FRAME_MS, AIMING);
      detectChanges();

      expect({
        inPage: screen.queryByText("Hold to aim.") !== null,
        heard: screen.queryByText("Hold to aim.", { ignore: HEARD_ONLY }),
      }).toEqual({ inPage: true, heard: null });
    });

    it("come back as the aim is called off", async () => {
      const { game, detectChanges } = await renderAt(SPEC_LEVEL.steel);
      game.tick(FRAME_MS, AIMING);
      detectChanges();

      game.tick(FRAME_MS, STILL);
      detectChanges();

      expect(
        screen.getByText("Hold to aim.", { ignore: HEARD_ONLY }),
      ).toBeInTheDocument();
    });

    it("name each kind of brick new in the level, with what it does, as the level opens", async () => {
      await renderAt(SPEC_LEVEL.wide);

      expect(
        screen
          .getAllByText(/^New:/)
          .map((name) => name.parentElement?.textContent.trim()),
      ).toEqual([
        `New: Steel brick. ${brickKind("steel").about}`,
        `New: Gift brick. ${brickKind("gift").about}`,
      ]);
    });

    it("name no kind of brick once a lost ball's next is on the paddle", async () => {
      const { game, detectChanges } = await renderAt(SPEC_LEVEL.steel);
      loseBall(game);

      playUntil(game, () => STILL, game.serving);
      detectChanges();

      expect(screen.queryByText(/^New:/)).not.toBeInTheDocument();
    });

    it("name no kind of brick where the level brings none in", async () => {
      await renderAt(SPEC_LEVEL.few);

      expect(screen.queryByText(/^New:/)).not.toBeInTheDocument();
    });

    it("give the level's stars under its name as the level opens, each with what it asks and whether it is won", async () => {
      const { detectChanges } = await renderAt(SPEC_LEVEL.dare);

      TestBed.inject(StarsService).recordWon("dare", STAR.clear);
      detectChanges();

      expect(starsHeard()).toEqual([
        "Clear the level, won",
        "Don't lose a life, not won yet",
        "Reach a streak of 10, not won yet",
      ]);
    });

    it("give no stars once a lost ball's next is on the paddle", async () => {
      const { game, detectChanges } = await renderAt(SPEC_LEVEL.steel);
      loseBall(game);

      playUntil(game, () => STILL, game.serving);
      detectChanges();

      expect(
        screen.queryByRole("list", { name: "Stars" }),
      ).not.toBeInTheDocument();
    });

    it("name the level while the scene still loads, before it is slow", async () => {
      await renderBoard({ readyAtOnce: false });

      expect(screen.getByText("Level 1: Blasts")).toBeInTheDocument();
    });

    describe("on a touch screen", () => {
      beforeEach(() => {
        installFakeViewport(390, 844).setCoarsePointer(true);
      });

      it("say to tap to launch, and to drag up to aim", async () => {
        await renderBoard();

        expect(screen.getByText("Tap to launch.")).toBeInTheDocument();
        expect(screen.getByText("Drag up to aim.")).toBeInTheDocument();
      });
    });

    it("show nothing over a ball in play", async () => {
      const { game, detectChanges } = await renderAt(SPEC_LEVEL.steel);
      game.launch();

      game.tick(FRAME_MS, STILL);
      detectChanges();

      expect(screen.queryByText(/to launch/)).not.toBeInTheDocument();
    });

    it("say how to launch again once a lost ball's next is on the paddle", async () => {
      const { game, detectChanges } = await renderAt(SPEC_LEVEL.steel);
      loseBall(game);

      playUntil(game, () => STILL, game.serving);
      detectChanges();

      expect(
        screen.getByText("Press Space or click to launch."),
      ).toBeInTheDocument();
    });

    it("say the level is paused, with the score", async () => {
      const { game, detectChanges } = await renderAt(SPEC_LEVEL.steel);
      game.launch();

      game.pause();
      detectChanges();

      expect(screen.getByText("Paused")).toBeInTheDocument();
      expect(screen.getByText("Score 0")).toBeInTheDocument();
    });

    it("go on at Resume, handing the board the focus", async () => {
      const { application, game, detectChanges } = await renderAt(
        SPEC_LEVEL.steel,
      );
      game.launch();
      game.pause();
      detectChanges();

      await userEvent.click(screen.getByRole("button", { name: "Resume" }));

      expect(game.outcome()).toBe("playing");
      expect(application).toHaveFocus();
    });

    it("add up a cleared level's points", async () => {
      const { game, detectChanges } = await renderAt(SPEC_LEVEL.blasts);
      playToClear(game);

      game.tick(FRAME_MS, STILL);
      detectChanges();

      expect(screen.getByText("Level 1 cleared!")).toBeInTheDocument();
      expect(figures()).toEqual([
        ["Bricks", "500"],
        ["Streaks", "100"],
        ["Bonus", "1,500"],
      ]);
      expect(screen.getByText("Score 2,100")).toBeInTheDocument();
    });

    it("give a cleared level's stars over its points, those just won marked", async () => {
      const { game, detectChanges } = await renderAt(SPEC_LEVEL.blasts);
      TestBed.inject(StarsService).recordWon("blasts", STAR.clear);
      playToClear(game);

      game.tick(FRAME_MS, STILL);
      detectChanges();

      expect(starsHeard()).toEqual([
        "Clear the level, won",
        "Don't lose a life, won just now",
        "Reach a streak of 5, won just now",
      ]);
    });

    it("give the play's best streak beside a cleared level's streak star, where it wasn't won", async () => {
      const { game, detectChanges } = await renderAt(SPEC_LEVEL.dare);
      playToClear(game);

      game.tick(FRAME_MS, STILL);
      detectChanges();

      expect(starsHeard()[2]).toBe("Reach a streak of 10, not won yet, best 5");
    });

    it("add a line for what double pay added, where a bad capsule paid", async () => {
      const { game, detectChanges } = await renderAt(SPEC_LEVEL.dare);
      playToClear(game);

      game.tick(FRAME_MS, STILL);
      detectChanges();

      expect(figures()).toEqual([
        ["Bricks", "600"],
        ["Streaks", "100"],
        ["Double score", "600"],
        ["Bonus", "1,500"],
      ]);
    });

    it("go on to the next level at Next level, handing the board the focus", async () => {
      const { application, game, detectChanges } = await renderAt(
        SPEC_LEVEL.blasts,
      );
      playToClear(game);
      game.tick(FRAME_MS, STILL);
      detectChanges();

      await userEvent.click(screen.getByRole("button", { name: "Next level" }));

      expect(game.level().number).toBe(SPEC_LEVEL.wide);
      expect(application).toHaveFocus();
    });

    describe("over a level cleared on a board of a size", () => {
      watchResizes();

      /** Returns the Cleared card, and its stars' element, over a level cleared on a board of a CSS size. */
      async function clearedOn(
        width: number,
        height: number,
      ): Promise<{ card: HTMLElement; stars: HTMLElement }> {
        const { board, game, detectChanges } = await renderAt(
          SPEC_LEVEL.blasts,
        );
        resize(board, width, height);
        playToClear(game);

        game.tick(FRAME_MS, STILL);
        detectChanges();

        const card = screen.getByText("Level 1 cleared!").parentElement!;
        const list = within(card).getByRole("list", { name: "Stars" });
        return { card, stars: list.parentElement! };
      }

      it("set the Cleared card smaller over a field too short for it at its full size, its stars laid across, each still heard", async () => {
        // A phone on its side, 568 by 320 CSS px, leaves a field 285 tall.
        const { card, stars } = await clearedOn(504, 320);

        expect({
          short: card.classList.contains("short"),
          across: stars.classList.contains("across"),
          heard: starsHeard(card),
        }).toEqual({
          short: true,
          across: true,
          heard: [
            "Clear the level, won just now",
            "Don't lose a life, won just now",
            "Reach a streak of 5, won just now",
          ],
        });
      });

      it("keep the Cleared card at its full size over a field tall enough, its stars listed", async () => {
        const { card, stars } = await clearedOn(WIDE.width, WIDE.height);

        expect({
          short: card.classList.contains("short"),
          across: stars.classList.contains("across"),
        }).toEqual({ short: false, across: false });
      });
    });

    describe("where motion is welcome", () => {
      beforeEach(() => {
        installFakeViewport(1024, 768);
      });

      it("say nothing over a cleared level while its last shards fly", async () => {
        const { game, detectChanges } = await renderAt(SPEC_LEVEL.blasts);
        playToClear(game);

        game.tick(FRAME_MS, STILL);
        detectChanges();

        expect(screen.queryByText("Level 1 cleared!")).not.toBeInTheDocument();
      });
    });

    it("say nothing over an ended run while its result is to come", async () => {
      const { detectChanges } = await endedBoard();

      detectChanges();

      expect(screen.queryByText("Game over")).not.toBeInTheDocument();
    });

    it("offer a new game once an ended run's result is put away", async () => {
      const { game, detectChanges } = await endedBoard();

      game.closeResult();
      detectChanges();

      expect(screen.getByText("Game over")).toBeInTheDocument();
      expect(screen.getByText("Score 0")).toBeInTheDocument();
    });

    it("call a won run what it is", async () => {
      const { game, detectChanges } = await renderAt(SPEC_LEVEL.last);
      playToClear(game);

      game.closeResult();
      detectChanges();

      expect(screen.getByText("Every level cleared!")).toBeInTheDocument();
    });

    it("start a new game from the card over an ended run", async () => {
      const { game, detectChanges } = await endedBoard();
      game.closeResult();
      detectChanges();

      await userEvent.click(screen.getByRole("button", { name: "New game" }));

      expect(game.outcome()).toBe("ready");
    });

    it("say in place of the board's own when the board couldn't be drawn, offering to reload, as the app's error handler is told why", async () => {
      const errors = collectErrors();
      const { fake, detectChanges } = await renderBoard({ readyAtOnce: false });

      fake.host.latest.fail();
      await Promise.resolve();
      detectChanges();

      expect(screen.getByRole("alert")).toHaveTextContent(
        "The board couldn't be drawn",
      );
      expect(screen.getByRole("button", { name: "Reload" })).toBeVisible();
      expect(screen.queryByText("Level 1: Blasts")).not.toBeInTheDocument();
      expect(errors).toEqual([new Error("The scene couldn't be loaded")]);
    });

    describe("on a slow connection", () => {
      beforeEach(() => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      });

      afterEach(() => {
        vi.useRealTimers();
      });

      it("say in place of the board's own that the board is still loading, offering nothing to press", async () => {
        const { detectChanges } = await renderBoard({ readyAtOnce: false });

        vi.advanceTimersByTime(8_000);
        detectChanges();

        expect(screen.getByRole("status")).toHaveTextContent(
          "Still loading the board",
        );
        expect(
          screen.getAllByRole("button").map((button) => button.textContent),
        ).toEqual(["Elsewhere"]);
        expect(screen.queryByText("Level 1: Blasts")).not.toBeInTheDocument();
      });
    });
  });

  describe("the panels", () => {
    watchResizes();

    it("stand beside the field where the room spares them", async () => {
      const { board, detectChanges } = await renderBoard();

      resize(board, WIDE.width, WIDE.height);
      detectChanges();

      const { panels } = fieldMetrics(
        viewport(WIDE.width, WIDE.height),
        FIELD_HEIGHT,
      );
      expect({
        left: screen.getByRole("region", { name: "Level and lives" }),
        right: screen.getByRole("region", { name: "In play" }),
      }).toEqual({
        left: expect.toHaveStyle(cssRectStyle(panels!.left)) as unknown,
        right: expect.toHaveStyle(cssRectStyle(panels!.right)) as unknown,
      });
    });

    it("stand nowhere where the room spares them none", async () => {
      const { board, detectChanges } = await renderBoard();

      resize(board, UPRIGHT.width, UPRIGHT.height);
      detectChanges();

      expect(screen.queryAllByRole("region")).toEqual([]);
    });

    it("stand outside the application, read as a page is", async () => {
      const { board, application, detectChanges } = await renderBoard();

      resize(board, WIDE.width, WIDE.height);
      detectChanges();

      expect({
        panels: screen.getAllByRole("region").length,
        inApplication: within(application).queryAllByRole("region").length,
      }).toEqual({ panels: 2, inApplication: 0 });
    });

    it("show the level in play and what is in play on it", async () => {
      const { board, detectChanges } = await renderAt(SPEC_LEVEL.steel);

      resize(board, WIDE.width, WIDE.height);
      detectChanges();

      const bench = screen.getByRole("region", { name: "Level and lives" });
      const inPlay = screen.getByRole("region", { name: "In play" });
      expect(within(bench).getByText("Level 3 · Specs")).toBeInTheDocument();
      expect(within(bench).getByText("Few")).toBeInTheDocument();
      expect(within(inPlay).getByText("Steel brick")).toBeInTheDocument();
    });

    it("give the level's stars on the bench, each with what it asks and whether it is won", async () => {
      const { board, detectChanges } = await renderAt(SPEC_LEVEL.dare);
      TestBed.inject(StarsService).recordWon("dare", STAR.clear);

      resize(board, WIDE.width, WIDE.height);
      detectChanges();

      expect(
        starsHeard(screen.getByRole("region", { name: "Level and lives" })),
      ).toEqual([
        "Clear the level, won",
        "Don't lose a life, not won yet",
        "Reach a streak of 10, not won yet",
      ]);
    });

    it("publish nothing for the layout check before the scene has laid the field out", async () => {
      const { board, detectChanges } = await renderBoard();

      resize(board, WIDE.width, WIDE.height);
      detectChanges();

      expect({
        room: board.dataset["room"],
        panels: board.dataset["panels"],
      }).toEqual({ room: undefined, panels: undefined });
    });
  });

  describe("the place over the page", () => {
    watchResizes();

    /** Returns the custom properties the board shows the place over the page with, as its element has them. */
    function backdropOf(board: HTMLElement): Record<string, string> | null {
      // The backdrop is only drawn, so it has no role to find it by.
      const backdrop = board.querySelector<HTMLElement>(".backdrop");
      if (!backdrop) return null;
      return Object.fromEntries(
        ["--place-tile", "--place-size", "--place-at", "--place-wash"].map(
          (name) => [name, backdrop.style.getPropertyValue(name)],
        ),
      );
    }

    it("shows the place of the level's set past the field, from where the field will lie", async () => {
      const { board, detectChanges } = await renderBoard();

      resize(board, WIDE.width, WIDE.height);
      detectChanges();

      const style = backdropStyle(
        "playroom",
        fieldMetrics(viewport(WIDE.width, WIDE.height), FIELD_HEIGHT),
      );
      expect(backdropOf(board)).toEqual({
        ...style,
        "--place-wash": String(style["--place-wash"]),
      });
    });

    it("shows the place of the set the level in play is in", async () => {
      const { board, game, detectChanges } = await renderBoard({}, TWO_PLACES);
      resize(board, WIDE.width, WIDE.height);
      detectChanges();

      await game.startAt(2);
      detectChanges();

      const metrics = fieldMetrics(
        viewport(WIDE.width, WIDE.height),
        FIELD_HEIGHT,
      );
      expect(backdropOf(board)?.["--place-tile"]).toBe(
        backdropStyle("workshop", metrics)["--place-tile"],
      );
    });

    it("lies under the application and the panels, so it takes nothing from them", async () => {
      const { board, detectChanges } = await renderBoard();

      resize(board, WIDE.width, WIDE.height);
      detectChanges();

      expect(board.firstElementChild?.classList.contains("backdrop")).toBe(
        true,
      );
    });
  });

  describe("with the scene it loads", () => {
    // The board loads its scene, and Phaser with it, as the canvas first
    // asks, which on a busy machine outlasts a test's 5 s; loaded here, it
    // is no test's cost.
    beforeAll(async () => {
      await import("phaser");
      await import("../../scene/bricks_scene");
    }, 30_000);

    /** Runs the scene the board hands its canvas, as Phaser would, on a canvas of a size in CSS px. */
    async function runBoardScene(
      canvas: { width?: number; height?: number } = {},
    ): Promise<{
      board: HTMLElement;
      application: HTMLElement;
      component: BoardComponent;
      game: GameService;
      run: SceneRun<HostedScene>;
      detectChanges: () => void;
      destroy: () => void;
    }> {
      const rendered = await renderBoard();
      const run = await runShownScene(rendered.fake, rendered.board, canvas);
      run.advance(FRAME_MS);
      return { ...rendered, run };
    }

    it("publishes where the scene laid the field out", async () => {
      const { board, detectChanges } = await runBoardScene();

      detectChanges();

      expect(readRect(board.getAttribute("data-field"))).not.toBeNull();
    });

    it("lays the place over the page from where the scene laid the field out", async () => {
      const { board, detectChanges } = await runBoardScene();

      detectChanges();

      const { x, y } = readRect(board.getAttribute("data-field"))!;
      // The backdrop is only drawn, so it has no role to find it by.
      expect(
        board
          .querySelector<HTMLElement>(".backdrop")
          ?.style.getPropertyValue("--place-at"),
      ).toBe(`${String(x)}px ${String(y)}px`);
    });

    it("hands the stylesheet the rim the scene drew round the field, in CSS px", async () => {
      const { board, detectChanges } = await runBoardScene();

      detectChanges();

      const { width } = readRect(board.getAttribute("data-field"))!;
      const rim = rimWidth({
        unit: width / FIELD_WIDTH,
        wall: WALL_CSS_PX,
        pixelRatio: 1,
      });
      expect(board.style.getPropertyValue("--rim-width")).toBe(String(rim));
    });

    it("lays the focus ring where the scene laid the field out", async () => {
      const { board, detectChanges } = await runBoardScene();

      detectChanges();

      const { x, y, width, height } = readRect(
        board.getAttribute("data-field"),
      )!;
      // The ring is only drawn, so it has no role to find it by.
      expect(board.querySelector(".ring")).toHaveStyle({
        left: `${x}px`,
        top: `${y}px`,
        width: `${width}px`,
        height: `${height}px`,
      });
    });

    describe("on a board with room for a taller field", () => {
      watchResizes();

      it("lays the field out above a finger's room", async () => {
        // 390 by 700 has room for the tallest field, which, without a finger's
        // room, would lie 35 CSS px above the canvas's bottom.
        const { board, run, detectChanges } = await runBoardScene({
          width: 390,
          height: 700,
        });
        resize(board, 390, 700);

        run.advance(FRAME_MS);
        detectChanges();

        const { y, height } = readRect(board.getAttribute("data-field"))!;
        expect(700 - y - height).toBeGreaterThanOrEqual(FINGER_ROOM_CSS_PX);
      });
    });

    it("keeps the scene's pictures for How to play", async () => {
      const { component } = await runBoardScene();

      expect(component.pictures()).not.toBeNull();
    });

    it("pictures a kind of brick new in the level on the Ready card", async () => {
      const { component, detectChanges } = await runBoardScene();

      detectChanges();

      const card = screen.getByText(
        "Press Space or click to launch.",
      ).parentElement!;
      expect(within(card).getByRole("presentation")).toHaveAttribute(
        "src",
        component.pictures()?.bricks.blast,
      );
    });

    it("hands How to play the pictures the scene encoded until it bakes again", async () => {
      const { component, run } = await runBoardScene();
      const asked = component.pictures();
      run.advance(FRAME_MS);

      const again = component.pictures();

      expect(again).toBe(asked);
    });

    describe("as the scene bakes its atlas again", () => {
      afterEach(() => {
        vi.useRealTimers();
      });

      /** Runs the board's scene, then has the specs move the timers the pictures wait on. */
      async function runTimed(): Promise<{
        component: BoardComponent;
        run: SceneRun<HostedScene>;
        destroy: () => void;
      }> {
        const { component, run, destroy } = await runBoardScene();
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
        return { component, run, destroy };
      }

      /** Has the scene bake its atlas again, at the unit a canvas of a CSS size holds. */
      function bakeAt(
        run: SceneRun<HostedScene>,
        { width, height }: { readonly width: number; readonly height: number },
      ): void {
        run.game.scale.resize(width, height);
        run.advance(FRAME_MS);
      }

      it("keeps the pictures it has until the atlas settles", async () => {
        const { component, run } = await runTimed();
        const first = component.pictures();
        bakeAt(run, WIDE);

        vi.advanceTimersByTime(PICTURES_SETTLE_MS - 1);

        expect(component.pictures()).toBe(first);
      });

      it("takes the pictures of the new atlas once it has settled", async () => {
        const { component, run } = await runTimed();
        const first = component.pictures();
        bakeAt(run, WIDE);

        vi.advanceTimersByTime(PICTURES_SETTLE_MS);

        expect(component.pictures()).not.toEqual(first);
      });

      it("waits again for the atlas to settle each time it is baked", async () => {
        const { component, run } = await runTimed();
        const first = component.pictures();
        bakeAt(run, WIDE);
        vi.advanceTimersByTime(PICTURES_SETTLE_MS / 2);
        bakeAt(run, UPRIGHT);

        vi.advanceTimersByTime(PICTURES_SETTLE_MS - 1);

        expect(component.pictures()).toBe(first);
      });

      it("takes no pictures once the board is gone", async () => {
        const { component, run, destroy } = await runTimed();
        const first = component.pictures();
        bakeAt(run, WIDE);

        destroy();
        vi.advanceTimersByTime(PICTURES_SETTLE_MS);

        expect(component.pictures()).toBe(first);
      });
    });

    /**
     * Runs the board's scene, at a level, on a canvas of a CSS size, the
     * board measured at it, its first frame drawn, before the board shows
     * what the scene laid out. A describe that calls it calls
     * `watchResizes()`.
     */
    async function runSizedScene(
      size: { readonly width: number; readonly height: number },
      level: number = SPEC_LEVEL.blasts,
    ): Promise<{
      board: HTMLElement;
      run: SceneRun<HostedScene>;
      detectChanges: () => void;
    }> {
      const { board, fake, game, detectChanges } = await renderBoard();
      await game.startAt(level);
      resize(board, size.width, size.height);
      const run = await runShownScene(fake, board, size);
      run.advance(FRAME_MS);
      return { board, run, detectChanges };
    }

    describe("on a board whose room spares the panels", () => {
      watchResizes();

      it("publishes the room the scene laid the field out in, inside the canvas's insets", async () => {
        const { board, detectChanges } = await runSizedScene(WIDE);

        detectChanges();

        expect(board.dataset["room"]).toBe(
          rectAttribute(
            cssRectOf(roomInside(viewport(WIDE.width, WIDE.height)), 1),
          ),
        );
      });

      it("publishes where the scene laid the panels out, by their names", async () => {
        const { board, detectChanges } = await runSizedScene(WIDE);

        detectChanges();

        const { panels } = fieldMetrics(
          viewport(WIDE.width, WIDE.height),
          FIELD_HEIGHT,
        );
        expect(board.dataset["panels"]).toBe(
          namedRectsAttribute([
            ["left", panels!.left],
            ["right", panels!.right],
          ]),
        );
      });

      it("publishes that it laid no panels out where the room spares none", async () => {
        const { board, detectChanges } = await runSizedScene(UPRIGHT);

        detectChanges();

        expect(board.dataset["panels"]).toBe("");
      });
    });

    describe("as it shows the scene's pictures", () => {
      watchResizes();

      /**
       * Returns whether the scene encodes its pictures as the board first
       * shows, at a level, on a canvas of a CSS size, the board measured
       * at it.
       */
      async function encodesAt(
        level: number,
        size: { readonly width: number; readonly height: number },
      ): Promise<boolean> {
        const { run, detectChanges } = await runSizedScene(size, level);
        const encode = vi.spyOn(run.scene.textures, "getBase64");

        detectChanges();

        return encode.mock.calls.length > 0;
      }

      it("has the scene encode them where the Ready card names a kind new in the level", async () => {
        expect(await encodesAt(SPEC_LEVEL.blasts, UPRIGHT)).toBe(true);
      });

      it("has the scene encode none where neither the panels nor a new kind shows them", async () => {
        expect(await encodesAt(SPEC_LEVEL.few, UPRIGHT)).toBe(false);
      });

      it("has the scene encode them where the panels show them", async () => {
        expect(await encodesAt(SPEC_LEVEL.few, WIDE)).toBe(true);
      });
    });

    it("holds the serve at Space pressed on the board's application, launching nothing yet", async () => {
      const { application, game, run } = await runBoardScene();

      fireEvent.keyDown(application, SPACE);
      run.advance(FRAME_MS);

      expect(game.outcome()).toBe("ready");
    });

    it("launches the ball as Space pressed on the board's application is let go", async () => {
      const { application, game, run } = await runBoardScene();
      fireEvent.keyDown(application, SPACE);
      run.advance(FRAME_MS);

      fireEvent.keyUp(application, SPACE);
      run.advance(FRAME_MS);

      expect(game.outcome()).toBe("playing");
    });

    it("says the aim as Space held on the board's application shows the guide", async () => {
      const { application, run } = await runBoardScene();

      fireEvent.keyDown(application, SPACE);
      run.advance(GUIDE_DELAY_MS, FRAME_MS);

      expect(TestBed.inject(AnnouncerService).message()).toBe(
        "Aiming 20 degrees right.",
      );
    });

    it("goes on at once at Space pressed while the run is paused", async () => {
      const { application, game, run } = await runBoardScene();
      game.launch();
      game.pause();

      fireEvent.keyDown(application, SPACE);
      run.advance(FRAME_MS);

      expect(game.outcome()).toBe("playing");
    });

    it("leaves Space on Resume to the button, down and up", async () => {
      const { game, run, detectChanges } = await runBoardScene();
      game.launch();
      game.pause();
      detectChanges();
      const resume = screen.getByRole("button", { name: "Resume" });

      const kept = [
        fireEvent.keyDown(resume, SPACE),
        fireEvent.keyUp(resume, SPACE),
      ];
      run.advance(FRAME_MS);

      expect(kept).toEqual([true, true]);
      expect(game.outcome()).toBe("paused");
    });

    it("leaves Space on Next level to the button, down and up", async () => {
      const { game, run, detectChanges } = await runBoardScene();
      playToClear(game);
      game.tick(FRAME_MS, STILL);
      detectChanges();
      const next = screen.getByRole("button", { name: "Next level" });

      const kept = [
        fireEvent.keyDown(next, SPACE),
        fireEvent.keyUp(next, SPACE),
      ];
      run.advance(FRAME_MS);

      expect(kept).toEqual([true, true]);
      expect(game.level().number).toBe(SPEC_LEVEL.blasts);
    });

    it("leaves Space on New game to the button, down and up", async () => {
      const { game, run, detectChanges } = await runBoardScene();
      await game.startAt(SPEC_LEVEL.steel);
      for (let life = 0; life < FIRST_LIVES; life++) loseBall(game);
      game.closeResult();
      detectChanges();
      const newGame = screen.getByRole("button", { name: "New game" });
      const runs = game.runs();

      const kept = [
        fireEvent.keyDown(newGame, SPACE),
        fireEvent.keyUp(newGame, SPACE),
      ];
      run.advance(FRAME_MS);
      // A new game waits on whether a run would be lost, a moment later.
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(kept).toEqual([true, true]);
      expect(game.runs()).toBe(runs);
    });

    it("has the paddle follow a finger where the settings say", async () => {
      const { game, run } = await runBoardScene();
      TestBed.inject(SettingsService).update({ touch: "follow" });

      run.touch("start", 40, 300);
      run.touch("move", 41, 300);
      run.advance(500, FRAME_MS);

      expect(game.frame().field.paddle.x).toBeLessThan(FIELD_WIDTH / 4);
    });

    it("plays no sound where the settings say", async () => {
      const { run } = await runBoardScene();
      TestBed.inject(SettingsService).update({ sound: false });

      run.advance(FRAME_MS);

      expect(run.scene.sound.mute).toBe(true);
    });

    it("plays a level to its end in the scene's time", async () => {
      const { game, run } = await runBoardScene();
      run.key("keydown", "Space", " ");
      run.key("keyup", "Space", " ");
      // The let-go launches at the next frame.
      run.advance(FRAME_MS);

      advanceWhilePlaying(run, game);

      expect(game.outcome()).toBe("cleared");
    });
  });
});
