// Fuzz Snooze's sound lab, which its dev server alone serves, at sound-lab/
// (`gameConfig({ soundLab: true })` in vite.config.ts): every sound of the
// game's sprite, and four moments of play, whose sounds the view's
// `FieldSounds` picks.

import { mountSoundLab } from "@fz/dev/sound-lab-page";
import spritemap from "../src/scene/sounds/sprite.json";
import { SOUNDS, type SoundName } from "../src/view/sounds/sounds";
import { PLAYS } from "./sound-lab/plays";
import { SCENES } from "./sound-lab/scenes";

/**
 * Returns the address the dev server serves one of the sprite's files at.
 * Vite resolves an address made this way from a module's own, as it does
 * an import of the file's URL.
 */
function spriteUrl(file: string): string {
  return new URL(`../src/scene/sounds/${file}`, import.meta.url).href;
}

mountSoundLab<SoundName>({
  game: "Fuzz Snooze",
  sprite: {
    url: [spriteUrl("sprite.ogg"), spriteUrl("sprite.m4a")],
    spritemap,
  },
  sounds: SOUNDS.map((name) => ({ name, plays: PLAYS[name] })),
  scenes: SCENES,
});
