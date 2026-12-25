// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Four Flames GmbH & Co. KG
//
// Loads the built entries the way opencode gets them: a break in their shape
// shows here even without the upstream types.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

const root = path.join(import.meta.dir, "..");
let out = "";

beforeAll(async () => {
  // Inside the project, so the built files resolve their dependencies.
  out = mkdtempSync(path.join(root, ".built-test-"));
  await Bun.$`bunx tsc --outDir ${out}`.cwd(root).quiet();
}, 120_000);

afterAll(() => {
  if (out) rmSync(out, { recursive: true, force: true });
});

describe("built TUI entry", () => {
  test("exports id, setup and tui, and setup claims the sidebar", async () => {
    const built = await import(path.join(out, "tui.jsx"));
    const entry = built.default;
    expect(entry.id).toBe("four-opencode-deepseek-meter");
    expect(typeof entry.setup).toBe("function");
    expect(typeof entry.tui).toBe("function");

    const claims: { append: string; render: unknown }[] = [];
    const handle = () => {};
    const cleanup = await entry.setup({
      ui: {
        slot: (claim: { append: string; render: unknown }) => {
          claims.push(claim);
          return handle;
        },
      },
    });
    expect(cleanup).toBe(handle);
    expect(claims.map((c) => c.append)).toEqual(["sidebar.content"]);
  });

  test("no built file imports @opencode/plugin", () => {
    const code = readdirSync(out).filter((f) => /\.(js|jsx|ts)$/.test(f));
    expect(code).toContain("tui.jsx");
    for (const f of code) {
      expect(readFileSync(path.join(out, f), "utf8")).not.toMatch(/from ["']@opencode\/plugin/);
    }
  });
});
