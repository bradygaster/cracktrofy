# Cracktrofy

**Your repository, on stage.** Turn source documents and a curated story into a
living, interactive presentation. Inspired by the cracktro presentation in
[github/gh-aw](https://github.com/github/gh-aw), rebuilt as an independent plugin
with an original, swappable starting theme: **Signal Loom** (provisional; final
visual direction is still under review).

No build, npm packages, hosted service, telemetry, external fonts, or model
lock-in. Generate with Node.js 22+ and Git; present offline in a modern browser.
Works with Claude Code and GitHub Copilot CLI through one shared skill.

## Try the offline demo

Open [`demo/index.html`](demo/index.html) from your local checkout. Use Left/Right,
Space, Home/End, `/` for search, `N` for speaker notes, and `?` for the full guide.
Every slide has a stable `#id` URL. Browser Back/Forward works; dialogs retain
keyboard focus; motion follows the system's reduced-motion preference.
The checked-in demo is generated from `examples/observatory/`, an explicitly
illustrative, local repository fixture, not invented product metrics.

## Install

These commands become useful from the public remote **after the implementation
has been pushed**. A local checkout works now.

**Copilot CLI** (Agent Plugins root manifest):

```sh
copilot plugin install bradygaster/cracktrofy
# Or install a local checkout:
copilot plugin install /absolute/path/to/cracktrofy
```

**Claude Code** (`.claude-plugin/` manifest and included marketplace):

```text
/plugin marketplace add bradygaster/cracktrofy
/plugin install cracktrofy@cracktrofy
```

Or mount a checkout for one session, without changing your installed plugins:

```sh
claude --plugin-dir /absolute/path/to/cracktrofy
copilot --plugin-dir /absolute/path/to/cracktrofy
```

Ask **"Cracktro-fy this repository"** or invoke `/cracktrofy:cracktrofy` in Claude
Code. Copilot also discovers the skill by its description. Approve only the
repository reads and local output you intend. No other skill is required.
See [host compatibility and observed validation](docs/compatibility.md).

## Use without an agent

```sh
node /path/to/cracktrofy/skills/cracktrofy/scripts/cracktrofy.mjs init --repo /path/to/your/repo
# Edit /path/to/your/repo/cracktro/deck.json to curate the story.
node /path/to/cracktrofy/skills/cracktrofy/scripts/cracktrofy.mjs refresh --repo /path/to/your/repo
node /path/to/cracktrofy/skills/cracktrofy/scripts/cracktrofy.mjs check --repo /path/to/your/repo
```

`init` refuses an existing output directory. Set `--out docs/talk` on every
command to choose a different location. On init, `--source README.md --source
docs/architecture.md` explicitly selects documents instead of the defaults.
Paths are relative to the consumer repository root; symlinks, traversal,
non-UTF-8 files, binary files and sources larger than 128 KiB are rejected.

| File in the output | Ownership |
| --- | --- |
| `deck.json` | Yours: title, selected source paths, curated slides, notes, citations |
| `snapshot.json` | Generated: excerpts, source hashes and indexed-path inventory |
| `data.js`, `index.html`, `runtime.js`, `style.css`, `theme.css` | Generated offline viewer; refresh replaces them |
| `LICENSE`, `NOTICE` | Template licensing, asset policy and pinned upstream attribution |

Generation reads README.md, optional package.json **metadata only** (never its
scripts), and Git's indexed path list. It does not read other file contents or
collect authors, remotes, private activity, issues, stars or network metrics.
Source excerpts and selected paths **are included in the output**. Review them
before sharing; a private repository does not become safe to publish merely
because the presentation runs locally.

## A story that grows with the source

Refresh updates excerpts and the tracked-path inventory without changing your
curated text, notes, citations or IDs. Adding documents to `deck.json.sources`
adds source slides with IDs derived from paths, not headings or positions.
Unchanged inputs yield byte-identical output. No timestamps, current commit IDs
or AI-generated prose are mixed into deterministic collection.

Agent narrative is deliberately separate. Cite a claim with a source path and
its SHA-256 from the snapshot; after the source changes the viewer labels the
claim **Review needed** until an author reviews and updates the citation.
Hashes identify bytes, not truth. Uncited narrative remains labeled **Curated**,
not "verified." See [the content contract](docs/content.md).

Generation and refresh are on request. [Optional automation](docs/automation.md)
is a documented, manual opt-in; installation enables no workflows or schedules.
Nothing automatically publishes consumer content or invokes a paid agent.

## Develop

```sh
node --test tests/*.test.mjs
claude plugin validate .claude-plugin/plugin.json
copilot --plugin-dir . plugin list --json
copilot --plugin-dir . skill list --json
```

See [browser checks](docs/verification.md) for reproducible offline,
accessibility and dual-host verification. There are no dependencies to restore.
Impeccable was requested for development but unavailable in the authoring
runtime; it is not claimed as executed or required by this plugin.
Design tokens, fonts, artwork and motion are isolated in
`skills/cracktrofy/assets/theme.css`; the runtime and skill do not prescribe a
visual world. Replace that theme at the plugin source and refresh to explore
another direction. Structural/responsive rules remain in `style.css`.

MIT for the code and original CSS artwork. No GitHub logos, mascots, third-party
icons, font binaries or recordings are bundled. See [asset provenance](docs/assets.md)
and [LICENSE](LICENSE). Consumer content retains its existing ownership.
