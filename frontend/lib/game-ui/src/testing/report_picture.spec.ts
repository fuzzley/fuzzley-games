import { TestBed } from "@angular/core/testing";
import { PageCaptureService } from "@fz/ui/capture";
import { REPORT_PICTURE } from "../bug_report/tokens";
import { provideReportPicture } from "./report_picture";

describe("provideReportPicture", () => {
  it("takes no picture unless given one, not even the page's", async () => {
    const page = { capture: () => Promise.resolve(new Blob(["page"])) };
    TestBed.configureTestingModule({
      providers: [
        provideReportPicture(),
        { provide: PageCaptureService, useValue: page },
      ],
    });

    expect(await TestBed.inject(REPORT_PICTURE)()).toBeNull();
  });

  it("takes every picture as the one given", async () => {
    const picture = new Blob(["png"], { type: "image/png" });
    TestBed.configureTestingModule({
      providers: [provideReportPicture(picture)],
    });

    expect(await TestBed.inject(REPORT_PICTURE)()).toBe(picture);
  });
});
