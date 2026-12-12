// `yarn lint:styles` checks every stylesheet under src/ with @fz/style's
// rules: colors come from its palettes, read with var() (see ../AGENTS.md).

/** @type {import("stylelint").Config} */
export default {
  extends: ["@fz/style/stylelint"],
  overrides: [
    {
      // The row fuzzballs' props, cards and blocks that keep their colors in
      // every palette, the one place the site writes colors of its own.
      files: ["src/app/component/row_mascot/_inks.scss"],
      rules: {
        "color-no-hex": null,
      },
    },
  ],
};
