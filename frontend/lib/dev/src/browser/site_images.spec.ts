import {
  mkdtemp,
  readFile,
  rm,
  stat,
  utimes,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import type { Sharp } from "sharp";
import {
  SCREENSHOT_VIEWPORT,
  SITE_IMAGES,
  UNCHANGED_LEVELS,
  type WrittenImage,
  describeImage,
  siteImagesFolder,
  thumbRegionAround,
  writeImage,
  writeSiteImages,
} from "./site_images.ts";

// One thread per image, so encoding the 2560 × 1440 preview doesn't starve
// the specs running beside these.
sharp.concurrency(1);

/** Where the capture's board lies: all but the 100 rows of red above it. */
const BOARD = { left: 0, top: 100, width: 1280, height: 620 };

/** Returns a capture: a 1280 × 720 PNG, red above a green board. */
async function capture(): Promise<Buffer> {
  const red = { r: 200, g: 0, b: 0 };
  const green = { r: 0, g: 120, b: 0 };
  const board = await sharp({
    create: {
      width: BOARD.width,
      height: BOARD.height,
      channels: 3,
      background: green,
    },
  })
    .png()
    .toBuffer();
  return sharp({
    create: { width: 1280, height: 720, channels: 3, background: red },
  })
    .composite([{ input: board, top: BOARD.top, left: BOARD.left }])
    .png()
    .toBuffer();
}

/** Where a block of the board lies: one whole 16 × 16 tile of the WebP encoder's. */
const BLOCK = { left: 640, top: 320, width: 16, height: 16 };

/** Returns a capture whose block of the board is lighter in every channel by some levels. */
async function captureMoved(levels: number): Promise<Buffer> {
  const block = await sharp({
    create: {
      width: BLOCK.width,
      height: BLOCK.height,
      channels: 3,
      background: { r: levels, g: 120 + levels, b: levels },
    },
  })
    .png()
    .toBuffer();
  return sharp(await capture())
    .composite([{ input: block, top: BLOCK.top, left: BLOCK.left }])
    .png()
    .toBuffer();
}

/**
 * Opens an image written to disk. Sharp would keep a file it opened by path
 * locked on Windows, and the folder could not be removed.
 */
async function open(file: string): Promise<Sharp> {
  return sharp(await readFile(file));
}

/** Returns the colour of an image's pixel at its middle, top row. */
async function topMiddle(file: string): Promise<number[]> {
  const { data, info } = await (
    await open(file)
  )
    .raw()
    .toBuffer({ resolveWithObject: true });
  const i = Math.floor(info.width / 2) * info.channels;
  return [data[i]!, data[i + 1]!, data[i + 2]!];
}

let folder: string;

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), "fz-site-images-"));
});

afterAll(async () => {
  await rm(folder, { recursive: true, force: true });
});

describe("writeSiteImages", () => {
  // Written once, into a folder that doesn't exist yet, since the preview
  // takes a while to encode.
  let images: string;
  let written: Map<string, WrittenImage>;

  beforeAll(async () => {
    images = join(folder, "docs", "screenshots", "klondike");
    written = await writeSiteImages(await capture(), images, {
      thumbRegion: BOARD,
    });
  });

  it("writes the thumbnail at the size the site shows it", async () => {
    const thumb = await (await open(join(images, "thumb.webp"))).metadata();

    expect([thumb.format, thumb.width, thumb.height]).toEqual([
      "webp",
      SITE_IMAGES.thumb.width,
      SITE_IMAGES.thumb.height,
    ]);
  });

  it("writes the preview at the size the site shows it", async () => {
    const preview = await (await open(join(images, "preview.webp"))).metadata();

    expect([preview.format, preview.width, preview.height]).toEqual([
      "webp",
      SITE_IMAGES.preview.width,
      SITE_IMAGES.preview.height,
    ]);
  });

  it("says it wrote each file, there being none to compare, and how large it is", () => {
    const said = [...written].map(([file, { kept, bytes, moved }]) => [
      file,
      kept,
      bytes > 0,
      moved,
    ]);

    expect(said).toEqual([
      ["thumb.webp", false, true, undefined],
      ["preview.webp", false, true, undefined],
    ]);
  });

  it("crops the thumbnail to the region it is given", async () => {
    const [red] = await topMiddle(join(images, "thumb.webp"));

    expect(red).toBeLessThan(50);
  });

  it("leaves the preview whole", async () => {
    const [red] = await topMiddle(join(images, "preview.webp"));

    expect(red).toBeGreaterThan(150);
  });
});

describe("writeImage", () => {
  /** An image at the capture's own size, so no resize blurs a change away. */
  const WHOLE = { file: "image.webp", width: 1280, height: 720 };

  /** A day before the specs ran, which a file written again would lose. */
  const YESTERDAY = new Date(Date.now() - 86_400_000);

  /** Returns where to write an image, in a folder of its own. */
  async function newTarget(): Promise<string> {
    return join(await mkdtemp(join(folder, "image-")), WHOLE.file);
  }

  /** Writes the capture to a target, then dates the file a day back. */
  async function committed(target: string): Promise<WrittenImage> {
    const written = await writeImage(await capture(), target, WHOLE);
    await utimes(target, YESTERDAY, YESTERDAY);
    return written;
  }

  it("fits the capture as it is told", async () => {
    const target = join(folder, "fitted.webp");

    await writeImage(
      await capture(),
      target,
      { file: "fitted.webp", width: 400, height: 400 },
      { resize: { fit: "contain", position: "top", background: "#00ff00" } },
    );

    const { width, height } = await (await open(target)).metadata();
    expect([width, height]).toEqual([400, 400]);
  });

  it("writes an image where none is, having nothing to compare", async () => {
    const target = await newTarget();

    const written = await writeImage(await capture(), target, WHOLE);

    expect(written).toEqual({
      kept: false,
      bytes: (await stat(target)).size,
      moved: undefined,
    });
  });

  it("keeps the committed image, its bytes and its date, when the same capture is written again", async () => {
    const target = await newTarget();
    const first = await committed(target);
    const bytes = await readFile(target);

    const written = await writeImage(await capture(), target, WHOLE);

    expect({
      written,
      same: (await readFile(target)).equals(bytes),
      mtime: (await stat(target)).mtimeMs,
    }).toEqual({
      written: { kept: true, bytes: first.bytes, moved: 0 },
      same: true,
      mtime: YESTERDAY.getTime(),
    });
  });

  it("keeps the committed image where a block moved by a few levels, and says how far", async () => {
    const target = await newTarget();
    await committed(target);

    const written = await writeImage(await captureMoved(10), target, WHOLE);

    expect(written.kept).toBe(true);
    expect(written.moved).toBeGreaterThan(0);
    expect(written.moved).toBeLessThanOrEqual(UNCHANGED_LEVELS);
  });

  it("writes the image where a block moved further than the gate allows", async () => {
    const target = await newTarget();
    await committed(target);

    const written = await writeImage(await captureMoved(120), target, WHOLE);

    expect({ kept: written.kept, bytes: (await stat(target)).size }).toEqual({
      kept: false,
      bytes: written.bytes,
    });
    expect(written.moved).toBeGreaterThan(UNCHANGED_LEVELS);
  });

  it("replaces a committed image of another size, having nothing to compare", async () => {
    const target = await newTarget();
    await writeImage(await capture(), target, {
      ...WHOLE,
      width: 640,
      height: 360,
    });

    const written = await writeImage(await capture(), target, WHOLE);

    const { width } = await (await open(target)).metadata();
    expect({ kept: written.kept, moved: written.moved, width }).toEqual({
      kept: false,
      moved: undefined,
      width: WHOLE.width,
    });
  });

  it("replaces a committed file that is no image, having nothing to compare", async () => {
    const target = await newTarget();
    await writeFile(target, "Not an image.");

    const written = await writeImage(await capture(), target, WHOLE);

    const { format } = await (await open(target)).metadata();
    expect({ kept: written.kept, moved: written.moved, format }).toEqual({
      kept: false,
      moved: undefined,
      format: "webp",
    });
  });

  it("writes an image it would keep when forced, comparing nothing", async () => {
    const target = await newTarget();
    await committed(target);

    const written = await writeImage(await capture(), target, WHOLE, {
      force: true,
    });

    expect({
      kept: written.kept,
      moved: written.moved,
      rewritten: (await stat(target)).mtimeMs > YESTERDAY.getTime(),
    }).toEqual({ kept: false, moved: undefined, rewritten: true });
  });
});

describe("describeImage", () => {
  it("gives an image written its size in KB", () => {
    expect(
      describeImage("thumb.webp", {
        kept: false,
        bytes: 20_480,
        moved: undefined,
      }),
    ).toBe("thumb.webp: 20 KB");
  });

  it("gives an image kept the most it moved", () => {
    expect(
      describeImage("thumb.webp", { kept: true, bytes: 20_480, moved: 23 }),
    ).toBe("thumb.webp: kept, moved at most 23 of 255");
  });
});

/** The page a thumbnail keeps around its box, in CSS px. */
const MARGIN = 24;

describe("thumbRegionAround", () => {
  it("keeps the box and its margin in the middle, at the thumbnail's shape, in the capture's pixels", () => {
    expect(
      thumbRegionAround(
        { left: 352, top: 216, width: 576, height: 320 },
        SCREENSHOT_VIEWPORT,
        MARGIN,
      ),
    ).toEqual({ left: 626, top: 384, width: 1308, height: 736 });
  });

  it("grows a box wider than the thumbnail's shape down, keeping it whole", () => {
    expect(
      thumbRegionAround(
        { left: 240, top: 310, width: 800, height: 100 },
        SCREENSHOT_VIEWPORT,
        MARGIN,
      ),
    ).toEqual({ left: 432, top: 243, width: 1696, height: 954 });
  });

  it("keeps the region on the capture for a box at its top left", () => {
    expect(
      thumbRegionAround(
        { left: 0, top: 0, width: 400, height: 225 },
        SCREENSHOT_VIEWPORT,
        MARGIN,
      ),
    ).toEqual({ left: 0, top: 0, width: 971, height: 546 });
  });

  it("keeps the region on the capture for a box at its bottom right", () => {
    expect(
      thumbRegionAround(
        { left: 880, top: 495, width: 400, height: 225 },
        SCREENSHOT_VIEWPORT,
        MARGIN,
      ),
    ).toEqual({ left: 1589, top: 894, width: 971, height: 546 });
  });

  // Its width, 2000.5 pixels, and its left edge kept on the page, 559.5,
  // would each round up, and run a pixel past the capture's right edge.
  it("keeps a region whose pixels round up on the capture at its right edge", () => {
    expect(
      thumbRegionAround(
        { left: 1000, top: 100, width: 280, height: 514.640625 },
        SCREENSHOT_VIEWPORT,
        MARGIN,
      ),
    ).toEqual({ left: 559, top: 152, width: 2001, height: 1126 });
  });

  it("keeps a region whose pixels round up on the capture at its bottom edge", () => {
    expect(
      thumbRegionAround(
        { left: 100, top: 400, width: 280, height: 514.640625 },
        SCREENSHOT_VIEWPORT,
        MARGIN,
      ),
    ).toEqual({ left: 0, top: 314, width: 2001, height: 1126 });
  });

  // The page is 1707.5 pixels wide, of which a capture has 1707 whole ones.
  it("keeps the region to a capture's whole pixels at a ratio that leaves part of one", () => {
    expect(
      thumbRegionAround(
        { left: 1066, top: 100, width: 300, height: 200 },
        { width: 1366, height: 768, deviceScaleFactor: 1.25 },
        MARGIN,
      ),
    ).toEqual({ left: 1156, top: 95, width: 551, height: 310 });
  });

  it("keeps the whole capture for a box as wide as the page", () => {
    expect(
      thumbRegionAround(
        { left: 0, top: 48, width: 1280, height: 640 },
        SCREENSHOT_VIEWPORT,
        MARGIN,
      ),
    ).toEqual({ left: 0, top: 0, width: 2560, height: 1440 });
  });

  it("keeps 24 CSS px around the box unless told otherwise", () => {
    const box = { left: 352, top: 216, width: 576, height: 320 };

    expect(thumbRegionAround(box, SCREENSHOT_VIEWPORT)).toEqual(
      thumbRegionAround(box, SCREENSHOT_VIEWPORT, 24),
    );
  });
});

describe("SCREENSHOT_VIEWPORT", () => {
  it("captures a page as large as the site's preview, which is never enlarged", () => {
    const { width, height, deviceScaleFactor } = SCREENSHOT_VIEWPORT;

    expect([width * deviceScaleFactor, height * deviceScaleFactor]).toEqual([
      SITE_IMAGES.preview.width,
      SITE_IMAGES.preview.height,
    ]);
  });
});

describe("siteImagesFolder", () => {
  it("names the game's folder under its workspace's public/, where its build serves the site's images", () => {
    expect(siteImagesFolder(join("games", "snake"), "snake")).toBe(
      join("games", "snake", "public", "docs", "screenshots", "snake"),
    );
  });
});
