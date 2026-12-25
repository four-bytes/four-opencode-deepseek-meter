// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Four Flames GmbH & Co. KG
//
// Loads both built entries and checks their shape, so a break shows without the
// upstream types. It does not render the view.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

const root = path.join(import.meta.dir, "..");
let out = "";

beforeAll(async () => {
  // Inside the project, so the built files resolve their dependencies.
  out = mkdtempSync(path.join(root, ".built-test-"));
  await Bun.$`bunx tsc --outDir ${out}`.cwd(root).quiet();
  // As in scripts/build.ts, which lets the bundle replace tsc's server file.
  const server = await Bun.build({
    entrypoints: [path.join(root, "src/four-opencode-deepseek-meter.ts")],
    outdir: out,
    target: "bun",
    external: ["@opencode-ai/*"],
    minify: true,
  });
  if (!server.success) throw new Error(server.logs.join("\n"));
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

  test("the built server entry exports id, setup and server", async () => {
    const entry = (await import(path.join(out, "four-opencode-deepseek-meter.js"))).default;
    expect(entry.id).toBe("four-opencode-deepseek-meter");
    await expect(entry.setup({})).resolves.toBeUndefined();
    expect(typeof (await entry.server({})).event).toBe("function");
  });

  test("no built file imports the removed packages", () => {
    const code = readdirSync(out).filter((f) => /\.(js|jsx|ts)$/.test(f));
    expect(code).toContain("tui.jsx");
    for (const f of code) {
      expect(readFileSync(path.join(out, f), "utf8")).not.toMatch(
        /(from|import|require)\s*\(?\s*["']@opencode\/(plugin|theme)/,
      );
    }
  });
});
