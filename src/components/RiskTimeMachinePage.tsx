import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookmarkPlus,
  Check,
  ClipboardCheck,
  FileText,
  KeyRound,
  Loader2,
  LockKeyhole,
  RefreshCcw,
  RotateCcw,
  Server,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  TrendingDown,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PreventiveActionId } from '../types';
import { useApp } from '../context/AppContext';
import {
  PREVENTIVE_ACTIONS,
  SimulationOutcome,
  getRiskBand,
  runRiskSimulation,
} from '../lib/riskEngine';
import { RiskGauge } from './RiskGauge';
import { SeverityText } from './SeverityLabel';

const HORIZON_IMAGE = '/src/assets/images/risk_horizon_visual_1797932933460.jpg';

const ACTION_ICONS: Record<PreventiveActionId, typeof KeyRound> = {
  reset_passwords: KeyRound,
  enable_mfa: LockKeyhole,
  revoke_sessions: RefreshCcw,
  security_review: ClipboardCheck,
  update_policies: SlidersHorizontal,
  apply_patches: Wrench,
  increase_monitoring: Activity,
};

export function RiskTimeMachinePage() {
  const {
    threats,
    orgThreats,
    timeMachineThreatId,
    setTimeMachineThreatId,
    saveSimulationSnapshot,
    savedScenarios,
    addSavedScenario,
    removeSavedScenario,
    clearSavedScenarios,
    setActivePage,
  } = useApp();

  const [selectedActions, setSelectedActions] = useState<PreventiveActionId[]>([
    'enable_mfa',
    'revoke_sessions',
  ]);
  const [scenarioLabel, setScenarioLabel] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  const selectableThreats = useMemo(
    () => (orgThreats.length > 0 ? orgThreats : threats),
    [orgThreats, threats],
  );

  const activeThreat = useMemo(
    () =>
      threats.find((t) => t.id === timeMachineThreatId) ??
      selectableThreats[0] ??
      threats[0],
    [threats, selectableThreats, timeMachineThreatId],
  );

  const localSimulation = useMemo(
    () => runRiskSimulation(activeThreat, selectedActions),
    [activeThreat, selectedActions],
  );
  const [serverSimulation, setServerSimulation] = useState<SimulationOutcome | null>(null);
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeThreat?.id) return;
    const controller = new AbortController();
    let active = true;
    const timer = window.setTimeout(() => {
      setSimLoading(true);
      setSimError(null);
      fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          threatId: activeThreat.id,
          selectedActions,
        }),
      })
        .then(async (res) => {
          if (!res.ok) {
            const err = await res.json().catch(() => null);
            throw new Error(err?.error || 'Simulation API error.');
          }
          return res.json();
        })
        .then((data) => {
          if (!active) return;
          if (data?.simulation) {
            setServerSimulation(data.simulation as SimulationOutcome);
          }
          setSimLoading(false);
        })
        .catch((err) => {
          if (!active || (err instanceof DOMException && err.name === 'AbortError')) return;
          setSimLoading(false);
          setSimError(err instanceof Error ? err.message : 'Unable to reach /api/simulate.');
        });
    }, 100);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeThreat?.id, selectedActions]);

  const simulation = serverSimulation ?? localSimulation;

  const originalBand = getRiskBand(simulation.originalScore);
  const simulatedBand = getRiskBand(simulation.simulatedScore);

  const toggleAction = (id: PreventiveActionId) => {
    setSelectedActions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const resetSimulation = () => {
    setSelectedActions([]);
  };

  const selectAllActions = () => {
    setSelectedActions(PREVENTIVE_ACTIONS.map((a) => a.id));
  };

  const handleGenerateReport = () => {
    const actionTitles = PREVENTIVE_ACTIONS.filter((a) =>
      selectedActions.includes(a.id),
    ).map((a) => a.title);

    saveSimulationSnapshot({
      threatId: activeThreat.id,
      threatTitle: activeThreat.title,
      organizationName: activeThreat.organizationName,
      category: activeThreat.category,
      severity: activeThreat.severity,
      originalScore: simulation.originalScore,
      simulatedScore: simulation.simulatedScore,
      riskReduction: simulation.riskReduction,
      reductionPercent: simulation.reductionPercent,
      selectedActions,
      actionTitles,
      createdAt: new Date().toISOString(),
    });
    setActivePage('reports');
  };

  const handleSaveScenario = () => {
    const actionTitles = PREVENTIVE_ACTIONS.filter((a) =>
      selectedActions.includes(a.id),
    ).map((a) => a.title);

    const fallbackName =
      selectedActions.length === 0
        ? `Baseline (${activeThreat.id})`
        : `Scenario ${savedScenarios.length + 1} (${selectedActions.length} controls)`;

    addSavedScenario({
      label: scenarioLabel.trim() || fallbackName,
      threatId: activeThreat.id,
      threatTitle: activeThreat.title,
      organizationName: activeThreat.organizationName,
      category: activeThreat.category,
      severity: activeThreat.severity,
      originalScore: simulation.originalScore,
      simulatedScore: simulation.simulatedScore,
      riskReduction: simulation.riskReduction,
      reductionPercent: simulation.reductionPercent,
      selectedActions: [...selectedActions],
      actionTitles,
      createdAt: new Date().toISOString(),
    });
    setScenarioLabel('');
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const applySavedScenario = (threatId: string, actions: PreventiveActionId[]) => {
    setTimeMachineThreatId(threatId);
    setSelectedActions(actions);
  };

  const scenarioComparisonChart = useMemo(
    () =>
      savedScenarios.map((s) => ({
        name: s.label.length > 18 ? `${s.label.slice(0, 17)}…` : s.label,
        original: s.originalScore,
        remaining: s.simulatedScore,
      })),
    [savedScenarios],
  );

  return (
    <div className="space-y-6 animate-panel-in">
      {/* Feature Header Banner */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden grid lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-between gap-5">
          <div>
            <p className="text-xs font-semibold text-[#0D9488] mb-1.5">
              Illustrative Rule-Based Scenario Simulator
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#172554]">
              Cyber Risk Time Machine 2.0
            </h1>
            <p className="text-sm sm:text-base text-[#475569] mt-1.5 max-w-xl">
              Compare how password resets, MFA, session revocation, and security reviews could shift estimated remaining risk.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
              {simLoading ? (
                <span className="inline-flex items-center gap-1 text-[#2563EB]">
                  <Loader2 className="w-3 h-3 animate-spin" /> Running server simulation (/api/simulate)…
                </span>
              ) : simError ? (
                <span className="text-[#D97706]">{simError}</span>
              ) : (
                <span>Calculated via server-side /api/simulate · In-memory results reset on restart</span>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1 min-w-0">
              <label
                htmlFor="tm-threat-select"
                className="block text-[11px] font-semibold text-[#64748B] mb-1"
              >
                Scenario Threat Record
              </label>
              <select
                id="tm-threat-select"
                value={activeThreat.id}
                onChange={(e) => setTimeMachineThreatId(e.target.value)}
                className="w-full h-10 px-3 text-sm font-medium bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:bg-white focus:border-[#2563EB] focus:outline-none truncate"
              >
                {selectableThreats.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.id} — {t.title} ({t.severity})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={resetSimulation}
                className="h-10 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-[#475569] bg-white border border-[#E2E8F0] rounded-lg hover:text-[#172554] hover:border-[#94A3B8] transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Simulation
              </button>
              <button
                type="button"
                onClick={handleGenerateReport}
                className="h-10 inline-flex items-center gap-1.5 px-4 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" />
                Generate Prevention Report
              </button>
            </div>
          </div>
        </div>

        <div className="hidden lg:block lg:col-span-5 bg-[#F5F8FC] border-l border-[#E2E8F0]">
          {!bannerImgFailed ? (
            <img
              src={HORIZON_IMAGE}
              alt="Frosted glass risk timeline illustration"
              referrerPolicy="no-referrer"
              onError={() => setBannerImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#EFF6FF] to-[#F0FDFA]">
              <TrendingDown className="w-12 h-12 text-[#0D9488]" />
            </div>
          )}
        </div>
      </div>

      {/* Live Interactive Timeline Progression Strip */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_1fr] gap-4 items-center">
          <div className="flex items-center justify-between md:block">
            <span className="text-[11px] font-semibold text-[#64748B] block">
              01. Current Situation
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-bold font-mono tabular-nums" style={{ color: originalBand.color }}>
                {simulation.originalScore}
              </span>
              <span className="text-xs text-[#64748B]">{originalBand.label} risk</span>
            </div>
          </div>

          <ArrowRight className="hidden md:block w-4 h-4 text-[#94A3B8]" aria-hidden="true" />

          <div className="flex items-center justify-between md:block">
            <span className="text-[11px] font-semibold text-[#64748B] block">
              02. Preventive Actions
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-bold font-mono tabular-nums text-[#2563EB]">
                {selectedActions.length}
                <span className="text-sm font-normal text-[#94A3B8]">/{PREVENTIVE_ACTIONS.length}</span>
              </span>
              <span className="text-xs text-[#64748B]">
                {selectedActions.length === 0 ? 'None selected' : 'controls toggled'}
              </span>
            </div>
          </div>

          <ArrowRight className="hidden md:block w-4 h-4 text-[#94A3B8]" aria-hidden="true" />

          <div className="flex items-center justify-between md:block">
            <span className="text-[11px] font-semibold text-[#64748B] block">
              03. Estimated Remaining Risk
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-bold font-mono tabular-nums" style={{ color: simulatedBand.color }}>
                {simulation.simulatedScore}
              </span>
              <span className="text-xs font-medium text-[#0D9488] tabular-nums">
                {simulation.riskReduction > 0
                  ? `−${simulation.riskReduction} pts (−${simulation.reductionPercent}%)`
                  : 'Unchanged'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main 3-Section Interactive Grid: Section A + Section B */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Section A: Current Security Situation */}
        <section className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col">
          <div className="mb-4">
            <p className="text-xs font-semibold text-[#2563EB]">Section A</p>
            <h2 className="text-lg font-semibold text-[#172554] mt-0.5">
              Current Security Situation
            </h2>
          </div>

          <div className="flex justify-center py-3">
            <RiskGauge
              score={simulation.originalScore}
              size={186}
              subtitle="Baseline illustrative risk score before controls"
            />
          </div>

          <div className="mt-4 pt-4 border-t border-[#E2E8F0] space-y-3.5 text-sm">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mb-1">
                <span className="font-mono font-medium text-[#172554]">{activeThreat.id}</span>
                <span aria-hidden="true">·</span>
                <SeverityText severity={activeThreat.severity} />
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{activeThreat.confidence}% conf.</span>
              </div>
              <h3 className="text-sm font-semibold text-[#172554] leading-snug">
                {activeThreat.title}
              </h3>
              <p className="text-xs text-[#64748B] mt-1">
                {activeThreat.organizationName} · {activeThreat.category}
              </p>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[#172554] flex items-center gap-1.5 mb-1">
                <Server className="w-3.5 h-3.5 text-[#0D9488]" />
                Affected Assets
              </h4>
              <p className="text-xs text-[#475569]">
                {activeThreat.affectedAssets.join(' · ')}
              </p>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[#172554] flex items-center gap-1.5 mb-1">
                <ShieldAlert className="w-3.5 h-3.5 text-[#EA580C]" />
                Potential Impact
              </h4>
              <p className="text-xs text-[#475569] leading-relaxed">
                {activeThreat.potentialImpact}
              </p>
            </div>
          </div>
        </section>

        {/* Section B: Preventive Action Simulator */}
        <section className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <p className="text-xs font-semibold text-[#0D9488]">Section B</p>
              <h2 className="text-lg font-semibold text-[#172554] mt-0.5">
                Preventive Action Simulator
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Toggle defensive controls to model illustrative risk reduction using transparent diminishing-returns rules.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={selectAllActions}
                className="px-3 py-1.5 text-xs font-medium text-[#2563EB] bg-[#EFF6FF] rounded-lg hover:bg-[#DBEAFE] transition-colors whitespace-nowrap"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={resetSimulation}
                className="px-3 py-1.5 text-xs font-medium text-[#475569] bg-[#F5F8FC] rounded-lg hover:text-[#172554] transition-colors whitespace-nowrap"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5 flex-1">
            {PREVENTIVE_ACTIONS.map((action) => {
              const Icon = ACTION_ICONS[action.id];
              const isOn = selectedActions.includes(action.id);
              const bonus = action.categoryBonus[activeThreat.category] ?? 0;
              const weight = action.baseReduction + bonus;

              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={() => toggleAction(action.id)}
                  aria-pressed={isOn}
                  className={`text-left p-4 rounded-xl border transition-all duration-150 flex flex-col justify-between gap-3 ${
                    isOn
                      ? 'bg-[#EFF6FF]/65 border-[#2563EB]'
                      : 'bg-white border-[#E2E8F0] hover:border-[#94A3B8]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                          isOn
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-[#F5F8FC] text-[#475569]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-[#172554]">
                          {action.title}
                        </div>
                        <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                          {action.description}
                        </p>
                      </div>
                    </div>

                    {/* Accessible Switch Visual */}
                    <span
                      aria-hidden="true"
                      className={`w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                        isOn ? 'bg-[#2563EB] justify-end' : 'bg-[#CBD5E1] justify-start'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#E2E8F0]/70 text-[11px] text-[#64748B]">
                    <span>
                      Effort: <strong className="text-[#172554]">{action.effort}</strong> · {action.timeframe}
                    </span>
                    <span className="font-mono font-semibold text-[#0D9488] tabular-nums shrink-0">
                      Weight {weight}{bonus > 0 ? ` (+${bonus})` : ''}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
            <span>
              Assumption: Category-relevant controls carry bonus weight; combined controls follow diminishing returns and never drop risk below 12/100.
            </span>
            {simulation.synergyBonus > 0 && (
              <span className="font-semibold text-[#0D9488] tabular-nums">
                Layered-defense synergy: +{simulation.synergyBonus} weight
              </span>
            )}
          </div>
        </section>
      </div>

      {/* Section C: Future Risk Visualization */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#2563EB]">Section C</p>
            <h2 className="text-xl font-bold text-[#172554] mt-0.5">
              Future Risk Visualization
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              Before-and-after projection over 12 weeks comparing inaction against your selected preventive controls.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 shrink-0">
            <div>
              <div className="text-[11px] text-[#64748B]">Original Score</div>
              <div className="text-2xl font-bold font-mono tabular-nums" style={{ color: originalBand.color }}>
                {simulation.originalScore}
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[#94A3B8]" aria-hidden="true" />
            <div>
              <div className="text-[11px] text-[#64748B]">Remaining Risk</div>
              <div className="text-2xl font-bold font-mono tabular-nums" style={{ color: simulatedBand.color }}>
                {simulation.simulatedScore}
              </div>
            </div>
            <div className="pl-4 border-l border-[#E2E8F0]">
              <div className="text-[11px] text-[#64748B]">Estimated Reduction</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-[#0D9488]">
                {simulation.reductionPercent}%
                <span className="text-xs font-normal text-[#64748B] ml-1">
                  (−{simulation.riskReduction} pts)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Two Charts Side-by-Side */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#F5F8FC] border border-[#E2E8F0] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#172554] mb-1">
              12-Week Illustrative Risk Trajectory
            </h3>
            <p className="text-xs text-[#64748B] mb-4">
              Unmitigated drift vs. selected mitigation timeline
            </p>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={simulation.timeline} margin={{ top: 8, right: 16, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#172554',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="unmitigated"
                    name="No New Action"
                    stroke="#DC2626"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="mitigated"
                    name="Simulated With Controls"
                    stroke="#0D9488"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#F5F8FC] border border-[#E2E8F0] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#172554] mb-1">
              Risk Dimension Comparison
            </h3>
            <p className="text-xs text-[#64748B] mb-4">
              Estimated before-and-after exposure by control area
            </p>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={simulation.dimensionComparison} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="dimension" tick={{ fontSize: 10, fill: '#475569' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#172554',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="before" name="Original" fill="#EA580C" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="after" name="Simulated" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recommended Prevention Plan */}
        <div className="pt-4 border-t border-[#E2E8F0]">
          <div className="flex items-center justify-between gap-4 mb-3">
            <h3 className="text-sm font-semibold text-[#172554] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
              Recommended Prevention Plan
            </h3>
            <span className="text-xs text-[#64748B]">
              Ordered by relevance to {activeThreat.category}
            </span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {simulation.recommendedPlan.map((step) => (
              <div
                key={step.title}
                className={`rounded-xl p-3.5 border ${
                  step.status === 'Selected'
                    ? 'bg-[#F0FDFA] border-[#0D9488]/40'
                    : 'bg-[#F5F8FC] border-[#E2E8F0]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] mb-1.5">
                  <span className="font-mono font-semibold text-[#64748B]">
                    0{step.order}.
                  </span>
                  <span
                    className={`font-medium inline-flex items-center gap-1 ${
                      step.status === 'Selected' ? 'text-[#0D9488]' : 'text-[#64748B]'
                    }`}
                  >
                    {step.status === 'Selected' && <Check className="w-3 h-3" />}
                    {step.status}
                  </span>
                </div>
                <div className="text-xs font-semibold text-[#172554] leading-snug">
                  {step.title}
                </div>
                <div className="text-[11px] text-[#64748B] mt-1">{step.timeframe}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Required Disclaimer */}
        <div className="bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg px-4 py-3 text-xs text-[#475569] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p>
            <strong className="text-[#172554]">Disclaimer:</strong> Risk estimates are illustrative, rule-based simulations and are not validated predictions of future cyber incidents. Selecting actions here does not modify or protect external systems.
          </p>
        </div>
      </section>

      {/* Scenario Save & Compare Workbench (Version 2.0) */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#0D9488]">
              Scenario Comparison
            </p>
            <h2 className="text-lg font-bold text-[#172554] mt-0.5">
              Save &amp; Compare Simulation Scenarios
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Bookmark different combinations of preventive controls to compare original vs. estimated remaining risk side by side.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              type="text"
              value={scenarioLabel}
              onChange={(e) => setScenarioLabel(e.target.value)}
              placeholder="Label (e.g., Quick Identity Wins)"
              aria-label="Scenario label"
              className="h-9 px-3 text-xs bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#2563EB] focus:outline-none w-52"
            />
            <button
              type="button"
              onClick={handleSaveScenario}
              className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-white bg-[#0D9488] rounded-lg hover:bg-[#0F766E] transition-colors whitespace-nowrap"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              Save Scenario
            </button>
            {savedScenarios.length > 0 && (
              <button
                type="button"
                onClick={clearSavedScenarios}
                className="h-9 px-3 text-xs font-medium text-[#64748B] bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg hover:text-[#DC2626] whitespace-nowrap"
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {savedNotice && (
          <p className="text-xs font-medium text-[#0D9488]">
            Scenario snapshot saved locally for comparison and executive reports.
          </p>
        )}

        {savedScenarios.length === 0 ? (
          <div className="bg-[#F5F8FC] border border-[#E2E8F0] rounded-xl p-8 text-center">
            <p className="text-sm font-semibold text-[#172554]">No saved scenarios yet</p>
            <p className="text-xs text-[#64748B] mt-1">
              Toggle preventive controls above and click <strong className="text-[#172554]">Save Scenario</strong> to compare outcomes side by side.
            </p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-[#F5F8FC] border border-[#E2E8F0] rounded-xl p-4">
              <h3 className="text-xs font-semibold text-[#172554] mb-3">
                Original vs. Remaining Risk by Scenario
              </h3>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={scenarioComparisonChart} margin={{ top: 4, right: 8, left: -22, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="original" name="Original Risk" fill="#EA580C" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="remaining" name="Remaining Risk" fill="#0D9488" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-7 overflow-x-auto border border-[#E2E8F0] rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F8FC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
                    <th className="py-2.5 px-4">Scenario</th>
                    <th className="py-2.5 px-3 text-right">Original</th>
                    <th className="py-2.5 px-3 text-right">Remaining</th>
                    <th className="py-2.5 px-3 text-right">Reduction</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] text-xs">
                  {savedScenarios.map((s) => (
                    <tr key={s.id} className="hover:bg-[#F5F8FC]">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#172554]">{s.label}</div>
                        <div className="text-[11px] text-[#64748B]">
                          {s.threatId} · {s.selectedActions.length} control{s.selectedActions.length === 1 ? '' : 's'}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-[#EA580C] tabular-nums">
                        {s.originalScore}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-[#0D9488] tabular-nums">
                        {s.simulatedScore}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-[#16A34A] tabular-nums">
                        −{s.reductionPercent}%
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => applySavedScenario(s.threatId, s.selectedActions)}
                          className="text-[#2563EB] font-medium hover:underline mr-3"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSavedScenario(s.id)}
                          aria-label={`Remove scenario ${s.label}`}
                          className="text-[#94A3B8] hover:text-[#DC2626] align-middle"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
