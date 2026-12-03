import { DestroyRef, Injectable, inject, signal } from "@angular/core";
import { DebugService } from "../debug/debug.service";
import { GameService } from "../play/game.service";
import { SettingsService } from "../play/settings.service";
import { ViewKitService } from "../play/view_kit.service";

/** How far a press on a tile moves before it lifts its thing's picture, in CSS pixels: past the 15 Chromium still makes a click of on a touch screen, wider than Android's own slop, so a wobbly tap the browser takes for a tap stays one. */
export const LIFT_CSS_PX = 16;

/** Returns whether a point of the page, as a pointer's client coordinates give it, lands on the fuzzball. */
export type Lands = (clientX: number, clientY: number) => boolean;

/** Describes where a tile dragged may be dropped, what a drop on the fuzzball does, and whether the shelves it stands on scroll. */
export interface TileDrop {
  /** Returns what says whether a point of the page lands on the fuzzball, the page measured as it is called, which a drag does as it lifts and again as the page moves under it. */
  readonly landing: () => Lands;
  /** Puts the tile's thing on, as its tap does, the thing flying from a point of the page. */
  readonly wear: (clientX: number, clientY: number) => void;
  /** Whether the shelves the tile stands on scroll up and down, so a finger moved more that way than across scrolls them, which the browser takes over, rather than lifting the tile. */
  readonly scrolls: boolean;
}

/** Describes the picture of a tile's thing lifted: its address and size, where its middle stands on the page, in CSS pixels, whether it is over the fuzzball, and how long it takes to fly home, or null while it is held. */
export interface Lifted {
  readonly picture: string;
  readonly width: number;
  readonly height: number;
  readonly x: number;
  readonly y: number;
  readonly over: boolean;
  readonly homeMs: number | null;
}

/** Describes a press on a tile that can be dragged: its pointer, where it went down, its tile and the tile's picture, where it may be dropped, and, once it has lifted the picture, what says where a point lands, or null before. */
interface Press {
  readonly pointerId: number;
  readonly fromX: number;
  readonly fromY: number;
  readonly picture: HTMLImageElement;
  readonly drop: TileDrop;
  lands: Lands | null;
}

/**
 * Drags a tile's thing onto the fuzzball (C21), the same as its tap, never
 * the only way.
 *
 * A press on a tile that moves past `LIFT_CSS_PX` lifts a picture of its
 * thing, sounding `lift`, which follows the pointer, though on shelves
 * that scroll a finger moved more up or down than across scrolls them
 * instead and lifts nothing. Let go on the fuzzball, it puts the thing on
 * as the tile's tap does, flying from there; let go anywhere else, or
 * taken away, or as the player looks away from the page, it flies home to
 * its tile, at once with Less motion. A press that lifts nothing stays a
 * tap, and the click a drag ends in is dropped, so a drag is never a tap
 * as well.
 */
@Injectable({ providedIn: "root" })
export class TileDragService {
  private readonly game = inject(GameService);
  private readonly settings = inject(SettingsService);
  private readonly views = inject(ViewKitService);
  private readonly debug = inject(DebugService);
  private readonly liftedState = signal<Lifted | null>(null);

  /** The picture lifted, as the page shows it, or null while none is. */
  readonly lifted = this.liftedState.asReadonly();

  private press: Press | null = null;

  /** The listeners a press adds to the window, taken away as it ends. */
  private listening: AbortController | null = null;

  /** The listeners that drop the click the last drag ends in, taken away as it comes or the next press begins. */
  private dropping: AbortController | null = null;

  private homeTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.listening?.abort();
      this.dropping?.abort();
      clearTimeout(this.homeTimer);
    });
  }

  /**
   * Begins a press on a tile whose thing can be dragged, its picture shown
   * on it, which lifts the picture once it moves far enough: a press of
   * the mouse's main button or a finger, while no other presses a tile.
   *
   * A press of the pointer the last one followed ends that one, whose
   * letting go went unheard.
   */
  begin(event: PointerEvent, picture: HTMLImageElement, drop: TileDrop): void {
    const held = this.press;
    if (held?.pointerId === event.pointerId) this.end(held, null, "unheard");
    if (this.press !== null || event.button !== 0) return;
    const press: Press = {
      pointerId: event.pointerId,
      fromX: event.clientX,
      fromY: event.clientY,
      picture,
      drop,
      lands: null,
    };
    this.press = press;
    this.listening = new AbortController();
    const { signal: gone } = this.listening;
    const view = picture.ownerDocument.defaultView;
    view?.addEventListener(
      "pointermove",
      (moved) => {
        this.move(moved);
      },
      { signal: gone },
    );
    view?.addEventListener(
      "pointerup",
      (up) => {
        this.letGo(up);
      },
      { signal: gone },
    );
    view?.addEventListener(
      "pointercancel",
      (taken) => {
        this.takeAway(taken);
      },
      { signal: gone },
    );
    // The page moved under a lifted picture, the fuzzball's place on it is
    // read again, and whether the picture lies over it.
    const measure = (): void => {
      if (press.lands === null) return;
      const lands = drop.landing();
      press.lands = lands;
      this.liftedState.update(
        (lifted) => lifted && { ...lifted, over: lands(lifted.x, lifted.y) },
      );
    };
    view?.addEventListener("resize", measure, { signal: gone });
    view?.addEventListener("scroll", measure, {
      capture: true,
      passive: true,
      signal: gone,
    });
    // A page that has lost the focus may hear neither the letting go nor
    // its click, so only a click after the letting go is dropped.
    view?.addEventListener(
      "blur",
      () => {
        this.end(press, null, "later");
      },
      { signal: gone },
    );
  }

  /** Follows the pointer pressing a tile, lifting its picture once it has moved far enough, or lets go of it where the mouse moves with its button up, its letting go unheard. */
  private move(event: PointerEvent): void {
    const { press } = this;
    if (press?.pointerId !== event.pointerId) return;
    if (event.pointerType === "mouse" && event.buttons === 0) {
      this.end(press, null, "unheard");
      return;
    }
    const { clientX: x, clientY: y } = event;
    if (press.lands === null) {
      const across = Math.abs(x - press.fromX);
      const down = Math.abs(y - press.fromY);
      if (Math.hypot(across, down) <= LIFT_CSS_PX) return;
      if (
        press.drop.scrolls &&
        event.pointerType !== "mouse" &&
        down > across
      ) {
        this.end(press, null);
        return;
      }
      press.lands = press.drop.landing();
      clearTimeout(this.homeTimer);
      const { width, height } = press.picture.getBoundingClientRect();
      this.liftedState.set({
        picture: press.picture.src,
        width,
        height,
        x,
        y,
        over: false,
        homeMs: null,
      });
      this.game.soundPress("lift");
    }
    const { lands } = press;
    this.liftedState.update(
      (lifted) => lifted && { ...lifted, x, y, over: lands(x, y) },
    );
  }

  /** Lets go of the tile pressed: on the fuzzball, its thing is put on; anywhere else, its picture flies home. */
  private letGo(event: PointerEvent): void {
    const { press } = this;
    if (press?.pointerId !== event.pointerId) return;
    this.end(press, [event.clientX, event.clientY]);
  }

  /** Takes the press away, as the browser does a touch it takes for itself, its picture flying home. */
  private takeAway(event: PointerEvent): void {
    const { press } = this;
    if (press?.pointerId !== event.pointerId) return;
    this.end(press, null);
  }

  /**
   * Ends the press, let go at a point of the page, or taken away, and drops
   * the click a drag ends in: the next where its letting go was heard, the
   * one after it where it is still to come, as when the page looked away,
   * and none where it went unheard, when no click follows it.
   */
  private end(
    press: Press,
    at: readonly [x: number, y: number] | null,
    letGo: "heard" | "later" | "unheard" = "heard",
  ): void {
    this.press = null;
    this.listening?.abort();
    this.listening = null;
    if (press.lands === null) return;
    if (at !== null && press.lands(...at)) {
      this.liftedState.set(null);
      press.drop.wear(...at);
    } else {
      this.flyHome(press.picture);
    }
    this.dropping?.abort();
    this.dropping =
      letGo === "unheard"
        ? null
        : dropNextClick(
            press.picture.ownerDocument.defaultView,
            letGo === "later" ? press.pointerId : null,
          );
  }

  /** Flies the picture lifted home to the tile it was lifted from, at once with Less motion. */
  private flyHome(picture: HTMLImageElement): void {
    const kit = this.views.kit();
    const homeMs =
      kit === null || this.settings.lessMotion()
        ? 0
        : this.debug.feelOr(kit.FEEL).flyBackMs;
    if (homeMs === 0) {
      this.liftedState.set(null);
      return;
    }
    const box = picture.getBoundingClientRect();
    this.liftedState.update(
      (lifted) =>
        lifted && {
          ...lifted,
          x: box.left + box.width / 2,
          y: box.top + box.height / 2,
          over: false,
          homeMs,
        },
    );
    this.homeTimer = setTimeout(() => {
      this.liftedState.set(null);
    }, homeMs);
  }
}

/**
 * Drops the click a browser makes of a drag let go, so the drag isn't a
 * tap as well, and returns what takes its listeners away.
 *
 * A browser makes one of a mouse's press, where it went down and came up
 * on one element, or their nearest common parent, or of a finger's that
 * moved no further than its slop for a tap, which may come a while after
 * the touch ends. It is heard first, on its way down, until it comes or
 * the next press begins. Where a pointer's letting go is still to come,
 * only a click after it is dropped. A click from the keys, or one the page
 * makes itself, counts no press and passes.
 */
function dropNextClick(
  view: Window | null,
  awaitedPointerId: number | null,
): AbortController | null {
  if (view === null) return null;
  const dropped = new AbortController();
  const { signal } = dropped;
  const dropClick = (): void => {
    view.addEventListener(
      "click",
      (click) => {
        if (click.detail === 0) return;
        click.stopImmediatePropagation();
        click.preventDefault();
        dropped.abort();
      },
      { capture: true, signal },
    );
  };
  if (awaitedPointerId === null) {
    dropClick();
  } else {
    view.addEventListener(
      "pointerup",
      ({ pointerId }) => {
        if (pointerId === awaitedPointerId) dropClick();
      },
      { capture: true, signal },
    );
  }
  view.addEventListener(
    "pointerdown",
    () => {
      dropped.abort();
    },
    { capture: true, signal },
  );
  return dropped;
}
