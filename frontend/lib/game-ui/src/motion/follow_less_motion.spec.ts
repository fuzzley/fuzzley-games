import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { render } from "@testing-library/angular";
import { LESS_MOTION_ATTRIBUTE, followLessMotion } from "./follow_less_motion";

/** Stands in for a game's app, its Less motion a setting the spec turns. */
@Component({ template: "" })
class GameAppComponent {
  readonly lessMotion = signal(false);

  constructor() {
    followLessMotion(this.lessMotion);
  }
}

/** Renders the app, Less motion on or off, and returns it, with a way to end it. */
async function renderApp(
  on: boolean,
): Promise<{ app: GameAppComponent; end: () => void }> {
  const { fixture } = await render(GameAppComponent);
  fixture.componentInstance.lessMotion.set(on);
  TestBed.tick();
  return {
    app: fixture.componentInstance,
    end: () => {
      fixture.destroy();
    },
  };
}

/** Returns whether the page's root says Less motion is on. */
function rootSaysLessMotion(): boolean {
  return document.documentElement.hasAttribute(LESS_MOTION_ATTRIBUTE);
}

describe("followLessMotion", () => {
  it("marks the page's root while Less motion is on", async () => {
    await renderApp(true);

    expect(rootSaysLessMotion()).toBe(true);
  });

  it("leaves the root unmarked while Less motion is off", async () => {
    await renderApp(false);

    expect(rootSaysLessMotion()).toBe(false);
  });

  it("takes the mark away as Less motion is turned off", async () => {
    const { app } = await renderApp(true);

    app.lessMotion.set(false);
    TestBed.tick();

    expect(rootSaysLessMotion()).toBe(false);
  });

  it("takes the mark away as the app ends", async () => {
    const { end } = await renderApp(true);

    end();

    expect(rootSaysLessMotion()).toBe(false);
  });
});
