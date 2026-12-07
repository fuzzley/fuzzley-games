import { Component, computed, inject, output } from "@angular/core";
import type { CertificateOffer } from "@fz/brick-wall/app/certificates";
import {
  type DebugLineOffer,
  WallDebugMenuComponent,
} from "@fz/brick-wall/app/debug_menu";
import { count } from "@fz/core/format";
import {
  TUNING_SLIDERS,
  formatTuning,
  tuningLines,
} from "../../view/debug/tuning_menu";
import { CertificatesService, RallyLinesService } from "./certificates.service";
import { DebugService } from "./debug.service";

/** What the menu says while a number a round's flight reads has moved. */
const STALE =
  "The certificates and rally lines are stale while the rules are retuned.";

/** Returns what a Play button would play, as the menu says under it, or that there is nothing to. */
function lineWords(
  offer: CertificateOffer | null,
  line: string,
  last: string,
): string {
  if (offer === null) {
    return `No ${line} for this level at this board depth.`;
  }
  const { level, depth, rounds } = offer;
  return `Plays ${count(rounds, "shot", "shots")} from the start of level ${String(level)} on a ${String(depth)}-row board. The last one ${last}.`;
}

/**
 * Shows Rickashay's debug menu, `<fz-wall-debug-menu>`, below the settings:
 * a slider for each of the flight's speeds, its dash home and fast-forward,
 * the guide's length past its last turn, the boredom, the floor bounce
 * ladder's first rally and step, and the hatches' holds, with the lines
 * they would replace; whether the certificates are stale and the records
 * kept; then the board depth, Unlock every level, Play the certificate and
 * Play the rally line; and last, the field that loads a bug report's state.
 *
 * What it sets, it hands `DebugService`. It provides `CertificatesService`
 * and `RallyLinesService`, which offer it the level in play's line of each
 * on the field's depth, or none, and play it; the settings drawer loads the
 * menu only where it is offered, so none of them reaches a page that
 * doesn't offer it.
 */
@Component({
  selector: "app-debug-menu",
  imports: [WallDebugMenuComponent],
  providers: [CertificatesService, RallyLinesService],
  templateUrl: "./debug_menu.component.html",
  styleUrl: "./debug_menu.component.scss",
})
export class DebugMenuComponent {
  protected readonly debug = inject(DebugService);
  private readonly certificates = inject(CertificatesService);
  private readonly rallyLines = inject(RallyLinesService);

  /** Emitted at Play the certificate or Play the rally line, so the drawer can put itself away as the line plays. */
  readonly playLine = output();

  /** Emitted once a reported state the menu loads is in play, so the drawer can put itself away. */
  readonly loaded = output();

  protected readonly sliders = TUNING_SLIDERS;
  protected readonly formatValue = formatTuning;
  protected readonly formatLines = tuningLines;
  protected readonly staleWords = STALE;

  /** The playable lines offered below Unlock every level: the certificate and the rally line. */
  protected readonly lineOffers = computed<readonly DebugLineOffer[]>(() => {
    const certificate = this.certificates.offer();
    const rallyLine = this.rallyLines.offer();
    return [
      {
        id: "certificate",
        label: "Play the certificate",
        available: certificate !== null,
        description: lineWords(certificate, "certificate", "clears the level"),
        play: () => this.certificates.play(),
      },
      {
        id: "rally-line",
        label: "Play the rally line",
        available: rallyLine !== null,
        description: lineWords(
          rallyLine,
          "rally line",
          "reaches the rally mark",
        ),
        play: () => this.rallyLines.play(),
      },
    ];
  });
}
