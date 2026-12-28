# `@fz/ui`

Every Angular app takes `@fz/ui` (`frontend/lib/ui/`). Its own rules are in
`frontend/lib/ui/AGENTS.md`. Each piece's doc comment says what it takes and
what it does.

## Angular pieces

- **A modal:** `<fz-dialog>` from `@fz/ui/dialog`, whose host owns `open` and lowers it when `closed` asks, or keeps it and the dialog stays open; `backdrop="clear"` leaves the page in sight; `DialogService.anyOpen` says whether any in the page is open; `fzDialogFocus` (`DialogFocusDirective`) moves initial focus on open to a heading or control without `autofocus`; it never scrolls, so a tall card scrolls itself
- **A yes-or-no question:** `ConfirmService.ask()` from `@fz/ui/confirm`, with one `<fz-confirm-dialog />` in the app's root template
- **Telling a screen reader what changed:** `AnnouncerService.say()` from `@fz/ui/announcer`, with one `<fz-announcer />` in the app's root template and one in each modal dialog that speaks while open
- **Choosing a palette:** `<fz-theme-menu>` in a header, `<fz-theme-picker>` in a settings panel, both from `@fz/ui/theme`; `ThemeService` for the rest
- **A palette role's value in code, such as for a canvas:** `ThemeService.role("felt")`, a signal that follows the palette; `ThemeService.roles({ ground: "field" })` for several, as one record under the keys given; `ThemeService.palette(rolesMap, build)` for a computed value from those roles and `ThemeService.mode`; `ThemeService.mode`, whether it is light or dark
- **An icon:** `<fz-icon name="…">` from `@fz/ui/icon`. A new one is a name in `ICON_NAMES` in `frontend/lib/ui/src/icon/icon.component.ts`, a `@case` in its template, and a place in `FILLED` there if it is drawn filled
- **Radio buttons where choosing costs something:** `<fz-choice-list>` from `@fz/ui/radio_group` for a setting's choices as tiles; `[fzRadioGroup]` on any other group of `role="radio"` buttons; `@fz/style`'s `segmented` mixin draws a few short choices side by side
- **`localStorage`:** `LocalStorageService` from `@fz/ui/storage`, which survives a browser that refuses storage: `storedSignal()` for a setting or a record, which its `forget()` empties, `keepSaved()` for a game under way, its `readVersioned()` and `writeVersioned()` for the rest
- **Saying where an entry is kept:** `StoredAt` from `@fz/ui/storage`, its key and version, which `storedSignal()` and `keepSaved()` take, as does a store a library builds on them, such as `StoredProgress`
- **The fuzzball on its own, such as a game's:** `<fz-fuzzball>` from `@fz/ui/fuzzball`, in the text's color, sized by `width` and `height`, at any `face` and static's `lift`
- **The "Fuzzley Games" name:** `<fz-wordmark>` from `@fz/ui/wordmark`, inside the app's own link
- **A picture of the page, such as a bug report's:** `PageCaptureService.capture()` from `@fz/ui/capture`: a PNG at CSS pixel size, or null, every `<dialog>` and what carries `CAPTURE_SKIP` left out; a canvas board registers a `CaptureSurface`, drawn from its frame
- **A picture handed to the player, saved or shared:** `PictureService` from `@fz/ui/picture`: `save(blob, name)` downloads it, `share(blob, name, title)` opens the share sheet where `canShare(file)`; each resolves to `saved`, `shared`, `cancelled` or `failed`
- **A piece kept out of the first download:** `onDemand(load, host, bindings)` from `@fz/ui/on_demand`, in the component's injection context, `load` its file's `import()`, `.then()` to the component: `@defer` without the 6 kB its runtime adds to the main chunk
- **A tab left open across a deploy, whose lazy chunks the deploy dropped:** `reloadOnStaleChunks()` from `@fz/ui/stale_chunks`, called in every app's `main.ts` before it starts, reloads the page when a lazy chunk fails to load (Vite's `vite:preloadError`), but not offline, nor where session storage is refused, nor within five minutes of that page's last such reload, so a chunk the newest build lacks can't reload it again and again

## For specs (`testing`)

Helpers live in `@fz/ui/testing` (`frontend/lib/ui/src/testing/`). The
`angular-testing` skill says how Angular specs use them.

- **Setting up an Angular workspace's jsdom specs:** `setupAngularTests({ dialogs?, fonts?, providers? })` from `@fz/ui/testing` loads `@angular/compiler` and jest-dom matchers, initializes `TestBed`, sets `asyncUtilTimeout` to 3 s, installs a no-match `window.matchMedia` stub, installs `installDialogPolyfill()` unless `dialogs: false`, stubs `document.fonts` when `fonts: true`, and configures fresh `providers()` before each test when given
- **Browser and storage fakes for Angular specs:** `installDialogPolyfill()`, `installFakeViewport()`, `FakeResizeObserver` and `watchResizes()`, `provideMemoryStorage()` (`MemoryStorage`), `setPageVisibility()` and `installObjectUrls()` (for a picture's links) from `@fz/ui/testing`
- **Reading a bar's or card's figures in a spec:** `figure()`, `figureValue()` and `figures()` from `@fz/ui/testing`
- **Testing lazy-loaded pieces and settled loads:** `heldLoad()` from `@fz/ui/testing` for a load `onDemand()` takes that a spec lets `arrive()` or `fail()` with `OFFLINE`, and `loadsSettled(stabilizing)`, over a fixture or the app, for a page that settles, loads what no pending task holds, and settles again
- **Warming Angular's template compilation before a describe's tests:** `renderOnceFirst(render, providers, register?)` from `@fz/ui/testing`, in a describe, renders once before its tests (in Vitest's `beforeAll` by default, or a custom `register` hook) with a 30 s timeout and resets `TestBed`, so the first test doesn't compile every template the render shows
