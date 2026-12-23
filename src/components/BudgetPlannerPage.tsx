import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BookmarkPlus,
  Building2,
  CheckCircle2,
  Download,
  IndianRupee,
  Info,
  Loader2,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  applyCustomBudgetPercents,
  BudgetCategoryId,
  BudgetPlanResult,
  computeBudgetPlan,
  formatINR,
  SavedBudgetScenario,
} from '../lib/advancedEngines';

const SCENARIOS_KEY = 'darkshield_budget_scenarios_v3';
const PREFS_KEY = 'darkshield_budget_prefs_v3';
const MIN_BUDGET = 50_000;
const MAX_BUDGET = 10_000_000;

function readSavedScenarios(): SavedBudgetScenario[] {
  try {
    const raw = window.localStorage.getItem(SCENARIOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readPrefs(): { budgetINR: number; customPercents: Partial<Record<BudgetCategoryId, number>> } {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { budgetINR: 500_000, customPercents: {} };
    const parsed = JSON.parse(raw);
    const budget = Number(parsed?.budgetINR);
    return {
      budgetINR: Number.isFinite(budget) && budget >= 10_000 ? budget : 500_000,
      customPercents:
        parsed?.customPercents && typeof parsed.customPercents === 'object'
          ? parsed.customPercents
          : {},
    };
  } catch {
    return { budgetINR: 500_000, customPercents: {} };
  }
}

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function BudgetPlannerPage() {
  const {
    organizations,
    selectedOrgId,
    setSelectedOrgId,
    selectedOrganization,
    orgThreats,
  } = useApp();

  const initialPrefs = useMemo(() => readPrefs(), []);
  const [budgetINR, setBudgetINR] = useState<number>(initialPrefs.budgetINR);
  const [inputText, setInputText] = useState<string>(String(initialPrefs.budgetINR));
  const [inputError, setInputError] = useState<string | null>(null);
  const [customPercents, setCustomPercents] = useState<Partial<Record<BudgetCategoryId, number>>>(
    initialPrefs.customPercents,
  );
  const [scenarioLabel, setScenarioLabel] = useState<string>('');
  const [savedScenarios, setSavedScenarios] = useState<SavedBudgetScenario[]>(() =>
    readSavedScenarios(),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(SCENARIOS_KEY, JSON.stringify(savedScenarios));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }, [savedScenarios]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify({ budgetINR, customPercents }));
    } catch {
      // Ignore storage errors
    }
  }, [budgetINR, customPercents]);

  const basePlan = useMemo(
    () => computeBudgetPlan(budgetINR, orgThreats),
    [budgetINR, orgThreats],
  );

  const hasCustomAdjustments = Object.keys(customPercents).length > 0;

  const localPlan = useMemo(
    () =>
      hasCustomAdjustments
        ? applyCustomBudgetPercents(basePlan, customPercents)
        : basePlan,
    [basePlan, customPercents, hasCustomAdjustments],
  );

  const [serverPlan, setServerPlan] = useState<BudgetPlanResult | null>(null);
  const [budgetLoading, setBudgetLoading] = useState(false);
  const [budgetError, setBudgetError] = useState<string | null>(null);

  useEffect(() => {
    if (inputError || budgetINR < 10_000 || budgetINR > 100_000_000) return;
    const controller = new AbortController();
    let active = true;
    const timer = window.setTimeout(() => {
      setBudgetLoading(true);
      setBudgetError(null);
      fetch('/api/budget-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          organizationId: selectedOrgId,
          budgetINR,
          customPercents: hasCustomAdjustments ? customPercents : undefined,
        }),
      })
        .then(async (res) => {
          if (!res.ok) {
            const err = await res.json().catch(() => null);
            throw new Error(err?.error || 'Budget plan API error.');
          }
          return res.json();
        })
        .then((data) => {
          if (!active) return;
          if (data?.plan) {
            setServerPlan(data.plan as BudgetPlanResult);
          }
          setBudgetLoading(false);
        })
        .catch((err) => {
          if (!active || (err instanceof DOMException && err.name === 'AbortError')) return;
          setBudgetLoading(false);
          setBudgetError(err instanceof Error ? err.message : 'Unable to reach /api/budget-plan.');
        });
    }, 150);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [selectedOrgId, budgetINR, customPercents, hasCustomAdjustments, inputError]);

  const plan = serverPlan ?? localPlan;

  const totalPercent = useMemo(
    () => plan.allocations.reduce((sum, a) => sum + a.percent, 0),
    [plan.allocations],
  );

  const handleSliderChange = (value: number) => {
    setBudgetINR(value);
    setInputText(String(value));
    setInputError(null);
  };

  const handleManualInput = (raw: string) => {
    setInputText(raw);
    const cleaned = raw.replace(/[^0-9]/g, '');
    if (!cleaned) {
      setInputError('Enter a valid amount in Indian Rupees (INR).');
      return;
    }
    const parsed = Number(cleaned);
    if (!Number.isFinite(parsed) || parsed < 10_000) {
      setInputError('Minimum planning budget is ₹10,000.');
      return;
    }
    if (parsed > 100_000_000) {
      setInputError('Maximum planning budget for this tool is ₹10,00,00,000.');
      return;
    }
    setBudgetINR(parsed);
    setInputError(null);
  };

  // Clamp adjustment so combined percentages never exceed 100% (budget cap enforced)
  const handleCategoryPercentChange = (id: BudgetCategoryId, requestedPct: number) => {
    const otherSum = plan.allocations
      .filter((a) => a.id !== id)
      .reduce((sum, a) => sum + a.percent, 0);
    const maxAllowed = Math.max(0, 100 - otherSum);
    const nextPct = Math.max(0, Math.min(maxAllowed, Math.round(requestedPct)));
    const nextMap: Partial<Record<BudgetCategoryId, number>> = {};
    for (const a of plan.allocations) {
      nextMap[a.id] = a.id === id ? nextPct : a.percent;
    }
    setCustomPercents(nextMap);
  };

  const resetToRecommended = () => {
    setCustomPercents({});
  };

  const handleSaveScenario = (e: React.FormEvent) => {
    e.preventDefault();
    const orgName = selectedOrganization?.name ?? 'All Organizations';
    const label =
      scenarioLabel.trim() || `${orgName.split(' ')[0]} · ${formatINR(budgetINR)}`;
    const next: SavedBudgetScenario = {
      id: `bud-${Date.now()}`,
      label,
      budgetINR,
      organizationName: orgName,
      allocations: plan.allocations.map((a) => ({
        id: a.id,
        name: a.name,
        amountINR: a.amountINR,
        percent: a.percent,
      })),
      createdAt: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };
    setSavedScenarios((prev) => [next, ...prev].slice(0, 6));
    setScenarioLabel('');
  };

  const handleDeleteScenario = (id: string) => {
    setSavedScenarios((prev) => prev.filter((s) => s.id !== id));
  };

  const handleLoadScenario = (scenario: SavedBudgetScenario) => {
    setBudgetINR(scenario.budgetINR);
    setInputText(String(scenario.budgetINR));
    const map: Partial<Record<BudgetCategoryId, number>> = {};
    for (const a of scenario.allocations) {
      map[a.id] = a.percent;
    }
    setCustomPercents(map);
    setInputError(null);
  };

  const handleExportCSV = () => {
    const orgName = selectedOrganization?.name ?? 'All Organizations';
    const rows = [
      ['Organization', 'Total Budget (INR)', 'Allocated Total (INR)', 'Remaining Budget (INR)', 'Category', 'Share (%)', 'Allocated (INR)', 'Recommended (INR)', 'Rationale'],
      ...plan.allocations.map((a) => [
        orgName,
        String(plan.totalBudgetINR),
        String(plan.allocatedTotalINR),
        String(plan.remainingBudgetINR),
        a.name,
        String(a.percent),
        String(a.amountINR),
        String(a.recommendedAmountINR),
        a.rationale,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    triggerFileDownload(
      `darkshield-budget-plan-${new Date().toISOString().slice(0, 10)}.csv`,
      csv,
      'text/csv;charset=utf-8;',
    );
  };

  const handleExportJSON = () => {
    const payload = {
      note: 'Illustrative cybersecurity budget planning estimates — not verified market prices.',
      exportedAt: new Date().toISOString(),
      organization: selectedOrganization?.name ?? 'All Organizations',
      totalBudgetINR: plan.totalBudgetINR,
      allocatedTotalINR: plan.allocatedTotalINR,
      remainingBudgetINR: plan.remainingBudgetINR,
      allocations: plan.allocations.map((a) => ({
        category: a.name,
        percent: a.percent,
        amountINR: a.amountINR,
        recommendedPercent: a.recommendedPercent,
        recommendedAmountINR: a.recommendedAmountINR,
        rationale: a.rationale,
        typicalFocus: a.sampleFocus,
      })),
    };
    triggerFileDownload(
      `darkshield-budget-plan-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8;',
    );
  };

  const budgetSafe = plan.allocatedTotalINR <= plan.totalBudgetINR;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0D9488] mb-1">Advanced Security Tools</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#172554]">
            Security Budget Planner
          </h1>
          <p className="text-sm text-[#475569] mt-1 max-w-2xl">
            Plan and adjust an illustrative annual cybersecurity budget in Indian Rupees (INR) across six core categories tailored to your organization&apos;s synthetic threats.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#172554] bg-white border border-[#E2E8F0] rounded-lg hover:border-[#2563EB]/60 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#2563EB]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportJSON}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-[#172554] bg-white border border-[#E2E8F0] rounded-lg hover:border-[#2563EB]/60 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#0D9488]" />
            Export JSON
          </button>
        </div>
      </div>

      <div className="inline-flex items-center gap-2 text-xs text-[#475569] bg-white border border-[#E2E8F0] rounded-lg px-3 py-2">
        {budgetLoading ? (
          <Loader2 className="w-3.5 h-3.5 text-[#2563EB] animate-spin shrink-0" />
        ) : (
          <Info className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
        )}
        <span>
          {budgetError
            ? budgetError
            : 'Calculated via /api/budget-plan · Illustrative in-memory estimates, not verified market prices.'}
        </span>
      </div>

      {/* Controls & KPI Strip */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 grid lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-4 space-y-1.5">
          <label htmlFor="budget-org" className="block text-xs font-semibold text-[#172554]">
            Organization Profile (Demo Mode)
          </label>
          <div className="relative">
            <Building2 className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              id="budget-org"
              value={selectedOrgId}
              onChange={(e) => setSelectedOrgId(e.target.value)}
              className="w-full h-10 pl-9 pr-3 text-sm bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:bg-white focus:border-[#2563EB] focus:outline-none"
            >
              <option value="all">All Organizations</option>
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
          </div>
          <p className="text-[11px] text-[#64748B]">
            Analyzed {orgThreats.filter((t) => t.status !== 'Resolved').length} active synthetic threat records
          </p>
        </div>

        <div className="lg:col-span-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="budget-input" className="text-xs font-semibold text-[#172554]">
              Available Security Budget (INR)
            </label>
            <div className="flex items-center gap-1.5 bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg px-2.5 h-9 focus-within:border-[#2563EB] focus-within:bg-white">
              <IndianRupee className="w-3.5 h-3.5 text-[#64748B]" />
              <input
                id="budget-input"
                type="text"
                inputMode="numeric"
                value={inputText}
                onChange={(e) => handleManualInput(e.target.value)}
                className="w-28 text-sm font-mono tabular-nums font-semibold text-[#172554] bg-transparent focus:outline-none text-right"
                aria-invalid={Boolean(inputError)}
              />
            </div>
          </div>

          <input
            type="range"
            min={MIN_BUDGET}
            max={MAX_BUDGET}
            step={25_000}
            value={Math.min(MAX_BUDGET, Math.max(MIN_BUDGET, budgetINR))}
            onChange={(e) => handleSliderChange(Number(e.target.value))}
            aria-label="Adjust annual security budget in INR"
            className="w-full accent-[#2563EB] cursor-pointer"
          />
          <div className="flex items-center justify-between text-[11px] text-[#64748B] font-mono tabular-nums">
            <span>₹50,000</span>
            <span>₹50,00,000</span>
            <span>₹1,00,00,000</span>
          </div>
          {inputError && <p className="text-xs text-[#DC2626] font-medium">{inputError}</p>}
        </div>

        <div className="lg:col-span-3 lg:border-l lg:border-[#E2E8F0] lg:pl-6 space-y-1">
          <div className="text-xs text-[#64748B]">Allocated / Remaining</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#172554]">
            {formatINR(plan.allocatedTotalINR)}
          </div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#16A34A]">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>
              {budgetSafe
                ? `${formatINR(plan.remainingBudgetINR)} remaining (${totalPercent}%)`
                : 'Cap enforced'}
            </span>
          </div>
          <div className="text-[11px] text-[#64748B] pt-1">
            Top priority: <strong className="text-[#172554]">{plan.topRiskDriver}</strong>
          </div>
        </div>
      </div>

      {/* Pie & Bar Charts */}
      <div className="grid xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-[#172554]">Budget Distribution</h2>
            <p className="text-xs text-[#64748B]">
              Percentage split across all six security categories
            </p>
          </div>
          <div className="w-full h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={plan.allocations}
                  dataKey="amountINR"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={94}
                  paddingAngle={2}
                >
                  {plan.allocations.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: unknown) => formatINR(Number(value ?? 0))}
                  contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 pt-2 border-t border-[#F1F5F9]">
            {plan.allocations.map((a) => (
              <div key={a.id} className="flex items-center justify-between text-xs gap-2">
                <span className="flex items-center gap-1.5 text-[#475569] truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: a.color }}
                  />
                  <span className="truncate">{a.name}</span>
                </span>
                <span className="font-mono tabular-nums font-semibold text-[#172554] shrink-0">
                  {a.percent}%
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-[#172554]">Category Spend Breakdown (INR)</h2>
            <p className="text-xs text-[#64748B]">
              Compare current planned spend against recommended threat-weighted amounts.
            </p>
          </div>
          <div className="w-full h-[310px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={plan.allocations}
                layout="vertical"
                margin={{ top: 8, right: 24, left: 20, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={162}
                  tick={{ fill: '#172554', fontSize: 11.5, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: unknown) => formatINR(Number(value ?? 0))}
                  contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }}
                />
                <Bar dataKey="amountINR" name="Planned INR" radius={[0, 6, 6, 0]} maxBarSize={22}>
                  {plan.allocations.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Adjustable Category Sliders & Rationale */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#172554]">
              Adjust Category Allocations &amp; Rationale
            </h2>
            <p className="text-xs text-[#64748B]">
              Drag sliders to customize shares (capped automatically so total never exceeds 100% of your budget).
            </p>
          </div>
          <button
            type="button"
            onClick={resetToRecommended}
            disabled={!hasCustomAdjustments}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-[#475569] bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg hover:text-[#172554] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to Recommended
          </button>
        </div>

        <div className="divide-y divide-[#F1F5F9]">
          {plan.allocations.map((item) => {
            const otherSum = totalPercent - item.percent;
            const maxAllowed = Math.max(0, 100 - otherSum);
            return (
              <div
                key={item.id}
                className="py-4 first:pt-0 last:pb-0 grid lg:grid-cols-12 gap-4 items-center"
              >
                <div className="lg:col-span-6 space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <h3 className="text-sm font-semibold text-[#172554]">{item.name}</h3>
                    <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      · Suggested {item.recommendedPercent}% ({formatINR(item.recommendedAmountINR)})
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#475569]">{item.rationale}</p>
                  <p className="text-[11px] text-[#64748B]">Typical focus: {item.sampleFocus}</p>
                </div>

                <div className="lg:col-span-3 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#64748B]">Share</span>
                    <span className="font-mono font-semibold tabular-nums text-[#172554]">
                      {item.percent}%{' '}
                      <span className="text-[11px] font-normal text-[#94A3B8]">
                        (max {maxAllowed}%)
                      </span>
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={item.percent}
                    onChange={(e) => handleCategoryPercentChange(item.id, Number(e.target.value))}
                    aria-label={`Adjust percentage for ${item.name}`}
                    className="w-full cursor-pointer"
                    style={{ accentColor: item.color }}
                  />
                </div>

                <div className="lg:col-span-3 text-left lg:text-right shrink-0">
                  <div className="text-base font-bold font-mono tabular-nums text-[#172554]">
                    {formatINR(item.amountINR)}
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    {item.amountINR !== item.recommendedAmountINR
                      ? 'Custom allocation'
                      : 'Recommended estimate'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Save & Compare Scenarios */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#172554]">Compare Budget Scenarios</h2>
            <p className="text-xs text-[#64748B]">
              Save snapshots locally in your browser to compare different INR funding levels side by side.
            </p>
          </div>
          <form onSubmit={handleSaveScenario} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={scenarioLabel}
              onChange={(e) => setScenarioLabel(e.target.value)}
              placeholder="Scenario name (optional)"
              className="h-9 px-3 text-sm bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#2563EB] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              Save Current Plan
            </button>
          </form>
        </div>

        {savedScenarios.length === 0 ? (
          <div className="p-6 rounded-lg bg-[#F5F8FC] border border-dashed border-[#CBD5E1] text-center text-xs text-[#64748B]">
            No saved scenarios yet. Adjust the budget slider or category shares and click{' '}
            <strong>Save Current Plan</strong> to compare options.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[740px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="py-2.5 pr-4 font-semibold">Scenario</th>
                  <th className="py-2.5 px-3 font-semibold">Organization</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Budget</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Account &amp; MFA</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Monitoring</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Backup</th>
                  <th className="py-2.5 pl-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {savedScenarios.map((sc) => {
                  const getAmt = (id: string) =>
                    formatINR(sc.allocations.find((a) => a.id === id)?.amountINR ?? 0);
                  return (
                    <tr key={sc.id} className="hover:bg-[#F5F8FC]/60">
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-[#172554]">{sc.label}</div>
                        <div className="text-[11px] text-[#64748B]">{sc.createdAt}</div>
                      </td>
                      <td className="py-3 px-3 text-[#475569]">{sc.organizationName}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#172554]">
                        {formatINR(sc.budgetINR)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#475569]">
                        {getAmt('account_security')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#475569]">
                        {getAmt('security_monitoring')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-[#475569]">
                        {getAmt('backup_recovery')}
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleLoadScenario(sc)}
                          className="text-[#2563EB] hover:underline font-medium mr-3"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteScenario(sc.id)}
                          className="text-[#64748B] hover:text-[#DC2626] inline-flex items-center"
                          aria-label={`Delete scenario ${sc.label}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
