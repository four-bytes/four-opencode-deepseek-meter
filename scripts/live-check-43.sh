#!/usr/bin/env bash
# Live check for issue #41 / PR #43 — one default export serving OpenCode V1 (1.19.6) and V2 (2.4.3).
# Read-only: it never reads or writes ~/.config/opencode or ~/.personal-config and makes no network request.
#
#   bash scripts/live-check-43.sh
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

echo "OpenCode DeepSeek meter — dual V1/V2 live check"
if command -v opencode >/dev/null 2>&1; then
  echo "opencode: present on PATH (version not queried — this script is read-only)"
else
  echo "opencode: not on PATH"
fi
echo "NOTE: this is an offline contract check; it does not start opencode."
echo "      The real V1/V2 load is the manual step at the end."
echo

if [[ ! -f dist/four-opencode-deepseek-meter.js ]]; then
  echo "dist/four-opencode-deepseek-meter.js missing — run: bun run build" >&2
  exit 1
fi

echo "== V1 (server) and V2 (id + setup) on one default export =="
if ! bun -e '
const m = await import("./dist/four-opencode-deepseek-meter.js");
const p = m.default;
const mark = (good) => (good ? "  \x1b[32mOK\x1b[0m   " : "  \x1b[31mFAIL\x1b[0m ");

const v1Hooks = await p.server({}, {});
const registered = [];
const ctx = {
  tool: {
    transform: async (callback) => {
      callback({ add: (definition) => registered.push(definition) });
      return { dispose: async () => {} };
    },
  },
};
const cleanup = await p.setup(ctx);

const checks = [
  ["default export is a single object", p !== null && typeof p === "object"],
  ["id stays four-opencode-deepseek-meter", p.id === "four-opencode-deepseek-meter"],
  ["V1: server() is a function", typeof p.server === "function"],
  ["V1: server() returns the no-op hooks object", typeof v1Hooks?.event === "function"],
  ["V1: no tools registered", v1Hooks?.tool === undefined],
  ["V2: setup() is a function", typeof p.setup === "function"],
  ["V2: setup() returns no cleanup", cleanup === undefined],
  ["V2: no tools registered (no input schema, so $schema N/A)", registered.length === 0],
  ["TUI entry built (dist/tui.jsx)", await Bun.file("dist/tui.jsx").exists()],
];
let failed = 0;
for (const [label, good] of checks) {
  if (!good) failed += 1;
  console.log(mark(good) + label);
}
process.exit(failed ? 1 : 0);
'; then
  echo "-> V1/V2 contract broken" >&2
  exit 1
fi

echo
echo "== Manual check on your live V1 (not run here) =="
cat <<'CHECKLIST'
After merge + restart of OpenCode 1.19.6 (the plugin is loaded from the main checkout, so this
script never points opencode at the worktree):
  1. The sidebar still shows the DEEPSEEK row with the balance (e.g. "CNY 12.34").
  2. The value updates after an assistant message and is green above 3.00, warning below it.
  3. "NO KEY" / "INVALID KEY" / "API <code>" / "unreachable" only when that is the real state.
  4. No plugin-load error in the opencode log; the TUI entry is untouched by this PR.
On V2 (if you try it): the server part loads without a load error and registers no tools; the
balance row still comes from the TUI part, which is ported in a separate issue.
CHECKLIST
