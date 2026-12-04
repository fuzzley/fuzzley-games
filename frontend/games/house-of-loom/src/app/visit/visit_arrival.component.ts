import { Component, computed, input, output } from "@angular/core";
import { DialogComponent } from "@fz/ui/dialog";
import { IconComponent } from "@fz/ui/icon";
import type { Wishes } from "../../rules/judge/judged";
import type { ChipWish } from "../wishes/chip_wish";
import { WishChipsComponent } from "../wishes/wish_chips.component";
import type { SheetSide, VisitPicture } from "./sheet";

/** Tells one sheet's ids apart from another's on the same page. */
let nextArrival = 0;

/**
 * Shows the sheet a visit arrives with, rising from the foot of the window
 * and leaving the stage above it in view: the line over its name, such as
 * its number, its name, what it says, beside the photo it brings where it
 * brings one, its 3 wishes as chips, what it keeps where it keeps
 * anything, beside a lock, and Start.
 *
 * Its words are the game's, but Start's. It is a modal `<fz-dialog>`, the
 * page behind it in sight under a light veil, named by the visit's name
 * and described by what it says, its wishes and what it keeps, so a screen
 * reader hears what the visit asks as it arrives. Start, or Esc, emits
 * `started`, for the game to start the visit and close the sheet; a click
 * beside it does nothing, as the stage is still in sight.
 */
@Component({
  selector: "app-visit-arrival",
  imports: [DialogComponent, IconComponent, WishChipsComponent],
  templateUrl: "./visit_arrival.component.html",
  styleUrl: "./visit_arrival.component.scss",
})
export class VisitArrivalComponent {
  /** Whether the sheet is showing. */
  readonly open = input.required<boolean>();

  /** The line over the visit's name, such as "Request 3". */
  readonly line = input.required<string>();

  /** The visit's name, the sheet's heading, which names it. */
  readonly heading = input.required<string>();

  /** What the visit says as it arrives. */
  readonly says = input.required<string>();

  /** The visit's wishes, in their order. */
  readonly wishes = input.required<Wishes<ChipWish>>();

  /** Whether each wish is granted as the visit arrives, as `Judged` has it. */
  readonly granted = input.required<Wishes<boolean>>();

  /** What the visit keeps as it is, such as "Keeps its hat.", or null where it keeps nothing. */
  readonly keeps = input<string | null>(null);

  /** The photo the visit brings, or null where it brings none. */
  readonly photo = input<VisitPicture | null>(null);

  /** Where the sheet stands at the foot of the window, as the game's layout leaves the stage in view. */
  readonly side = input<SheetSide>("middle");

  /** Emitted as Start is pressed, or Esc. */
  readonly started = output();

  private readonly arrivalId = `visit-arrival-${String(nextArrival++)}`;

  protected readonly saysId = `${this.arrivalId}-says`;
  protected readonly wishesId = `${this.arrivalId}-wishes`;
  protected readonly keepsId = `${this.arrivalId}-keeps`;

  /** The ids of what describes the sheet: what the visit says, its wishes, then what it keeps, where it keeps anything. */
  protected readonly describedBy = computed(() =>
    [
      this.saysId,
      this.wishesId,
      ...(this.keeps() === null ? [] : [this.keepsId]),
    ].join(" "),
  );
}
