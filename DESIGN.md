# DESIGN.md: cracktrofy

Two themes chosen by Brady from the impeccable decision round (seed `seed:f19adf66c576cc6c`). Both ship. The runtime and the structural layout stay theme-independent; each theme is a single swappable stylesheet selected by `deck.config.theme` (`"tape"` by default, or `"copper"`) and overridable with `?theme=` for previews.

Reference comps (north stars, not screenshot specs):
- Tape Inlay: `.impeccable/mocks/decision/assigned.png`
- Copper & Scroller: `.impeccable/mocks/decision/model-pick.png`

Shared law (both themes)
- 1920×1080 stage. One dominant move per slide; everything else holds still at real reading size.
- One shouting title per slide over a strict agate billing block for facts and credits.
- Every measured figure uses tabular digits and carries a source line (file or command plus date) from facts.json. Never invent numbers.
- Recency is saturation: in timelines and release lists the newest item is the most saturated mark, and older ones step down.
- Chapter rail = bands. The active band is lit and the others are quiet.
- No GitHub logos, Octicons, Octocat/Mona or any third-party marks. Icons are drawn in-house as simple SVG shapes or text.
- Contrast 7:1 for body text and 4.5:1 for secondary text. Never use red or green alone. Under `prefers-reduced-motion`, motion is static. Sound is opt-in.
- Fonts are self-hosted OFL files under `assets/fonts/`, with licences included. No system display faces.

## Theme 1: Tape Inlay (default)

Lineage: front covers of 1980s home-computer cassette inlays, plus the striped border bars a tape loader flashed. Avoid any specific publisher's or manufacturer's trade dress, including the Sinclair rainbow corner.

- Ground: inky near-black `#0e0d12` printed on a card-stock layer: subtle offset grain (a small tiling noise PNG at about 6% opacity), a faint J-card fold line, and slightly worn corners on the stage frame.
- Ink: cream `#efe6d2` for text. Signals: red `#e2412b`, sun yellow `#f2c230`, cyan `#39b6d8`, always used together as a striped set and never as isolated status colours.
- Signature (dominant move): a posterized banded chrome logotype. The title is cut into four flat horizontal bands (cream, yellow, red, cyan). Build it as SVG `<text>` with a `clipPath` or stacked masks of flat fills. No gradients, gloss or glow.
- Supporting: a printed horizon (a striped sun disc over a dark sea with horizontal scan reflections) on title and band-header slides only. It is an SVG flat-band drawing, not a photo.
- Spine rail: a vertical rail on the left with three loader stripes (red/yellow/cyan) on the outer edge. Each band is a tape spine (number plus a rotated name); the active one is a cream card filled yellow.
- Band headers: J-card spine treatment, a full-height stripe with the band name set large.
- Loader counter `LOAD 000` top right, counting the slide index. The border stripes animate briefly on band change, like a loader (≤400ms, disabled under reduced motion).
- Type: display is a heavy rounded-terminal grotesk (candidate: Rubik 900 or Archivo Black, both OFL). Body is a humanist sans (candidate: Atkinson Hyperlegible, OFL). Agate/billing and counters use a tabular face (candidate: JetBrains Mono, OFL), only for counters, code and billing; it is not a costume.

## Theme 2: Copper & Scroller

Lineage: Amiga and C64 crack intros.

- Ground: pure black `#000`, with a sparse twinkling starfield on a canvas (slow drift, static under reduced motion).
- Signature (dominant move): copper raster bars, horizontal stripes sweeping orange `#ff6a00` → yellow `#ffd23f` → blue `#3a86ff` behind the title only. They are canvas- or CSS-drawn stripe rows with a gentle vertical sine.
- Title logo: a chunky pixel bitmap logotype (pixel font rendered with `image-rendering: pixelated` scaling) with a dithered vertical colour ramp built from flat pixel rows rather than a CSS gradient on text. It swings gently.
- Body: centred calm text block in off-white `#f5f5f5`. Secondary text is blue-grey with 4.5:1 or better contrast.
- Sine scroller across the foot carrying the slide's credits/greetings line (from content, never invented). It pauses on hover and focus, and under reduced motion it becomes a static line.
- Faint CRT scanlines overlay at 4% or less, disabled under reduced motion.
- Chapter rail: a horizontal row of band markers under the text block, with the active one lit yellow.
- Type: pixel display (candidate: Silkscreen or Press Start 2P, OFL) for titles and rail only. Body text must be a legible bitmap-styled sans at reading size (candidate: VT323 for large type, or Atkinson Hyperlegible for long copy). Long copy never sits in the pixel display face.

## Not to literalize from the comps
- The decorative chain on the copper logo, the photographic sea grain, and any exact layout of rail items. These are moods, not specs.
- Sample text in the comps ("4 bands · 18 slides") is placeholder; real decks use facts.json.
