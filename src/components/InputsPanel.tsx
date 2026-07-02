import type { ReactNode } from "react";
import type {
  CalculatorInputs,
  NumericInputKey,
  ProjectionResult,
  WithdrawalStrategy,
} from "../types";
import { deferralInfo, realValue } from "../lib/calc";
import { fmtPct, fmtUSD } from "../lib/format";
import { LIMITS_YEAR } from "../lib/irs";
import { strategyMeta, WITHDRAWAL_STRATEGIES } from "../lib/strategies";
import { validateInputs } from "../lib/validation";
import { NumberField } from "./NumberField";
import { SelectField } from "./SelectField";

interface InputsPanelProps {
  inputs: CalculatorInputs;
  setField: <K extends keyof CalculatorInputs>(
    key: K,
    value: CalculatorInputs[K],
  ) => void;
  projection: ProjectionResult;
  onReset: () => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
        {title}
      </legend>
      <div className="space-y-3">{children}</div>
    </fieldset>
  );
}

/** Shows the pre-tax (402(g)) limit currently being applied next to the
 *  contribution input, including age catch-up and whether the elected percent
 *  is being capped. Derived from the same rule the projection engine uses. */
function DeferralLimitNote({ inputs }: { inputs: CalculatorInputs }) {
  const info = deferralInfo(inputs);

  const catchUpText =
    info.catchUp === 0
      ? `${LIMITS_YEAR} elective-deferral limit (402(g))`
      : `${fmtUSD(info.baseLimit)} + ${fmtUSD(info.catchUp)} ${
          inputs.currentAge >= 60 && inputs.currentAge <= 63
            ? "age 60-63 catch-up"
            : "age 50+ catch-up"
        }`;

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="text-xs font-medium tracking-wide text-slate-500 uppercase">
        Pre-tax limit applied
      </div>
      <div className="tnum mt-0.5 text-lg font-semibold text-slate-900">
        {fmtUSD(info.effectiveLimit)}
        <span className="text-xs font-normal text-slate-400">/yr</span>
      </div>
      <div className="mt-0.5 text-xs text-slate-500">{catchUpText}</div>
      <div
        className={`mt-1 text-xs ${info.isCapped ? "text-amber-600" : "text-roth-600"}`}
      >
        {info.isCapped
          ? `Your ${inputs.employeeContribPct}% is ${fmtUSD(info.desired)}/yr, capped to the limit.`
          : `Your ${inputs.employeeContribPct}% is about ${fmtUSD(info.desired)}/yr this year.`}
      </div>
    </div>
  );
}

/** Translates the chosen strategy into the concrete dollars it pulls in year
 *  one, with a monthly figure and a today's-dollars equivalent. Mirrors the
 *  engine's firstYearWithdrawal so the panel and the results never disagree. */
function WithdrawalNote({
  inputs,
  projection,
}: {
  inputs: CalculatorInputs;
  projection: ProjectionResult;
}) {
  const hasDrawdown = projection.rows.some((r) => r.phase === "drawdown");
  if (!hasDrawdown || projection.firstYearWithdrawal <= 0) return null;

  const { firstYearWithdrawal, finalTotal } = projection;
  const yearsToRetire = Math.max(0, inputs.retirementAge - inputs.currentAge);
  const inToday = realValue(
    firstYearWithdrawal,
    inputs.inflationPct,
    yearsToRetire,
  );
  const monthly = `about ${fmtUSD(firstYearWithdrawal / 12)}/mo`;

  // Phrase the detail line for the strategy actually in effect.
  let detail: string;
  switch (inputs.withdrawalStrategy) {
    case "fixedPct":
      detail = `${fmtPct(inputs.withdrawalRate)} of your ${fmtUSD(finalTotal)} balance at retirement (${monthly}), recomputed on the balance each year.`;
      break;
    case "amortize":
      detail = `Solved to spend your ${fmtUSD(finalTotal)} balance to zero by age ${inputs.lifeExpectancy} (${monthly}).`;
      break;
    default:
      detail = `${fmtPct(inputs.withdrawalRate)} of your ${fmtUSD(finalTotal)} balance at retirement (${monthly}), then grown with inflation.`;
      break;
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="text-xs font-medium tracking-wide text-slate-500 uppercase">
        First-year withdrawal
      </div>
      <div className="tnum mt-0.5 text-lg font-semibold text-slate-900">
        {fmtUSD(firstYearWithdrawal)}
        <span className="text-xs font-normal text-slate-400">/yr</span>
      </div>
      <div className="mt-0.5 text-xs text-slate-500">{detail}</div>
      {inputs.inflationPct > 0 && yearsToRetire > 0 && (
        <div className="mt-1 text-xs text-slate-400">
          ≈ {fmtUSD(inToday)}/yr in today&rsquo;s dollars.
        </div>
      )}
    </div>
  );
}

export function InputsPanel({
  inputs,
  setField,
  projection,
  onReset,
}: InputsPanelProps) {
  const errors = validateInputs(inputs);

  // Bundle the value, change handler, and any validation error for a numeric
  // field, so each NumberField can be wired with a single spread. Restricted to
  // NumericInputKey so the enum field (withdrawalStrategy) can't be spread here.
  const field = (key: NumericInputKey) => ({
    value: inputs[key],
    onChange: (v: number) => setField(key, v),
    error: errors[key],
  });

  const strategy = strategyMeta(inputs.withdrawalStrategy);

  return (
    <div className="space-y-5">
      <Section title="You & timeline">
        <NumberField
          label="Current age"
          {...field("currentAge")}
          min={16}
          max={99}
        />
        <NumberField
          label="Retirement age"
          {...field("retirementAge")}
          min={inputs.currentAge + 1}
          max={100}
        />
        <NumberField
          label="Current pre-tax balance"
          {...field("currentBalancePretax")}
          affix="dollar"
          step={1000}
        />
        <NumberField
          label="Current Roth balance"
          {...field("currentBalanceRoth")}
          affix="dollar"
          step={1000}
        />
      </Section>

      <Section title="Income">
        <NumberField
          label="Annual salary"
          {...field("annualSalary")}
          affix="dollar"
          step={1000}
        />
        <NumberField
          label="Annual raise"
          {...field("salaryIncreasePct")}
          affix="percent"
          step={0.5}
          max={25}
        />
      </Section>

      <Section title="Contributions & match">
        <NumberField
          label="Your pre-tax contribution"
          {...field("employeeContribPct")}
          affix="percent"
          step={1}
          max={100}
          hint="% of pay, capped at the 402(g) limit"
        />
        <DeferralLimitNote inputs={inputs} />
        <NumberField
          label="Employer match"
          {...field("employerMatchPct")}
          affix="percent"
          step={5}
          max={200}
          hint="e.g. 50% = 50 cents per dollar"
        />
        <NumberField
          label="Match limit"
          {...field("employerMatchLimitPct")}
          affix="percent"
          step={0.5}
          max={100}
          hint="up to this % of pay"
        />
      </Section>

      <Section title="Mega-backdoor Roth (after-tax)">
        <NumberField
          label="After-tax contribution"
          {...field("afterTaxContribPct")}
          affix="percent"
          step={1}
          max={100}
          hint="% of pay, auto-capped to the 415(c) room"
        />
      </Section>

      <Section title="Growth">
        <NumberField
          label="Annual rate of return"
          {...field("rateOfReturnPct")}
          affix="percent"
          step={0.5}
          max={20}
          hint="S&P 500 has averaged ~10% long-term"
        />
        <NumberField
          label="Inflation rate"
          {...field("inflationPct")}
          affix="percent"
          step={0.5}
          max={15}
          hint="grows withdrawals and shows today's-dollar values"
        />
      </Section>

      <Section title="Retirement drawdown">
        <NumberField
          label="Life expectancy"
          {...field("lifeExpectancy")}
          min={inputs.retirementAge + 1}
          max={120}
          hint="age the projection draws down through"
        />
        <SelectField<WithdrawalStrategy>
          label="Withdrawal strategy"
          value={inputs.withdrawalStrategy}
          onChange={(v) => setField("withdrawalStrategy", v)}
          options={WITHDRAWAL_STRATEGIES.map((s) => ({
            value: s.value,
            label: s.label,
          }))}
          hint={strategy.hint}
        />
        {strategy.usesRate && (
          <NumberField
            label="Withdrawal rate"
            {...field("withdrawalRate")}
            affix="percent"
            step={0.1}
            max={20}
            hint={
              inputs.withdrawalStrategy === "fixedPct"
                ? "of the balance, taken every year"
                : "of the balance at retirement, year one (the 4% rule)"
            }
          />
        )}
        <WithdrawalNote inputs={inputs} projection={projection} />
        <NumberField
          label="Return in retirement"
          {...field("retirementReturnPct")}
          affix="percent"
          step={0.5}
          max={30}
          hint="often lower as the portfolio derisks"
        />
      </Section>

      <details className="group rounded-lg border border-slate-200 bg-slate-50 p-4">
        <summary className="cursor-pointer text-sm font-semibold text-slate-600 select-none">
          Advanced: IRS limits ({LIMITS_YEAR})
        </summary>
        <p className="mt-2 mb-4 text-xs text-slate-500">
          Defaults are the {LIMITS_YEAR} figures. Edit them to model a different
          year or plan.
        </p>
        <div className="space-y-3">
          <NumberField
            label="Elective deferral limit (402(g))"
            {...field("deferralLimit")}
            affix="dollar"
            step={500}
          />
          <NumberField
            label="All-sources limit (415(c))"
            {...field("allSourcesLimit")}
            affix="dollar"
            step={1000}
          />
          <NumberField
            label="Compensation cap (401(a)(17))"
            {...field("compCap")}
            affix="dollar"
            step={5000}
          />
          <NumberField
            label="Catch-up (age 50+)"
            {...field("catchUp50")}
            affix="dollar"
            step={500}
          />
          <NumberField
            label="Super catch-up (age 60-63)"
            {...field("catchUp6063")}
            affix="dollar"
            step={500}
          />
        </div>
      </details>

      <button
        type="button"
        onClick={onReset}
        className="text-sm font-medium text-brand-600 hover:text-brand-700 hover:underline"
      >
        Reset to defaults
      </button>
    </div>
  );
}
