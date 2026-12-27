import { Component, computed, inject, input, output } from "@angular/core";
import { SHARED_HELD_WAYS } from "./held_ways";
import { ThumbButtonDirective } from "./thumb_button.directive";

/** Describes Jolt as it shows. */
interface JoltLook {
  /** Whether a press fires a jolt. */
  readonly able: boolean;
  /** The house's tone: the warning's, the color of static, once a jolt can be fired, and else the quiet one. */
  readonly tone: "fz-button-warning" | "fz-button-secondary";
  /** Its name, which says how much static you have, or that it is ready. */
  readonly name: string;
  /** How far across its meter is filled. */
  readonly fill: string;
}

/**
 * Shows Jolt, the button that fires a jolt, with a meter along its foot that
 * fills as your static builds; dim until it is full.
 */
@Component({
  selector: "app-jolt",
  imports: [ThumbButtonDirective],
  templateUrl: "./jolt.component.html",
  styleUrl: "./jolt.component.scss",
})
export class JoltComponent {
  private readonly held = inject(SHARED_HELD_WAYS);

  /** Your static, as a whole percentage of a full one. */
  readonly charge = input.required<number>();

  /** Whether the game takes what the player steers by. */
  readonly inPlay = input.required<boolean>();

  /** Emits after a press with a finger or a mouse, for the board to take the focus. */
  readonly handBack = output();

  protected readonly look = computed<JoltLook>(() => {
    const charge = this.charge();
    const able = charge === 100 && this.inPlay();
    return {
      able,
      tone: able ? "fz-button-warning" : "fz-button-secondary",
      name: able ? "Jolt ready" : `Jolt, static ${charge}%`,
      fill: `${charge}%`,
    };
  });

  /** Asks for a jolt, which the next step of the game fires. */
  protected press(): void {
    this.held.pressJolt();
  }
}
