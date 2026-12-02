# Identity, assets and attribution

The provisional **Signal Loom** starting point uses original CSS geometry: a routing line crosses a circular
signal frame, interrupted by a typographic CF marker. Acid yellow signals an
active route, warm paper carries the story, and dark ink keeps the composition
quiet. It does not reproduce GitHub branding, Primer styling, mascots or slides.
The decorative geometry is `aria-hidden`; the same information is text.
The final visual direction is not locked. Theme tokens, font stacks, artwork
and motion are isolated in `skills/cracktrofy/assets/theme.css`. Structural
layout stays in `style.css`; no theme choice is built into the runtime or skill.

| Asset | Origin | License / distribution |
| --- | --- | --- |
| Runtime, templates and circuit geometry | Original Cracktrofy work | MIT |
| Text / monospace fonts | Viewer operating system | No font files bundled |
| Demo narrative | Original, explicitly illustrative Observatory fixture | MIT |
| Consumer content | Selected repository documents and author narrative | Existing source rights, not relicensed |
| Upstream mechanics inspiration | github/gh-aw, pinned below | MIT notice retained |

No bundled audio, images, remote icons, brand logos, recordings, or external
font loads. The template's CSP blocks network connections and embeds; classic
local scripts allow direct offline `file://` viewing. No narration is required.
Upstream's MIT software license is not treated as a license to its trademarks
or third-party media.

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
