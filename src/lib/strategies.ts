import type { WithdrawalStrategy } from "../types";

/** UI-facing description of a drawdown strategy. Centralized so the input
 *  selector, the withdrawal note, and the results summary stay consistent. */
export interface StrategyMeta {
  value: WithdrawalStrategy;
  /** Full label for the selector. */
  label: string;
  /** Lowercase noun phrase for inline prose ("... using a fixed percent ..."). */
  short: string;
  /** One-line explanation shown under the selector. */
  hint: string;
  /** Whether the withdrawal-rate input drives this strategy. amortize solves the
   *  amount from the horizon instead, so the rate field is hidden for it. */
  usesRate: boolean;
}

/** Order here is the order shown in the dropdown. */
export const WITHDRAWAL_STRATEGIES: StrategyMeta[] = [
  {
    value: "constantReal",
    label: "Constant real (4% rule)",
    short: "a constant inflation-adjusted amount",
    hint: "Year one is your rate against the balance at retirement, then that dollar amount grows with inflation so spending power stays level.",
    usesRate: true,
  },
  {
    value: "fixedPct",
    label: "Fixed % of balance",
    short: "a fixed percent of the balance each year",
    hint: "Withdraw your rate against whatever the balance is each year. Income moves with the market, but the account never fully runs out.",
    usesRate: true,
  },
  {
    value: "amortize",
    label: "Spend to zero",
    short: "an amount solved to spend the balance to zero",
    hint: "Spend the balance down to roughly zero by your life expectancy. The amount is solved from your horizon and in-retirement return; the withdrawal rate is ignored.",
    usesRate: false,
  },
];

const BY_VALUE = new Map(WITHDRAWAL_STRATEGIES.map((s) => [s.value, s]));

/** The metadata for a strategy (never undefined for a valid union value). */
export function strategyMeta(value: WithdrawalStrategy): StrategyMeta {
  return BY_VALUE.get(value) ?? WITHDRAWAL_STRATEGIES[0];
}
