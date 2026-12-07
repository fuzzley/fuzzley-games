import { Component, input } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import {
  CanvasCardsComponent,
  PhaserCanvasComponent,
  type SceneSource,
} from "@fz/phaser/canvas";
import {
  FakePhaserCanvas,
  collectErrors,
  provideFakePhaserCanvas,
} from "@fz/phaser/testing";
import { CAPTURE_SKIP } from "@fz/ui/capture";
import { fireEvent, render, screen, within } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import {
  type ClearedBoardCard,
  type EndedBoardCard,
  type ReadyBoardCard,
  type WallBoardCard,
  WallBoardCardComponent,
} from "./wall_board_card.component";

const PICTURE = `data:image/png;base64,${btoa("heavy")}`;

const READY: ReadyBoardCard = {
  kind: "ready",
  title: "Level 3: Heavy",
  newKind: {
    name: "Heavy block",
    about: "Takes three hits to break.",
    picture: PICTURE,
  },
};

const CLEARED: ClearedBoardCard = {
  kind: "cleared",
  title: "Level 3 cleared!",
  score: 12940,
};

const LOST: EndedBoardCard = {
  kind: "ended",
  outcome: "over",
  level: 3,
  name: "Heavy",
  score: 12940,
};

const WON: EndedBoardCard = {
  kind: "ended",
  outcome: "won",
  score: 98760,
};

const SCENE: SceneSource = () => Promise.reject(new Error("never loaded"));

interface RenderedCard {
  readonly user: UserEvent;
  readonly layer: HTMLElement;
  readonly resumeRun: ReturnType<typeof vi.fn>;
  readonly nextLevel: ReturnType<typeof vi.fn>;
  readonly tryAgain: ReturnType<typeof vi.fn>;
  readonly newGame: ReturnType<typeof vi.fn>;
}

async function renderCard(
  card: WallBoardCard | null,
  options: {
    readonly restoring?: boolean;
    readonly sideways?: boolean;
    readonly covered?: boolean;
  } = {},
): Promise<RenderedCard> {
  const resumeRun = vi.fn();
  const nextLevel = vi.fn();
  const tryAgain = vi.fn();
  const newGame = vi.fn();
  const { container } = await render(WallBoardCardComponent, {
    inputs: { card, ...options },
    on: { resumeRun, nextLevel, tryAgain, newGame },
  });
  return {
    user: userEvent.setup(),
    layer: container,
    resumeRun,
    nextLevel,
    tryAgain,
    newGame,
  };
}

function textOf(element: Element): string {
  return element.textContent.replace(/\s+/g, " ").trim();
}

@Component({
  imports: [WallBoardCardComponent],
  template: `
    <fz-wall-board-card [card]="card()">
      <ng-container fzReadyBody>
        <p>Clear everything below the line to jump.</p>
      </ng-container>
      <ng-container fzClearedBody>
        <p>7 shots, par 9</p>
      </ng-container>
      <ng-container fzClearedFooter>
        <p>2 helpers freed</p>
      </ng-container>
    </fz-wall-board-card>
  `,
})
class ProjectedCardComponent {
  readonly card = input.required<WallBoardCard | null>();
}

@Component({
  imports: [
    WallBoardCardComponent,
    CanvasCardsComponent,
    PhaserCanvasComponent,
  ],
  template: `
    <fz-phaser-canvas
      #canvas
      [scene]="scene"
      [options]="{ title: 'Made Up Wall', background: 'transparent' }"
    />
    <fz-wall-board-card [card]="card()" [restoring]="restoring()">
      <fz-canvas-cards [canvas]="canvas" />
    </fz-wall-board-card>
  `,
})
class TestBoardComponent {
  readonly scene = SCENE;
  readonly card = input.required<WallBoardCard | null>();
  readonly restoring = input(false);
}

@Component({
  imports: [WallBoardCardComponent],
  template: `
    <fz-wall-board-card [card]="ready" />
    <fz-wall-board-card [card]="paused" />
  `,
})
class TwoCardsComponent {
  readonly ready = READY;
  readonly paused: WallBoardCard = { kind: "paused", score: 0 };
}

describe("WallBoardCardComponent", () => {
  it("shows nothing with no card to show", async () => {
    const { layer } = await renderCard(null);

    expect(textOf(layer)).toBe("");
  });

  describe("Ready", () => {
    it("names the level as a group and introduces the new kind with its picture", async () => {
      await renderCard(READY);
      const group = screen.getByRole("group", { name: "Level 3: Heavy" });
      const kind = within(group)
        .getByText("New: Heavy block.")
        .closest(".new-kind");

      expect({
        heading: textOf(
          within(group).getByRole("heading", {
            level: 2,
            name: "Level 3: Heavy",
          }),
        ),
        text: kind ? textOf(kind) : "",
        src: within(group).getByRole("presentation").getAttribute("src"),
        held: kind?.querySelector("span.picture") ?? null,
      }).toEqual({
        heading: "Level 3: Heavy",
        text: "New: Heavy block. Takes three hits to break.",
        src: PICTURE,
        held: null,
      });
    });

    it("holds the picture's place before the scene has drawn one", async () => {
      await renderCard({
        ...READY,
        newKind: {
          name: "Heavy block",
          about: "Takes three hits to break.",
          picture: null,
        },
      });
      const kind = screen.getByText("New: Heavy block.").closest(".new-kind");

      expect({
        img: screen.queryByRole("presentation"),
        held: kind?.firstElementChild?.matches("span.picture"),
      }).toEqual({ img: null, held: true });
    });

    it.each([
      ["null", { ...READY, newKind: null }],
      ["omitted", { kind: "ready", title: READY.title }],
    ] as const)(
      "says nothing new where newKind is %s",
      async (_, readyCard) => {
        const { layer } = await renderCard(readyCard);

        expect(textOf(layer)).not.toContain("New:");
      },
    );

    it("says nothing of turning upright when sideways is false", async () => {
      const { layer } = await renderCard(READY, { sideways: false });

      expect(textOf(layer)).not.toContain("upright");
    });

    it("asks for the phone upright when sideways is true", async () => {
      await renderCard(READY, { sideways: true });

      expect(
        screen.getByText("Turn your phone upright for a bigger board."),
      ).toBeInTheDocument();
    });

    it("offers no button, as the first move starts the level", async () => {
      await renderCard(READY);

      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });
  });

  describe("Paused", () => {
    it("shows the formatted score, skips capture, and emits resumeRun", async () => {
      const { user, resumeRun } = await renderCard({
        kind: "paused",
        score: 12940,
      });
      const group = screen.getByRole("group", { name: "Paused" });

      await user.click(within(group).getByRole("button", { name: "Resume" }));

      expect({
        score: textOf(within(group).getByText("Score 12,940")),
        capture: group.getAttribute(CAPTURE_SKIP.name),
        resumed: resumeRun.mock.calls.length,
      }).toEqual({
        score: "Score 12,940",
        capture: CAPTURE_SKIP.value,
        resumed: 1,
      });
    });
  });

  describe("Cleared", () => {
    it("shows the heading, formatted score, and emits nextLevel", async () => {
      const { user, nextLevel } = await renderCard(CLEARED);
      const group = screen.getByRole("group", { name: "Level 3 cleared!" });

      await user.click(
        within(group).getByRole("button", { name: "Next level" }),
      );

      expect({
        score: textOf(within(group).getByText("Score 12,940")),
        next: nextLevel.mock.calls.length,
      }).toEqual({ score: "Score 12,940", next: 1 });
    });
  });

  describe("Content projection", () => {
    function linesOf(group: HTMLElement): string[] {
      return Array.from(group.children, textOf);
    }

    it("projects [fzReadyBody] between the Ready heading and new-kind strip without Cleared slots", async () => {
      await render(ProjectedCardComponent, { inputs: { card: READY } });
      const group = screen.getByRole("group", { name: "Level 3: Heavy" });

      expect({
        lines: linesOf(group),
        clearedBody: screen.queryByText("7 shots, par 9"),
        clearedFooter: screen.queryByText("2 helpers freed"),
      }).toEqual({
        lines: [
          "Level 3: Heavy",
          "Clear everything below the line to jump.",
          "New: Heavy block. Takes three hits to break.",
        ],
        clearedBody: null,
        clearedFooter: null,
      });
    });

    it("projects [fzClearedBody] before the score and [fzClearedFooter] before Next level", async () => {
      await render(ProjectedCardComponent, { inputs: { card: CLEARED } });
      const group = screen.getByRole("group", { name: "Level 3 cleared!" });

      expect({
        lines: linesOf(group),
        readyBody: screen.queryByText(
          "Clear everything below the line to jump.",
        ),
      }).toEqual({
        lines: [
          "Level 3 cleared!",
          "7 shots, par 9",
          "Score 12,940",
          "2 helpers freed",
          "Next level",
        ],
        readyBody: null,
      });
    });

    it("swaps projected bodies when switching between Ready and Cleared", async () => {
      const { fixture } = await render(ProjectedCardComponent, {
        inputs: { card: READY },
      });

      fixture.componentRef.setInput("card", CLEARED);
      fixture.detectChanges();
      const clearedLines = linesOf(
        screen.getByRole("group", { name: "Level 3 cleared!" }),
      );

      fixture.componentRef.setInput("card", READY);
      fixture.detectChanges();
      const readyLines = linesOf(
        screen.getByRole("group", { name: "Level 3: Heavy" }),
      );

      expect([clearedLines, readyLines]).toEqual([
        [
          "Level 3 cleared!",
          "7 shots, par 9",
          "Score 12,940",
          "2 helpers freed",
          "Next level",
        ],
        [
          "Level 3: Heavy",
          "Clear everything below the line to jump.",
          "New: Heavy block. Takes three hits to break.",
        ],
      ]);
    });
  });

  describe("Ended", () => {
    it("shows where a lost run ended, omits the trophy, and emits tryAgain", async () => {
      const { user, layer, tryAgain, newGame } = await renderCard(LOST);
      const group = screen.getByRole("group", { name: "Game over" });

      await user.click(
        within(group).getByRole("button", { name: "Try again from level 3" }),
      );

      expect({
        where: textOf(within(group).getByText("Lost on level 3, Heavy")),
        score: textOf(within(group).getByText("Score 12,940")),
        trophy: layer.querySelector('fz-icon[name="trophy"]'),
        triedAgain: tryAgain.mock.calls.length,
        newGames: newGame.mock.calls.length,
      }).toEqual({
        where: "Lost on level 3, Heavy",
        score: "Score 12,940",
        trophy: null,
        triedAgain: 1,
        newGames: 0,
      });
    });

    it("shows the trophy when every level is cleared and emits newGame", async () => {
      const { user, layer, tryAgain, newGame } = await renderCard(WON);
      const group = screen.getByRole("group", { name: "Every level cleared!" });

      await user.click(within(group).getByRole("button", { name: "New game" }));

      expect({
        where: screen.queryByText(/^Lost on/),
        score: textOf(within(group).getByText("Score 98,760")),
        trophy: layer.querySelector('fz-icon[name="trophy"]') !== null,
        triedAgain: tryAgain.mock.calls.length,
        newGames: newGame.mock.calls.length,
      }).toEqual({
        where: null,
        score: "Score 98,760",
        trophy: true,
        triedAgain: 0,
        newGames: 1,
      });
    });
  });

  describe("Restoring and covering", () => {
    it("shows Graphics stopped during play when card is null and restoring is true", async () => {
      await renderCard(null, { restoring: true });

      expect(
        within(
          screen.getByRole("group", { name: "Graphics stopped" }),
        ).getByText("The game is paused until they come back."),
      ).toBeInTheDocument();
    });

    it("shows Graphics stopped in place of any card while restoring, then returns the card", async () => {
      const { fixture } = await render(WallBoardCardComponent, {
        inputs: { card: { kind: "paused", score: 0 }, restoring: true },
      });

      expect(
        within(
          screen.getByRole("group", { name: "Graphics stopped" }),
        ).getByText("The game is paused until they come back."),
      ).toBeInTheDocument();

      fixture.componentRef.setInput("restoring", false);
      fixture.detectChanges();

      expect(screen.getByRole("group")).toHaveAccessibleName("Paused");
    });

    it.each([
      ["a regular card", false],
      ["restoring", true],
    ] as const)("hides %s while covered is true", async (_, restoring) => {
      await renderCard(
        { kind: "paused", score: 0 },
        { restoring, covered: true },
      );

      expect(screen.queryByRole("group")).toBeNull();
    });

    it("lets a projected <fz-canvas-cards> take over from its own card and restoring", async () => {
      collectErrors();
      const { fixture } = await render(TestBoardComponent, {
        inputs: { card: { kind: "paused", score: 0 }, restoring: true },
        providers: [provideFakePhaserCanvas({ readyAtOnce: false })],
      });

      TestBed.inject(FakePhaserCanvas).host.latest.fail();
      await Promise.resolve();
      fixture.detectChanges();

      expect({
        couldNotDraw: screen
          .getByRole("alert")
          .textContent.includes("The board couldn't be drawn"),
        group: screen.queryByRole("group"),
      }).toEqual({ couldNotDraw: true, group: null });
    });
  });

  it("names each card on a page by its own title", async () => {
    await render(TwoCardsComponent);

    expect(screen.getByRole("group", { name: "Paused" })).toContainElement(
      screen.getByRole("button", { name: "Resume" }),
    );
  });

  it.each([
    ["Resume", { kind: "paused", score: 0 }],
    ["Next level", CLEARED],
    ["Try again from level 3", LOST],
    ["New game", WON],
  ] as const)(
    "keeps Space on %s from reaching the board around it",
    async (name, card) => {
      const { layer } = await renderCard(card);
      const heard = vi.fn();
      layer.addEventListener("keydown", heard);

      fireEvent.keyDown(screen.getByRole("button", { name }), {
        code: "Space",
        key: " ",
      });

      expect(heard).not.toHaveBeenCalled();
    },
  );
});
