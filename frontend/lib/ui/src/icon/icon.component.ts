import { Component, computed, input } from "@angular/core";

/** The icons the library draws, by name. */
export const ICON_NAMES = [
  "above",
  "album",
  "apple",
  "asteroid",
  "back",
  "bricks",
  "bug",
  "bulb",
  "camera",
  "chevron",
  "clinger",
  "close",
  "corner",
  "dice",
  "drop",
  "eraser",
  "external",
  "face",
  "fast-forward",
  "flag",
  "fur",
  "furniture",
  "gift",
  "glasses",
  "grid",
  "hat",
  "heart",
  "help",
  "home",
  "house",
  "link",
  "lock",
  "mine",
  "more",
  "pause",
  "pencil",
  "play",
  "players",
  "plus",
  "restart",
  "rug",
  "save",
  "scarf",
  "scene",
  "search",
  "settings",
  "shake-off",
  "share",
  "skip",
  "sound",
  "sound-off",
  "star",
  "star-outline",
  "style-cozy",
  "style-fancy",
  "style-garden",
  "style-silly",
  "style-spooky",
  "style-sporty",
  "style-starry",
  "style-sunny",
  "tick",
  "time",
  "trophy",
  "undo",
  "wall-hanging",
  "walls",
  "warning",
  "window",
] as const;

/** Names an icon the library draws. */
export type IconName = (typeof ICON_NAMES)[number];

/**
 * The icons drawn filled; the rest are outlines. Minesweeper's flag, mine and
 * heart are among them, since they sit small on a square, where an outline
 * thins away; so is the star, small in a row as the hearts are; and so are
 * pause, fast-forward, drop and skip, beside play. So are fur, the hat, the
 * scarf and the clinger's star, solid shapes an outline would thin away, with
 * shake-off, the same star; and the lock, which sits small on what it locks.
 * So are the styles' marks, all but sporty's ball, which sit small beside
 * their words.
 */
const FILLED: ReadonlySet<IconName> = new Set([
  "clinger",
  "drop",
  "fast-forward",
  "flag",
  "fur",
  "hat",
  "heart",
  "lock",
  "mine",
  "more",
  "pause",
  "play",
  "scarf",
  "shake-off",
  "skip",
  "star",
  "style-cozy",
  "style-fancy",
  "style-garden",
  "style-silly",
  "style-spooky",
  "style-starry",
  "style-sunny",
]);

/**
 * Draws a small decorative icon in the text's color.
 *
 * Its size comes from `width` and `height` on `fz-icon`, or from
 * `--fz-icon-size`, which an icon inherits; an outline's weight comes from
 * `--fz-icon-stroke`. It is hidden from assistive
 * technology: whatever it sits beside has to say what it means.
 */
@Component({
  selector: "fz-icon",
  templateUrl: "./icon.component.html",
  styleUrl: "./icon.component.scss",
  host: { "aria-hidden": "true" },
})
export class IconComponent {
  /** The icon to draw. */
  readonly name = input.required<IconName>();

  protected readonly filled = computed(() => FILLED.has(this.name()));
}
