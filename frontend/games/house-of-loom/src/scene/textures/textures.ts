// The textures the stage's parts are painted into: each part painted once,
// into a texture of its own, at its palette and its scale, the first time
// it shows so, and kept in a cache of those shown most recently, let go
// past the stage's budget, or as the stage leaves the place they belong
// to. A part's texture is one of a fixed few keys, each painted again for
// the part it now holds, so a lost WebGL context restored paints each key
// again as it was last painted, and no key the cache let go of comes back.

import { paintTexture, whenSceneEnds } from "@fz/phaser/scene";
import { type Area, type PaintCommand, group } from "@fz/phaser/shapes";
import type { Scene } from "phaser";
import { paintedArea } from "../../view/painted_area";

/** The most textures the stage holds at once, and the most device pixels they hold in all, at a pixel ratio of 3. */
export const TEXTURE_BUDGET = { count: 48, pixels: 16_000_000 } as const;

/** Describes the most a cache of textures holds at once: textures, and device pixels in all, its own and those it counts for others. */
export interface TextureLimits {
  readonly count: number;
  readonly pixels: number;
}

/** How many pixels of nothing a part's texture keeps about it, so its softened edge is never cut. */
const PAD = 2;

/** Describes a part painted into a texture: the texture's key and size, how many device pixels a unit of the part is painted at, and where the part's origin lies in it. */
export interface Painted {
  readonly key: string;
  /** Which painting of the key it is, so an image that showed the key before sets its frame again. */
  readonly version: number;
  readonly scale: number;
  /** Where the part's own origin lies across its texture, in the texture's pixels. */
  readonly x: number;
  /** Where the part's own origin lies down its texture, in the texture's pixels. */
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Describes where a drawing was painted in a texture just large enough to hold it: where its origin lies in the texture, in its pixels, and the texture's size. */
export interface Fitted {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Returns where a drawing's commands are painted at a scale in a texture just large enough to hold them, or what of them lies inside an area where one is given, with a little room about them, and the texture's size. */
export function fitted(
  commands: readonly PaintCommand[],
  scale: number,
  within?: Area,
): Fitted {
  const drawn = paintedArea(commands);
  const area = (drawn && within ? overlapOf(drawn, within) : drawn) ?? {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  };
  return {
    x: PAD - area.x * scale,
    y: PAD - area.y * scale,
    width: Math.ceil(area.width * scale) + 2 * PAD,
    height: Math.ceil(area.height * scale) + 2 * PAD,
  };
}

/** Returns the part of one area that lies inside another, nothing across or down where none does. */
function overlapOf(one: Area, other: Area): Area {
  const x = Math.max(one.x, other.x);
  const y = Math.max(one.y, other.y);
  return {
    x,
    y,
    width: Math.max(0, Math.min(one.x + one.width, other.x + other.width) - x),
    height: Math.max(
      0,
      Math.min(one.y + one.height, other.y + other.height) - y,
    ),
  };
}

/** Paints a drawing's commands at a scale into the canvas texture of a key, where and at the size `fitted()` fits them. */
export function paintFitted(
  scene: Scene,
  key: string,
  scale: number,
  commands: readonly PaintCommand[],
  { x, y, width, height }: Fitted,
): void {
  paintTexture(scene, key, width, height, [
    group(commands, {
      transform: `translate(${String(x)} ${String(y)}) scale(${String(scale)})`,
    }),
  ]);
}

/** Describes a part the cache holds: what it is called, its painting, the slot it is painted in, and the frame it was last shown in. */
interface Entry {
  readonly name: string;
  readonly painted: Painted;
  readonly slot: number;
  usedIn: number;
}

/** Numbers each palette as a cache first meets it, so a part's name says which it was painted in. */
const palettes = new WeakMap<object, number>();

/** How many palettes have been numbered. */
let numbered = 0;

/** Returns a palette's number, the next where it has none. */
function paletteNumber(palette: object): number {
  const known = palettes.get(palette);
  if (known !== undefined) return known;
  palettes.set(palette, ++numbered);
  return numbered;
}

/**
 * Paints the stage's parts into textures of their own and keeps those
 * shown most recently: as many as its limits let it, those shown in the
 * frame always, so a frame that shows more than the limits holds them all
 * and lets go once they show no more.
 */
export class PartTextures {
  private readonly byName = new Map<string, Entry>();
  /** The part painted in each slot, or null where none is. */
  private readonly slots: (Entry | null)[];
  /** The slot each painting was painted in. */
  private readonly slotOf = new WeakMap<Painted, number>();
  /** The device pixels each texture counted for another holds, by its key. */
  private readonly counted = new Map<string, number>();
  private frame = 0;
  private paintings = 0;

  /** Makes a cache of textures whose keys start with a prefix, which lets go of them all as the scene ends. */
  constructor(
    private readonly scene: Scene,
    private readonly prefix: string,
    private readonly limits: TextureLimits,
  ) {
    this.slots = Array.from({ length: limits.count }, () => null);
    whenSceneEnds(scene, () => {
      for (const key of [...this.slotKeys(), ...this.counted.keys()]) {
        if (scene.textures.exists(key)) scene.textures.remove(key);
      }
    });
  }

  /** How many textures the cache holds, its own and those it counts for others. */
  get count(): number {
    return this.byName.size + this.counted.size;
  }

  /** How many device pixels the textures it holds hold in all, its own and those it counts for others. */
  get pixels(): number {
    let pixels = 0;
    for (const { painted } of this.byName.values()) {
      pixels += painted.width * painted.height;
    }
    for (const counted of this.counted.values()) pixels += counted;
    return pixels;
  }

  /** Starts a frame: the parts it paints or keeps are held through it, and only those shown before are let go. */
  nextFrame(): void {
    this.frame++;
  }

  /**
   * Returns a part painted at a scale in a palette, by a name that says
   * what it is: the painting the cache holds, kept through the frame, or a
   * new one of the part's commands, in a texture just large enough at the
   * scale for them, or for what of them lies inside an area where one is
   * given, in a slot the cache has room for or lets go of the part shown
   * least recently to make. A name is painted inside the same area each
   * time, or none, since the cache knows a painting by its name alone.
   */
  paint(
    name: string,
    palette: object,
    scale: number,
    art: () => readonly PaintCommand[],
    within?: Area,
  ): Painted {
    const full = `${name}@${String(paletteNumber(palette))}@${String(scale)}`;
    const known = this.byName.get(full);
    if (known !== undefined) {
      known.usedIn = this.frame;
      return known.painted;
    }
    const commands = art();
    const fit = fitted(commands, scale, within);
    const { x, y, width, height } = fit;
    const slot = this.slotFor(width * height);
    const key = this.keyOf(slot);
    paintFitted(this.scene, key, scale, commands, fit);
    const painted: Painted = {
      key,
      version: ++this.paintings,
      scale,
      x,
      y,
      width,
      height,
    };
    const entry: Entry = { name: full, painted, slot, usedIn: this.frame };
    this.byName.set(full, entry);
    this.slots[slot] = entry;
    this.slotOf.set(painted, slot);
    return painted;
  }

  /** Keeps a part painted before through the frame, and returns whether the cache still holds it. */
  keep(painted: Painted): boolean {
    const slot = this.slotOf.get(painted);
    const entry = slot === undefined ? undefined : this.slots[slot];
    if (entry?.painted !== painted) return false;
    entry.usedIn = this.frame;
    return true;
  }

  /** Lets go of every part whose name starts with a prefix, as the stage leaves the place they belong to, but those this frame has shown, so no image loses its texture in the middle of a frame. */
  letGoOf(prefix: string): void {
    for (const entry of this.byName.values()) {
      if (entry.name.startsWith(prefix) && entry.usedIn < this.frame) {
        this.letGo(entry);
      }
    }
  }

  /** Lets go of every part this frame hasn't shown, as another fuzzball takes the stage. */
  letGoOfUnshown(): void {
    for (const entry of this.byName.values()) {
      if (entry.usedIn < this.frame) this.letGo(entry);
    }
  }

  /**
   * Counts a texture painted outside the cache, by its key, at a size,
   * among those its limits hold, until it is counted at another, and hands
   * the cache its removal as the scene ends.
   */
  hold(key: string, width: number, height: number): void {
    this.counted.set(key, width * height);
  }

  /**
   * Returns a slot to paint a part of so many pixels in: one empty, once
   * the parts shown least recently before this frame are let go until the
   * limits leave room for it, or until none but this frame's are left; or a
   * slot past the limits where every slot holds a part this frame shows.
   */
  private slotFor(pixels: number): number {
    while (
      this.count >= this.limits.count ||
      this.pixels + pixels > this.limits.pixels
    ) {
      const oldest = this.leastRecent();
      if (oldest === null) break;
      this.letGo(oldest);
    }
    const empty = this.slots.indexOf(null);
    if (empty >= 0) return empty;
    this.slots.push(null);
    return this.slots.length - 1;
  }

  /** Returns the part shown least recently before this frame, or null where every part was shown in it. */
  private leastRecent(): Entry | null {
    let oldest: Entry | null = null;
    for (const entry of this.slots) {
      if (
        entry !== null &&
        entry.usedIn < this.frame &&
        (oldest === null || entry.usedIn < oldest.usedIn)
      ) {
        oldest = entry;
      }
    }
    return oldest;
  }

  /** Lets go of a part: its slot is emptied, and its texture painted again as a pixel of nothing, so it holds next to none until another part is painted there. */
  private letGo(entry: Entry): void {
    this.byName.delete(entry.name);
    this.slots[entry.slot] = null;
    paintTexture(this.scene, entry.painted.key, 1, 1, []);
  }

  /** Returns the key of a slot's texture. */
  private keyOf(slot: number): string {
    return `${this.prefix}:${String(slot)}`;
  }

  /** Returns every slot's key. */
  private slotKeys(): readonly string[] {
    return this.slots.map((_, slot) => this.keyOf(slot));
  }
}
