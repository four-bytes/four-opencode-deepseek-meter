// SPDX-License-Identifier: Apache-2.0
// Copyright (c) 2026 Four Flames GmbH & Co. KG
import { describe, expect, test } from "bun:test";
import { balanceView, LOW_BALANCE_THRESHOLD } from "./balance.js";
import type { BalanceInfo } from "./balance.js";

function info(patch: Partial<BalanceInfo> = {}): BalanceInfo {
  return { currency: "USD", total_balance: "10", topped_up_balance: "10", ...patch };
}

describe("balanceView", () => {
  test("formats the topped-up balance with two decimals", () => {
    expect(balanceView(info({ topped_up_balance: "12.456" }))).toEqual({
      text: "USD 12.46",
      tone: "success",
    });
  });

  test("falls back to the total balance when the topped-up balance is empty", () => {
    expect(balanceView(info({ topped_up_balance: "", total_balance: "4.2" }))).toEqual({
      text: "USD 4.20",
      tone: "success",
    });
  });

  test("warns below the threshold", () => {
    expect(balanceView(info({ topped_up_balance: String(LOW_BALANCE_THRESHOLD - 0.01) }))).toEqual({
      text: "USD 2.99",
      tone: "warning",
    });
  });

  test("is green at the threshold", () => {
    expect(balanceView(info({ topped_up_balance: String(LOW_BALANCE_THRESHOLD) })).tone).toBe("success");
  });

  test("renders no data for a missing or unparsable amount", () => {
    expect(balanceView(undefined)).toEqual({ text: "no data", tone: "warning" });
    expect(balanceView(info({ topped_up_balance: "", total_balance: "n/a" }))).toEqual({
      text: "no data",
      tone: "warning",
    });
  });
});
