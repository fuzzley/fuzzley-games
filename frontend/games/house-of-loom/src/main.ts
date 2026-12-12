import { provideBrowserGlobalErrorListeners } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { reloadOnStaleChunks } from "@fz/ui/stale_chunks";
import { AppComponent } from "./app/app.component";
import { provideHouseOfLoom } from "./app/app_providers";
import "./app/styles/global.scss";

reloadOnStaleChunks();

bootstrapApplication(AppComponent, {
  providers: [provideBrowserGlobalErrorListeners(), provideHouseOfLoom()],
}).catch((err: unknown) => {
  console.error(err);
});
