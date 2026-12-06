// Fuzz Flux's sound lab, which its dev server alone serves, at sound-lab/
// (`@fz/dev/sound-lab`, in vite.config.ts): every sound of the sprite the
// scene plays, and scenes of play on the ladder and through a level, to judge
// the sounds by ear.

import { type LabSound, mountSoundLab } from "@fz/dev/sound-lab-page";
import spritemap from "../src/scene/sounds/sprite.json";
import spriteM4a from "../src/scene/sounds/sprite.m4a?url";
import spriteOgg from "../src/scene/sounds/sprite.ogg?url";
import { LADDERED, takesOf } from "../src/view/effects/ladder";
import { SOUNDS, type SoundName } from "../src/view/effects/sounds";
import { SCENES } from "./sound-lab/scenes";
import { SOUND_MEASURES } from "./sounds/measures.mjs";

/** What plays each take of a laddered sound above the foot: its base sound's words, and the rung it is made on. */
const TAKES_UP = new Map<string, string>(
  LADDERED.flatMap((sound) =>
    takesOf(sound)
      .filter(({ rung }) => rung > 0)
      .map(
        (take) =>
          [
            take.sound,
            `${SOUND_MEASURES.get(sound)?.when ?? ""} Made ${String(take.rung)} rungs up the ladder, for the rungs nearest it.`,
          ] as const,
      ),
  ),
);

/** Returns what plays a sound, from the pinned sound measures. */
function playsOf(name: string): string {
  return TAKES_UP.get(name) ?? SOUND_MEASURES.get(name)?.when ?? "";
}

const sounds: readonly LabSound<SoundName>[] = SOUNDS.map((name) => ({
  name,
  plays: playsOf(name),
}));

mountSoundLab<SoundName>({
  game: "Fuzz Flux",
  sprite: { url: [spriteOgg, spriteM4a], spritemap },
  sounds,
  scenes: SCENES,
});
