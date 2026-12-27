import { provideBrowserGlobalErrorListeners } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { reloadOnStaleChunks } from "@fz/ui/stale_chunks";
import { AppComponent } from "./app/app.component";
import "./app/styles/global.scss";

reloadOnStaleChunks();

bootstrapApplication(AppComponent, {
  providers: [provideBrowserGlobalErrorListeners()],
}).catch((err: unknown) => {
  console.error(err);
});
