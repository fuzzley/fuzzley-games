import { FIELD_ROLES } from "@fz/brick-wall/view/palette";
import { PALETTES } from "./roles";

/**
 * Returns a render that gives the page the field's roles in Classic felt,
 * as `@fz/style/testing`'s `paintRoles()` names them, while it renders,
 * and gives back what the page had once it has: for a render before every
 * test, such as `renderOnceFirst()`'s, where `paintRoles()` throws, having
 * no test to finish.
 */
export function withFieldPainted(
  render: () => Promise<unknown>,
): () => Promise<void> {
  return async () => {
    const { style } = document.documentElement;
    const colors = PALETTES.rolesIn("classic", FIELD_ROLES);
    const painted = Object.entries(FIELD_ROLES).map(([key, name]) => ({
      property: `--fz-${name}`,
      color: colors[key as keyof typeof FIELD_ROLES],
      before: style.getPropertyValue(`--fz-${name}`),
    }));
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
  };
}
