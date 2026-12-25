// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Four Flames GmbH & Co. KG
//
// The part of the OpenCode V2 plugin API this plugin uses, copied narrowly from
// `@opencode/plugin` 2.6.7 (`tui/plugin`, `tui/context`, `promise/plugin`).
// Upstream's `define` returns its argument unchanged, so types are all we need.
// Nothing checks these against upstream any more.
import type { JSX } from "@opentui/solid";
import type { OpencodeThemeColors } from "@four-bytes/opencode-plugin-lib";

export type V2Cleanup = () => Promise<void> | void;

export interface V2TuiContext {
  readonly theme: OpencodeThemeColors;
  readonly ui: {
    slot(claim: {
      append: "sidebar.content";
      render: (input: { readonly sessionID?: string }) => JSX.Element;
    }): V2Cleanup;
  };
  readonly data: {
    readonly session: {
      readonly message: {
        list(sessionID: string): readonly { readonly type?: string }[];
      };
    };
  };
}

export interface V2Plugin<Context> {
  readonly id: string;
  readonly setup: (context: Context) => Promise<V2Cleanup | void> | V2Cleanup | void;
}
