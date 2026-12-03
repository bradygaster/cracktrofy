# Host compatibility

The shared capability is `skills/cracktrofy/SKILL.md`. Runtime helpers and viewer
assets are inside that same skill directory, so an installed plugin does not
depend on the author's checkout. The skill resolves scripts relative to its own
file. No custom agent, hook, MCP server, model pin or third-party skill is needed.

## Packaging is intentionally different

| Host | Manifest | Discovery |
| --- | --- | --- |
| Copilot CLI | Root `plugin.json`, exact Agent Plugins 1.0 schema URL | Fixed `skills/<name>/SKILL.md` convention; no legacy component-path fields |
| Claude Code | `.claude-plugin/plugin.json`, native Claude metadata | Standard root `skills/` scan; plugin namespace `cracktrofy:cracktrofy` |
| Claude marketplace | `.claude-plugin/marketplace.json` | Local `./` source pointing to this plugin |

We do not assume Claude interprets the Agent Plugins schema, nor that Copilot
ignores its root manifest and uses Claude's. Metadata name/version/license are
checked for agreement. No unsupported `skills` path field is put in the closed
portable manifest.

Authoritative references reviewed 2026-12-02:

- [Copilot CLI plugin reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-plugin-reference)
- [Shared Copilot plugin reference](https://docs.github.com/en/copilot/reference/plugin-and-marketplace-reference)
- [Claude manifest reference](https://code.claude.com/docs/en/plugins/manifest-reference.md)

## Observed local results (2026-12-02)

| Check | Copilot CLI 1.0.118 | Claude Code 2.1.318 |
| --- | --- | --- |
| Local installation | Passed in isolated `COPILOT_HOME` | Passed through local marketplace in isolated `CLAUDE_CONFIG_DIR` |
| Installed skill discovery | Real `skill list --json` reported enabled plugin skill | Real `plugin details` reported one skill and zero hooks/MCP servers |
| Manifest validation | Real plugin install/load accepted root schema | `plugin validate .claude-plugin/plugin.json --strict` passed |
| Agent generation | Real installed skill generated fixture `cracktro/` | Blocked before execution: existing login expired and could not renew |
| Agent refresh + check | Real installed skill ran refresh (no changes), then check passed | **Not verified**; no simulation substituted |

### Copilot re-test on the two-theme release

Copilot CLI 1.0.118, isolated `COPILOT_HOME`, `copilot plugin install` from a
`git archive` bundle of the committed tree (installed script byte-identical to
the source). Target: a remote-less scratch clone of `octodemo/zava-core-web`
(the Zava Social templates were not reachable), never pushed.

| Step | How it ran | Result |
| --- | --- | --- |
| Install + discovery | Real CLI | One skill installed; `skill list --json` reported it enabled |
| Generate | Real `copilot -p` prompt using the skill | Agent ran init then check; output only under `cracktro/` |
| Refresh + check | Real `copilot -p` after a README edit, with the retired template `theme.css` planted | Slide IDs unchanged; agent re-reviewed README evidence hashes; refresh removed the retired file; check passed |
| Repeat refresh | Installed script directly | `0 generated files changed` |
| Both themes | Playwright on the served output, default and `?theme=copper` | Each theme's fonts loaded, 1920×1080 fit, no errors besides the static server's favicon 404 |

The first agent run exposed a bug: invoked through a symlinked path (`/tmp` →
`/private/tmp` on macOS) the script exited silently. The entry-point check now
compares real paths, with a regression test. A planted hand-edited `theme.css`
is preserved; refresh only removes byte-identical copies of the retired file.

Claude's optional public-directory profile warns that a listing icon is absent.
That is not a plugin manifest failure or an installation blocker. No directory
submission or release was made. Both hosts' public-remote installation remains
unverified until this implementation is explicitly pushed.

Transient `--plugin-dir` mounting and isolated local installation were exercised
without changing the user's existing plugin installations. The initial Copilot
local install accidentally placed its isolated config below the plugin source,
which made the host recursively copy its own install destination. Repeating with
a clean, separate plugin bundle succeeded. Keep test configs outside the bundle
being installed; this is a test-layout concern, not a required consumer setup.

## Reproduce safely

Copy only distribution files (`plugin.json`, `.claude-plugin/`, `skills/`,
`docs/`, `README.md`, `LICENSE`) into a local bundle. Keep isolated host settings
beside that bundle, not underneath it. For example, with absolute paths:

```sh
COPILOT_HOME=/tmp/cracktrofy-copilot-config copilot plugin install /tmp/cracktrofy-bundle
COPILOT_HOME=/tmp/cracktrofy-copilot-config copilot skill list --json
CLAUDE_CONFIG_DIR=/tmp/cracktrofy-claude-config claude plugin marketplace add /tmp/cracktrofy-bundle
CLAUDE_CONFIG_DIR=/tmp/cracktrofy-claude-config claude plugin install cracktrofy@cracktrofy
CLAUDE_CONFIG_DIR=/tmp/cracktrofy-claude-config claude plugin details cracktrofy@cracktrofy
```

In an authenticated host, point the installed skill at a disposable local Git
fixture (see `examples/observatory/`), request init/refresh/check, and inspect its
actual commands and output. Grant only the fixture reads and bundled Node
command. Do not blanket-approve tools or read production/private repositories.
Reauthentication and any model use remain the user's responsibility.

Other Copilot surfaces (desktop, VS Code, cloud agent), other Claude clients,
older CLI releases and public marketplace distribution have not been tested.
Do not extrapolate CLI results to every product that supports skills.
