# Verification

## Dependency-free core

From the plugin checkout:

```sh
node --test tests/*.test.mjs
node scripts/build-demo.mjs
git diff --check
```

The eight core tests cover byte-identical refresh, read-only stale-output checks,
curation/ID preservation, stale evidence, repository growth, output exclusion,
explicit sources and alternate output, invalid schema/paths/symlinks/input sizes,
text-only hostile data, separate host manifests, attribution and theme-token
text contrast. Fixtures live in ignored `.scratch/` and are removed after tests.
The demo builder uses a disposable Git fixture with exactly two indexed files;
it never initializes or modifies a consumer repository's index.

## Viewer

Open `demo/index.html` directly to verify genuine offline `file://` operation.
The app browser canvas accepts a file URL but serves it under its own
`browser-preview-local:` scheme. That useful local preview alone is **not**
evidence of genuine `file://` execution.

For a genuine file-protocol check with networking disabled, use an existing
Chrome/Chromium installation:

```sh
# macOS: uses the standard Google Chrome application path by default
node tests/offline-smoke.mjs
# Other installations:
CHROME_BIN=/absolute/path/to/chromium node tests/offline-smoke.mjs
```

This dependency-free Node/CDP harness launches a fresh headless profile, turns
networking offline, navigates to the actual `file://` demo, and checks startup
deep links, real keyboard navigation, notes, search and hash reload. It removes
the temporary profile and stops its exact browser process afterward. No browser
is downloaded automatically; a missing executable is an explicit failure.
Observed 2026-12-02: the genuine offline Chrome check passed.

For repeatable real-keyboard automation using an **existing** Playwright-capable
host, serve the demo:

```sh
python3 -m http.server 4371 --bind 127.0.0.1 --directory demo
```

Navigate its page to `http://127.0.0.1:4371/`, then run the function expression
in `tests/browser-smoke.js` with that Playwright `page`. In the Playwright MCP,
use `browser_run_code_unsafe` with `filename: "tests/browser-smoke.js"` from the
project root. This is an authoring check, not a viewer dependency. It neither
installs Playwright nor downloads a browser. Stop the local server afterward.

The script throws on failures and checks:

- Left/Right, Home/End, Space and Shift+Space with real keyboard events.
- `/` search, source-path matching, typing without navigation and result jumps.
- Notes, help, Escape, modal Tab focus containment and return focus.
- Deep-link reload, browser Back, skip-link focus without corrupting the hash.
- Computed motion styles under reduced-motion and normal-motion preferences.
- 390px mobile layout, no horizontal overflow and >=44px footer targets.
- Literal hostile source text and no external viewer network requests.
- Per theme (`?theme=tape`, `?theme=copper`): self-hosted fonts loaded, opening
  fits 1920x1080 without scrolling, band rail with `aria-current`, band click
  navigation, reduced motion and the 390px mobile layout.

The offline smoke also loads both themes over `file://` with networking disabled
and confirms their self-hosted fonts load.

Observed 2026-12-02: all of the above passed in Chromium through Playwright.
The test found and drove fixes for skip-link hashes and explicit modal Tab
wrapping. Text contrast tests check actual foreground/background token pairs at
>=4.5:1 for both themes (>=7:1 for body text), including the primary button.
No claim of a full WCAG audit, screen-reader certification, or exhaustive browser
coverage is made. Safari and Firefox real-browser runs remain unverified.

For manual review, Tab through all controls, open and exit every dialog, resize
to a narrow viewport, and inspect each source and inventory slide. Motion must
not start under reduced motion. Speaker notes are accessible to viewers and
must never contain secrets.

## Hosts

See [compatibility](compatibility.md) for exact host versions and the distinction
between actual installation/discovery, real agent runs, and blocked execution.
Claude model generation/refresh still needs an authenticated run. Manifest
checks and core fixture tests do not substitute for that missing observation.

## Scope and design status

Tape Inlay (default) and Copper & Scroller implement the design chosen through
the impeccable decision page (`DESIGN.md`, `.impeccable/`). Each was rendered at
1920x1080 for the opening and a content slide and compared against its comp.
Theme CSS and effect hooks live in `assets/themes/`; collection and navigation
do not depend on the theme. Safari and Firefox rendering is not yet verified.
Refresh removes the retired `theme.css` from outputs made by the earlier
template only when it is byte-identical to that template (`check` reports it as
stale until then). An edited copy is left in place for the user to resolve.

No packages were installed, release published, implementation pushed, workflow
enabled, source template modified, or consumer presentation published.
