import { Component, ViewContainerRef, viewChild } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { collectErrors } from "@fz/phaser/testing";
import { paintRoles } from "@fz/style/testing";
import { AnnouncerService } from "@fz/ui/announcer";
import { type HeldLoad, OFFLINE, heldLoad } from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { gameBegun } from "../../rules/game/act";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { lookWords } from "../../rules/look/look_words";
import { lookOf } from "../../testing/looks";
import { printRisen } from "../../testing/painted";
import { MIDNIGHT_ROLES } from "../../testing/stage_roles";
import { player, stopTime } from "../../testing/still_clock";
import { STAGE_ROLES } from "../../view/colors/palette";
import { FEEL } from "../../view/moment/feel";
import { GameService } from "../play/game.service";
import { VIEW_KIT, type ViewKit } from "../play/view_kit";
import { ViewKitService } from "../play/view_kit.service";
import { LOAD_VIEW_KIT } from "../tokens";
import { LOAD_YOUR_PICTURE } from "./load_your_picture";
import { PICTURE_FAILED_WORDS, pictureOpening } from "./picture_opening";
import { YourPictureComponent } from "./your_picture.component";

/** The look on the stage: a beanie. */
const BEANIE = lookOf({ hat: "beanie" });

/** The look put on next: round glasses. */
const SPECS = lookOf({ glasses: "roundSpecs" });

/** Stands in for the page: the place Your picture goes. */
@Component({ template: `<ng-container #pictureHost />` })
class PicturePageComponent {
  private readonly pictureHost = viewChild.required("pictureHost", {
    read: ViewContainerRef,
  });

  constructor() {
    pictureOpening(() => this.pictureHost());
  }
}

/** Describes the page rendered, and what a spec does with it. */
interface RenderedPage {
  readonly game: GameService;
  /** Lets the page settle. */
  readonly settle: () => Promise<void>;
}

/** Renders the page over a game in the dressing room, the fuzzball in a beanie, the view's parts arrived, on a page painted in a dark palette, and has the game's clock and timers stand still from then on, until the spec moves them on. */
async function renderPage(): Promise<RenderedPage> {
  paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
  const { fixture } = await render(PicturePageComponent);
  const game = TestBed.inject(GameService);
  game.takeUp({ ...gameBegun(NEW_HOUSE), look: BEANIE });
  await TestBed.inject(ViewKitService).arrived;
  stopTime();
  return { game, settle: () => fixture.whenStable() };
}

/** Renders the page, Your picture's chunk held until the spec lets it arrive or fail, and returns its load. */
async function renderHeld(): Promise<RenderedPage & { load: HeldLoad }> {
  const load = heldLoad(YourPictureComponent);
  TestBed.configureTestingModule({
    providers: [{ provide: LOAD_YOUR_PICTURE, useValue: load.load }],
  });
  return { ...(await renderPage()), load };
}

/** Takes a picture, as Picture does, and lets its print rise. */
async function takePicture({ game, settle }: RenderedPage): Promise<void> {
  game.play({ kind: "picture" });
  await printRisen(settle);
}

/** Takes a picture, as Picture does, while Your picture's chunk is held, which the page waits on to settle. */
function takeHeldPicture({ game }: RenderedPage): void {
  game.play({ kind: "picture" });
  TestBed.tick();
}

/** Renders the page with Your picture loaded, a first picture taken and put away at Close. */
async function renderLoaded(): Promise<RenderedPage> {
  const page = await renderPage();
  await takePicture(page);
  await player().click(
    within(shownPicture()).getByRole("button", { name: "Close" }),
  );
  await page.settle();
  return page;
}

/**
 * Returns every Your picture dialog in the page, shut or open. A shut one
 * is hidden, and Testing Library gives a hidden element no name, so the
 * label is read off each dialog.
 */
function pictureDialogs(): HTMLElement[] {
  return screen
    .queryAllByRole("dialog", { hidden: true })
    .filter((dialog) => dialog.getAttribute("aria-label") === "Your picture");
}

/** Returns Your picture where it shows. */
function shownPicture(): HTMLElement {
  return screen.getByRole("dialog", { name: "Your picture" });
}

describe("pictureOpening", () => {
  it("leaves Your picture out of the page until a picture is first taken, as it loads only then", async () => {
    await renderPage();

    expect(pictureDialogs()).toEqual([]);
  });

  it("leaves it out at a tap that takes no picture", async () => {
    const { game, settle } = await renderPage();

    game.play({ kind: "keep" });
    await settle();

    expect(pictureDialogs()).toEqual([]);
  });

  it("shows Your picture of the stage as it stood as a picture is taken", async () => {
    const page = await renderPage();

    await takePicture(page);

    expect(within(shownPicture()).getByRole("img")).toHaveAccessibleName(
      lookWords(BEANIE),
    );
  });

  it("shows the stage as it stood as the picture was taken, though it changes as Your picture loads", async () => {
    const page = await renderPage();
    page.game.play({ kind: "picture" });
    TestBed.tick();

    page.game.takeUp({ ...gameBegun(NEW_HOUSE), look: SPECS });
    await printRisen(page.settle);

    expect(within(shownPicture()).getByRole("img")).toHaveAccessibleName(
      lookWords(BEANIE),
    );
  });

  it("shows Your picture no sooner than its moment sounds the print", async () => {
    const page = await renderLoaded();

    page.game.play({ kind: "picture" });
    await printRisen(page.settle, FEEL.flashMs - 1);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows Your picture as its moment sounds the print", async () => {
    const page = await renderLoaded();

    page.game.play({ kind: "picture" });
    await printRisen(page.settle, FEEL.flashMs);

    expect(
      screen.getByRole("dialog", { name: "Your picture" }),
    ).toBeInTheDocument();
  });

  it("shows a picture taken before the view's parts arrive once they have, its moment none", async () => {
    let arrive = (): void => undefined;
    TestBed.configureTestingModule({
      providers: [
        {
          provide: LOAD_VIEW_KIT,
          useValue: () =>
            new Promise<ViewKit>((resolve) => {
              arrive = () => {
                resolve(VIEW_KIT);
              };
            }),
        },
      ],
    });
    paintRoles(STAGE_ROLES, MIDNIGHT_ROLES);
    const { fixture } = await render(PicturePageComponent);
    stopTime();
    const game = TestBed.inject(GameService);
    game.takeUp({ ...gameBegun(NEW_HOUSE), look: BEANIE });
    game.play({ kind: "picture" });
    TestBed.tick();

    arrive();
    // Taken before the view's parts arrived, it plays no moment, so its
    // print rises at once.
    await printRisen(() => fixture.whenStable(), 0);

    expect(within(shownPicture()).getByRole("img")).toHaveAccessibleName(
      lookWords(BEANIE),
    );
  });

  it("puts it away at Close, and shows the next picture taken", async () => {
    const page = await renderLoaded();
    page.game.takeUp({ ...gameBegun(NEW_HOUSE), look: SPECS });

    await takePicture(page);

    expect(within(shownPicture()).getByRole("img")).toHaveAccessibleName(
      lookWords(SPECS),
    );
  });

  describe("on a slow connection", () => {
    it("shows the picture once Your picture has loaded", async () => {
      const page = await renderHeld();
      takeHeldPicture(page);

      page.load.arrive();
      await printRisen(page.settle);

      expect(shownPicture()).toBeVisible();
    });

    it("says in the page's live region that it couldn't be loaded, as the app's error handler is told why", async () => {
      const errors = collectErrors();
      const page = await renderHeld();
      takeHeldPicture(page);

      page.load.fail();
      await page.settle();

      expect({
        said: TestBed.inject(AnnouncerService).message(),
        dialogs: pictureDialogs(),
        errors,
      }).toEqual({
        said: PICTURE_FAILED_WORDS,
        dialogs: [],
        errors: [OFFLINE],
      });
    });

    it("tries again at the next picture taken after a load that failed", async () => {
      collectErrors();
      const page = await renderHeld();
      takeHeldPicture(page);
      page.load.fail();
      await page.settle();

      takeHeldPicture(page);
      page.load.arrive();
      await printRisen(page.settle);

      expect(shownPicture()).toBeVisible();
    });
  });
});
