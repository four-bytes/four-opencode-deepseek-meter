// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Four Flames GmbH & Co. KG
import type { Plugin as V1Plugin } from "@opencode-ai/plugin";
import { define } from "@opencode/plugin/promise/plugin";

const server: V1Plugin = () =>
  Promise.resolve({
    event: () => Promise.resolve(),
  });

export default {
  ...define({
    id: "four-opencode-deepseek-meter",
    // No server-side work: the meter itself is rendered by the TUI part.
    async setup() {},
  }),
  server,
};
