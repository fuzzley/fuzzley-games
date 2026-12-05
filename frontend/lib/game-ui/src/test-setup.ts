import "@angular/compiler";
import "@testing-library/jest-dom/vitest";
import { getTestBed } from "@angular/core/testing";
import {
  BrowserTestingModule,
  platformBrowserTesting,
} from "@angular/platform-browser/testing";
import { installDialogPolyfill } from "@fz/ui/testing";
import { configure } from "@testing-library/dom";

getTestBed().initTestEnvironment(
  BrowserTestingModule,
  platformBrowserTesting(),
);

installDialogPolyfill(window);

// Testing Library's `findBy*` and `waitFor` give up after 1 s, which a busy
// runner can take to render and settle a page. 3 s leaves a test with one
// such wait room to fail inside its 5 s, with what the page showed.
configure({ asyncUtilTimeout: 3000 });
