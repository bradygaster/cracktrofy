# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML, CSS and JavaScript with zero runtime dependencies. A generated deck must open from `file://`, any static host, or GitHub Pages without a build step. Tooling scripts run on plain Node (no npm install).

## Users

- Maintainers and developer advocates who give talks, meetup sessions and demos about their repository.
- Contributors and newcomers who need the shape of a project fast: what it is, how it works, where to start.
- Stakeholders who want a project update that reflects the repository as it is today.

One deck serves all three; tours let a presenter pick a path.

## Product Purpose

cracktrofy is an agent plugin (Claude Code and GitHub Copilot) that reads a repository and generates an interactive, keyboard-driven "cracktro" presentation about it, then keeps that deck current as the repository grows. Success: a maintainer installs the plugin, asks for a deck, and gets something they would present on stage the same day; weeks later a refresh adds the new releases, features and numbers without breaking what they hand-tuned.

## Positioning

A presentation that is generated from, versioned with, and refreshed by the repository it describes. The deck lives in the repo, its facts are re-measured from the repo, and its inventory (`slides.md`) is the contract both humans and agents edit.

## Operating Context

- Invoked from an agent session (Claude Code, Copilot CLI, Copilot app) inside the user's repository.
- Presented full-screen from a laptop, shared as a link, embedded, or left running in kiosk mode at a booth.
- Refreshed on request, or optionally on a schedule via a GitHub Actions workflow (data-only, no AI) or an agentic workflow (narrative refresh, opens a PR).

## Capabilities and Constraints

- Two-dimensional deck: bands (chapters) as rows, slides along a band, optional columns of examples under a slide.
- Keyboard, touch and hash deep-link navigation; slide map; search; speaker notes; optional synthesized sound (off until the presenter turns it on); kiosk mode.
- Facts come from the repository (manifests, README, git history, tags/releases, file tree). Never invent numbers.
- No proprietary third-party brand assets: no GitHub logos, Octicons, Octocat, Mona or other mascots. All art is authored SVG/CSS/canvas shipped with the plugin.
- No real people's names, avatars or handles in slides unless the repository owner explicitly asks.

## Brand Commitments

- Name: cracktrofy (lowercase). The output is "a cracktro".
- Lineage: the demoscene cracktro (intro screens, scrollers, raster bars, chiptune), translated into a presentation tool. Original styling; no visual copying of GitHub's gh-aw deck.

## Evidence on Hand

- No screenshots, testimonials, users or benchmarks exist yet. Do not fabricate any. The plugin's own repository is the first demo deck.

## Product Principles

1. The repository is the source of truth; the deck is a view of it.
2. Present-ready on day one, better on day thirty.
3. Agents and humans edit the same small, legible contract.
4. Loud on stage, calm in the details: spectacle never costs legibility.
5. Portable: any agent, any host, no install step for viewers.

## Accessibility & Inclusion

- Body text ≥ 7:1, secondary ≥ 4.5:1 against the slide background.
- Never encode opposing states with red/green alone.
- Honor `prefers-reduced-motion`; sound is opt-in.
- Every control reachable by keyboard and labelled with its shortcut.
