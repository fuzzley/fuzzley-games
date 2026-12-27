import { Component } from "@angular/core";

/** Describes what a key, or either of two, does. */
interface KeyHint {
  readonly keys: readonly string[];
  readonly does: string;
}

/** The keys a player needs, in the order they come to need them, one for each move. */
const KEY_HINTS: readonly KeyHint[] = [
  { keys: ["←", "→"], does: "Slide" },
  { keys: ["Space"], does: "Spark" },
  { keys: ["X"], does: "Jolt" },
  { keys: ["P"], does: "Pause" },
];

/** Lists the keys to play by, each with what it does, beside the sky on a wide screen. */
@Component({
  selector: "app-keys",
  templateUrl: "./keys.component.html",
  styleUrl: "./keys.component.scss",
})
export class KeysComponent {
  protected readonly hints = KEY_HINTS;
}
