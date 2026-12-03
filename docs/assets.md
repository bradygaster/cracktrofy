# Identity, assets and attribution

Cracktrofy ships two original visual worlds. Both are specified in
[`DESIGN.md`](../DESIGN.md); the reference comps that Brady chose are in
`.impeccable/mocks/decision/` (`assigned.png` is Tape Inlay, `model-pick.png` is
Copper & Scroller).

- **Tape Inlay** (default): a cassette J-card on card stock. Flat cream, yellow,
  red and cyan stripes, an Archivo Black logotype filled in horizontal bands, a
  posterised striped sun over a horizon, and vertical spine cards for each band.
  The sun adds one orange posterise step (`#f08a2a`) between yellow and red; it
  is decorative only and never carries text.
- **Copper & Scroller**: a 1990s demoscene intro. A seeded starfield, raster bars,
  a pixel logotype with ordered (Bayer) dither and extrusion, and a sine scroller
  carrying the slide credits. The scroller pauses on hover or keyboard focus and
  becomes a static line under reduced motion.

Select a theme with `config.theme` in `deck.json` (`tape` or `copper`) or with a
`?theme=` URL override. Each theme's CSS is scoped by `html[data-theme]`, and its
SVG or canvas effects live in a theme hook (`assets/themes/<name>.js`). The runtime
and skill stay theme-independent. All artwork is `aria-hidden` or carries an
equivalent text label; every fact it decorates is also present as text.

| Asset | Origin | License / distribution |
| --- | --- | --- |
| Runtime, templates, theme CSS, SVG/canvas artwork, grain tile | Original Cracktrofy work | MIT |
| Archivo Black | Omnibus-Type, via Google Fonts | SIL OFL 1.1, `fonts/archivo-black.OFL.txt` |
| Atkinson Hyperlegible | Braille Institute of America, via Google Fonts | SIL OFL 1.1 with Reserved Font Name, `fonts/atkinson-hyperlegible.OFL.txt` |
| JetBrains Mono | JetBrains, via Google Fonts | SIL OFL 1.1, `fonts/jetbrains-mono.OFL.txt` |
| Silkscreen | Jason Kottke, via Google Fonts | SIL OFL 1.1, `fonts/silkscreen.OFL.txt` |
| VT323 | Peter Hull, via Google Fonts | SIL OFL 1.1, `fonts/vt323.OFL.txt` |
| Design spec and decision comps | Original, produced with the impeccable skill during development | MIT; development reference only, not shipped to consumers |
| Demo narrative | Original, explicitly illustrative Observatory fixture | MIT |
| Consumer content | Selected repository documents and author narrative | Existing source rights, not relicensed |
| Upstream mechanics inspiration | github/gh-aw, pinned below | MIT notice retained |

Fonts are self-hosted as unmodified WOFF2 subsets (latin and latin-ext) with
`font-display: swap`; a theme downloads only the faces it uses. Atkinson
Hyperlegible's Reserved Font Name only restricts renamed modified versions, and
these files are unmodified.

No GitHub logos, Octicons, mascots, Primer styling, audio, photographs or
recordings are bundled, and nothing loads from the network. The template's CSP
allows only same-origin scripts, styles, fonts and images; classic local scripts
allow direct offline `file://` viewing. Upstream's MIT software licence is not
treated as a licence to its trademarks or third-party media.

Reviewed upstream commit: `dee31ae8cd3b346cac398763df89d66ba36c866b`.

- [Original skill](https://github.com/github/gh-aw/blob/dee31ae8cd3b346cac398763df89d66ba36c866b/.github/skills/cracktro/SKILL.md)
- [Mechanics](https://github.com/github/gh-aw/blob/dee31ae8cd3b346cac398763df89d66ba36c866b/.github/skills/cracktro/mechanics.md)
- [Content-free runtime](https://github.com/github/gh-aw/blob/dee31ae8cd3b346cac398763df89d66ba36c866b/docs/public/cracktro/runtime.js)
- [MIT license](https://github.com/github/gh-aw/blob/dee31ae8cd3b346cac398763df89d66ba36c866b/LICENSE)

The upstream skill is a maintainer for a particular talk. We retained its ideas
of classic-script offline viewing, stable IDs, keyboard controls, notes and
search, not its model requirement, branding, talk content, audio workflow,
Astro build, data-refresh scripts or scheduled maintainer. The runtime here is a
small original implementation, not a copied upstream engine.

Full upstream copyright and permission text travels with every generated viewer
in `NOTICE`, alongside the original template's `LICENSE`.
