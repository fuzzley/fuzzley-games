import { DOCUMENT } from "@angular/common";
import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { figuresPairedBesideRelease, homeBesideRelease } from "./release_room";

describe("release_room without matchMedia", () => {
  it.each([
    ["a document without a window", { defaultView: null }],
    ["a window without matchMedia", { defaultView: {} }],
  ])("leaves the link home untouched and pairs no figures for %s", (_, doc) => {
    TestBed.configureTestingModule({
      providers: [{ provide: DOCUMENT, useValue: doc }],
    });

    const { home, paired } = TestBed.runInInjectionContext(() => ({
      home: homeBesideRelease(signal(true)),
      paired: figuresPairedBesideRelease(signal(true)),
    }));

    expect([home(), paired()]).toEqual(["wordmark", false]);
  });
});
