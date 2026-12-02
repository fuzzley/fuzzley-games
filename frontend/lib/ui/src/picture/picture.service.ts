import { DestroyRef, Injectable, inject } from "@angular/core";
import { PICTURE_HANDOFF } from "./picture_handoff";

/** Says what became of a picture handed to the player. */
export type PictureOutcome = "saved" | "shared" | "cancelled" | "failed";

/**
 * How long a download's object URL is kept, in milliseconds, since a
 * browser may read it well after the link's click returns, as Safari does.
 */
const DOWNLOAD_HOLD_MS = 60_000;

/**
 * Hands a picture to the player: saved through a download, or passed on
 * through the browser's share sheet.
 */
@Injectable({ providedIn: "root" })
export class PictureService {
  private readonly handoff = inject(PICTURE_HANDOFF);

  /** Each download's object URL not yet let go, with its timer. */
  private readonly held = new Map<string, ReturnType<typeof setTimeout>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      for (const [url, timer] of this.held) {
        clearTimeout(timer);
        this.handoff.letGo(url);
      }
      this.held.clear();
    });
  }

  /** Says whether the browser's share sheet takes a file. */
  canShare(file: File): boolean {
    return this.handoff.canShare({ files: [file] });
  }

  /**
   * Saves a picture under a file's name through a link's download, and
   * resolves to `saved`, or to `failed` where the browser refuses to give
   * it a URL or to download it.
   *
   * The page isn't told whether the player went on to keep the file, as a
   * browser that asks where to save it lets them cancel, so `saved` says
   * only that the download began.
   */
  save(
    blob: Blob,
    name: string,
  ): Promise<Extract<PictureOutcome, "saved" | "failed">> {
    let url: string | undefined;
    try {
      url = this.handoff.urlFor(blob);
      this.handoff.download(url, name);
    } catch {
      if (url !== undefined) this.handoff.letGo(url);
      return Promise.resolve("failed");
    }
    this.holdForDownload(url);
    return Promise.resolve("saved");
  }

  /**
   * Opens the browser's share sheet with a picture under a file's name and a
   * title, and resolves to what the player did: `shared`, `cancelled`, or
   * `failed` where the browser refuses or has no sheet.
   *
   * A browser opens the sheet only soon after a press, so call it from the
   * press's handler.
   */
  async share(
    blob: Blob,
    name: string,
    title: string,
  ): Promise<Extract<PictureOutcome, "shared" | "cancelled" | "failed">> {
    try {
      const file = new File([blob], name, { type: blob.type });
      await this.handoff.share({ files: [file], title });
      return "shared";
    } catch (error) {
      return isAbort(error) ? "cancelled" : "failed";
    }
  }

  /** Lets go of a download's object URL once the browser has had time to read it. */
  private holdForDownload(url: string): void {
    const timer = setTimeout(() => {
      this.held.delete(url);
      this.handoff.letGo(url);
    }, DOWNLOAD_HOLD_MS);
    this.held.set(url, timer);
  }
}

/** Says whether a share sheet's rejection means the player put it away. */
function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}
