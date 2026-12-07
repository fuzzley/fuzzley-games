import {
  Component,
  ViewContainerRef,
  inject,
  input,
  output,
  outputBinding,
  viewChild,
} from "@angular/core";
import { onDemandDebugMenu } from "@fz/game-ui/debug_menu";
import { SettingsDrawerComponent } from "@fz/game-ui/settings_drawer";
import { ChoiceListComponent, type ChoiceOption } from "@fz/ui/radio_group";
import { ThemePickerComponent } from "@fz/ui/theme";
import { FLIGHT_PACE } from "../../view/round_play";
import { LOAD_DEBUG_MENU } from "../tokens";
import {
  AIMINGS,
  type Aiming,
  FLIGHT_SPEEDS,
  type FlightSpeed,
  SettingsService,
} from "./settings.service";

/** What the drawer says of each way a pointer may aim. */
const AIMING_INFO: Readonly<Record<Aiming, Omit<ChoiceOption<Aiming>, "id">>> =
  {
    pointAndHold: {
      name: "Point and hold",
      detail: "Point where to aim, then hold to charge. Let go to shoot.",
    },
    pullBack: {
      name: "Pull back",
      detail:
        "Drag from anywhere, away from where you want to shoot. The longer the pull, the more charge. Let go to shoot.",
    },
  };

/** The ways a pointer may aim, as the drawer offers them. */
const AIMING_CHOICES: readonly ChoiceOption<Aiming>[] = AIMINGS.map((id) => ({
  id,
  ...AIMING_INFO[id],
}));

/** What the drawer says of each of the flight's speeds. */
const FLIGHT_SPEED_INFO: Readonly<
  Record<FlightSpeed, Omit<ChoiceOption<FlightSpeed>, "id">>
> = {
  normal: {
    name: "Normal",
    detail: "Easy to follow every bounce.",
  },
  fast: {
    name: "Fast",
    detail: "Quicker, for a wall you know well.",
  },
};

/** What the drawer says under Speed up long shots, from the pace. */
const LONG_SHOTS = `If a shot lasts more than ${String(FLIGHT_PACE.longFlightMs / 1000)} seconds, it speeds up.`;

/** The flight's speeds, as the drawer offers them. */
const FLIGHT_SPEED_CHOICES: readonly ChoiceOption<FlightSpeed>[] =
  FLIGHT_SPEEDS.map((id) => ({ id, ...FLIGHT_SPEED_INFO[id] }));

/**
 * Shows the settings in a drawer: how a pointer aims, the flight's speed,
 * whether a long flight speeds up by itself, the guide, the sound, and the
 * palette; and, where `DEBUG_MENU` offers it, the debug menu
 * (`<app-debug-menu>`) below them, loaded once the drawer is first drawn
 * (`onDemandDebugMenu()`), so a page that doesn't offer it never loads it,
 * saying it loads meanwhile; one that fails to load the announcer says so,
 * if the drawer is open, and the drawer tries again as it next opens.
 *
 * None of the settings costs the run anything, since the rules decide a
 * round as it is released, or again as it is dropped, whatever the flight
 * looks like, so each applies at once. The debug menu's numbers and open
 * levels can cost it its records, as the menu says.
 */
@Component({
  selector: "app-settings",
  imports: [ChoiceListComponent, SettingsDrawerComponent, ThemePickerComponent],
  templateUrl: "./settings.component.html",
  styleUrl: "./settings.component.scss",
})
export class SettingsComponent {
  private readonly store = inject(SettingsService);

  protected readonly settings = this.store.settings;

  /** Whether the drawer is showing. */
  readonly open = input.required<boolean>();

  /** Emitted when the drawer asks to close, or once the debug menu has put a reported state in play. */
  readonly closed = output();

  /** Emitted at the debug menu's Play the certificate, as the menu plays it. */
  readonly playCertificate = output();

  protected readonly aimings = AIMING_CHOICES;

  protected readonly flightSpeeds = FLIGHT_SPEED_CHOICES;

  protected readonly longShots = LONG_SHOTS;

  /** Where the debug menu goes, below the settings. */
  private readonly menuHost = viewChild.required("menuHost", {
    read: ViewContainerRef,
  });

  /** Whether the debug menu is loading, which the drawer says where it goes. */
  protected readonly menuLoading = onDemandDebugMenu(
    inject(LOAD_DEBUG_MENU),
    () => this.menuHost(),
    this.open,
    [
      outputBinding("playCertificate", () => {
        this.playCertificate.emit();
      }),
      outputBinding("loaded", () => {
        this.closed.emit();
      }),
    ],
  );

  /** Says how a finger and a mouse aim. */
  protected chooseAiming(aiming: Aiming): void {
    this.store.update({ aiming });
  }

  /** Says how fast a flight plays back. */
  protected chooseFlightSpeed(flightSpeed: FlightSpeed): void {
    this.store.update({ flightSpeed });
  }

  /** Has a long flight speed up by itself or not, as its checkbox says. */
  protected setSpeedUpLongFlights(speedUpLongFlights: boolean): void {
    this.store.update({ speedUpLongFlights });
  }

  /** Shows the guide or hides it, as its checkbox says. */
  protected setGuide(guide: boolean): void {
    this.store.update({ guide });
  }

  /** Turns the sound on or off, as its checkbox says. */
  protected setSound(sound: boolean): void {
    this.store.update({ sound });
  }
}
