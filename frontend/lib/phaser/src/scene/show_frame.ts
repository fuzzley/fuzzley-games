import type { GameObjects } from "phaser";

/**
 * Sets the frame an image shows, only where it is in another, since Phaser
 * works out its size and origin again at each frame set. A hidden image
 * stays hidden.
 *
 * A texture baked again needs `retakeFrames()`: this leaves an image
 * already in the frame at its old size.
 */
export function showFrame(image: GameObjects.Image, frame: string): void {
  if (image.frame.name !== frame) image.setFrame(frame);
}
