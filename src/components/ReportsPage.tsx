import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Download,
  FileJson,
  History,
  Printer,
} from 'lucide-react';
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
import { ALL_SEVERITIES, SEVERITY_COLORS } from '../types';
import { useApp } from '../context/AppContext';
import { computeOrganizationRiskScore, getRiskBand } from '../lib/riskEngine';
import { BrandLogo } from './BrandLogo';
import { SeverityText, StatusText } from './SeverityLabel';

export function ReportsPage() {
  const {
    organizations,
    selectedOrgId,
    setSelectedOrgId,
    threats,
    latestSimulation,
    savedScenarios,
    securityHealth,
    setActivePage,
  } = useApp();

  const [reportScope, setReportScope] = useState<'executive' | 'detailed'>('detailed');
  const [includeSimulation, setIncludeSimulation] = useState(true);

  const focusedOrg = useMemo(
    () =>
      selectedOrgId === 'all'
        ? null
        : organizations.find((o) => o.id === selectedOrgId) ?? null,
    [organizations, selectedOrgId],
  );

  const reportThreats = useMemo(
    () =>
      (focusedOrg
        ? threats.filter((t) => t.organizationId === focusedOrg.id)
        : threats
      ).sort((a, b) => b.riskScore - a.riskScore),
    [threats, focusedOrg],
  );

  const summary = useMemo(() => {
    const total = reportThreats.length;
    const open = reportThreats.filter((t) => t.status !== 'Resolved').length;
    const resolved = total - open;
    const criticalOpen = reportThreats.filter((t) => t.severity === 'Critical' && t.status !== 'Resolved').length;
    const riskScore = computeOrganizationRiskScore(reportThreats);
    const band = getRiskBand(riskScore);
    const topActions = Array.from(
      new Set(reportThreats.slice(0, 6).flatMap((t) => t.recommendedActions)),
    ).slice(0, 6);
    return { total, open, resolved, criticalOpen, riskScore, band, topActions };
  }, [reportThreats]);

  const severityChartData = useMemo(
    () =>
      ALL_SEVERITIES.map((sev) => ({
        name: sev,
        count: reportThreats.filter((t) => t.severity === sev).length,
        color: SEVERITY_COLORS[sev],
      })),
    [reportThreats],
  );

  const generatedDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const headers = [
      'Threat ID',
      'Title',
      'Category',
      'Organization',
      'Detection Date',
      'Severity',
      'Confidence (%)',
      'Risk Score',
      'Status',
    ];
    const escapeCell = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = reportThreats.map((t) => [
      t.id,
      t.title,
      t.category,
      t.organizationName,
      t.detectionDate,
      t.severity,
      t.confidence,
      t.riskScore,
      t.status,
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `darkshield-report-${focusedOrg ? focusedOrg.id : 'all'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    const payload = {
      reportType: reportScope,
      generatedAt: new Date().toISOString(),
      demonstrationNotice:
        'Synthetic demonstration report. Risk scores and simulations are illustrative estimates, not verified real-world threat findings.',
      organization: focusedOrg ?? { name: 'All Monitored Organizations' },
      summary: {
        totalThreats: summary.total,
        openThreats: summary.open,
        resolvedThreats: summary.resolved,
        criticalOpen: summary.criticalOpen,
        illustrativeRiskScore: summary.riskScore,
        riskBand: summary.band.label,
        securityHealthScore: securityHealth.score,
        securityHealthLabel: securityHealth.label,
        incidentActionsCompleted: securityHealth.completedActionsCount,
        incidentActionsTotal: securityHealth.totalActionsCount,
      },
      simulationResults: includeSimulation ? latestSimulation : null,
      savedComparisonScenarios: includeSimulation ? savedScenarios : [],
      threats: reportThreats,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `darkshield-report-${focusedOrg ? focusedOrg.id : 'all'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-panel-in">
      {/* Controls Bar (hidden when printing) */}
      <div className="print-hide flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0D9488] mb-1">
            Executive Documentation · Synthetic Demonstration Output
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#172554]">
            Report Generation
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Preview, print, or export presentation-ready cybersecurity summaries derived from the live dataset.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            value={selectedOrgId}
            onChange={(e) => setSelectedOrgId(e.target.value)}
            aria-label="Select report organization"
            className="h-9 px-2.5 text-xs font-medium bg-white border border-[#E2E8F0] rounded-lg text-[#172554] focus:border-[#2563EB] focus:outline-none"
          >
            <option value="all">All Organizations</option>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>

          <div className="inline-flex p-0.5 bg-white border border-[#E2E8F0] rounded-lg">
            <button
              type="button"
              onClick={() => setReportScope('executive')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                reportScope === 'executive' ? 'bg-[#2563EB] text-white' : 'text-[#475569]'
              }`}
            >
              Executive
            </button>
            <button
              type="button"
              onClick={() => setReportScope('detailed')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                reportScope === 'detailed' ? 'bg-[#2563EB] text-white' : 'text-[#475569]'
              }`}
            >
              Detailed
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCSV}
            className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium text-[#172554] bg-white border border-[#E2E8F0] rounded-lg hover:border-[#2563EB]/50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>

          <button
            type="button"
            onClick={handleExportJSON}
            className="h-9 inline-flex items-center gap-1.5 px-3 text-xs font-medium text-[#172554] bg-white border border-[#E2E8F0] rounded-lg hover:border-[#2563EB]/50 whitespace-nowrap"
          >
            <FileJson className="w-3.5 h-3.5" />
            Export JSON
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="h-9 inline-flex items-center gap-1.5 px-4 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Report Options Toggle */}
      <div className="print-hide flex items-center justify-between gap-4 text-xs text-[#475569] bg-white border border-[#E2E8F0] rounded-lg px-4 py-2.5">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={includeSimulation}
            onChange={(e) => setIncludeSimulation(e.target.checked)}
            className="rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB]"
          />
          <span>Include latest Cyber Risk Time Machine simulation results</span>
        </label>
        {!latestSimulation && (
          <button
            type="button"
            onClick={() => setActivePage('timemachine')}
            className="inline-flex items-center gap-1 text-[#2563EB] font-medium hover:underline whitespace-nowrap"
          >
            <History className="w-3.5 h-3.5" />
            Run a simulation first
          </button>
        )}
      </div>

      {/* Printable Document Container */}
      <article className="print-full bg-white border border-[#E2E8F0] rounded-2xl p-8 sm:p-10 lg:p-12 space-y-8 shadow-sm max-w-5xl mx-auto">
        {/* Document Header */}
        <header className="pb-6 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="space-y-2">
            <BrandLogo />
            <h2 className="text-2xl font-bold text-[#172554] pt-2">
              {reportScope === 'executive'
                ? 'Executive Security Risk Brief'
                : 'Comprehensive Threat Intelligence Report'}
            </h2>
            <p className="text-xs text-[#64748B]">
              Scope: <strong className="text-[#172554]">{focusedOrg ? focusedOrg.name : 'All Monitored Organizations'}</strong> · Generated {generatedDate}
            </p>
          </div>

          <div className="sm:text-right space-y-1">
            <p className="text-xs font-semibold text-[#D97706]">
              Synthetic Demonstration Report
            </p>
            <p className="text-[11px] text-[#64748B] max-w-[240px]">
              Prepared using synthetic records and illustrative scoring. Not verified live intelligence.
            </p>
          </div>
        </header>

        {/* Executive Summary */}
        <section className="space-y-4 print-break-inside-avoid">
          <h3 className="text-base font-bold text-[#172554]">01. Executive Summary</h3>
          <p className="text-sm text-[#475569] leading-relaxed">
            This report summarizes <strong className="text-[#172554] tabular-nums">{summary.total}</strong> deduplicated synthetic threat records for{' '}
            <strong className="text-[#172554]">{focusedOrg ? focusedOrg.name : 'the monitored demonstration portfolio'}</strong>.
            Currently, <strong className="text-[#172554] tabular-nums">{summary.open}</strong> items remain open or under review
            (including <strong className="text-[#DC2626] tabular-nums">{summary.criticalOpen}</strong> active Critical findings), while{' '}
            <strong className="text-[#16A34A] tabular-nums">{summary.resolved}</strong> have been resolved.
            The illustrative composite risk score stands at{' '}
            <strong style={{ color: summary.band.color }} className="tabular-nums">
              {summary.riskScore}/100 ({summary.band.label} risk)
            </strong>.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
            <div className="bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg p-3.5">
              <div className="text-[11px] text-[#64748B]">Detected Records</div>
              <div className="text-xl font-bold text-[#172554] font-mono tabular-nums mt-1">
                {summary.total}
              </div>
            </div>
            <div className="bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg p-3.5">
              <div className="text-[11px] text-[#64748B]">Open / Active</div>
              <div className="text-xl font-bold text-[#EA580C] font-mono tabular-nums mt-1">
                {summary.open}
              </div>
            </div>
            <div className="bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg p-3.5">
              <div className="text-[11px] text-[#64748B]">Health Score</div>
              <div
                className="text-xl font-bold font-mono tabular-nums mt-1"
                style={{ color: securityHealth.color }}
              >
                {securityHealth.score}/100
              </div>
            </div>
            <div className="bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg p-3.5">
              <div className="text-[11px] text-[#64748B]">Actions Completed</div>
              <div className="text-xl font-bold text-[#0D9488] font-mono tabular-nums mt-1">
                {securityHealth.completedActionsCount}/{securityHealth.totalActionsCount}
              </div>
            </div>
            <div className="bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg p-3.5">
              <div className="text-[11px] text-[#64748B]">Risk Index</div>
              <div
                className="text-xl font-bold font-mono tabular-nums mt-1"
                style={{ color: summary.band.color }}
              >
                {summary.riskScore}/100
              </div>
            </div>
          </div>
        </section>

        {/* Organization Details */}
        {focusedOrg && (
          <section className="space-y-3 pt-4 border-t border-[#F1F5F9] print-break-inside-avoid">
            <h3 className="text-base font-bold text-[#172554]">02. Organization Details</h3>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-xs text-[#64748B] block">Domain</span>
                <span className="font-medium text-[#172554]">{focusedOrg.domain}</span>
              </div>
              <div>
                <span className="text-xs text-[#64748B] block">Industry &amp; Region</span>
                <span className="font-medium text-[#172554]">
                  {focusedOrg.industry} · {focusedOrg.region}
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-xs text-[#64748B] block">Monitored Digital Assets</span>
                <span className="font-medium text-[#172554]">
                  {focusedOrg.digitalAssets.join(' · ')}
                </span>
              </div>
            </div>
          </section>
        )}

        {/* Severity Distribution */}
        <section className="space-y-3 pt-4 border-t border-[#F1F5F9] print-break-inside-avoid">
          <h3 className="text-base font-bold text-[#172554]">
            {focusedOrg ? '03.' : '02.'} Threat Severity Distribution
          </h3>
          <div className="h-[190px] w-full bg-[#F5F8FC] border border-[#E2E8F0] rounded-xl p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityChartData} margin={{ top: 4, right: 16, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#172554' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Records" radius={[6, 6, 0, 0]} barSize={46}>
                  {severityChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Risk Simulation Results */}
        {includeSimulation && latestSimulation && (
          <section className="space-y-3 pt-4 border-t border-[#F1F5F9] print-break-inside-avoid">
            <h3 className="text-base font-bold text-[#172554]">
              {focusedOrg ? '04.' : '03.'} Cyber Risk Time Machine Simulation Results
            </h3>
            <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-xl p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-mono font-medium text-[#0D9488]">
                    {latestSimulation.threatId} · {latestSimulation.organizationName}
                  </div>
                  <div className="text-sm font-semibold text-[#172554] mt-0.5">
                    {latestSimulation.threatTitle}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-center">
                    <div className="text-[11px] text-[#64748B]">Original</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-[#DC2626]">
                      {latestSimulation.originalScore}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#64748B]" />
                  <div className="text-center">
                    <div className="text-[11px] text-[#64748B]">Simulated</div>
                    <div className="text-xl font-bold font-mono tabular-nums text-[#0D9488]">
                      {latestSimulation.simulatedScore}
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-[#0D9488] tabular-nums pl-2 border-l border-[#99F6E4]">
                    −{latestSimulation.reductionPercent}%
                  </div>
                </div>
              </div>
              <div className="text-xs text-[#334155]">
                <strong className="text-[#172554]">Selected Preventive Actions:</strong>{' '}
                {latestSimulation.actionTitles.length
                  ? latestSimulation.actionTitles.join(' · ')
                  : 'None selected'}
              </div>
              <p className="text-[11px] text-[#64748B]">
                Risk estimates are illustrative simulations and are not validated predictions of future cyber incidents.
              </p>
            </div>

            {savedScenarios.length > 0 && (
              <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F5F8FC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
                      <th className="py-2 px-4">Saved Scenario</th>
                      <th className="py-2 px-3">Threat</th>
                      <th className="py-2 px-3 text-right">Original</th>
                      <th className="py-2 px-3 text-right">Remaining</th>
                      <th className="py-2 px-4 text-right">Reduction</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {savedScenarios.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2 px-4 font-medium text-[#172554]">{s.label}</td>
                        <td className="py-2 px-3 font-mono text-[#64748B]">{s.threatId}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[#EA580C]">
                          {s.originalScore}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[#0D9488]">
                          {s.simulatedScore}
                        </td>
                        <td className="py-2 px-4 text-right font-mono tabular-nums text-[#16A34A]">
                          −{s.reductionPercent}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* Recommended Preventive Actions */}
        <section className="space-y-3 pt-4 border-t border-[#F1F5F9] print-break-inside-avoid">
          <h3 className="text-base font-bold text-[#172554]">Recommended Preventive Actions</h3>
          <ul className="space-y-2 text-sm text-[#475569]">
            {summary.topActions.map((act, idx) => (
              <li key={act} className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#2563EB] mt-0.5 tabular-nums">
                  0{idx + 1}.
                </span>
                <span>{act}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Detected Threats Table */}
        <section className="space-y-3 pt-4 border-t border-[#F1F5F9]">
          <h3 className="text-base font-bold text-[#172554]">
            {reportScope === 'executive' ? 'Top Priority Synthetic Threats' : 'Complete Synthetic Threat Register'}
          </h3>
          <div className="overflow-x-auto border border-[#E2E8F0] rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F5F8FC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
                  <th className="py-2.5 px-4">ID</th>
                  <th className="py-2.5 px-4">Threat Title</th>
                  <th className="py-2.5 px-4">Severity</th>
                  <th className="py-2.5 px-4 text-right">Risk</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-xs">
                {(reportScope === 'executive' ? reportThreats.slice(0, 8) : reportThreats).map(
                  (t) => (
                    <tr key={t.id}>
                      <td className="py-2.5 px-4 font-mono text-[#172554] tabular-nums whitespace-nowrap">
                        {t.id}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-[#172554]">{t.title}</div>
                        <div className="text-[11px] text-[#64748B]">
                          {t.organizationName} · {t.category} · {t.detectionDate}
                        </div>
                      </td>
                      <td className="py-2.5 px-4">
                        <SeverityText severity={t.severity} />
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold text-[#172554] tabular-nums">
                        {t.riskScore}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusText status={t.status} />
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Clear Demonstration Footer */}
        <footer className="pt-6 border-t border-[#E2E8F0] text-[11px] text-[#64748B] flex flex-col sm:flex-row justify-between gap-2">
          <span>
            Methodology: Rule-based severity, confidence, asset breadth, and category weighting applied to synthetic records.
          </span>
          <span className="font-medium text-[#172554]">
            DarkShield AI · Demonstration Prototype
          </span>
        </footer>
      </article>
    </div>
  );
}
