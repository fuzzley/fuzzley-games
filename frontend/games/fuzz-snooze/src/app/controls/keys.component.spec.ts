import { figures } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { KeysComponent } from "./keys.component";

describe("KeysComponent", () => {
  it("lists each key with what it does", async () => {
    await render(KeysComponent);

    expect(figures()).toEqual([
      ["←→", "Slide"],
      ["Space", "Spark"],
      ["X", "Jolt"],
      ["P", "Pause"],
    ]);
  });

  it("is headed for a screen reader, which finds it by its heading", async () => {
    await render(KeysComponent);

    expect(screen.getByRole("heading", { name: "Keys" })).toBeInTheDocument();
  });
});
