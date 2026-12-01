// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Four Flames GmbH & Co. KG
import type { Plugin as V1Plugin } from "@opencode-ai/plugin";
import { define } from "@opencode/plugin/promise/plugin";

export const PLUGIN_ID = "four-opencode-deepseek-meter";

/** V1 half: no server-side work, the meter itself is rendered by the TUI part. */
const server: V1Plugin = () =>
  Promise.resolve({
    event: () => Promise.resolve(),
  });

/**
 * V2 half: `Plugin.define({ id, setup })`. The balance row lives in the separate
 * `./tui` entry, so the server setup is a no-op — the same surface V1 gets.
 */
export function createV2Plugin() {
  return define({
    id: PLUGIN_ID,
    async setup() {},
  });
}

/**
 * One default export for both generations: OpenCode 1.x (>= 1.18.29) reads
 * `server`, V2 reads `id`/`setup`. Each loader ignores the other's keys.
 */
export default {
  ...createV2Plugin(),
  server,
};
