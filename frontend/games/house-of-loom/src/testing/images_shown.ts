// What a layer of the stage shows, read for the scene's specs.

import { GameObjects } from "phaser";

/** Returns the images a container shows, in it or in a container in it that shows, in the order they are drawn. */
export function imagesShown(
  container: GameObjects.Container,
): GameObjects.Image[] {
  const shown: GameObjects.Image[] = [];
  for (const child of container.list) {
    if (child instanceof GameObjects.Container) {
      if (child.visible) shown.push(...imagesShown(child));
    } else if (child instanceof GameObjects.Image && child.visible) {
      shown.push(child);
    }
  }
  return shown;
}
