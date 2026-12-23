import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Gauge,
  GitBranch,
  History,
  IndianRupee,
  Info,
  ScanSearch,
  ShieldAlert,
} from 'lucide-react';
import {
  Area,
  AreaChart,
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
import { ALL_CATEGORIES, ALL_SEVERITIES, SEVERITY_COLORS, ThreatSeverity } from '../types';
import { useApp } from '../context/AppContext';
import { computeOrganizationRiskScore, getRiskBand } from '../lib/riskEngine';
import { RiskGauge } from '../components/RiskGauge';
import { SeverityText, StatusText } from '../components/SeverityLabel';

type TimeRange = '30d' | '14d' | '7d';

const REFERENCE_DATE = new Date('2026-12-22T23:59:59Z').getTime();

export function OverviewPage() {
  const {
    orgThreats,
    threats,
    organizations,
    selectedOrgId,
    selectedOrganization,
    setSelectedOrgId,
    setSelectedThreatId,
    navigateToFilteredThreats,
    setActivePage,
    setAlertsSubView,
    securityHealth,
    notificationSettings,
  } = useApp();

  const [timeRange, setTimeRange] = useState<TimeRange>('30d');
  const [showFormula, setShowFormula] = useState(false);

  const scopedThreats = useMemo(() => {
    const days = timeRange === '7d' ? 7 : timeRange === '14d' ? 14 : 30;
    const cutoff = REFERENCE_DATE - days * 86400000;
    return orgThreats.filter((t) => new Date(`${t.detectionDate}T12:00:00Z`).getTime() >= cutoff);
  }, [orgThreats, timeRange]);

  const metrics = useMemo(() => {
    const total = scopedThreats.length;
    const critical = scopedThreats.filter((t) => t.severity === 'Critical' && t.status !== 'Resolved').length;
    const totalCritical = scopedThreats.filter((t) => t.severity === 'Critical').length;
    const resolved = scopedThreats.filter((t) => t.status === 'Resolved').length;
    const riskScore = computeOrganizationRiskScore(scopedThreats);
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
    return { total, critical, totalCritical, resolved, riskScore, resolutionRate };
  }, [scopedThreats]);

  const riskBand = getRiskBand(metrics.riskScore);

  const timelineData = useMemo(() => {
    const buckets = new Map<string, { label: string; date: string; total: number; priority: number }>();
    const days = timeRange === '7d' ? 7 : timeRange === '14d' ? 14 : 30;
    const step = timeRange === '30d' ? 3 : 1;

    for (let i = days - 1; i >= 0; i -= step) {
      const d = new Date(REFERENCE_DATE - i * 86400000);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
      buckets.set(iso, { label, date: iso, total: 0, priority: 0 });
    }

    const keys = Array.from(buckets.keys()).sort();

    for (const threat of scopedThreats) {
      // Assign each record to nearest bucket key <= detectionDate
      let chosen = keys[0];
      for (const k of keys) {
        if (k <= threat.detectionDate) chosen = k;
      }
      if (!chosen) continue;
      const entry = buckets.get(chosen);
      if (!entry) continue;
      entry.total += 1;
      if (threat.severity === 'Critical' || threat.severity === 'High') {
        entry.priority += 1;
      }
    }

    return keys.map((k) => buckets.get(k)!);
  }, [scopedThreats, timeRange]);

  const severityDistribution = useMemo(
    () =>
      ALL_SEVERITIES.map((sev: ThreatSeverity) => ({
        name: sev,
        value: scopedThreats.filter((t) => t.severity === sev).length,
        color: SEVERITY_COLORS[sev],
      })),
    [scopedThreats],
  );

  const categoryBreakdown = useMemo(
    () =>
      ALL_CATEGORIES.map((category) => ({
        category,
        shortName:
          category === 'Credential Exposure'
            ? 'Credentials'
            : category === 'Sensitive Data Leaks'
              ? 'Data Leaks'
              : category === 'Phishing Reports'
                ? 'Phishing'
                : category === 'Malware Reports'
                  ? 'Malware'
                  : 'Suspicious',
        count: scopedThreats.filter((t) => t.category === category).length,
      })),
    [scopedThreats],
  );

  const orgOverview = useMemo(
    () =>
      organizations.map((org) => {
        const list = threats.filter((t) => t.organizationId === org.id);
        const open = list.filter((t) => t.status !== 'Resolved').length;
        const critical = list.filter((t) => t.severity === 'Critical' && t.status !== 'Resolved').length;
        const score = computeOrganizationRiskScore(list);
        return {
          ...org,
          open,
          critical,
          score,
          band: getRiskBand(score),
        };
      }),
    [organizations, threats],
  );

  const recentAlerts = useMemo(() => scopedThreats.slice(0, 6), [scopedThreats]);

  return (
    <div className="space-y-6 animate-panel-in">
      {/* Header Row with Personalized Company Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mb-1">
            <span>
              {selectedOrganization ? `${selectedOrganization.name} · ${selectedOrganization.industry}` : 'All Monitored Organizations'}
            </span>
            {notificationSettings.showDemoBanner && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#0D9488] font-medium">
                  Demonstration mode — not secure authentication
                </span>
              </>
            )}
          </div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#172554]">
            {selectedOrganization ? `${selectedOrganization.name} Dashboard` : 'Welcome back, Ananya'}
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Personalized security summary, health score, and threat trends calculated from synthetic records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Personalized Company Dropdown */}
          <div className="inline-flex items-center gap-2 h-10 px-3 bg-white border border-[#E2E8F0] rounded-lg">
            <Building2 className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
            <select
              value={selectedOrgId}
              onChange={(e) => setSelectedOrgId(e.target.value)}
              aria-label="Switch company dashboard (demonstration mode)"
              className="text-xs font-semibold text-[#172554] bg-transparent focus:outline-none cursor-pointer max-w-[180px] truncate"
            >
              <option value="all">All Companies (Portfolio)</option>
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
          </div>

          {/* Segmented Timeframe Filter */}
          <div className="inline-flex items-center p-1 bg-white border border-[#E2E8F0] rounded-lg h-10">
            {(
              [
                { id: '7d', label: '7 Days' },
                { id: '14d', label: '14 Days' },
                { id: '30d', label: '30 Days' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTimeRange(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  timeRange === opt.id
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#475569] hover:text-[#172554]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setActivePage('timemachine')}
            className="h-10 inline-flex items-center gap-2 px-3.5 text-xs font-semibold text-[#172554] bg-white border border-[#E2E8F0] rounded-lg hover:border-[#2563EB]/60 hover:text-[#2563EB] transition-colors whitespace-nowrap"
          >
            <History className="w-4 h-4 text-[#0D9488]" />
            Risk Time Machine
          </button>
        </div>
      </div>

      {/* 4 Compact Summary KPI Cards */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#64748B]">Total Threats Detected</p>
            <p className="text-3xl font-bold text-[#172554] tabular-nums mt-2 leading-none">
              {metrics.total}
            </p>
            <p className="text-xs text-[#64748B] mt-2">
              {timeRange === '7d' ? 'Last 7 days' : timeRange === '14d' ? 'Last 14 days' : 'Last 30 days'} · Deduplicated
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#64748B]">Critical Threats</p>
            <p className="text-3xl font-bold text-[#DC2626] tabular-nums mt-2 leading-none">
              {metrics.critical}
            </p>
            <p className="text-xs text-[#64748B] mt-2">
              Active open · {metrics.totalCritical} total in range
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
            <AlertOctagon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#64748B]">Organization Risk Score</p>
            <p
              className="text-3xl font-bold tabular-nums mt-2 leading-none"
              style={{ color: riskBand.color }}
            >
              {metrics.riskScore}
              <span className="text-base font-normal text-[#94A3B8]">/100</span>
            </p>
            <p className="text-xs text-[#64748B] mt-2">
              {riskBand.label} risk · Illustrative index
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#F0FDFA] text-[#0D9488] flex items-center justify-center shrink-0">
            <Gauge className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#64748B]">Resolved Threats</p>
            <p className="text-3xl font-bold text-[#16A34A] tabular-nums mt-2 leading-none">
              {metrics.resolved}
            </p>
            <p className="text-xs text-[#64748B] mt-2 tabular-nums">
              {metrics.resolutionRate}% of threats in range
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#F0FDF4] text-[#16A34A] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Company Security Health Score (Version 2.0) */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6">
        <div className="grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-3 flex flex-col items-center justify-center lg:border-r lg:border-[#E2E8F0] lg:pr-6">
            <RiskGauge
              score={securityHealth.score}
              size={168}
              strokeWidth={13}
              overrideColor={securityHealth.color}
              label={`${securityHealth.label} health`}
              subtitle="Higher score indicates stronger demo posture"
            />
          </div>

          <div className="lg:col-span-9 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#0D9488]">
                  Illustrative Health Index
                </p>
                <h2 className="text-lg font-bold text-[#172554] mt-0.5">
                  Company Security Health Score
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Updates dynamically as findings are resolved or incident response checklist actions are completed for{' '}
                  <strong className="text-[#172554]">
                    {selectedOrganization ? selectedOrganization.name : 'all monitored companies'}
                  </strong>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowFormula((s) => !s)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#475569] bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg hover:text-[#172554] transition-colors whitespace-nowrap"
                >
                  <Info className="w-3.5 h-3.5" />
                  {showFormula ? 'Hide calculation' : 'How it is calculated'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAlertsSubView('playbooks');
                    setActivePage('alerts');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  Incident Response Plans
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4 pt-3 border-t border-[#F1F5F9]">
              <div>
                <div className="text-xs text-[#64748B]">Unresolved Threats</div>
                <div className="text-xl font-bold font-mono text-[#EA580C] tabular-nums mt-0.5">
                  {securityHealth.unresolvedCount}
                  <span className="text-xs font-normal text-[#64748B] ml-1.5">
                    ({securityHealth.criticalOpenCount} Critical)
                  </span>
                </div>
              </div>
              <div>
                <div className="text-xs text-[#64748B]">Completed Preventive Actions</div>
                <div className="text-xl font-bold font-mono text-[#0D9488] tabular-nums mt-0.5">
                  {securityHealth.completedActionsCount}
                  <span className="text-xs font-normal text-[#64748B]">
                    /{securityHealth.totalActionsCount}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-xs text-[#64748B]">Resolved Findings</div>
                <div className="text-xl font-bold font-mono text-[#16A34A] tabular-nums mt-0.5">
                  {securityHealth.resolvedCount}
                  <span className="text-xs font-normal text-[#64748B] ml-1">closed</span>
                </div>
              </div>
            </div>

            {showFormula && (
              <div className="bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg px-4 py-3 text-xs text-[#475569] space-y-1.5 animate-panel-in">
                <div className="font-semibold text-[#172554]">
                  Demonstration Score Formula (Illustrative Only)
                </div>
                <p className="font-mono text-[11px] text-[#172554] tabular-nums">
                  Base ({securityHealth.baseScore}) − Unresolved Penalty ({securityHealth.unresolvedPenalty}) − Severity Penalty ({securityHealth.criticalPenalty}) + Resolution Credit ({securityHealth.resolvedBonus}) + Checklist Progress ({securityHealth.checklistBonus}) = {securityHealth.score}/100
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Completing checklist steps or resolving alerts immediately recalculates this demonstration score. It is not a validated audit or live security rating.
                </p>
              </div>
            )}

            <div className="pt-2 border-t border-[#F1F5F9]">
              <div className="text-xs font-semibold text-[#172554] mb-1.5">
                Priority Security Recommendations
              </div>
              <ul className="grid sm:grid-cols-3 gap-3 text-xs text-[#475569]">
                {securityHealth.recommendations.map((rec, idx) => (
                  <li key={rec} className="flex items-start gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[#2563EB] mt-0.5 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span className="leading-relaxed">{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Version 3.0 Advanced Security Tools Quick Access */}
      <section className="grid md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => setActivePage('domino')}
          className="text-left bg-white border border-[#E2E8F0] rounded-xl p-5 hover:border-[#2563EB]/60 hover:shadow-sm transition-all flex flex-col justify-between group"
        >
          <div>
            <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mb-3">
              <GitBranch className="w-[18px] h-[18px]" />
            </div>
            <h3 className="text-sm font-semibold text-[#172554] group-hover:text-[#2563EB] transition-colors">
              Cyber Domino Effect
            </h3>
            <p className="text-xs text-[#475569] mt-1 leading-relaxed">
              Visualize how a synthetic threat could affect Finance, HR, Customer Data, IT Infrastructure, and Operations.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
            Launch tool
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActivePage('detective')}
          className="text-left bg-white border border-[#E2E8F0] rounded-xl p-5 hover:border-[#0D9488]/60 hover:shadow-sm transition-all flex flex-col justify-between group"
        >
          <div>
            <div className="w-9 h-9 rounded-lg bg-[#F0FDFA] text-[#0D9488] flex items-center justify-center mb-3">
              <ScanSearch className="w-[18px] h-[18px]" />
            </div>
            <h3 className="text-sm font-semibold text-[#172554] group-hover:text-[#0D9488] transition-colors">
              AI Threat Detective
            </h3>
            <p className="text-xs text-[#475569] mt-1 leading-relaxed">
              Run rule-based duplicate detection and correlation to group related synthetic reports into consolidated incidents.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488]">
            Run analysis
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActivePage('budget')}
          className="text-left bg-white border border-[#E2E8F0] rounded-xl p-5 hover:border-[#2563EB]/60 hover:shadow-sm transition-all flex flex-col justify-between group"
        >
          <div>
            <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mb-3">
              <IndianRupee className="w-[18px] h-[18px]" />
            </div>
            <h3 className="text-sm font-semibold text-[#172554] group-hover:text-[#2563EB] transition-colors">
              Security Budget Planner
            </h3>
            <p className="text-xs text-[#475569] mt-1 leading-relaxed">
              Allocate an illustrative INR budget across six security categories, compare scenarios, and export your plan.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB]">
            Plan budget
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
      </section>

      {/* Primary Chart Row: Timeline + Severity Distribution */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#172554]">Threat Activity Timeline</h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Volume of detected records vs. Critical and High priority findings
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#64748B] shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#2563EB]" />
                All
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0D9488]" />
                Critical / High
              </span>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData} margin={{ top: 6, right: 12, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="fillTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="fillPriority" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#172554',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="All Detected"
                  stroke="#2563EB"
                  strokeWidth={2}
                  fill="url(#fillTotal)"
                />
                <Area
                  type="monotone"
                  dataKey="priority"
                  name="Critical & High"
                  stroke="#0D9488"
                  strokeWidth={2}
                  fill="url(#fillPriority)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#172554]">Threat Severity Distribution</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Click any severity to filter Threat Intelligence
            </p>
          </div>

          <div className="h-[180px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={severityDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={2}
                  onClick={(entry) => {
                    if (entry?.name) {
                      navigateToFilteredThreats({ severity: entry.name });
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                >
                  {severityDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} stroke="#FFFFFF" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#172554',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-3 border-t border-[#F1F5F9] mt-auto">
            {severityDistribution.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => navigateToFilteredThreats({ severity: item.name })}
                className="flex items-center justify-between text-xs hover:text-[#172554] transition-colors py-0.5"
              >
                <span className="inline-flex items-center gap-2 text-[#475569]">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-mono font-semibold text-[#172554] tabular-nums">
                  {item.value}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Secondary Row: Org Security Overview + Threat Category Breakdown */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#172554]">Organization Security Overview</h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Select an organization to scope the dashboard
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('organizations')}
              className="text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
            >
              Manage all
            </button>
          </div>

          <div className="divide-y divide-[#F1F5F9]">
            {orgOverview.map((org) => {
              const isSelected = selectedOrganization?.id === org.id;
              return (
                <button
                  key={org.id}
                  type="button"
                  onClick={() => setSelectedOrgId(isSelected ? 'all' : org.id)}
                  className={`w-full text-left py-3 px-2 -mx-2 rounded-lg transition-colors hover:bg-[#F5F8FC] ${
                    isSelected ? 'bg-[#EFF6FF]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-1.5">
                    <div className="min-w-0">
                      <span className="text-sm font-semibold text-[#172554] truncate block">
                        {org.name}
                      </span>
                      <span className="text-xs text-[#64748B]">
                        {org.industry} · {org.open} open · {org.critical} critical
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className="text-sm font-bold font-mono tabular-nums"
                        style={{ color: org.band.color }}
                      >
                        {org.score}
                      </span>
                      <span className="text-[11px] text-[#94A3B8]">/100</span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${org.score}%`,
                        backgroundColor: org.band.color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#172554]">Threat Category Breakdown</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Distribution across the five monitored synthetic categories
            </p>
          </div>

          <div className="h-[260px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryBreakdown}
                layout="vertical"
                margin={{ top: 0, right: 18, left: 10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  width={90}
                  tick={{ fontSize: 12, fill: '#172554' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F5F8FC' }}
                  formatter={(value) => [`${value} records`, 'Count']}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#172554',
                  }}
                />
                <Bar
                  dataKey="count"
                  radius={[0, 6, 6, 0]}
                  barSize={24}
                  onClick={(entry) => {
                    const cat = (entry?.payload as { category?: string } | undefined)?.category;
                    if (cat) {
                      navigateToFilteredThreats({ category: cat });
                    }
                  }}
                  className="cursor-pointer"
                >
                  {categoryBreakdown.map((entry, idx) => (
                    <Cell
                      key={entry.category}
                      fill={idx % 2 === 0 ? '#2563EB' : '#0D9488'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Threat Alerts */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#172554]">Recent Threat Alerts</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Click any row to inspect details and launch risk simulation
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateToFilteredThreats()}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
          >
            View all threats
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentAlerts.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">
            No threat records found for this organization and timeframe.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F5F8FC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
                  <th className="py-2.5 px-6">Threat ID</th>
                  <th className="py-2.5 px-4">Threat Title</th>
                  <th className="py-2.5 px-4">Organization</th>
                  <th className="py-2.5 px-4">Severity</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-6 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {recentAlerts.map((alert) => (
                  <tr
                    key={alert.id}
                    onClick={() => setSelectedThreatId(alert.id)}
                    className="hover:bg-[#F5F8FC] transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-6 font-mono text-xs font-medium text-[#172554] tabular-nums whitespace-nowrap">
                      {alert.id}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#172554] max-w-[320px] truncate">
                      {alert.title}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#475569] whitespace-nowrap">
                      {alert.organizationName}
                    </td>
                    <td className="py-3 px-4">
                      <SeverityText severity={alert.severity} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusText status={alert.status} />
                    </td>
                    <td className="py-3 px-6 text-right font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                      {alert.detectionDate}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
