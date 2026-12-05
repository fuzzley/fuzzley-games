import path from "node:path";
import { keysOf } from "@fz/core/records";
import { stylesheetPalettes } from "@fz/style/testing";
import { FIELD_ROLES } from "../view/colors/palette";

/** The game's palettes, as its global stylesheet sets them. */
export const PALETTES = stylesheetPalettes(
  // Built from `import.meta.dirname`, since jsdom's `URL` isn't Node's.
  path.join(import.meta.dirname, "../app/styles/global.scss"),
);

/**
 * Renders with the field's roles on the page in Classic felt's colors, as
 * `paintRoles()` paints them, then puts back what was there: for a render
 * before a file's first test (`renderOnceFirst()`), where `paintRoles()`
 * throws, as no test is running to finish. The board reads its palette as
 * it renders, which jsdom has no stylesheet to give it.
 */
export async function renderPainted(
  render: () => Promise<unknown>,
): Promise<void> {
  const { style } = document.documentElement;
  const colors = PALETTES.rolesIn("classic", FIELD_ROLES);
  const painted = keysOf(FIELD_ROLES).map((key) => {
    const property = `--fz-${FIELD_ROLES[key]}`;
    return {
      property,
      color: colors[key],
      before: style.getPropertyValue(property),
    };
  });
  for (const { property, color } of painted) {
    style.setProperty(property, color);
  }
  try {
    await render();
  } finally {
    for (const { property, before } of painted) {
      if (before === "") style.removeProperty(property);
      else style.setProperty(property, before);
    }
  }
}
