// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Four Flames GmbH & Co. KG
/** @jsxImportSource @opentui/solid */
import { createEffect, createMemo, createSignal, onMount } from "solid-js";
import { Plugin } from "@opencode/plugin/tui";
import { statusThemeFromOpencode } from "@four-bytes/opencode-plugin-lib/tui-components-v2";
import { balanceView } from "./balance.js";
import type { BalanceResponse, BalanceTone } from "./balance.js";
import { findDeepSeekKey, opencodeDataDir } from "./key-resolver.js";
import os from "node:os";
import path from "node:path";

const BALANCE_URL = "https://api.deepseek.com/user/balance";
const MIN_REFRESH_INTERVAL_MS = 10_000;

type Tone = BalanceTone | "muted" | "error";

function DeepseekView(props: { context: Plugin.Context; sessionID?: string }) {
  // One shared adapter for both host APIs: V1 flat tokens and V2 nested tokens
  // (`text.feedback.*.base`, `text.muted`, `border.base`, `hue.accent[500]`)
  // resolve to the same hex strings `<text fg=…>` wants. The row has no
  // percentage, so only the theme is borrowed — the layout stays local.
  const palette = () => statusThemeFromOpencode(props.context.theme);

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
      // V2 exposes no state dir on the TUI context; the data dir is the primary
      // auth.json location, then ~/.secrets and the environment.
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

  const lastMessage = createMemo(() => {
    const sessionID = props.sessionID;
    if (!sessionID) return undefined;
    const messages = props.context.data.session.message.list(sessionID);
    return messages[messages.length - 1];
  });

  createEffect(() => {
    if (lastMessage()?.type === "assistant") throttledFetch();
  });

  onMount(() => {
    void fetchBalance();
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

export default Plugin.define({
  id: "four-opencode-deepseek-meter",
  setup(context) {
    return context.ui.slot({
      append: "sidebar.content",
      render: (input) => <DeepseekView context={context} sessionID={input.sessionID} />,
    });
  },
});
