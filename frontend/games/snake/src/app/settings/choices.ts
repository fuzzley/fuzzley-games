import type { ChoiceOption } from "@fz/ui/radio_group";
import { SPEEDS, SPEED_INFO, type Speed } from "../../rules/speed";
import {
  ARROWS,
  type Arrows,
  MOVEMENTS,
  type Movement,
} from "./settings.service";

/** Describes a setting choice's label and detail text. */
export interface ChoiceInfo {
  readonly name: string;
  readonly detail: string;
}

/**
 * The speeds, each with what it is like, as the bar's badge and the settings
 * both offer them.
 */
export const SPEED_CHOICES: readonly ChoiceOption<Speed>[] = SPEEDS.map(
  (id) => ({ id, name: SPEED_INFO[id].name, detail: SPEED_INFO[id].says }),
);

/** Labels and details for each movement mode, keyed by id. */
export const MOVEMENT_INFO: Readonly<Record<Movement, ChoiceInfo>> = {
  glide: {
    name: "Glide",
    detail: "Slides smoothly from square to square.",
  },
  step: { name: "Step", detail: "Jumps a whole square at a time." },
};

/** How the snake may move, as the settings offer it. */
export const MOVEMENT_CHOICES: readonly ChoiceOption<Movement>[] =
  MOVEMENTS.map((id) => ({ id, ...MOVEMENT_INFO[id] }));

/** Labels and details for each on-screen arrows setting, keyed by id. */
export const ARROW_INFO: Readonly<Record<Arrows, ChoiceInfo>> = {
  touch: {
    name: "On a touch screen",
    detail: "On a phone or a tablet.",
  },
  always: { name: "Always", detail: "For a mouse too." },
  never: { name: "Never", detail: "Swipes and keys only." },
};

/** When the on-screen arrows may show, as the settings offer it. */
export const ARROW_CHOICES: readonly ChoiceOption<Arrows>[] = ARROWS.map(
  (id) => ({ id, ...ARROW_INFO[id] }),
);
