/** The ways to slide by touch, as the settings offer them: drag from anywhere, the shell's buttons, or a tap where to go. */
export const TOUCH_WAYS = [
  "drag",
  "buttons",
  "tap",
] as const satisfies readonly string[];

/** Names a way to slide by touch. */
export type TouchWay = (typeof TOUCH_WAYS)[number];

/** How far each drag speed slides you, as the times over the finger's own travel. */
export const DRAG_SPEEDS = {
  normal: 1,
  slow: 0.5,
  fast: 1.5,
} as const satisfies Record<string, number>;

/** Names a drag speed. */
export type DragSpeed = keyof typeof DRAG_SPEEDS;

/** Says how the player steers by touch and sparks, as the settings have it. */
export interface TouchSettings {
  /** The way a finger, or a mouse as one, slides you on the sky. */
  readonly way: TouchWay;
  /** How far a drag slides you, which only a drag goes by. */
  readonly dragSpeed: DragSpeed;
  /** Whether sparks fly by themselves, by touch and by keys alike. */
  readonly alwaysSpark: boolean;
}

/** How the player steers until they set it. */
export const DEFAULT_TOUCH: TouchSettings = {
  way: "drag",
  dragSpeed: "normal",
  alwaysSpark: false,
};
