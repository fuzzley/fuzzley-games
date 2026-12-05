import "@angular/compiler";
import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/dom";
import { getTestBed } from "@angular/core/testing";
import {
  BrowserTestingModule,
  platformBrowserTesting,
} from "@angular/platform-browser/testing";

import { installHeadlessPhaser } from "./testing";

// Testing Library's findBy and waitFor give up after 1 s unless told,
// which a render on a busy machine can outlast; a test's own 5 s leaves
// room above 3. vi.waitFor() reads none of this: a call of it on real
// async work passes its own { timeout }.
configure({ asyncUtilTimeout: 3_000 });

installHeadlessPhaser();

getTestBed().initTestEnvironment(
  BrowserTestingModule,
  platformBrowserTesting(),
);
