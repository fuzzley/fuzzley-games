import { MediaMatcher } from "@angular/cdk/layout";
import { Location } from "@angular/common";
import { provideLocationMocks } from "@angular/common/testing";
import { Component, type Provider } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import { render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import { provideTestCatalog } from "../../testing/catalog";
import { SiteHeaderComponent } from "./site_header.component";

@Component({ template: "" })
class PageComponent {}

/**
 * Matches every media query, as a phone's screen matches the narrow widths
 * the header asks about. jsdom, which the specs run in, matches none.
 */
const NARROW_SCREEN: Provider = {
  provide: MediaMatcher,
  useValue: {
    matchMedia: (media: string) => ({
      media,
      matches: true,
      addListener: () => undefined,
      removeListener: () => undefined,
    }),
  },
};

describe("SiteHeaderComponent", () => {
  /** Renders the header, then goes through each address in turn. */
  async function renderAt(...urls: string[]): Promise<UserEvent> {
    return renderWith([], ...urls);
  }

  /** Renders the header with extra providers, then goes through each address. */
  async function renderWith(
    providers: Provider[],
    ...urls: string[]
  ): Promise<UserEvent> {
    const { fixture } = await render(SiteHeaderComponent, {
      providers: [
        ...providers,
        provideRouter([
          { path: "", component: PageComponent },
          { path: "category/:id", component: PageComponent },
          { path: "games/:slug", component: PageComponent },
        ]),
        provideLocationMocks(),
        provideTestCatalog(),
      ],
    });
    const router = TestBed.inject(Router);
    for (const url of urls) await router.navigateByUrl(url);
    await fixture.whenStable();
    return userEvent.setup();
  }

  function path(): string {
    return TestBed.inject(Location).path();
  }

  function themeButton(): HTMLElement {
    return screen.getByRole("button", { name: /^Theme:/ });
  }

  function searchBox(): HTMLElement {
    return screen.getByRole("searchbox", { name: "Search games" });
  }

  it("offers search as a landmark", async () => {
    await renderAt("/");

    expect(screen.getByRole("search")).toContainElement(searchBox());
  });

  it("shows the search in the address", async () => {
    await renderAt("/?q=klon");

    expect(searchBox()).toHaveValue("klon");
  });

  it("searches as the player types", async () => {
    const user = await renderAt("/");

    await user.type(searchBox(), "klon");

    expect(path()).toBe("/?q=klon");
  });

  it("refines a search on the home page in place, so Back leaves it", async () => {
    const user = await renderAt("/category/solitaire", "/");
    await user.type(searchBox(), "klon");

    TestBed.inject(Location).back();

    expect(path()).toBe("/category/solitaire");
  });

  it("starts a new search from any other page, so Back returns to it", async () => {
    const user = await renderAt("/category/solitaire");
    await user.type(searchBox(), "k");

    TestBed.inject(Location).back();

    expect(path()).toBe("/category/solitaire");
  });

  it("clears the search on Escape", async () => {
    const user = await renderAt("/?q=klon");
    await user.click(searchBox());

    await user.keyboard("{Escape}");

    expect(path()).toBe("/");
  });

  it.each(["/category/solitaire", "/games/klondike"])(
    "stays on %s on Escape when the search box is empty",
    async (route) => {
      const user = await renderAt(route);
      await user.click(searchBox());

      await user.keyboard("{Escape}");

      expect(path()).toBe(route);
    },
  );

  it("links each row's page, by its short name", async () => {
    await renderAt("/");

    expect(
      screen
        .getAllByRole("link", {
          name: /^(Originals|Solitaire|Puzzles|Arcade)$/,
        })
        .map((link) => link.getAttribute("href")),
    ).toEqual([
      "/category/originals",
      "/category/solitaire",
      "/category/puzzles",
      "/category/arcade",
    ]);
  });

  it("marks the row in view as the current page", async () => {
    await renderAt("/category/solitaire");

    expect(screen.getByRole("link", { name: "Solitaire" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("labels the theme menu in words on a wide screen", async () => {
    await renderAt("/");

    expect(themeButton()).toHaveTextContent("Theme");
  });

  it("shrinks the theme menu to its swatch on a narrow screen", async () => {
    await renderWith([NARROW_SCREEN], "/");

    expect(themeButton()).not.toHaveTextContent("Theme");
  });
});
