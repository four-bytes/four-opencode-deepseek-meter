// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Four Flames GmbH & Co. KG
/** @jsxImportSource @opentui/solid */
import { createEffect, createMemo, createSignal, onCleanup, onMount } from "solid-js";
// Type-only: the V1 TUI module must stay out of the runtime bundle. Only the
// V2 `Plugin` below is a value import.
import type { TuiPlugin, TuiPluginApi, TuiThemeCurrent } from "@opencode-ai/plugin/tui";
import { Plugin } from "@opencode/plugin/tui";
import { statusThemeFromOpencode } from "@four-bytes/opencode-plugin-lib";
import type { OpencodeThemeColors } from "@four-bytes/opencode-plugin-lib";
import { balanceView } from "./balance.js";
import type { BalanceResponse, BalanceTone } from "./balance.js";
import { findDeepSeekKey, opencodeDataDir } from "./key-resolver.js";
import os from "node:os";
import path from "node:path";

const BALANCE_URL = "https://api.deepseek.com/user/balance";
const MIN_REFRESH_INTERVAL_MS = 10_000;
const SIDEBAR_ORDER = 60;

type Tone = BalanceTone | "muted" | "error";

// ── Host adapter ───────────────────────────────────────────
//
// Either host's theme surface: V1 `api.theme.current` (flat @opentui RGBA
// tokens) or V2 `context.theme` (`@opencode/theme` `ResolvedTheme`, nested
// tokens). plugin-lib's `statusThemeFromOpencode` resolves flat first and
// nested second, so no per-host colour mapping lives in this file.

export type DeepseekHost = {
  readonly theme: OpencodeThemeColors | TuiThemeCurrent;
};

/** Theme for the view, whichever host supplied it. */
function statusTheme(host: DeepseekHost) {
  // The cast is the one place where the two token shapes meet; mirroring the
  // library's token table here would duplicate it.
  return statusThemeFromOpencode(host.theme as OpencodeThemeColors);
}

/** V1 host surface → the normalised one. */
export function hostFromV1(api: TuiPluginApi): DeepseekHost {
  return { theme: api.theme.current };
}

// ── View component ─────────────────────────────────────────

interface DeepseekViewProps {
  host: DeepseekHost;
  /** V2 only: reader for the newest message of the slot's session. */
  lastMessage?: () => { type?: string } | undefined;
}

function DeepseekView(props: DeepseekViewProps) {
  // One shared adapter for both host APIs: V1 flat tokens and V2 nested tokens
  // (`text.feedback.*.base`, `text.muted`, `border.base`, `hue.accent[500]`)
  // resolve to the same hex strings `<text fg=…>` wants. The row has no
  // percentage, so only the theme is borrowed — the layout stays local.
  const palette = () => statusTheme(props.host);

  const [status, setStatus] = createSignal("loading...");
  const [tone, setTone] = createSignal<Tone>("muted");

  const statusColor = () => {
    const colours = palette();
    switch (tone()) {
      case "error":
        return colours.error;
      case "warning":
        return colours.warn;
      case "success":
        return colours.ok;
      default:
        return colours.muted;
    }
  };

  let lastFetch = 0;

  const fetchBalance = async () => {
    let apiKey: string | undefined;
    try {
      // Neither host exposes a state dir on the TUI surface; the data dir is
      // the primary auth.json location, then ~/.secrets and the environment.
      apiKey = findDeepSeekKey({
        dataDir: opencodeDataDir(process.env),
        secretsDir: path.join(os.homedir(), ".secrets"),
        env: process.env,
      });
    } catch (err) {
      // unreadable key file (permissions etc.) — not the same as a missing key
      setStatus(`KEY ERROR ${(err as NodeJS.ErrnoException).code ?? ""}`.trim());
      setTone("error");
      return;
    }
    if (!apiKey) {
      setStatus("NO KEY");
      setTone("error");
      return;
    }

    try {
      const res = await fetch(BALANCE_URL, {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
      });
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          setStatus("INVALID KEY");
        } else {
          setStatus(`API ${res.status}`);
        }
        setTone("error");
        return;
      }
      const data = (await res.json()) as BalanceResponse;
      const view = balanceView(data.balance_infos?.[0]);
      setStatus(view.text);
      setTone(view.tone);
    } catch {
      setStatus("unreachable");
      setTone("error");
    }
  };

  const throttledFetch = () => {
    const now = Date.now();
    if (now - lastFetch < MIN_REFRESH_INTERVAL_MS) return;
    lastFetch = now;
    void fetchBalance();
  };

  const lastMessage = createMemo(() => props.lastMessage?.());

  createEffect(() => {
    if (lastMessage()?.type === "assistant") throttledFetch();
  });

  onMount(() => {
    void fetchBalance();
    // V1 supplies no session/message reader, so the view polls there. V2 passes
    // `lastMessage` and refreshes on assistant messages instead — no interval,
    // same behaviour as before.
    if (props.lastMessage) return;
    const timer = setInterval(throttledFetch, MIN_REFRESH_INTERVAL_MS);
    // `onMount`'s return value is not a cleanup in Solid; register it
    // explicitly or the interval outlives a disposed slot.
    onCleanup(() => clearInterval(timer));
  });

  return (
    <box width="100%" flexDirection="column">
      <box flexDirection="row" justifyContent="space-between" width="100%">
        <text fg={palette().accent}>
          <b>DEEPSEEK</b>
        </text>
        <text fg={statusColor()}>{status()}</text>
      </box>
    </box>
  );
}

// ── V1 entry ───────────────────────────────────────────────
// `api.slots.register` with the V1 slot name `sidebar_content`. The V1 TUI has
// no session/message API to hand to the view.

const tui: TuiPlugin = (api) => {
  api.slots.register({
    order: SIDEBAR_ORDER,
    slots: {
      sidebar_content: () => <DeepseekView host={hostFromV1(api)} />,
    },
  });
  return Promise.resolve();
};

// ── V2 entry ───────────────────────────────────────────────
// `context.ui.slot` with the V2 slot path `sidebar.content`.
export const v2Plugin = Plugin.define({
  id: "four-opencode-deepseek-meter",
  setup(context) {
    return context.ui.slot({
      append: "sidebar.content",
      render: (input) => (
        <DeepseekView
          host={{ theme: context.theme }}
          lastMessage={() => {
            const m = context.data.session.message.list(input.sessionID ?? "");
            return m[m.length - 1];
          }}
        />
      ),
    });
  },
});

// Dual export: V2 picks `setup`, V1 picks `tui`, both under the same `id`.
export default { ...v2Plugin, tui };
export { tui };
