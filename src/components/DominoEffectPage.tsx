import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Building2,
  CheckSquare,
  GitBranch,
  Info,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Square,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  computeDominoImpact,
  DepartmentImpact,
  DOMINO_CONTROLS,
  DominoDepartmentId,
} from '../lib/advancedEngines';
import { SEVERITY_COLORS, ThreatSeverity } from '../types';
import { SeverityText } from './SeverityLabel';

function impactBg(level: ThreatSeverity): string {
  if (level === 'Critical') return '#FEF2F2';
  if (level === 'High') return '#FFF7ED';
  if (level === 'Medium') return '#FFFBEB';
  return '#F0FDF4';
}

const STORAGE_KEY = 'darkshield_domino_prefs_v3';

function readDominoPrefs(): Record<string, string[]> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function DominoEffectPage() {
  const {
    organizations,
    selectedOrgId,
    setSelectedOrgId,
    orgThreats,
    threats,
    timeMachineThreatId,
  } = useApp();

  const availableThreats = orgThreats.length > 0 ? orgThreats : threats;
  const [selectedThreatId, setSelectedThreatId] = useState<string>(
    timeMachineThreatId || availableThreats[0]?.id || '',
  );
  const [controlsByThreat, setControlsByThreat] = useState<Record<string, string[]>>(() =>
    readDominoPrefs(),
  );
  const [activeDeptId, setActiveDeptId] = useState<DominoDepartmentId>('it');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(controlsByThreat));
    } catch {
      // Ignore storage errors
    }
  }, [controlsByThreat]);

  const selectedControls = useMemo(
    () => controlsByThreat[selectedThreatId] ?? [],
    [controlsByThreat, selectedThreatId],
  );

  useEffect(() => {
    if (!availableThreats.some((t) => t.id === selectedThreatId)) {
      setSelectedThreatId(availableThreats[0]?.id || '');
    }
  }, [availableThreats, selectedThreatId]);

  const activeThreat = useMemo(
    () => availableThreats.find((t) => t.id === selectedThreatId) || availableThreats[0] || null,
    [availableThreats, selectedThreatId],
  );

  const localDeptImpacts = useMemo(() => {
    if (!activeThreat) return [];
    return computeDominoImpact(activeThreat, selectedControls);
  }, [activeThreat, selectedControls]);

  const [serverDeptImpacts, setServerDeptImpacts] = useState<DepartmentImpact[] | null>(null);
  const [dominoLoading, setDominoLoading] = useState(false);
  const [dominoError, setDominoError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeThreat?.id) return;
    const controller = new AbortController();
    let active = true;
    const timer = window.setTimeout(() => {
      setDominoLoading(true);
      setDominoError(null);
      fetch('/api/domino-effect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          threatId: activeThreat.id,
          selectedControlIds: selectedControls,
        }),
      })
        .then(async (res) => {
          if (!res.ok) {
            const err = await res.json().catch(() => null);
            throw new Error(err?.error || 'Domino effect API error.');
          }
          return res.json();
        })
        .then((data) => {
          if (!active) return;
          if (Array.isArray(data?.departments)) {
            setServerDeptImpacts(data.departments as DepartmentImpact[]);
          }
          setDominoLoading(false);
        })
        .catch((err) => {
          if (!active || (err instanceof DOMException && err.name === 'AbortError')) return;
          setDominoLoading(false);
          setDominoError(err instanceof Error ? err.message : 'Unable to reach /api/domino-effect.');
        });
    }, 100);

    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeThreat?.id, selectedControls]);

  const deptImpacts = serverDeptImpacts ?? localDeptImpacts;

  const activeDept: DepartmentImpact | null = useMemo(
    () => deptImpacts.find((d) => d.id === activeDeptId) || deptImpacts[0] || null,
    [deptImpacts, activeDeptId],
  );

  const avgBaseline = useMemo(() => {
    if (!deptImpacts.length) return 0;
    return Math.round(deptImpacts.reduce((acc, d) => acc + d.baselineScore, 0) / deptImpacts.length);
  }, [deptImpacts]);

  const avgMitigated = useMemo(() => {
    if (!deptImpacts.length) return 0;
    return Math.round(deptImpacts.reduce((acc, d) => acc + d.mitigatedScore, 0) / deptImpacts.length);
  }, [deptImpacts]);

  const avgReduction = Math.max(0, avgBaseline - avgMitigated);

  const chartData = useMemo(
    () =>
      deptImpacts.map((d) => ({
        name:
          d.name === 'Business Operations'
            ? 'Operations'
            : d.name === 'Human Resources'
              ? 'HR'
              : d.name === 'IT Infrastructure'
                ? 'IT Infra'
                : d.name,
        Baseline: d.baselineScore,
        'With Controls': d.mitigatedScore,
      })),
    [deptImpacts],
  );

  const toggleControl = (id: string) => {
    setControlsByThreat((prev) => {
      const current = prev[selectedThreatId] ?? [];
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
      return { ...prev, [selectedThreatId]: next };
    });
  };

  const resetControls = () => {
    setControlsByThreat((prev) => ({ ...prev, [selectedThreatId]: [] }));
  };

  if (!activeThreat) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center">
        <GitBranch className="w-8 h-8 text-[#94A3B8] mx-auto mb-3" />
        <h2 className="text-base font-semibold text-[#172554]">No synthetic threats available</h2>
        <p className="text-sm text-[#64748B] mt-1">
          Select another organization or restore the demonstration dataset in Settings.
        </p>
      </div>
    );
  }

  // Coordinates for the clean branching SVG diagram (viewBox 920 x 420)
  const deptNodesY = [54, 132, 210, 288, 366];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0D9488] mb-1">Advanced Security Tools</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#172554]">Cyber Domino Effect</h1>
          <p className="text-sm text-[#475569] mt-1 max-w-2xl">
            Explore how one synthetic threat could ripple across departments, services, and digital assets—and test how defensive controls reduce estimated impact.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 text-xs text-[#475569] bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 shrink-0">
          {dominoLoading ? (
            <Loader2 className="w-3.5 h-3.5 text-[#2563EB] animate-spin shrink-0" />
          ) : (
            <Info className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
          )}
          <span>
            {dominoError
              ? dominoError
              : 'Via /api/domino-effect · Hypothetical in-memory estimates'}
          </span>
        </div>
      </div>

      {/* Selector Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 grid md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4">
          <label htmlFor="domino-org" className="block text-xs font-semibold text-[#172554] mb-1.5">
            Organization (Demo Mode)
          </label>
          <div className="relative">
            <Building2 className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              id="domino-org"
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
        </div>

        <div className="md:col-span-5">
          <label htmlFor="domino-threat" className="block text-xs font-semibold text-[#172554] mb-1.5">
            Synthetic Threat Scenario
          </label>
          <select
            id="domino-threat"
            value={activeThreat.id}
            onChange={(e) => setSelectedThreatId(e.target.value)}
            className="w-full h-10 px-3 text-sm bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:bg-white focus:border-[#2563EB] focus:outline-none"
          >
            {availableThreats.map((t) => (
              <option key={t.id} value={t.id}>
                {t.id} — {t.title} ({t.severity})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-4 pt-1">
          <div className="text-left md:text-right">
            <div className="text-[11px] font-medium text-[#64748B]">Avg. Impact Score</div>
            <div className="flex items-baseline gap-2 md:justify-end">
              <span className="text-xl font-bold font-mono tabular-nums text-[#172554]">
                {avgMitigated}
              </span>
              {avgReduction > 0 && (
                <span className="text-xs font-semibold font-mono tabular-nums text-[#16A34A]">
                  -{avgReduction} pts
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={resetControls}
            disabled={selectedControls.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#475569] bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg hover:text-[#172554] hover:border-[#CBD5E1] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Interactive Branching Diagram + Department Detail */}
      <div className="grid xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-white border border-[#E2E8F0] rounded-xl p-5 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#172554]">
                Branching Business Impact Map
              </h2>
              <p className="text-xs text-[#64748B]">
                Click any department node to inspect why it may be affected and recommended defenses.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium">
              <span className="text-[#DC2626]">Critical</span>
              <span className="text-[#EA580C]">High</span>
              <span className="text-[#D97706]">Medium</span>
              <span className="text-[#16A34A]">Low</span>
            </div>
          </div>

          {/* Desktop/Tablet Interactive SVG Branching Diagram */}
          <div className="hidden sm:block overflow-x-auto">
            <svg
              viewBox="0 0 920 420"
              className="w-full h-auto min-w-[680px]"
              role="img"
              aria-label="Interactive branching diagram showing threat cascading through affected assets to five business departments"
            >
              {/* Connector lines: Threat -> Assets Hub */}
              <path
                d="M 218 210 C 260 210, 260 210, 298 210"
                fill="none"
                stroke={SEVERITY_COLORS[activeThreat.severity]}
                strokeWidth="2.5"
                strokeOpacity="0.65"
              />

              {/* Connector lines: Assets Hub -> 5 Departments */}
              {deptImpacts.map((dept, i) => {
                const targetY = deptNodesY[i];
                const color = SEVERITY_COLORS[dept.mitigatedLevel];
                const isSelected = activeDept?.id === dept.id;
                return (
                  <path
                    key={dept.id}
                    d={`M 508 210 C 570 210, 560 ${targetY}, 616 ${targetY}`}
                    fill="none"
                    stroke={color}
                    strokeWidth={isSelected ? 3 : 2}
                    strokeOpacity={isSelected ? 0.95 : 0.45}
                    strokeDasharray={selectedControls.length > 0 && dept.mitigatedScore < dept.baselineScore ? '6 4' : undefined}
                  />
                );
              })}

              {/* Left Node: Selected Threat */}
              <g>
                <rect
                  x="16"
                  y="142"
                  width="202"
                  height="136"
                  rx="12"
                  fill="#FFFFFF"
                  stroke={SEVERITY_COLORS[activeThreat.severity]}
                  strokeWidth="2"
                />
                <text x="32" y="168" fontSize="11" fontWeight="600" fill={SEVERITY_COLORS[activeThreat.severity]}>
                  {activeThreat.id} · {activeThreat.severity.toUpperCase()}
                </text>
                <text x="32" y="190" fontSize="13" fontWeight="700" fill="#172554">
                  {activeThreat.category}
                </text>
                <foreignObject x="32" y="198" width="170" height="44">
                  <div className="text-[11px] leading-snug text-[#475569] line-clamp-2">
                    {activeThreat.title}
                  </div>
                </foreignObject>
                <text x="32" y="260" fontSize="11" fontFamily="IBM Plex Mono, monospace" fill="#64748B">
                  Risk score: {activeThreat.riskScore}/100
                </text>
              </g>

              {/* Middle Node: Affected Assets & Services */}
              <g>
                <rect
                  x="298"
                  y="138"
                  width="210"
                  height="144"
                  rx="12"
                  fill="#F5F8FC"
                  stroke="#CBD5E1"
                  strokeWidth="1.5"
                />
                <text x="314" y="164" fontSize="11" fontWeight="600" fill="#0D9488">
                  EXPOSED ASSETS &amp; ENTRY
                </text>
                <text x="314" y="185" fontSize="12" fontWeight="700" fill="#172554">
                  {activeThreat.organizationName.slice(0, 26)}
                </text>
                {activeThreat.affectedAssets.slice(0, 3).map((asset, idx) => (
                  <g key={asset}>
                    <circle cx="320" cy={208 + idx * 21} r="3" fill="#2563EB" />
                    <text x="330" y={212 + idx * 21} fontSize="11" fill="#475569">
                      {asset.length > 26 ? `${asset.slice(0, 25)}…` : asset}
                    </text>
                  </g>
                ))}
              </g>

              {/* Right Nodes: 5 Departments */}
              {deptImpacts.map((dept, i) => {
                const y = deptNodesY[i] - 31;
                const isSelected = activeDept?.id === dept.id;
                const color = SEVERITY_COLORS[dept.mitigatedLevel];
                const changed = dept.mitigatedScore < dept.baselineScore;
                return (
                  <g
                    key={dept.id}
                    onClick={() => setActiveDeptId(dept.id)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveDeptId(dept.id);
                      }
                    }}
                    aria-label={`Select ${dept.name}, estimated impact ${dept.mitigatedLevel} (${dept.mitigatedScore} out of 100)`}
                  >
                    <rect
                      x="616"
                      y={y}
                      width="288"
                      height="62"
                      rx="10"
                      fill={isSelected ? impactBg(dept.mitigatedLevel) : '#FFFFFF'}
                      stroke={isSelected ? color : '#E2E8F0'}
                      strokeWidth={isSelected ? 2 : 1.5}
                    />
                    <text x="634" y={y + 25} fontSize="13.5" fontWeight="700" fill="#172554">
                      {dept.name}
                    </text>
                    <text x="634" y={y + 44} fontSize="11" fill="#64748B">
                      {dept.businessService.length > 32
                        ? `${dept.businessService.slice(0, 31)}…`
                        : dept.businessService}
                    </text>
                    <text
                      x="888"
                      y={y + 26}
                      textAnchor="end"
                      fontSize="11.5"
                      fontWeight="700"
                      fill={color}
                    >
                      {dept.mitigatedLevel}
                    </text>
                    <text
                      x="888"
                      y={y + 45}
                      textAnchor="end"
                      fontSize="11"
                      fontFamily="IBM Plex Mono, monospace"
                      fill="#475569"
                    >
                      {changed ? `${dept.baselineScore}→${dept.mitigatedScore}` : `${dept.mitigatedScore}/100`}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Mobile Vertical Cascade Fallback */}
          <div className="sm:hidden space-y-2.5">
            <div className="p-3.5 rounded-lg border border-[#E2E8F0] bg-[#F5F8FC]">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-mono text-[#64748B]">{activeThreat.id}</span>
                <SeverityText severity={activeThreat.severity} />
              </div>
              <div className="text-sm font-semibold text-[#172554]">{activeThreat.title}</div>
            </div>
            {deptImpacts.map((dept) => {
              const isSelected = activeDept?.id === dept.id;
              return (
                <button
                  key={dept.id}
                  type="button"
                  onClick={() => setActiveDeptId(dept.id)}
                  className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                    isSelected ? 'border-[#2563EB] bg-[#EFF6FF]/60' : 'border-[#E2E8F0] bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#172554]">{dept.name}</span>
                    <SeverityText severity={dept.mitigatedLevel} />
                  </div>
                  <div className="text-xs text-[#64748B] mt-0.5 tabular-nums font-mono">
                    {dept.mitigatedScore < dept.baselineScore
                      ? `Baseline ${dept.baselineScore} → Estimated ${dept.mitigatedScore}/100`
                      : `Estimated score: ${dept.mitigatedScore}/100`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Department Reasoning Panel */}
        <div className="xl:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
          {activeDept && (
            <>
              <div className="pb-4 border-b border-[#F1F5F9]">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-semibold text-[#0D9488]">Department Impact Detail</span>
                  <SeverityText severity={activeDept.mitigatedLevel} />
                </div>
                <h3 className="text-lg font-bold text-[#172554]">{activeDept.name}</h3>
                <p className="text-xs text-[#64748B] mt-0.5">{activeDept.businessService}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-[#F5F8FC] border border-[#E2E8F0]">
                  <div className="text-[11px] text-[#64748B]">Baseline</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#172554] mt-0.5">
                    {activeDept.baselineScore}
                  </div>
                  <div className="text-[11px] font-medium" style={{ color: SEVERITY_COLORS[activeDept.baselineLevel] }}>
                    {activeDept.baselineLevel}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#F5F8FC] border border-[#E2E8F0]">
                  <div className="text-[11px] text-[#64748B]">With Controls</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#172554] mt-0.5">
                    {activeDept.mitigatedScore}
                  </div>
                  <div className="text-[11px] font-medium" style={{ color: SEVERITY_COLORS[activeDept.mitigatedLevel] }}>
                    {activeDept.mitigatedLevel}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-[#172554] mb-1">
                  Why {activeDept.name} could be affected
                </h4>
                <p className="text-sm text-[#475569] leading-relaxed">{activeDept.reason}</p>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-[#172554] mb-1.5">
                  Linked Synthetic Assets
                </h4>
                <ul className="space-y-1 text-xs text-[#475569] font-mono">
                  {activeDept.linkedAssets.map((asset) => (
                    <li key={asset} className="truncate">
                      · {asset}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 rounded-lg bg-[#F0FDFA] border border-[#CCFBF1]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] mb-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Recommended Defensive Measure
                </div>
                <p className="text-xs text-[#115E59] leading-relaxed">
                  {activeDept.recommendedMeasure}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Controls Toggle Grid + Comparison Bar Chart */}
      <div className="grid xl:grid-cols-12 gap-6">
        <div className="xl:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#172554]">Simulate Protective Measures</h2>
              <p className="text-xs text-[#64748B]">
                Select controls to preview illustrative impact changes across departments.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#2563EB] font-semibold">
              {selectedControls.length}/{DOMINO_CONTROLS.length} active
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {DOMINO_CONTROLS.map((ctrl) => {
              const checked = selectedControls.includes(ctrl.id);
              return (
                <button
                  key={ctrl.id}
                  type="button"
                  onClick={() => toggleControl(ctrl.id)}
                  className={`text-left p-3.5 rounded-lg border transition-colors flex items-start gap-2.5 ${
                    checked
                      ? 'bg-[#EFF6FF] border-[#2563EB]'
                      : 'bg-[#F5F8FC] border-[#E2E8F0] hover:border-[#CBD5E1]'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-[#94A3B8] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="text-xs font-semibold text-[#172554]">{ctrl.title}</div>
                    <p className="text-[11.5px] text-[#475569] mt-0.5 leading-snug">
                      {ctrl.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="xl:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#172554]">
              Before vs. After Department Impact
            </h2>
            <p className="text-xs text-[#64748B]">
              Illustrative rule-based scores (0–100, lower is better). Does not modify real systems.
            </p>
          </div>
          <div className="w-full h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 11.5 }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    borderColor: '#E2E8F0',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Baseline" fill="#94A3B8" radius={[4, 4, 0, 0]} maxBarSize={28} />
                <Bar dataKey="With Controls" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* All-Department Impact Summary Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#172554]">
              Department Impact &amp; Defensive Summary
            </h2>
            <p className="text-xs text-[#64748B]">
              Hypothetical consequences explaining why each department may be affected and recommended mitigations.
            </p>
          </div>
          <span className="text-[11px] font-medium text-[#64748B]">
            Hypothetical estimates · Saved locally
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-[#F5F8FC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
                <th className="py-2.5 px-4">Department</th>
                <th className="py-2.5 px-4">Why It May Be Affected</th>
                <th className="py-2.5 px-4">Before / After</th>
                <th className="py-2.5 px-4">Impact Level</th>
                <th className="py-2.5 px-4">Defensive Recommendation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] text-xs">
              {deptImpacts.map((dept) => (
                <tr
                  key={dept.id}
                  onClick={() => setActiveDeptId(dept.id)}
                  className={`cursor-pointer transition-colors hover:bg-[#F5F8FC] ${
                    activeDept?.id === dept.id ? 'bg-[#EFF6FF]/50' : ''
                  }`}
                >
                  <td className="py-3 px-4 font-semibold text-[#172554] whitespace-nowrap">
                    {dept.name}
                    <div className="text-[11px] font-normal text-[#64748B]">{dept.businessService}</div>
                  </td>
                  <td className="py-3 px-4 text-[#475569] max-w-[260px] leading-relaxed">
                    {dept.reason}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-[#172554] whitespace-nowrap">
                    {dept.mitigatedScore < dept.baselineScore ? (
                      <>
                        <span className="text-[#64748B] line-through mr-1.5">{dept.baselineScore}</span>
                        <span className="font-semibold text-[#16A34A]">{dept.mitigatedScore}</span>
                      </>
                    ) : (
                      <span>{dept.baselineScore}/100</span>
                    )}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <SeverityText severity={dept.mitigatedLevel} />
                  </td>
                  <td className="py-3 px-4 text-[#475569] max-w-[240px] leading-relaxed">
                    {dept.recommendedMeasure}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
