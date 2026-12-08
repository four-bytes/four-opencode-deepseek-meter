# @four-bytes/four-opencode-deepseek-meter

> DeepSeek API balance meter in opencode TUI sidebar — real-time usage with color-coded warnings.

[![npm](https://img.shields.io/npm/v/@four-bytes/four-opencode-deepseek-meter)](https://www.npmjs.com/package/@four-bytes/four-opencode-deepseek-meter)
[![license](https://img.shields.io/badge/license-Apache%202.0-blue)](LICENSE)
[![bun](https://img.shields.io/badge/runtime-bun-orange)](https://bun.sh)

## Why?

DeepSeek API has usage-based billing. This TUI sidebar shows your balance in real-time so you never hit zero unexpectedly. Reads the DeepSeek key from opencode's auth.json (see Configuration). Color-coded warnings when balance drops below thresholds.

## Quickstart

```bash
opencode plugin @four-bytes/four-opencode-deepseek-meter -g
```

Or manually — OpenCode V2:

```json
// ~/.config/opencode/cli.json
{ "plugins": ["/home/user/four-opencode-deepseek-meter"] }
```

OpenCode V1 (the sidebar is loaded from `tui.json`):

```json
// ~/.config/opencode/tui.json
{ "plugin": ["/home/user/four-opencode-deepseek-meter"] }
```

Restart opencode.

## TUI Sidebar

```
┌─ DEEPSEEK ──────────┐
│ USD 12.45            │  ← green (>$3)
│                      │  ← yellow (<$3)
│                      │  ← red (error)
└──────────────────────┘
```

Refreshes after each assistant message (min 10s interval) on V2; V1 has no
session/message API, so the row refreshes on mount and every 10s.

Both host generations load the sidebar from the same `./tui` entry: V1 from
`tui.json`, V2 from `cli.json`. The entry uses `@opentui/core` /
`@opentui/solid` `>= 0.8` as peer dependencies; the devDependencies pin
`0.9.9`, the version OpenCode 2.4.3 ships.

Colours come from the shared theme adapter
`statusThemeFromOpencode()`, imported from the `@four-bytes/opencode-plugin-lib`
package root:
it resolves both the V1 flat tokens and the V2 nested tokens
(`text.feedback.*.base`, `text.muted`, `hue.accent[500]`) to hex strings, so the
row follows the active theme without reading tokens by hand. The row keeps its
own layout — a balance has no percentage, so no meter component is involved.

Status messages: `NO KEY` (no key found), `KEY ERROR <code>` (a key file exists but cannot be read, e.g. `EACCES`), `INVALID KEY` (rejected by DeepSeek), `API <status>` (other API errors).

## Configuration

No config file needed. The API key is taken from the first source that has one:

1. `auth.json` in the opencode data dir — `$XDG_DATA_HOME/opencode/auth.json`, default `~/.local/share/opencode/auth.json` (written by `opencode auth login`)
2. `~/.secrets/deepseek-key` (plain text file)
3. Environment variable `DEEPSEEK_API_KEY`

The V1 TUI had a second `auth.json` fallback in the opencode state dir. The V2
TUI context exposes no state path, so the sidebar uses the data dir, `~/.secrets`
and the environment. The resolver still accepts a `stateDir` for other callers.

A malformed `auth.json` is skipped.

## Dependencies

### Dependency: `@four-bytes/opencode-plugin-lib`

This library is **not published to npm** (the registry returns `404`). It is
consumed straight from GitHub, pinned to a tag:

```json
"@four-bytes/opencode-plugin-lib": "github:four-bytes/four-opencode-plugin-lib#v0.16.0"
```

Installing this package therefore requires **read access to the
`four-bytes/four-opencode-plugin-lib` repository** — a public repo needs no
credentials, but a private one requires a configured GitHub token for Bun to
resolve the dependency.

The pinned tag is treated as **immutable**: never move or delete `v0.16.0`.
Consumers pin that exact tag, so re-tagging or removing it breaks their
lockfiles and makes installs non-reproducible. To upgrade, bump the pin in
`package.json` and regenerate `bun.lock` (`bun install`), then commit both files
together.

## Contributing

PRs welcome!

```bash
bun install
bun run build
bun test
```

## License

Apache-2.0 — see [LICENSE](LICENSE)

---

> If this plugin helps you track costs, consider leaving a ⭐ on [GitHub](https://github.com/four-bytes/four-opencode-deepseek-meter).
