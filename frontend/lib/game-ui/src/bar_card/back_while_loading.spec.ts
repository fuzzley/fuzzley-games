import { Component, type ElementRef, signal, viewChild } from "@angular/core";
import type { ComponentFixture } from "@angular/core/testing";
import { fireEvent, render, screen } from "@testing-library/angular";
import { goBackWhileLoading } from "./back_while_loading";

/** Stands in for a page with an asker element and a control outside it. */
@Component({
  selector: "fz-test-back-host",
  template: `
    <header #asker>
      <button type="button">Ask</button>
    </header>
    <button type="button">Outside</button>
    <button
      type="button"
      (keydown)="$event.stopPropagation()"
      (pointerdown)="$event.stopPropagation()"
    >
      Swallowing outside
    </button>
  `,
})
class BackHostComponent {
  readonly wentBack = signal(0);
  private readonly asker = viewChild.required<ElementRef<HTMLElement>>("asker");

  constructor() {
    goBackWhileLoading(
      () => this.asker().nativeElement,
      () => {
        this.wentBack.update((count) => count + 1);
      },
    );
  }
}

/** What a spec gets back from rendering the host. */
interface RenderedHost {
  readonly fixture: ComponentFixture<BackHostComponent>;
  readonly count: () => number;
}

/** Renders the test host. */
async function renderHost(): Promise<RenderedHost> {
  const { fixture } = await render(BackHostComponent);
  return {
    fixture,
    count: () => fixture.componentInstance.wentBack(),
  };
}

describe("goBackWhileLoading", () => {
  it("goes back on Escape pressed inside the asker", async () => {
    const { count } = await renderHost();

    fireEvent.keyDown(screen.getByRole("button", { name: "Ask" }), {
      key: "Escape",
    });

    expect(count()).toBe(1);
  });

  it("goes back on Escape pressed outside the asker", async () => {
    const { count } = await renderHost();

    fireEvent.keyDown(screen.getByRole("button", { name: "Outside" }), {
      key: "Escape",
    });

    expect(count()).toBe(1);
  });

  it("goes back on a non-passing key pressed outside the asker", async () => {
    const { count } = await renderHost();

    fireEvent.keyDown(screen.getByRole("button", { name: "Outside" }), {
      key: " ",
    });

    expect(count()).toBe(1);
  });

  it("leaves a non-passing key pressed inside the asker alone", async () => {
    const { count } = await renderHost();

    fireEvent.keyDown(screen.getByRole("button", { name: "Ask" }), {
      key: "Enter",
    });

    expect(count()).toBe(0);
  });

  it.each(["Tab", "Shift", "Control", "Alt", "Meta"])(
    "leaves passing key %s pressed outside the asker alone",
    async (key) => {
      const { count } = await renderHost();

      fireEvent.keyDown(screen.getByRole("button", { name: "Outside" }), {
        key,
      });

      expect(count()).toBe(0);
    },
  );

  it("hears keydown in the capture phase before a control stops propagation", async () => {
    const { count } = await renderHost();

    fireEvent.keyDown(
      screen.getByRole("button", { name: "Swallowing outside" }),
      { key: " " },
    );

    expect(count()).toBe(1);
  });

  it("hears pointerdown in the capture phase before a control stops propagation", async () => {
    const { count } = await renderHost();

    fireEvent.pointerDown(
      screen.getByRole("button", { name: "Swallowing outside" }),
    );

    expect(count()).toBe(1);
  });

  it("goes back on a pointer press outside the asker", async () => {
    const { count } = await renderHost();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Outside" }));

    expect(count()).toBe(1);
  });

  it("leaves a pointer press inside the asker alone", async () => {
    const { count } = await renderHost();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Ask" }));

    expect(count()).toBe(0);
  });

  it("stops listening once its injection context is destroyed", async () => {
    const { fixture, count } = await renderHost();
    fixture.destroy();

    fireEvent.keyDown(document.body, { key: "Escape" });
    fireEvent.pointerDown(document.body);

    expect(count()).toBe(0);
  });
});
