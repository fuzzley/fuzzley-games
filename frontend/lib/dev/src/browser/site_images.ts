// The images the site shows of a game built here, which the game's
// screenshot script writes into its build's docs/screenshots/<id>/, where the
// site's catalog looks for them (screenshotUrl() in the site's model). A
// retake writes an image only where it visibly changed, so a retake of an
// unchanged page adds nothing to the repository's history.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import type { Region, ResizeOptions } from "sharp";
import type { Viewport } from "./page.ts";

export type { Region } from "sharp";

/** An image to write: its file's name and its size in pixels. */
export interface Image {
  readonly file: string;
  readonly width: number;
  readonly height: number;
}

/**
 * The images the site shows, each at least twice the CSS size it is shown
 * at, so that it stays sharp on a high density display: the thumbnail in a
 * row of the game browser at up to about 288 CSS px wide, the preview beside
 * it and in link previews at up to 1200.
 */
export const SITE_IMAGES = {
  thumb: { file: "thumb.webp", width: 576, height: 324 },
  preview: { file: "preview.webp", width: 2560, height: 1440 },
} as const satisfies Record<string, Image>;

/** The WebP quality the site's images are written at. */
export const SITE_IMAGE_QUALITY = 80;

/**
 * The most any channel of any pixel may move, of 255, for a capture's image
 * to count as unchanged and the committed one kept.
 */
export const UNCHANGED_LEVELS = 48;

/** What writing an image did: wrote it, or kept the committed one. */
export type WrittenImage =
  | {
      /** The committed file was kept, as nothing in it moved far enough. */
      readonly kept: true;
      /** The size in bytes of the file on disk. */
      readonly bytes: number;
      /** The largest change in any channel against the committed image, of 255. */
      readonly moved: number;
    }
  | {
      readonly kept: false;
      /** The size in bytes of the file written. */
      readonly bytes: number;
      /**
       * The change that ruled the committed image out, of 255, or undefined
       * where nothing was compared: `force` was set, or no committed image
       * of the same size decoded. The comparison stops at the first change
       * past {@link UNCHANGED_LEVELS}, so the largest may be more.
       */
      readonly moved: number | undefined;
    };

/** Returns the line a capture prints for an image it wrote or kept. */
export function describeImage(file: string, written: WrittenImage): string {
  return written.kept
    ? `${file}: kept, moved at most ${String(written.moved)} of 255`
    : `${file}: ${String(Math.round(written.bytes / 1024))} KB`;
}

/**
 * The page a game's capture script takes the site's screenshots at: 1280 ×
 * 720 CSS px, at twice the pixels, so the preview's capture is its 2560 ×
 * 1440. The Solitaire Collection shoots its games at its own size.
 */
export const SCREENSHOT_VIEWPORT: Viewport = {
  width: 1280,
  height: 720,
  deviceScaleFactor: 2,
};

/** The page a thumbnail keeps around the box it shows, in CSS px, unless told otherwise. */
const THUMB_MARGIN = 24;

/**
 * Returns the folder a game's images for the site are written to: under its
 * workspace's `public/`, which its build copies, at `docs/screenshots/<id>/`,
 * where the site's catalog looks for them.
 *
 * @param root The game's workspace folder.
 * @param id The game's id in the site's catalog, such as "snake", or "" for
 *   the folder that holds every game's.
 */
export function siteImagesFolder(root: string, id: string): string {
  return join(root, "public/docs/screenshots", id);
}

/** Says how an image is made from a capture. */
export interface ImageOptions {
  /** The part of the capture to keep; all of it unless given. */
  readonly region?: Region | undefined;
  /** How the capture is fitted to the image's size: sharp's `cover` unless given. */
  readonly resize?: ResizeOptions | undefined;
  /** The WebP quality, from 1 to 100: {@link SITE_IMAGE_QUALITY} unless given. */
  readonly quality?: number;
  /** Writes the image even where the committed one would be kept. */
  readonly force?: boolean | undefined;
}

/** Says how the site's two images are made from a capture. */
export interface SiteImageOptions {
  /** The part of the capture the thumbnail keeps, such as the board alone. */
  readonly thumbRegion?: Region | undefined;
  /** How the capture is fitted to each image's size. */
  readonly resize?: ResizeOptions;
  /** Writes both images even where the committed ones would be kept. */
  readonly force?: boolean | undefined;
}

/**
 * Writes a capture to a WebP image of the given size, unless the committed
 * image looks the same, and says which it did.
 *
 * The committed image is kept where it is the same size and no channel of
 * any pixel moved by more than {@link UNCHANGED_LEVELS}, so a retake of an
 * unchanged page leaves the file as it was. It is a tolerance and not a
 * comparison of bytes because two captures of an unchanged page differ by a
 * few pixels in the game bar, and WebP spreads that into changes of up to 40
 * levels.
 */
export async function writeImage(
  capture: string | Buffer,
  target: string,
  image: Image,
  {
    region,
    resize,
    quality = SITE_IMAGE_QUALITY,
    force = false,
  }: ImageOptions = {},
): Promise<WrittenImage> {
  const source = sharp(capture);
  const encoded = await (region ? source.extract(region) : source)
    .resize(image.width, image.height, resize)
    // Smart subsampling keeps a small, saturated detail, such as a red suit
    // or a number's ink, from bleeding into what surrounds it.
    .webp({ quality, smartSubsample: true })
    .toBuffer();
  const committed = force ? undefined : await readCommitted(target);
  // Decoded from what was encoded, not from the capture, so the same capture
  // written twice compares as unchanged.
  const moved = committed
    ? changeFrom(committed.pixels, await decoded(encoded))
    : undefined;
  if (committed && moved !== undefined && moved <= UNCHANGED_LEVELS) {
    return { kept: true, bytes: committed.bytes, moved };
  }
  await writeFile(target, encoded);
  return { kept: false, bytes: encoded.length, moved };
}

/** An image's pixels, decoded to a channel a byte, without alpha. */
interface Pixels {
  readonly data: Buffer;
  readonly width: number;
  readonly height: number;
  readonly channels: number;
}

/** Returns an image's pixels, decoded. */
async function decoded(image: Buffer): Promise<Pixels> {
  const { data, info } = await sharp(image)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, ...info };
}

/**
 * Returns the committed image at a path, its size in bytes and its pixels,
 * or undefined where there is none to compare: no file, or one that doesn't
 * decode.
 *
 * It reads the file before sharp sees it, since sharp keeps a file it opened
 * by path locked on Windows, and it could not then be written.
 */
async function readCommitted(
  target: string,
): Promise<{ bytes: number; pixels: Pixels } | undefined> {
  try {
    const file = await readFile(target);
    return { bytes: file.length, pixels: await decoded(file) };
  } catch {
    return undefined;
  }
}

/**
 * Returns the largest change in any channel between two images, of 255, or
 * undefined for images of different sizes.
 *
 * It stops once the change passes {@link UNCHANGED_LEVELS}, so a larger one is
 * only a lower bound.
 */
function changeFrom(before: Pixels, after: Pixels): number | undefined {
  if (
    before.width !== after.width ||
    before.height !== after.height ||
    before.channels !== after.channels
  ) {
    return undefined;
  }
  return largestChange(before.data, after.data);
}

/** Returns the largest difference between two buffers' bytes, or the first past {@link UNCHANGED_LEVELS}. */
function largestChange(a: Buffer, b: Buffer): number {
  let largest = 0;
  for (let i = 0; i < a.length && largest <= UNCHANGED_LEVELS; i++) {
    largest = Math.max(largest, Math.abs(a.readUInt8(i) - b.readUInt8(i)));
  }
  return largest;
}

/**
 * Writes the site's thumbnail and preview of a game into a folder, each
 * unless the committed one looks the same, and returns what it did with
 * each, by the file's name.
 */
export async function writeSiteImages(
  capture: string | Buffer,
  folder: string,
  { thumbRegion, resize, force }: SiteImageOptions = {},
): Promise<Map<string, WrittenImage>> {
  await mkdir(folder, { recursive: true });
  const written = new Map<string, WrittenImage>();
  for (const [kind, image] of Object.entries(SITE_IMAGES)) {
    const region = kind === "thumb" ? thumbRegion : undefined;
    const target = join(folder, image.file);
    written.set(
      image.file,
      await writeImage(capture, target, image, { region, resize, force }),
    );
  }
  return written;
}

/**
 * Returns the part of a capture a thumbnail keeps of a box on its page: the
 * box with a margin around it, grown to the thumbnail's shape and kept on
 * the page, in the capture's pixels.
 *
 * It is rounded to whole pixels before it is kept on the page, so a pixel
 * rounded up can't carry it past the capture's edge.
 *
 * @param box The box, in CSS pixels.
 * @param viewport The page the capture was taken of.
 * @param margin The page kept around the box, in CSS pixels: 24 unless given.
 */
export function thumbRegionAround(
  box: Region,
  viewport: Viewport,
  margin = THUMB_MARGIN,
): Region {
  const { width: thumbWidth, height: thumbHeight } = SITE_IMAGES.thumb;
  const scale = viewport.deviceScaleFactor;
  // A capture is as many whole pixels as fit, so a region kept inside this
  // stays inside it.
  const pageWidth = Math.floor(viewport.width * scale);
  const pageHeight = Math.floor(viewport.height * scale);
  const width = Math.round(
    Math.min(
      Math.max(
        box.width + 2 * margin,
        ((box.height + 2 * margin) * thumbWidth) / thumbHeight,
      ) * scale,
      pageWidth,
    ),
  );
  const height = Math.round(
    Math.min((width * thumbHeight) / thumbWidth, pageHeight),
  );
  const centerX = (box.left + box.width / 2) * scale;
  const centerY = (box.top + box.height / 2) * scale;
  return {
    left: Math.min(
      Math.max(0, Math.round(centerX - width / 2)),
      pageWidth - width,
    ),
    top: Math.min(
      Math.max(0, Math.round(centerY - height / 2)),
      pageHeight - height,
    ),
    width,
    height,
  };
}
