import { onTestFinished } from "vitest";

/** Describes the page's font loading as a spec holds it: each face asked for, and what ends the loads still held. */
export interface HeldFaceLoads {
  /** Each face asked for, as a CSS `font` names it, in turn. */
  readonly asked: readonly string[];
  /** Loads each face held. */
  readonly load: () => void;
  /** Fails each face held, as a face that can't be fetched fails. */
  readonly fail: () => void;
}

/** Describes a load held: what settles it either way. */
interface HeldLoad {
  readonly load: () => void;
  readonly fail: () => void;
}

/**
 * Gives jsdom's page the font loading it lacks, `document.fonts.load()`,
 * which holds each load until the spec loads or fails it, and `check()`,
 * which says a face is in once a load of it has loaded, till the test
 * finishes, when the page's own, such as a test setup's stand-in, is put
 * back.
 *
 * The rest of the page's own, such as its `ready`, stays while the loads
 * are held. Its `check()` doesn't, since one that says every face is in
 * would say so of a face still held.
 */
export function holdFaceLoads(): HeldFaceLoads {
  const asked: string[] = [];
  const held: HeldLoad[] = [];
  const loaded = new Set<string>();
  const own = Object.getOwnPropertyDescriptor(document, "fonts");
  const ownFonts: unknown = own?.value;
  const fonts = {
    load: (face: string): Promise<FontFace[]> => {
      asked.push(face);
      return new Promise((resolve, reject) => {
        held.push({
          load: () => {
            loaded.add(face);
            resolve([]);
          },
          fail: () => {
            reject(new DOMException("No such face.", "NetworkError"));
          },
        });
      });
    },
    check: (face: string): boolean => loaded.has(face),
  };
  // Over the page's own, so the rest of it stays, its prototype's too.
  if (typeof ownFonts === "object" && ownFonts !== null) {
    Object.setPrototypeOf(fonts, ownFonts);
  }
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: fonts,
  });
  onTestFinished(() => {
    if (own) Object.defineProperty(document, "fonts", own);
    else Reflect.deleteProperty(document, "fonts");
  });
  return {
    asked,
    load: () => {
      for (const load of held.splice(0)) load.load();
    },
    fail: () => {
      for (const load of held.splice(0)) load.fail();
    },
  };
}
