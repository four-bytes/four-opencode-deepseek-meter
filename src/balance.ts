// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Four Flames GmbH & Co. KG

/** One entry of the DeepSeek `/user/balance` response. */
export interface BalanceInfo {
  currency: string;
  total_balance: string;
  topped_up_balance: string;
}

export interface BalanceResponse {
  balance_infos?: BalanceInfo[];
}

export type BalanceTone = "success" | "warning";

export interface BalanceView {
  text: string;
  tone: BalanceTone;
}

/** Balance below this amount is shown in the warning colour. */
export const LOW_BALANCE_THRESHOLD = 3;

/**
 * Formats the first balance entry as `CUR 12.34`. The topped-up balance wins
 * over the total balance when both are present. A missing or unparsable amount
 * renders `no data` in the warning colour.
 */
export function balanceView(info: BalanceInfo | undefined): BalanceView {
  const raw = info ? Number.parseFloat(info.topped_up_balance || info.total_balance) : Number.NaN;

  if (!info || !Number.isFinite(raw)) return { text: "no data", tone: "warning" };

  return {
    text: `${info.currency} ${raw.toFixed(2)}`,
    tone: raw < LOW_BALANCE_THRESHOLD ? "warning" : "success",
  };
}
