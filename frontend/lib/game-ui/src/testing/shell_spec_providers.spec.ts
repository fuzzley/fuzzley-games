import { TestBed } from "@angular/core/testing";
import { PageCaptureService } from "@fz/ui/capture";
import { BROWSER_STORAGE } from "@fz/ui/storage";
import { REPORT_PICTURE } from "../bug_report/tokens";
import { shellSpecProviders } from "./shell_spec_providers";

describe("shellSpecProviders", () => {
  it("hands each test a store of its own", () => {
    TestBed.configureTestingModule({ providers: shellSpecProviders() });
    TestBed.inject(BROWSER_STORAGE)?.setItem("best", "12");

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: shellSpecProviders() });

    expect(TestBed.inject(BROWSER_STORAGE)?.getItem("best")).toBeNull();
  });

  it("takes no picture of the page for a report", async () => {
    const page = { capture: () => Promise.resolve(new Blob(["page"])) };
    TestBed.configureTestingModule({
      providers: [
        ...shellSpecProviders(),
        { provide: PageCaptureService, useValue: page },
      ],
    });

    expect(await TestBed.inject(REPORT_PICTURE)()).toBeNull();
  });
});
