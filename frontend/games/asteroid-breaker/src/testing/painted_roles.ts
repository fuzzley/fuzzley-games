import { FIELD_ROLES } from "../app/board/field_roles";
import type { PaletteRoles } from "../view/colors/palette";
import { ROLES } from "./roles";

/**
 * Renders with the page given the field's colors, {@link ROLES}, under the
 * roles the shell reads them by, and gives the page back the colors it had
 * after.
 *
 * It is for a render before any test, such as `renderOnceFirst()`'s, where
 * `@fz/style/testing`'s `paintRoles()`, which keeps them till a test ends,
 * throws.
 */
export async function inFieldRoles(
  render: () => Promise<unknown>,
): Promise<void> {
  const { style } = document.documentElement;
  const painted = (Object.keys(FIELD_ROLES) as (keyof PaletteRoles)[]).map(
    (key) => ({
      property: `--fz-${FIELD_ROLES[key]}`,
      color: ROLES[key],
      before: style.getPropertyValue(`--fz-${FIELD_ROLES[key]}`),
    }),
  );
  for (const { property, color } of painted) style.setProperty(property, color);
  try {
    await render();
  } finally {
    for (const { property, before } of painted) {
      if (before === "") style.removeProperty(property);
      else style.setProperty(property, before);
    }
  }
}
