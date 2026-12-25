# Changelog

## Unreleased

- chore: dependency updates (#23): `@opencode-ai/plugin` `^1.16.0` → `^1.19.6`,
  `@opencode/plugin` and `@opencode/theme` `2.4.3` → `2.6.7`
- chore: `overrides` with minimum versions for `browserslist`, `cross-spawn`,
  `parse5`, `toml` and `zod`; they apply to this repository's own install only
- chore: removed the now unused `@opencode/theme` development dependency
- chore: removed the `@opencode/plugin` dependency; the few V2 types it gave are
  a local copy in `src/v2-types.ts`. V2 is no longer checked against upstream
  types: to bring the check back, add the package again and type both V2 entries
  with its `Plugin`
- chore: neutral wording in the header of `scripts/live-check-43.sh`

## 0.3.2 — V1 sidebar restored (#125)
- feat: dual `tui` export — the module ships a V1 TUI plugin
  (`api.slots.register`, `sidebar_content`, order 60) next to the V2 `setup`, so
  OpenCode 1.x loads the sidebar from `tui.json` again
- feat: one host adapter (`DeepseekHost` / `hostFromV1`) feeds both generations
  into the shared `statusThemeFromOpencode()` colour resolution
- feat: V1 exposes no session/message API, so the row refreshes on mount and
  every 10s (throttled; timer cleared when the slot is disposed)
- chore: `@opencode-ai/plugin` `^1.4.3` → `^1.16.0` for the V1 TUI types behind
  `./tui`

## 0.3.1 — 2026-12-02
- chore: import `statusThemeFromOpencode()` from the `@four-bytes/opencode-plugin-lib`
  root instead of the `./tui-components-v2` subpath, which the lib removes in 0.16.0
  (the v2 bundle caused `No renderer found` in go-meter; the v1 virtual-id bundle
  works under V2). Only the pure function is used, and the root exports it.
- chore: bump the lib pin `#v0.15.0` → `#v0.15.1`
- chore: the TUI bundle no longer pulls a JSX runtime out of the lib

## 0.3.0 — 2026-12-02
- feat: resolve sidebar colours through `statusThemeFromOpencode()` from
  `@four-bytes/opencode-plugin-lib/tui-components-v2` (v0.15.0) instead of reading
  `context.theme` tokens by hand — one adapter covers both host APIs (V1 flat
  `success`/`warning`/`textMuted`/`accent`, V2 nested `text.feedback.*.base`,
  `text.muted`, `hue.accent[500]`) and yields hex strings ready for `<text fg=…>`
- chore: the balance row keeps its own layout; no meter/percentage component is
  used, because a balance has no percentage to meter

## 0.2.0 — 2026-12-02
- feat: port the TUI sidebar to the OpenCode **V2** TUI API (`@opencode/plugin/tui`):
  `Plugin.define({ id, setup })`, `context.ui.slot({ append: "sidebar.content" })`,
  `context.theme` semantic tokens, and `context.data.session.message.list(sessionID)`
- feat: `@opentui/core` / `@opentui/solid` `>= 0.8` are peer dependencies (dev-pinned 0.9.9)
- test: balance formatting and threshold tones extracted to `src/balance.ts`

## 0.1.1 — 2026-11-14
- fix: read auth.json from the opencode data dir (`$XDG_DATA_HOME/opencode`, default `~/.local/share/opencode`) first; state dir is the fallback
- fix: unreadable key files show `KEY ERROR <code>` instead of `NO KEY`
- test: precedence covered with competing keys in every source
- docs: README describes the key lookup and status messages

## 0.1.0 — 2026-06-11
- Initial release: DeepSeek API balance meter in TUI sidebar
