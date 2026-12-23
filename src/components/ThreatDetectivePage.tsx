import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bot,
  Building2,
  ChevronDown,
  ChevronUp,
  Info,
  Loader2,
  Play,
  RotateCcw,
  ScanSearch,
  Unlink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SEED_RAW_THREATS } from '../data/seedData';
import {
  CorrelatedCluster,
  runThreatCorrelation,
} from '../lib/advancedEngines';
import { ALL_CATEGORIES, ALL_SEVERITIES } from '../types';
import { SeverityText } from './SeverityLabel';
import { SafeMarkdown } from './SafeMarkdown';

const STORAGE_KEY = 'darkshield_detective_rejected_v3';
const RUN_META_KEY = 'darkshield_detective_last_run_v3';

function readRejectedKeys(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function ThreatDetectivePage() {
  const { organizations, selectedOrgId, setSelectedOrgId } = useApp();

  const [rejectedList, setRejectedList] = useState<string[]>(() => readRejectedKeys());
  const [expandedClusters, setExpandedClusters] = useState<Record<string, boolean>>({});
  const [showAllClusters, setShowAllClusters] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [minConfidence, setMinConfidence] = useState<number>(0);
  const [analysisRunning, setAnalysisRunning] = useState(false);
  const [analysisRunKey, setAnalysisRunKey] = useState(0);
  const [lastRunAt, setLastRunAt] = useState<string>(() => {
    try {
      return window.localStorage.getItem(RUN_META_KEY) || '';
    } catch {
      return '';
    }
  });
  const [aiExplanations, setAiExplanations] = useState<
    Record<string, { loading: boolean; text?: string; source?: 'gemini' | 'rule' }>
  >({});

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rejectedList));
    } catch {
      // Ignore storage errors
    }
  }, [rejectedList]);

  const orgNameMap = useMemo(
    () => new Map(organizations.map((org) => [org.id, org.name])),
    [organizations],
  );

  const rejectedSet = useMemo(() => new Set(rejectedList), [rejectedList]);

  const localResult = useMemo(
    () => runThreatCorrelation(SEED_RAW_THREATS, orgNameMap, rejectedSet, selectedOrgId),
    [orgNameMap, rejectedSet, selectedOrgId],
  );

  const [serverResult, setServerResult] = useState<typeof localResult | null>(null);
  const [correlateError, setCorrelateError] = useState<string | null>(null);

  const executeServerCorrelation = (signal?: AbortSignal) => {
    setAnalysisRunning(true);
    setCorrelateError(null);
    return fetch('/api/correlate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        organizationId: selectedOrgId,
        rejectedKeys: rejectedList,
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const err = await res.json().catch(() => null);
          throw new Error(err?.error || 'Threat correlation API error.');
        }
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data?.clusters)) {
          setServerResult({
            clusters: data.clusters,
            originalCount: Number(data.originalCount ?? 0),
            exactDuplicateCount: Number(data.exactDuplicateCount ?? 0),
            relatedGroupedCount: Number(data.relatedGroupedCount ?? 0),
            consolidatedCount: Number(data.consolidatedCount ?? 0),
            reductionPercent: Number(data.reductionPercent ?? 0),
          });
        }
        if (typeof data?.executedAt === 'string') {
          const stamp = new Date(data.executedAt).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });
          setLastRunAt(stamp);
          try {
            window.localStorage.setItem(RUN_META_KEY, stamp);
          } catch {
            // Ignore storage errors
          }
        }
        setAnalysisRunning(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setAnalysisRunning(false);
        setCorrelateError(
          err instanceof Error ? err.message : 'Unable to reach /api/correlate; showing local fallback.',
        );
      });
  };

  useEffect(() => {
    const controller = new AbortController();
    executeServerCorrelation(controller.signal);
    return () => {
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedOrgId, rejectedList, analysisRunKey]);

  const result = serverResult ?? localResult;

  const filteredClusters = useMemo(() => {
    return result.clusters.filter((cluster) => {
      if (categoryFilter !== 'all' && cluster.category !== categoryFilter) return false;
      if (severityFilter !== 'all' && cluster.highestSeverity !== severityFilter) return false;
      if (minConfidence > 0) {
        if (cluster.relatedReports.length === 0) return false;
        if (cluster.avgConfidence < minConfidence) return false;
      }
      return true;
    });
  }, [result.clusters, categoryFilter, severityFilter, minConfidence]);

  const groupedClusters = useMemo(
    () => filteredClusters.filter((c) => c.relatedReports.length > 0),
    [filteredClusters],
  );

  const correlatedIncidentTotal = useMemo(
    () => result.clusters.filter((c) => c.relatedReports.length > 0).length,
    [result.clusters],
  );

  const visibleClusters = showAllClusters
    ? filteredClusters
    : minConfidence > 0
      ? groupedClusters
      : groupedClusters.length > 0
        ? groupedClusters
        : filteredClusters.slice(0, 6);

  const handleRunAnalysis = () => {
    setAnalysisRunKey((k) => k + 1);
  };

  const comparisonData = [
    { stage: 'Original Reports', count: result.originalCount, color: '#94A3B8' },
    { stage: 'Consolidated Alerts', count: result.consolidatedCount, color: '#2563EB' },
  ];

  const rejectMatch = (primaryKey: string, relatedKey: string) => {
    const key = `${primaryKey}::${relatedKey}`;
    setRejectedList((prev) => (prev.includes(key) ? prev : [...prev, key]));
  };

  const restoreRejected = () => {
    setRejectedList([]);
  };

  const toggleExpand = (clusterId: string) => {
    setExpandedClusters((prev) => ({ ...prev, [clusterId]: !prev[clusterId] }));
  };

  const buildRuleBasedClusterExplanation = (cluster: CorrelatedCluster): string => {
    const relatedSummary = cluster.relatedReports
      .map(
        (r) =>
          `- **${r.report.id}** (${r.matchType}, ${r.confidence}% illustrative confidence): ${r.reasons.join('; ')}.`,
      )
      .join('\n');
    return [
      `### Rule-Based Correlation Note — ${cluster.clusterId}`,
      `DarkShield AI grouped **${cluster.relatedReports.length + 1} synthetic report${cluster.relatedReports.length === 0 ? '' : 's'}** under **${cluster.primaryReport.id}** (${cluster.organizationName}) to help reduce triage noise.`,
      relatedSummary || '- No additional reports met the multi-signal threshold.',
      `*(Rule-based explanation generated locally because Gemini AI was unavailable.)*`,
    ].join('\n\n');
  };

  const explainWithGemini = async (cluster: CorrelatedCluster) => {
    setAiExplanations((prev) => ({
      ...prev,
      [cluster.clusterId]: { loading: true },
    }));

    const prompt = [
      `Explain briefly in plain English why these synthetic cybersecurity alert records were grouped together by a rule-based correlator, and what an analyst should double-check before treating them as one incident.`,
      `Primary record: ${cluster.primaryReport.id} - "${cluster.primaryReport.title}" (${cluster.primaryReport.category}, ${cluster.primaryReport.detectionDate}, assets: ${cluster.primaryReport.affectedAssets.join(', ')}).`,
      `Grouped records: ${cluster.relatedReports
        .map(
          (r) =>
            `${r.report.id} "${r.report.title}" (${r.matchType}, confidence ${r.confidence}%, reasons: ${r.reasons.join('; ')})`,
        )
        .join(' | ')}.`,
      `Keep it concise under 120 words with short bullet points. Clarify it is a synthetic demo analysis.`,
    ].join(' ');

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: prompt,
          context: {
            organizationName: cluster.organizationName,
          },
        }),
      });

      if (!response.ok) {
        throw new Error('Assistant unavailable');
      }
      const data = await response.json();
      if (typeof data?.reply === 'string' && data.reply.trim()) {
        setAiExplanations((prev) => ({
          ...prev,
          [cluster.clusterId]: { loading: false, text: data.reply, source: 'gemini' },
        }));
        return;
      }
      throw new Error('Empty reply');
    } catch {
      setAiExplanations((prev) => ({
        ...prev,
        [cluster.clusterId]: {
          loading: false,
          text: buildRuleBasedClusterExplanation(cluster),
          source: 'rule',
        },
      }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0D9488] mb-1">Advanced Security Tools</p>
          <h1 className="text-2xl font-bold tracking-tight text-[#172554]">AI Threat Detective</h1>
          <p className="text-sm text-[#475569] mt-1 max-w-2xl">
            Rule-based correlation and duplicate detection that compares organization IDs, threat categories, overlapping assets, and report dates to reduce alert fatigue.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 text-xs text-[#475569] bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 shrink-0">
          <Info className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
          <span>Rule-based matching · Optional Gemini explanation</span>
        </div>
      </div>

      {/* Filter Row + Run Analysis */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <div>
            <label htmlFor="detective-org" className="block text-xs font-semibold text-[#172554] mb-1.5">
              Organization
            </label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                id="detective-org"
                value={selectedOrgId}
                onChange={(e) => setSelectedOrgId(e.target.value)}
                className="w-full h-9 pl-9 pr-3 text-xs bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:bg-white focus:border-[#2563EB] focus:outline-none"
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

          <div>
            <label htmlFor="detective-cat" className="block text-xs font-semibold text-[#172554] mb-1.5">
              Threat Category
            </label>
            <select
              id="detective-cat"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full h-9 px-3 text-xs bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:bg-white focus:border-[#2563EB] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {ALL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="detective-sev" className="block text-xs font-semibold text-[#172554] mb-1.5">
              Severity
            </label>
            <select
              id="detective-sev"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="w-full h-9 px-3 text-xs bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:bg-white focus:border-[#2563EB] focus:outline-none"
            >
              <option value="all">All Severities</option>
              {ALL_SEVERITIES.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="detective-conf" className="block text-xs font-semibold text-[#172554] mb-1.5">
              Min. Confidence ({minConfidence}%)
            </label>
            <select
              id="detective-conf"
              value={minConfidence}
              onChange={(e) => setMinConfidence(Number(e.target.value))}
              className="w-full h-9 px-3 text-xs bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:bg-white focus:border-[#2563EB] focus:outline-none"
            >
              <option value={0}>Any Confidence</option>
              <option value={65}>65%+ (Related &amp; Duplicate)</option>
              <option value={80}>80%+ (High Confidence)</option>
              <option value={95}>95%+ (Exact Duplicates)</option>
            </select>
          </div>
        </div>

        <div className="pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRunAnalysis}
              disabled={analysisRunning}
              className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {analysisRunning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              Run Analysis
            </button>
            {lastRunAt && (
              <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                Last executed via /api/correlate at {lastRunAt}
              </span>
            )}
            {correlateError && (
              <span className="text-[11px] font-medium text-[#D97706]">
                {correlateError}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAllClusters((v) => !v)}
              className="h-9 px-3.5 text-xs font-medium text-[#172554] bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg hover:border-[#2563EB]/60 whitespace-nowrap"
            >
              {showAllClusters
                ? `Show Correlated Only (${groupedClusters.length})`
                : `Show All Alerts (${filteredClusters.length})`}
            </button>
            {rejectedList.length > 0 && (
              <button
                type="button"
                onClick={restoreRejected}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-medium text-[#2563EB] bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg hover:bg-[#DBEAFE] whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restore {rejectedList.length} Rejected Match{rejectedList.length === 1 ? '' : 'es'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5">
          <div className="text-xs text-[#64748B]">Total Reports Analyzed</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#172554] mt-1">
            {result.originalCount}
          </div>
          <div className="text-[11px] text-[#64748B] mt-0.5">Synthetic records scanned</div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5">
          <div className="text-xs text-[#64748B]">Duplicate Reports Identified</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#DC2626] mt-1">
            {result.exactDuplicateCount}
          </div>
          <div className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
            + {result.relatedGroupedCount} potentially related
          </div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5">
          <div className="text-xs text-[#64748B]">Correlated Incidents</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0D9488] mt-1">
            {correlatedIncidentTotal}
          </div>
          <div className="text-[11px] text-[#64748B] mt-0.5">Multi-record clusters</div>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5">
          <div className="text-xs text-[#64748B]">Consolidated Alerts</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#2563EB] mt-1">
            {result.consolidatedCount}
          </div>
          <div className="text-[11px] text-[#16A34A] font-medium mt-0.5 tabular-nums">
            {result.reductionPercent}% estimated reduction
          </div>
        </div>
      </div>

      {/* Chart + Methodology */}
      <div className="grid xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-5">
          <h2 className="text-base font-semibold text-[#172554]">Before vs. After Consolidation</h2>
          <p className="text-xs text-[#64748B] mb-4">
            Unrelated reports remain separate; you can reject any match below.
          </p>
          <div className="w-full h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 8, right: 16, left: -18, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="stage" tick={{ fill: '#475569', fontSize: 12 }} axisLine={{ stroke: '#E2E8F0' }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={56}>
                  {comparisonData.map((entry) => (
                    <Cell key={entry.stage} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
          <h2 className="text-base font-semibold text-[#172554]">How Rule-Based Correlation Works</h2>
          <div className="grid sm:grid-cols-2 gap-3 text-xs text-[#475569]">
            <div className="p-3.5 rounded-lg bg-[#F5F8FC] border border-[#E2E8F0]">
              <div className="font-semibold text-[#172554] mb-1">1. Organization Match</div>
              Reports must belong to the same fictional organization before any correlation is considered.
            </div>
            <div className="p-3.5 rounded-lg bg-[#F5F8FC] border border-[#E2E8F0]">
              <div className="font-semibold text-[#172554] mb-1">2. Exact Duplicate Check</div>
              Flags duplicate threat IDs, identical normalized titles, or ingested duplicate noise records.
            </div>
            <div className="p-3.5 rounded-lg bg-[#F5F8FC] border border-[#E2E8F0]">
              <div className="font-semibold text-[#172554] mb-1">3. Asset &amp; Category Overlap</div>
              Checks shared affected systems and matching threat categories to calculate an illustrative score.
            </div>
            <div className="p-3.5 rounded-lg bg-[#F5F8FC] border border-[#E2E8F0]">
              <div className="font-semibold text-[#172554] mb-1">4. Analyst Review Control</div>
              Every grouped report can be inspected and rejected individually if it belongs to a separate incident.
            </div>
          </div>
        </div>
      </div>

      {/* Cluster Review List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#172554]">
            {showAllClusters
              ? `All Consolidated Alerts (${result.clusters.length})`
              : groupedClusters.length > 0
                ? `Correlated Alert Groups (${groupedClusters.length})`
                : 'Sample Standalone Alerts'}
          </h2>
          <span className="text-xs text-[#64748B]">
            Confidence percentages are illustrative rule weights.
          </span>
        </div>

        {visibleClusters.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center">
            <ScanSearch className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#172554]">No correlated clusters found</p>
            <p className="text-xs text-[#64748B] mt-1">
              Try selecting All Organizations or restoring rejected matches.
            </p>
          </div>
        ) : (
          visibleClusters.map((cluster) => {
            const isExpanded = Boolean(expandedClusters[cluster.clusterId]) || cluster.relatedReports.length > 0;
            const aiState = aiExplanations[cluster.clusterId];

            return (
              <div
                key={cluster.clusterId}
                className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden"
              >
                <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="text-xs font-mono font-semibold text-[#2563EB]">
                        {cluster.clusterId}
                      </span>
                      <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                      <SeverityText severity={cluster.highestSeverity} />
                      <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                      <span className="text-xs font-medium text-[#475569]">
                        {cluster.organizationName}
                      </span>
                      <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                      <span className="text-xs text-[#64748B]">{cluster.category}</span>
                    </div>
                    <h3 className="text-sm sm:text-base font-semibold text-[#172554]">
                      {cluster.primaryReport.title}
                    </h3>
                    <div className="text-xs text-[#64748B] font-mono tabular-nums">
                      Primary: {cluster.primaryReport.id} · {cluster.primaryReport.detectionDate} ·{' '}
                      {cluster.relatedReports.length > 0
                        ? `${cluster.relatedReports.length + 1} reports grouped · Avg. confidence ${cluster.avgConfidence}%`
                        : 'Standalone alert (no correlated duplicates)'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {cluster.relatedReports.length > 0 && (
                      <button
                        type="button"
                        onClick={() => explainWithGemini(cluster)}
                        disabled={aiState?.loading}
                        className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-[#0D9488] bg-[#F0FDFA] border border-[#99F6E4] rounded-lg hover:bg-[#CCFBF1] disabled:opacity-60 whitespace-nowrap"
                      >
                        {aiState?.loading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Bot className="w-3.5 h-3.5" />
                        )}
                        {aiState?.text ? 'Refresh AI Explanation' : 'Explain with Gemini'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleExpand(cluster.clusterId)}
                      className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-[#475569] bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg hover:text-[#172554]"
                    >
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      {isExpanded ? 'Hide' : 'Inspect'}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-[#F1F5F9] bg-[#F5F8FC]/60 p-5 space-y-4">
                    {/* Primary report summary */}
                    <div className="bg-white border border-[#E2E8F0] rounded-lg p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#2563EB]">
                          Primary Anchor Report · {cluster.primaryReport.id}
                        </span>
                        <span className="text-[11px] font-mono text-[#64748B]">
                          {cluster.primaryReport.sourceFeed}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] leading-relaxed">
                        {cluster.primaryReport.summary}
                      </p>
                      <div className="text-[11px] text-[#64748B] mt-2 font-mono">
                        Assets: {cluster.primaryReport.affectedAssets.join(', ')}
                      </div>
                    </div>

                    {/* Related grouped reports */}
                    {cluster.relatedReports.length > 0 && (
                      <div className="space-y-2.5">
                        {cluster.relatedReports.map((rel) => (
                          <div
                            key={rel.report.recordKey}
                            className="bg-white border border-[#E2E8F0] rounded-lg p-4 flex flex-col md:flex-row md:items-start justify-between gap-4"
                          >
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <span
                                  className="text-xs font-semibold"
                                  style={{
                                    color: rel.matchType === 'Exact Duplicate' ? '#DC2626' : '#0D9488',
                                  }}
                                >
                                  {rel.matchType}
                                </span>
                                <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                                <span className="text-xs font-mono text-[#172554] font-semibold">
                                  {rel.report.id}
                                </span>
                                <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                                <span className="text-xs font-mono text-[#64748B] tabular-nums">
                                  {rel.confidence}% illustrative confidence
                                </span>
                              </div>
                              <div className="text-sm font-medium text-[#172554]">
                                {rel.report.title}
                              </div>
                              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#475569]">
                                {rel.reasons.map((reason) => (
                                  <li key={reason}>· {reason}</li>
                                ))}
                              </ul>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                rejectMatch(cluster.primaryReport.recordKey, rel.report.recordKey)
                              }
                              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-[#475569] bg-white border border-[#E2E8F0] rounded-lg hover:text-[#DC2626] hover:border-[#FCA5A5] shrink-0 whitespace-nowrap"
                            >
                              <Unlink className="w-3.5 h-3.5" />
                              Reject Match
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Optional AI Explanation */}
                    {aiState?.text && (
                      <div className="bg-white border border-[#99F6E4] rounded-lg p-4">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-xs font-semibold text-[#0F766E]">
                            {aiState.source === 'gemini'
                              ? 'AI Explanation (Gemini — separate from rule-based matching)'
                              : 'Rule-Based Fallback Explanation (Gemini unavailable)'}
                          </span>
                        </div>
                        <SafeMarkdown content={aiState.text} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
