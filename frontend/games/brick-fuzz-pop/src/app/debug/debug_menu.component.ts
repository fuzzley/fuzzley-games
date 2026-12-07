import { Component, computed, inject, output } from "@angular/core";
import {
  type DebugLineOffer,
  WallDebugMenuComponent,
} from "@fz/brick-wall/app/debug_menu";
import { count } from "@fz/core/format";
import {
  TUNING_SLIDERS,
  formatTuning,
  tuningLines,
} from "../../view/debug/debug_tuning";
import { CertificatesService } from "./certificates.service";
import { DebugService } from "./debug.service";

/**
 * Shows Brick Fuzz Pop's debug menu through `<fz-wall-debug-menu>` below
 * the settings: a slider for each of the flight's speeds, the guide's
 * length and the boredom, with the lines they would replace; whether the
 * certificates are stale and the records kept; the board depth, Unlock
 * every level, Play the certificate, and the bug-report state loader.
 *
 * What it sets, it hands `DebugService`. It provides `CertificatesService`,
 * which offers it the certificate of the level in play on the field's
 * depth, or none, and plays it; the settings drawer loads the menu only
 * where it is offered, so neither reaches a page that doesn't offer it.
 */
@Component({
  selector: "app-debug-menu",
  imports: [WallDebugMenuComponent],
  providers: [CertificatesService],
  templateUrl: "./debug_menu.component.html",
  styleUrl: "./debug_menu.component.scss",
})
export class DebugMenuComponent {
  protected readonly debug = inject(DebugService);
  private readonly certificates = inject(CertificatesService);

  protected readonly sliders = TUNING_SLIDERS;
  protected readonly formatValue = formatTuning;
  protected readonly formatLines = tuningLines;

  /** Emitted at Play the certificate, so the drawer can put itself away as the line plays. */
  readonly playCertificate = output();

  /** Emitted once a reported state the menu loads is in play, so the drawer can put itself away. */
  readonly loaded = output();

  /** The playable certificate offer for the level in play on the field's depth. */
  protected readonly lines = computed((): readonly DebugLineOffer[] => {
    const offer = this.certificates.offer();
    return [
      {
        id: "certificate",
        label: "Play the certificate",
        available: offer !== null,
        description:
          offer === null
            ? "No certificate for this level at this board depth."
            : `Plays level ${String(offer.level)} from the start on a ${String(offer.depth)}-row board, ${count(offer.rounds, "shot", "shots")} from its certificate one at a time.`,
        play: () => {
          void this.certificates.play();
        },
      },
    ];
  });
}
