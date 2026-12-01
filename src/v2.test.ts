// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Four Flames GmbH & Co. KG
import { describe, expect, test } from "bun:test";
import type { Plugin as V1Plugin } from "@opencode-ai/plugin";
import plugin, { createV2Plugin, PLUGIN_ID } from "./four-opencode-deepseek-meter.js";

interface RegisteredTool {
  name: string;
  description: string;
  input: unknown;
  execute: () => Promise<unknown>;
}

/**
 * Minimal V2 setup context: records tool registrations instead of applying them.
 * Mirrors the `ctx.tool.transform` surface from `@opencode/plugin` 2.4.3.
 */
function v2Harness() {
  const registered: RegisteredTool[] = [];
  const editor = {
    add: (tool: RegisteredTool) => void registered.push(tool),
  };
  const ctx = {
    tool: {
      transform: async (callback: (editor: unknown) => void) => {
        callback(editor);
        return { dispose: async () => {} };
      },
    },
  };
  return { registered, ctx };
}

describe("hybrid default export (V1 + V2)", () => {
  test("carries the unchanged V1 server next to the V2 id/setup", () => {
    // V2 validates this exact shape (`id: string` + `setup: function`) in
    // packages/core/src/plugin/module.ts; V1 reads `server`.
    expect(plugin.id).toBe(PLUGIN_ID);
    expect(typeof plugin.setup).toBe("function");
    expect(typeof plugin.server).toBe("function");
  });

  test("V2 setup runs without needing the V2 context and returns no cleanup", async () => {
    const { registered, ctx } = v2Harness();

    const cleanup = await plugin.setup(ctx as never);

    expect(cleanup).toBeUndefined();
    expect(registered).toEqual([]);
  });

  test("V2 setup registers no tools, so tool inputs and $schema are N/A", async () => {
    // The balance lives in the `./tui` entry; the server part has no tools.
    // The brain #270 pitfall (`$schema` in V2 tool inputs) cannot occur here
    // because no input schema is produced at all — not because it is stripped.
    const { registered, ctx } = v2Harness();

    await plugin.setup(ctx as never);

    expect(registered).toHaveLength(0);
  });

  test("the V2 half alone is a valid definition (no V1 keys)", async () => {
    const v2 = createV2Plugin();

    expect(v2.id).toBe(PLUGIN_ID);
    expect(typeof v2.setup).toBe("function");
    expect(Object.keys(v2).sort()).toEqual(["id", "setup"]);
    await expect(v2.setup({} as never)).resolves.toBeUndefined();
  });
});

describe("V1 plugin contract (unchanged)", () => {
  test("server resolves to the no-op hooks object and registers no tools", async () => {
    const hooks = await (plugin.server as V1Plugin)({} as never);

    expect(typeof hooks.event).toBe("function");
    expect(hooks.tool).toBeUndefined();
    await expect(hooks.event!({ event: {} } as never)).resolves.toBeUndefined();
  });

  test("V1 and V2 share the same stable plugin id", () => {
    expect(plugin.id).toBe(createV2Plugin().id);
    expect(plugin.id).toBe("four-opencode-deepseek-meter");
  });
});
