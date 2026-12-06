import { Component, InjectionToken, inject } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { render, screen } from "@testing-library/angular";
import { renderOnceFirst } from "./render_once_first";

const GREETING = new InjectionToken<string>("GREETING");

/** Shows the greeting it is provided. */
@Component({ selector: "fz-greeting", template: "{{ greeting }}" })
class GreetingComponent {
  protected readonly greeting = inject(GREETING);
}

describe("renderOnceFirst", () => {
  let shown: string | null = null;

  renderOnceFirst(async () => {
    await render(GreetingComponent);
    shown = screen.getByText("Hello").textContent;
  }, [{ provide: GREETING, useValue: "Hello" }]);

  it("renders before the tests, with the providers it is given", () => {
    expect(shown).toBe("Hello");
  });
});

describe("renderOnceFirst, as the first test starts", () => {
  renderOnceFirst(
    () => render(GreetingComponent),
    [{ provide: GREETING, useValue: "Hello" }],
  );

  it("leaves the TestBed to configure afresh, and the page to the test's own render", async () => {
    await render(GreetingComponent, {
      providers: [{ provide: GREETING, useValue: "Hi" }],
    });

    expect(document.body.textContent).toBe("Hi");
  });
});

describe("renderOnceFirst, when the render fails", () => {
  it("resets the TestBed so later tests start clean", async () => {
    let hook: (() => Promise<void>) | undefined;
    renderOnceFirst(
      async () => {
        // Instantiate the TestBed before failing, as a real render does.
        TestBed.inject(GREETING);
        await Promise.reject(new Error("boom"));
      },
      [{ provide: GREETING, useValue: "Stale" }],
      (fn) => {
        hook = fn;
      },
    );

    const error: unknown = await hook!().catch((caught: unknown) => caught);

    expect(error).toEqual(new Error("boom"));
    expect(TestBed.inject(GREETING, null)).toBeNull();
  });
});
