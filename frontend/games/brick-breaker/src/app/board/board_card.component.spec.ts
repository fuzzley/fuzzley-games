import { type WritableSignal, computed, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { FRAME_MS, playUntil } from "@fz/core/testing";
import { figures } from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import {
  SPEC_LEVEL,
  STILL,
  loseBall,
  playToClear,
  provideSpecLevels,
} from "../../testing/play";
import { PICTURE_FRAMES, type Pictures } from "../../view/art/art";
import { GameService } from "../play/game.service";
import { type BoardCard, BoardCardComponent } from "./board_card.component";

/** Renders `<app-board-card>` with reactive picture tracking and spies for its outputs. */
async function renderCard(
  card: BoardCard,
  shortField = false,
): Promise<{
  container: Element;
  game: GameService;
  atlas: WritableSignal<Pictures | null>;
  readPictures: ReturnType<typeof vi.fn>;
  resumeRun: ReturnType<typeof vi.fn>;
  nextLevel: ReturnType<typeof vi.fn>;
  newGame: ReturnType<typeof vi.fn>;
  rerenderCard: (nextCard: BoardCard, nextShort?: boolean) => Promise<void>;
  detectChanges: () => void;
}> {
  const atlas = signal<Pictures | null>(null);
  const readPictures = vi.fn();
  const pictures = computed(() => {
    readPictures();
    return atlas();
  });
  const resumeRun = vi.fn();
  const nextLevel = vi.fn();
  const newGame = vi.fn();
  const { container, fixture, rerender } = await render(BoardCardComponent, {
    inputs: { card, pictures, shortField },
    on: { resumeRun, nextLevel, newGame },
    providers: provideSpecLevels(),
  });
  const game = TestBed.inject(GameService);
  game.setDrawn(true);
  return {
    container,
    game,
    atlas,
    readPictures,
    resumeRun,
    nextLevel,
    newGame,
    rerenderCard: async (nextCard: BoardCard, nextShort = shortField) => {
      await rerender({
        inputs: { card: nextCard, pictures, shortField: nextShort },
      });
    },
    detectChanges: () => {
      fixture.detectChanges();
    },
  };
}

describe("BoardCardComponent", () => {
  it("renders nothing and skips picture reads when card is null", async () => {
    const { container, readPictures } = await renderCard(null);

    expect(container).toBeEmptyDOMElement();
    expect(readPictures).not.toHaveBeenCalled();
  });

  it("does not read pictures on a level with no new brick kind", async () => {
    const { game, readPictures, rerenderCard } = await renderCard(null);
    await game.startAt(SPEC_LEVEL.few);

    await rerenderCard("ready");

    expect(screen.getByText("Level 4: Few")).toBeInTheDocument();
    expect(readPictures).not.toHaveBeenCalled();
  });

  it("omits the new brick kind image before the atlas loads", async () => {
    await renderCard("ready");

    expect(screen.getByText("New: Blast brick.")).toBeInTheDocument();
    expect(screen.queryByRole("presentation")).toBeNull();
  });

  it("renders the new brick kind image reactively when the atlas arrives", async () => {
    const { atlas, detectChanges } = await renderCard("ready");

    atlas.set(PICTURE_FRAMES);
    detectChanges();

    expect(screen.getByRole("presentation")).toHaveAttribute(
      "src",
      PICTURE_FRAMES.bricks.blast,
    );
  });

  it("omits stars, new brick kinds, and picture reads when serving after a lost ball", async () => {
    const { game, readPictures, rerenderCard } = await renderCard(null);
    await game.startAt(SPEC_LEVEL.steel);
    loseBall(game);
    playUntil(game, () => STILL, game.serving);

    await rerenderCard("ready");

    expect(screen.getByText("Level 3: Steel")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Stars" })).toBeNull();
    expect(screen.queryByText(/^New:/)).toBeNull();
    expect(readPictures).not.toHaveBeenCalled();
  });

  it("emits resumeRun when Resume is clicked on the Paused card", async () => {
    const { resumeRun } = await renderCard("paused");

    await userEvent.click(screen.getByRole("button", { name: "Resume" }));

    expect(resumeRun).toHaveBeenCalledOnce();
  });

  it("shows the cleared level title and score breakdown on the Cleared card", async () => {
    const { game, detectChanges } = await renderCard("cleared");
    await game.startAt(SPEC_LEVEL.blasts);

    playToClear(game);
    game.tick(FRAME_MS, STILL);
    detectChanges();

    expect(screen.getByText("Level 1 cleared!")).toBeInTheDocument();
    expect(figures()).toEqual([
      ["Bricks", "500"],
      ["Streaks", "100"],
      ["Bonus", "1,500"],
    ]);
  });

  it("includes the double score line on the Cleared card when a dare paid", async () => {
    const { game, detectChanges } = await renderCard("cleared");
    await game.startAt(SPEC_LEVEL.dare);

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

  it("marks the Cleared card short and lays its stars across when shortField is true", async () => {
    const { game, detectChanges } = await renderCard("cleared", true);
    await game.startAt(SPEC_LEVEL.blasts);

    playToClear(game);
    game.tick(FRAME_MS, STILL);
    detectChanges();

    const card = screen.getByText("Level 1 cleared!").parentElement!;
    const stars = within(card).getByRole("list", {
      name: "Stars",
    }).parentElement!;
    expect(card).toHaveClass("short");
    expect(stars).toHaveClass("across");
  });

  it("emits nextLevel when Next level is clicked on the Cleared card", async () => {
    const { nextLevel } = await renderCard("cleared");

    await userEvent.click(screen.getByRole("button", { name: "Next level" }));

    expect(nextLevel).toHaveBeenCalledOnce();
  });

  it("emits newGame when New game is clicked on the ended-run card", async () => {
    const { newGame } = await renderCard("ended");

    await userEvent.click(screen.getByRole("button", { name: "New game" }));

    expect(newGame).toHaveBeenCalledOnce();
  });
});
