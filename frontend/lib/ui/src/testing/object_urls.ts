import { onTestFinished } from "vitest";

/** The functions of `URL` that make and let go of object URLs. */
const LINKS = ["createObjectURL", "revokeObjectURL"] as const;

/**
 * Gives the page object URLs, which jsdom can't make, until the test
 * finishes, and returns those made and not yet let go, each with the blob
 * it stands for.
 *
 * No link is made twice, though one was let go. Once the test finishes,
 * `URL` has back what it had before, as a setup that stands in for them
 * itself, such as headless Phaser's, gave it.
 */
export function installObjectUrls(): ReadonlyMap<string, Blob> {
  const held = new Map<string, Blob>();
  let made = 0;
  const own = LINKS.map(
    (name) => [name, Object.getOwnPropertyDescriptor(URL, name)] as const,
  );
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    value: (blob: Blob): string => {
      const url = `blob:http://localhost/${String(++made)}`;
      held.set(url, blob);
      return url;
    },
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: (url: string): void => {
      held.delete(url);
    },
  });
  onTestFinished(() => {
    for (const [name, descriptor] of own) {
      if (descriptor === undefined) {
        Reflect.deleteProperty(URL, name);
      } else {
        Object.defineProperty(URL, name, descriptor);
      }
    }
  });
  return held;
}
