import { DOCUMENT } from "@angular/common";
import { InjectionToken, inject } from "@angular/core";

/** Describes the browser's ways of handing a file to the player. */
export interface PictureHandoff {
  /** Says whether the share sheet takes what `data` holds, as `navigator.canShare()` does. */
  canShare(data: ShareData): boolean;
  /** Opens the share sheet with `data`, as `navigator.share()` does. */
  share(data: ShareData): Promise<void>;
  /** Returns an object URL for a blob, as `URL.createObjectURL()` does. */
  urlFor(blob: Blob): string;
  /** Lets go of an object URL, as `URL.revokeObjectURL()` does. */
  letGo(url: string): void;
  /** Downloads what a URL holds under a file's name, through a link's click. */
  download(url: string, name: string): void;
}

/**
 * The browser's share sheet, object URLs and downloads, through which
 * `PictureService` hands a picture over, unless a spec provides fakes of
 * its own.
 */
export const PICTURE_HANDOFF = new InjectionToken<PictureHandoff>(
  "PICTURE_HANDOFF",
  {
    providedIn: "root",
    factory: () => {
      const document = inject(DOCUMENT);
      return {
        // A browser with no share sheet, as Firefox on a desktop, has no
        // `canShare()` either.
        canShare: (data) => "canShare" in navigator && navigator.canShare(data),
        share: (data) => navigator.share(data),
        urlFor: (blob) => URL.createObjectURL(blob),
        letGo: (url) => {
          URL.revokeObjectURL(url);
        },
        download: (url, name) => {
          const link = document.createElement("a");
          link.href = url;
          link.download = name;
          // In the page while it is clicked, as Firefox once needed.
          document.body.append(link);
          link.click();
          link.remove();
        },
      };
    },
  },
);
