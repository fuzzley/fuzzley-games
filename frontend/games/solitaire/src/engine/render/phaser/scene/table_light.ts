import { GameObjects, Renderer, type Scene, type Types } from "phaser";
import { paintTexture } from "@fz/phaser/scene";
import { wash } from "@fz/phaser/shapes";

import { RenderLayer, depthFor } from "../../view/render_layers";

/**
 * The light that falls on the felt: full above the middle of the board, where
 * the cards are, and darkening towards its edges.
 */
export const TABLE_LIGHT = {
  /** Where the light centres, as fractions of the board's width and height. */
  centre: { x: 0.5, y: 0.32 },
  /**
   * The radii of the ellipse it fades across, as fractions of the board's
   * width and height.
   */
  radii: { x: 1.25, y: 1.05 },
  /**
   * How far towards the ellipse the felt stays fully lit, as a fraction of the
   * way there.
   */
  litTo: 0.38,
  /** How dark the felt is at the ellipse and beyond: black at this opacity. */
  rimAlpha: 0.38,
} as const;

/** A point on the light's way out to its ellipse, and how dark it is there. */
interface FadeStop {
  /** How far out it lies, as a fraction of the way to the ellipse. */
  readonly at: number;
  /** How dark the felt is there: black at this opacity. */
  readonly alpha: number;
}

/** The light at its ellipse, which holds beyond it. */
const RIM: FadeStop = { at: 1, alpha: TABLE_LIGHT.rimAlpha };

/**
 * How the light fades from its centre to its ellipse: clear, then darkening
 * towards the {@link RIM}.
 */
const FADE: readonly FadeStop[] = [
  { at: 0, alpha: 0 },
  { at: TABLE_LIGHT.litTo, alpha: 0 },
  RIM,
];

/** The gradient's shape modes and repeat modes, as Phaser numbers them. */
const RADIAL = 2;
const EXTEND = 0;

/** The colour the light darkens the felt with. */
const BLACK = 0x000000;

/**
 * How many pixels across the light is painted, where Phaser can't draw it as
 * a gradient: enough for a fade this gentle, stretched over the board.
 */
const PAINTED_SIZE = 256;

/**
 * Paints the light on the felt beneath everything on the table, so it darkens
 * the felt but never a card or a placeholder.
 */
export class TableLight {
  /**
   * The texture the light is painted into for Phaser's Canvas renderer, the
   * one a browser without WebGL gets.
   */
  public static readonly PAINTED_TEXTURE_KEY = "table-light";

  private readonly light: GameObjects.Gradient | GameObjects.Image;

  /** Creates the light in a scene, for {@link fit} to spread over the board. */
  constructor(scene: Scene) {
    // A gradient is a WebGL shader, which the Canvas renderer can't draw.
    this.light =
      scene.renderer instanceof Renderer.WebGL.WebGLRenderer
        ? gradientIn(scene)
        : paintedIn(scene);
    this.light.setOrigin(0.5, 0.5);
    this.light.setDepth(depthFor(RenderLayer.TABLE_LIGHT));
  }

  /** Spreads the light over a board of a size, in device pixels. */
  fit(width: number, height: number): void {
    const { centre, radii } = TABLE_LIGHT;
    // The light is a circle in its quad's coordinates, so a quad twice the
    // ellipse's radii on each axis stretches it into the ellipse.
    const quadWidth = 2 * radii.x * width;
    const quadHeight = 2 * radii.y * height;
    this.light.setPosition(centre.x * width, centre.y * height);
    if (this.light instanceof GameObjects.Image) {
      this.light.setDisplaySize(quadWidth, quadHeight);
      return;
    }
    this.light.setSize(quadWidth, quadHeight);
    // Phaser works the origin out in pixels when it is set, not on a resize.
    this.light.updateDisplayOrigin();
  }

  /** Removes the light from the scene, with a gradient's colour ramp. */
  destroy(): void {
    this.light.destroy();
  }
}

/** Adds the light to a scene as a gradient, dithered, of no size. */
function gradientIn(scene: Scene): GameObjects.Gradient {
  return scene.add.gradient(
    {
      bands: FADE.flatMap((to, index): Types.Display.ColorBandConfig[] => {
        const from = FADE[index - 1];
        if (from === undefined) return [];
        return [
          {
            start: from.at,
            end: to.at,
            colorStart: [0, 0, 0, from.alpha],
            colorEnd: [0, 0, 0, to.alpha],
          },
        ];
      }),
      shapeMode: RADIAL,
      repeatMode: EXTEND,
      // A circle in the gradient's own coordinates, reaching its quad's edge.
      start: { x: 0.5, y: 0.5 },
      shape: { x: 0.5, y: 0 },
      // A darkening this gentle would otherwise band.
      dither: true,
    },
    0,
    0,
    0,
    0,
  );
}

/**
 * Paints the light into the texture {@link TableLight.PAINTED_TEXTURE_KEY}
 * names, as the gradient draws it, and adds an image of it to a scene.
 */
function paintedIn(scene: Scene): GameObjects.Image {
  const key = TableLight.PAINTED_TEXTURE_KEY;
  const middle = PAINTED_SIZE / 2;
  // A wash fills only its circle, so this one reaches the texture's corners,
  // this far out from its middle, as a fraction of the way to its edges. The
  // fade ends at the edges, as the gradient's ends at its quad's, and the rim
  // fills the rest.
  const corner = Math.SQRT2;
  const reach = middle * corner;
  const stops = [...FADE, { ...RIM, at: corner }];
  paintTexture(scene, key, PAINTED_SIZE, PAINTED_SIZE, [
    wash(
      { x: middle, y: middle, radiusX: reach, radiusY: reach, turn: 0 },
      {
        stops: stops.map(({ at, alpha }) => ({
          at: at / corner,
          color: BLACK,
          alpha,
        })),
      },
    ),
  ]);
  return scene.add.image(0, 0, key);
}
