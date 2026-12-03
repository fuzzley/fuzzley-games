import { TestBed } from "@angular/core/testing";
import { fireEvent } from "@testing-library/angular";
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";
import { ViewKitService } from "../play/view_kit.service";
import {
  LIFT_CSS_PX,
  type TileDrop,
  TileDragService,
} from "./tile_drag.service";

/** The pointer a spec presses a tile with. */
const FINGER = 1;

/** Where a spec's press on a tile goes down, on the page. */
const FROM = 100;

/** How far a touch on a touch screen may move and still be a tap that Chromium makes a click of, in CSS pixels: its `max_touch_move_in_pixels_for_click`. */
const CHROMIUM_TAP_SLOP_PX = 15;

/** Where the fuzzball lies on the spec's page: right of this, a drop lands on it. */
const FUZZBALL_LEFT = 300;

/** Describes a tile on the page, what a drop of it did, and where the page has the fuzzball lie. */
interface Tile {
  readonly button: HTMLButtonElement;
  readonly picture: HTMLImageElement;
  /** Where each drop on the fuzzball put the tile's thing on from, on the page. */
  readonly worn: (readonly [number, number])[];
  /** Where the fuzzball lies on the page as it is measured: right of this, a drop lands on it. */
  fuzzballLeft: number;
}

/**
 * Puts a tile with its picture on the page, a press on which begins a
 * drag, the view's parts loaded and the game played at full motion, on
 * shelves that scroll only where `scrolls` says so, and returns it.
 */
async function tileOnPage(scrolls = false): Promise<Tile> {
  await TestBed.inject(ViewKitService).arrived;
  TestBed.inject(SettingsService).update({ lessMotion: false });
  const button = document.createElement("button");
  const picture = document.createElement("img");
  picture.src = "data:image/png;base64,AA==";
  button.append(picture);
  document.body.append(button);
  const tile: Tile = { button, picture, worn: [], fuzzballLeft: FUZZBALL_LEFT };
  const drop: TileDrop = {
    landing: () => {
      const left = tile.fuzzballLeft;
      return (x) => x > left;
    },
    wear: (x, y) => {
      tile.worn.push([x, y]);
    },
    scrolls,
  };
  button.addEventListener("pointerdown", (event) => {
    TestBed.inject(TileDragService).begin(event, picture, drop);
  });
  onTestFinished(() => {
    button.remove();
  });
  return tile;
}

/** Presses a tile with a pointer, the specs' finger and the main button unless given. */
function press(tile: Tile, pointerId = FINGER, button = 0): void {
  fireEvent.pointerDown(tile.picture, {
    pointerId,
    button,
    clientX: FROM,
    clientY: FROM,
  });
}

/** Moves a pointer across the page, the specs' finger unless given, so far from where it pressed. */
function moveBy(across: number, pointerId = FINGER): void {
  fireEvent.pointerMove(window, {
    pointerId,
    clientX: FROM + across,
    clientY: FROM,
  });
}

/** Lifts the specs' finger, so far across the page from where it pressed. */
function letGoAt(across: number): void {
  fireEvent.pointerUp(window, {
    pointerId: FINGER,
    clientX: FROM + across,
    clientY: FROM,
  });
}

/** Presses a tile with a finger and moves it so far across and down the page, as a touch screen sends them. */
function fingerBy(tile: Tile, across: number, down: number): void {
  fireEvent.pointerDown(tile.picture, {
    pointerId: FINGER,
    pointerType: "touch",
    button: 0,
    clientX: FROM,
    clientY: FROM,
  });
  fireEvent.pointerMove(window, {
    pointerId: FINGER,
    pointerType: "touch",
    clientX: FROM + across,
    clientY: FROM + down,
  });
}

/** Presses a tile and drags it far enough to lift its picture. */
function lift(tile: Tile): void {
  press(tile);
  moveBy(LIFT_CSS_PX + 1);
}

describe("TileDragService", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("lifts a tile's picture once a press on it moves past a tap's wobble, sounding the lift", async () => {
    const tile = await tileOnPage();
    press(tile);

    moveBy(LIFT_CSS_PX + 1);

    expect([
      TestBed.inject(TileDragService).lifted(),
      TestBed.inject(GameService).aside()?.cues,
    ]).toEqual([
      {
        picture: tile.picture.src,
        width: 0,
        height: 0,
        x: FROM + LIFT_CSS_PX + 1,
        y: FROM,
        over: false,
        homeMs: null,
      },
      [{ kind: "play", atMs: 0, sound: "lift" }],
    ]);
  });

  it("lifts nothing for a press that moves no further than a tap's wobble", async () => {
    const tile = await tileOnPage();
    press(tile);

    moveBy(LIFT_CSS_PX);

    expect(TestBed.inject(TileDragService).lifted()).toBeNull();
  });

  it("lifts nothing for a finger's tap that wobbles as far as Chromium still makes a click of on a touch screen", async () => {
    const tile = await tileOnPage();

    fingerBy(tile, CHROMIUM_TAP_SLOP_PX, 0);

    expect(TestBed.inject(TileDragService).lifted()).toBeNull();
  });

  describe("on shelves that scroll", () => {
    it("leaves a finger moved more up or down than across to the shelves, which it scrolls, lifting nothing", async () => {
      const tile = await tileOnPage(true);

      fingerBy(tile, 4, -(LIFT_CSS_PX + 4));

      expect(TestBed.inject(TileDragService).lifted()).toBeNull();
    });

    it("lifts a tile's picture for a finger moved across first", async () => {
      const tile = await tileOnPage(true);

      fingerBy(tile, LIFT_CSS_PX + 4, -4);

      expect(TestBed.inject(TileDragService).lifted()).not.toBeNull();
    });

    it("lifts a tile's picture for the mouse moved up, which scrolls nothing", async () => {
      const tile = await tileOnPage(true);
      fireEvent.pointerDown(tile.picture, {
        pointerId: FINGER,
        pointerType: "mouse",
        button: 0,
        clientX: FROM,
        clientY: FROM,
      });

      fireEvent.pointerMove(window, {
        pointerId: FINGER,
        pointerType: "mouse",
        buttons: 1,
        clientX: FROM,
        clientY: FROM - LIFT_CSS_PX - 4,
      });

      expect(TestBed.inject(TileDragService).lifted()).not.toBeNull();
    });
  });

  it("lifts a tile's picture for a finger moved up where the shelves don't scroll", async () => {
    const tile = await tileOnPage(false);

    fingerBy(tile, 4, -(LIFT_CSS_PX + 4));

    expect(TestBed.inject(TileDragService).lifted()).not.toBeNull();
  });

  it("lifts nothing for the mouse's other buttons", async () => {
    const tile = await tileOnPage();
    press(tile, FINGER, 2);

    moveBy(LIFT_CSS_PX + 1);

    expect(TestBed.inject(TileDragService).lifted()).toBeNull();
  });

  it("follows one pointer at a time", async () => {
    const tile = await tileOnPage();
    press(tile);
    press(tile, FINGER + 1);

    moveBy(LIFT_CSS_PX + 1, FINGER + 1);

    expect(TestBed.inject(TileDragService).lifted()).toBeNull();
  });

  it.each(["pointerUp", "pointerCancel"] as const)(
    "keeps following its pointer at another's %s",
    async (event) => {
      const tile = await tileOnPage();
      lift(tile);

      fireEvent[event](window, { pointerId: FINGER + 1 });
      moveBy(FUZZBALL_LEFT);

      expect(TestBed.inject(TileDragService).lifted()).toEqual(
        expect.objectContaining({ over: true, homeMs: null }),
      );
    },
  );

  it("follows the pointer, over the fuzzball where a drop there lands on it", async () => {
    const tile = await tileOnPage();
    lift(tile);

    moveBy(FUZZBALL_LEFT);

    const lifted = TestBed.inject(TileDragService).lifted();
    expect([lifted?.x, lifted?.over]).toEqual([FROM + FUZZBALL_LEFT, true]);
  });

  it("reads where the fuzzball lies on the page once, as the picture lifts, for every move after", async () => {
    const tile = await tileOnPage();
    lift(tile);
    tile.fuzzballLeft = FROM + FUZZBALL_LEFT;

    moveBy(FUZZBALL_LEFT);

    expect(TestBed.inject(TileDragService).lifted()?.over).toBe(true);
  });

  it.each([
    ["resized", (): void => void fireEvent(window, new Event("resize"))],
    ["scrolled", (): void => void fireEvent.scroll(document.body)],
  ])(
    "reads where the fuzzball lies again as the page is %s under the picture lifted",
    async (_, moved) => {
      const tile = await tileOnPage();
      lift(tile);
      tile.fuzzballLeft = FROM + FUZZBALL_LEFT;

      moved();
      moveBy(FUZZBALL_LEFT);

      expect(TestBed.inject(TileDragService).lifted()?.over).toBe(false);
    },
  );

  it("shows the picture over the fuzzball no more as the page is resized from under it, the pointer still", async () => {
    const tile = await tileOnPage();
    lift(tile);
    moveBy(FUZZBALL_LEFT);
    tile.fuzzballLeft = FROM + FUZZBALL_LEFT;

    fireEvent(window, new Event("resize"));

    expect(TestBed.inject(TileDragService).lifted()?.over).toBe(false);
  });

  it("reads where the fuzzball lies as the picture lifts, the page resized before it", async () => {
    const tile = await tileOnPage();
    press(tile);
    tile.fuzzballLeft = FROM + FUZZBALL_LEFT;
    fireEvent(window, new Event("resize"));

    moveBy(FUZZBALL_LEFT);

    expect(TestBed.inject(TileDragService).lifted()?.over).toBe(false);
  });

  it("puts the tile's thing on where it is let go on the fuzzball, showing it lifted no more", async () => {
    const tile = await tileOnPage();
    lift(tile);

    letGoAt(FUZZBALL_LEFT);

    expect([tile.worn, TestBed.inject(TileDragService).lifted()]).toEqual([
      [[FROM + FUZZBALL_LEFT, FROM]],
      null,
    ]);
  });

  it("flies the picture home to its tile where it is let go elsewhere, over the time a thing taken off flies home in", async () => {
    const tile = await tileOnPage();
    const kit = await TestBed.inject(ViewKitService).arrived;
    lift(tile);

    letGoAt(LIFT_CSS_PX + 20);

    expect([tile.worn, TestBed.inject(TileDragService).lifted()]).toEqual([
      [],
      expect.objectContaining({ x: 0, y: 0, homeMs: kit.FEEL.flyBackMs }),
    ]);
  });

  it("shows the picture no more once it is home", async () => {
    vi.useFakeTimers();
    const tile = await tileOnPage();
    const kit = await TestBed.inject(ViewKitService).arrived;
    lift(tile);
    letGoAt(0);

    vi.advanceTimersByTime(kit.FEEL.flyBackMs);

    expect(TestBed.inject(TileDragService).lifted()).toBeNull();
  });

  it("puts the picture home at once with Less motion", async () => {
    const tile = await tileOnPage();
    TestBed.inject(SettingsService).update({ lessMotion: true });
    lift(tile);

    letGoAt(0);

    expect(TestBed.inject(TileDragService).lifted()).toBeNull();
  });

  it("flies the picture home where the press is taken away, on the fuzzball too", async () => {
    const tile = await tileOnPage();
    lift(tile);
    moveBy(FUZZBALL_LEFT);

    fireEvent.pointerCancel(window, { pointerId: FINGER });

    expect([
      tile.worn,
      TestBed.inject(TileDragService).lifted()?.homeMs,
    ]).toEqual([[], expect.any(Number)]);
  });

  it("flies the picture home as the player looks away from the page", async () => {
    const tile = await tileOnPage();
    lift(tile);

    fireEvent.blur(window);

    expect(TestBed.inject(TileDragService).lifted()?.homeMs).toEqual(
      expect.any(Number),
    );
  });

  it("drops no click before the pointer lets go, once the player has looked away from the page", async () => {
    const tile = await tileOnPage();
    const clicked = vi.fn();
    tile.button.addEventListener("click", clicked);
    lift(tile);
    fireEvent.blur(window);

    fireEvent.click(tile.button, { detail: 1 });

    expect(clicked).toHaveBeenCalledOnce();
  });

  it("drops the click after the pointer lets go, once the player has looked away from the page", async () => {
    const tile = await tileOnPage();
    const clicked = vi.fn();
    tile.button.addEventListener("click", clicked);
    lift(tile);
    fireEvent.blur(window);

    letGoAt(0);
    fireEvent.click(tile.button, { detail: 1 });

    expect(clicked).not.toHaveBeenCalled();
  });

  it("leaves a tap's click alone, once the player has looked away from a drag and pressed again", async () => {
    const tile = await tileOnPage();
    const clicked = vi.fn();
    tile.button.addEventListener("click", clicked);
    lift(tile);
    fireEvent.blur(window);
    press(tile);

    letGoAt(0);
    fireEvent.click(tile.button, { detail: 1 });

    expect(clicked).toHaveBeenCalledOnce();
  });

  it("drops no click after another pointer lets go, once the player has looked away from the page", async () => {
    const tile = await tileOnPage();
    const clicked = vi.fn();
    tile.button.addEventListener("click", clicked);
    lift(tile);
    fireEvent.blur(window);

    fireEvent.pointerUp(window, { pointerId: FINGER + 1 });
    fireEvent.click(tile.button, { detail: 1 });

    expect(clicked).toHaveBeenCalledOnce();
  });

  it("lets go of a press as the mouse moves with its button up, its letting go unheard, flying the picture home and dropping no click", async () => {
    const tile = await tileOnPage();
    const clicked = vi.fn();
    tile.button.addEventListener("click", clicked);
    lift(tile);

    fireEvent.pointerMove(window, {
      pointerId: FINGER,
      pointerType: "mouse",
      buttons: 0,
      clientX: FROM + FUZZBALL_LEFT,
      clientY: FROM,
    });
    fireEvent.click(tile.button, { detail: 1 });

    expect([
      tile.worn,
      TestBed.inject(TileDragService).lifted()?.homeMs,
      clicked.mock.calls.length,
    ]).toEqual([[], expect.any(Number), 1]);
  });

  it("begins anew at a press of the pointer it follows, the last press's letting go unheard", async () => {
    const first = await tileOnPage();
    const second = await tileOnPage();
    lift(first);
    press(second);

    moveBy(LIFT_CSS_PX + 1);
    letGoAt(FUZZBALL_LEFT);

    expect([first.worn, second.worn]).toEqual([
      [],
      [[FROM + FUZZBALL_LEFT, FROM]],
    ]);
  });

  it("follows no pointer once the press is let go", async () => {
    const tile = await tileOnPage();
    press(tile);
    letGoAt(0);

    moveBy(LIFT_CSS_PX + 1);

    expect(TestBed.inject(TileDragService).lifted()).toBeNull();
  });

  it("drops the click a drag ends in, so it isn't a tap as well", async () => {
    const tile = await tileOnPage();
    const clicked = vi.fn();
    tile.button.addEventListener("click", clicked);
    lift(tile);

    letGoAt(LIFT_CSS_PX + 20);
    fireEvent.click(tile.button, { detail: 1 });

    expect(clicked).not.toHaveBeenCalled();
  });

  it("drops the click a drag ends in however late it comes, as a finger's tap may", async () => {
    vi.useFakeTimers();
    const tile = await tileOnPage();
    const clicked = vi.fn();
    tile.button.addEventListener("click", clicked);
    lift(tile);
    letGoAt(LIFT_CSS_PX + 20);

    vi.advanceTimersByTime(1000);
    fireEvent.click(tile.button, { detail: 1 });

    expect(clicked).not.toHaveBeenCalled();
  });

  it("leaves a click from the keys alone, after a drag", async () => {
    const tile = await tileOnPage();
    const clicked = vi.fn();
    tile.button.addEventListener("click", clicked);
    lift(tile);
    letGoAt(LIFT_CSS_PX + 20);

    fireEvent.click(tile.button, { detail: 0 });

    expect(clicked).toHaveBeenCalledOnce();
  });

  it("leaves a tap's click alone, a drag's before it", async () => {
    const tile = await tileOnPage();
    lift(tile);
    letGoAt(LIFT_CSS_PX + 20);
    const clicked = vi.fn();
    tile.button.addEventListener("click", clicked);
    press(tile);

    letGoAt(0);
    fireEvent.click(tile.button, { detail: 1 });

    expect(clicked).toHaveBeenCalledOnce();
  });

  it("leaves the click after the one a drag ends in alone", async () => {
    const tile = await tileOnPage();
    const clicked = vi.fn();
    tile.button.addEventListener("click", clicked);
    lift(tile);
    letGoAt(LIFT_CSS_PX + 20);
    fireEvent.click(tile.button, { detail: 1 });

    fireEvent.click(tile.button, { detail: 1 });

    expect(clicked).toHaveBeenCalledOnce();
  });
});
