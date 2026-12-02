import { readFileSync } from "node:fs";
import { join } from "node:path";
import { designFiles, designText } from "../src/testing/design_files";
import { DESIGN_FOLDER, DESIGN_SVG_FOLDER } from "./design_folder.mjs";

describe("DESIGN_FOLDER", () => {
  it("is the design's folder the specs read", () => {
    expect(readFileSync(join(DESIGN_FOLDER, "design.md"), "utf8")).toBe(
      designText("design.md"),
    );
  });
});

describe("DESIGN_SVG_FOLDER", () => {
  it("is the folder of the design's drawings the specs read", () => {
    expect(readFileSync(join(DESIGN_SVG_FOLDER, "cut-round.svg"), "utf8")).toBe(
      designText("art/svg/cut-round.svg"),
    );
    expect(designFiles("art/svg")).toContain("cut-round.svg");
  });
});
