import "@angular/compiler";
import "@testing-library/jest-dom/vitest";
import { TestBed, getTestBed } from "@angular/core/testing";
import {
  BrowserTestingModule,
  platformBrowserTesting,
} from "@angular/platform-browser/testing";
import { installDialogPolyfill, provideMemoryStorage } from "@fz/ui/testing";

getTestBed().initTestEnvironment(
  BrowserTestingModule,
  platformBrowserTesting(),
);

// jsdom has no modal dialogs, which @fz/ui's are.
installDialogPolyfill(window);

// Each test stores in a store of its own, so nothing it keeps leaks into the
// next.
beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideMemoryStorage()] });
});
