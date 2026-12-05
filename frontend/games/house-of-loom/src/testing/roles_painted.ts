// A palette's roles painted on the page for a while, outside any test, as
// `@fz/style/testing`'s `paintRoles()` paints them for one: it puts the
// page back as the test finishes, so it can't run before a test begins.

/**
 * Paints each role the names give in the colors given while the work
 * runs, then paints the page back as it was, whether the work is done or
 * fails.
 */
export async function paintRolesWhile<Key extends string>(
  names: Readonly<Record<Key, string>>,
  colors: Readonly<Record<Key, string>>,
  work: () => Promise<void>,
): Promise<void> {
  const { style } = document.documentElement;
  const roles = (Object.keys(names) as Key[]).map(
    (key) => [`--fz-${names[key]}`, colors[key]] as const,
  );
  const before = roles.map(
    ([property]) => [property, style.getPropertyValue(property)] as const,
  );
  for (const [property, color] of roles) style.setProperty(property, color);
  try {
    await work();
  } finally {
    for (const [property, color] of before) {
      if (color === "") style.removeProperty(property);
      else style.setProperty(property, color);
    }
  }
}
