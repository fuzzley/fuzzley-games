import { DOCUMENT } from "@angular/common";
import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { figuresPairedBesideRelease, homeBesideRelease } from "./release_room";

describe("release_room without a window", () => {
  it("leaves the link home untouched and pairs no figures for a document without a window", () => {
    TestBed.configureTestingModule({
      providers: [{ provide: DOCUMENT, useValue: { defaultView: null } }],
    });

    const { home, paired } = TestBed.runInInjectionContext(() => ({
      home: homeBesideRelease(signal(true)),
      paired: figuresPairedBesideRelease(signal(true)),
    }));

    expect([home(), paired()]).toEqual(["wordmark", false]);
  });
});
