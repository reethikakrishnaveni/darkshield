import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  History,
  Loader2,
  Server,
  ShieldAlert,
  X,
} from 'lucide-react';
import { ALL_STATUSES, InvestigationStatus } from '../types';
import { useApp } from '../context/AppContext';
import { getRiskBand } from '../lib/riskEngine';
import { SeverityText } from './SeverityLabel';
import { IncidentChecklistCard } from './IncidentChecklistCard';

export function ThreatDetailPanel() {
  const {
    selectedThreat,
    setSelectedThreatId,
    updateThreatStatus,
    openThreatInTimeMachine,
    setActivePage,
  } = useApp();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedThreat) {
        setSelectedThreatId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedThreat, setSelectedThreatId]);

  const [serverRisk, setServerRisk] = useState<{
    riskScore: number;
    loading: boolean;
    error: string | null;
  }>({ riskScore: 0, loading: false, error: null });

  useEffect(() => {
    if (!selectedThreat) return;
    const controller = new AbortController();
    let active = true;
    setServerRisk({ riskScore: selectedThreat.riskScore, loading: true, error: null });

    fetch('/api/risk-score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ threatId: selectedThreat.id }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const err = await res.json().catch(() => null);
          throw new Error(err?.error || 'Risk score API error.');
        }
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setServerRisk({
          riskScore: Number.isFinite(Number(data?.riskScore))
            ? Number(data.riskScore)
            : selectedThreat.riskScore,
          loading: false,
          error: null,
        });
      })
      .catch((err) => {
        if (!active || (err instanceof DOMException && err.name === 'AbortError')) return;
        setServerRisk({
          riskScore: selectedThreat.riskScore,
          loading: false,
          error: 'Local fallback',
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedThreat]);

  if (!selectedThreat) return null;

  const displayScore = serverRisk.riskScore || selectedThreat.riskScore;
  const band = getRiskBand(displayScore);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="threat-panel-title">
      <div
        className="fixed inset-0 bg-[#172554]/20 backdrop-blur-[1px] transition-opacity"
        onClick={() => setSelectedThreatId(null)}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-xl bg-white h-full border-l border-[#E2E8F0] shadow-xl flex flex-col animate-panel-in">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E2E8F0] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mb-2">
              <span className="font-mono font-medium text-[#172554] tabular-nums">
                {selectedThreat.id}
              </span>
              <span aria-hidden="true">·</span>
              <span>{selectedThreat.category}</span>
              <span aria-hidden="true">·</span>
              <SeverityText severity={selectedThreat.severity} />
            </div>
            <h2
              id="threat-panel-title"
              className="text-lg font-semibold text-[#172554] leading-snug"
            >
              {selectedThreat.title}
            </h2>
            <p className="text-xs text-[#64748B] mt-1.5">
              {selectedThreat.organizationName} · Detected {selectedThreat.detectionDate} at {selectedThreat.detectionTime} · {selectedThreat.sourceFeed}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedThreatId(null)}
            className="p-2 rounded-lg text-[#64748B] hover:text-[#172554] hover:bg-[#F5F8FC] transition-colors shrink-0"
            aria-label="Close threat details panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Risk Assessment Summary */}
          <div className="pb-5 border-b border-[#E2E8F0]">
            <div className="flex items-center justify-between gap-4 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-[#172554]">Risk Assessment</h3>
                <p className="text-xs text-[#64748B] mt-0.5 flex items-center gap-1.5">
                  {serverRisk.loading ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin text-[#2563EB]" />
                      Scoring via /api/risk-score…
                    </>
                  ) : serverRisk.error ? (
                    'Rule-based score from synthetic attributes (local fallback)'
                  ) : (
                    'Calculated via /api/risk-score · Synthetic in-memory estimate'
                  )}
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold tabular-nums leading-none" style={{ color: band.color }}>
                  {displayScore}
                  <span className="text-sm font-normal text-[#64748B]">/100</span>
                </div>
                <div className="text-xs font-medium mt-1" style={{ color: band.color }}>
                  {band.label} risk · {selectedThreat.confidence}% confidence
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#F1F5F9]">
              <div>
                <div className="text-[11px] text-[#64748B]">Severity Base</div>
                <div className="text-sm font-semibold text-[#172554] font-mono tabular-nums mt-0.5">
                  {selectedThreat.riskBreakdown.severityBase}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Confidence Adj.</div>
                <div className="text-sm font-semibold text-[#172554] font-mono tabular-nums mt-0.5">
                  +{selectedThreat.riskBreakdown.confidenceFactor}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Asset Breadth</div>
                <div className="text-sm font-semibold text-[#172554] font-mono tabular-nums mt-0.5">
                  +{selectedThreat.riskBreakdown.assetExposureFactor}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Category Weight</div>
                <div className="text-sm font-semibold text-[#172554] font-mono tabular-nums mt-0.5">
                  +{selectedThreat.riskBreakdown.categoryWeight}
                </div>
              </div>
            </div>
          </div>

          {/* Investigation Status */}
          <div className="pb-5 border-b border-[#E2E8F0]">
            <label
              htmlFor="panel-status-select"
              className="block text-sm font-semibold text-[#172554] mb-2"
            >
              Investigation Status
            </label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_STATUSES.map((status: InvestigationStatus) => {
                const active = selectedThreat.status === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => updateThreatStatus(selectedThreat.id, status)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'bg-white text-[#475569] border-[#E2E8F0] hover:border-[#2563EB]/50 hover:text-[#172554]'
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Threat Summary */}
          <div>
            <h3 className="text-sm font-semibold text-[#172554] mb-1.5">Threat Summary</h3>
            <p className="text-sm text-[#475569] leading-relaxed">{selectedThreat.summary}</p>
          </div>

          {/* Potential Impact */}
          <div>
            <h3 className="text-sm font-semibold text-[#172554] mb-1.5 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-[#EA580C]" />
              Potential Organizational Impact
            </h3>
            <p className="text-sm text-[#475569] leading-relaxed">
              {selectedThreat.potentialImpact}
            </p>
            <p className="text-xs text-[#64748B] mt-2">
              <span className="font-medium text-[#172554]">Match rationale:</span>{' '}
              {selectedThreat.relevanceReason}
            </p>
          </div>

          {/* Affected Assets */}
          <div>
            <h3 className="text-sm font-semibold text-[#172554] mb-2 flex items-center gap-1.5">
              <Server className="w-4 h-4 text-[#0D9488]" />
              Affected Digital Assets
            </h3>
            <ul className="divide-y divide-[#F1F5F9] border-t border-b border-[#E2E8F0]">
              {selectedThreat.affectedAssets.map((asset) => (
                <li key={asset} className="py-2 text-sm text-[#172554] font-medium">
                  {asset}
                </li>
              ))}
            </ul>
          </div>

          {/* Automatic Incident Response Plan Checklist */}
          <div>
            <IncidentChecklistCard threat={selectedThreat} compact />
            <p className="text-[11px] text-[#64748B] mt-2">
              Checklist progress saves in local browser storage and updates the Company Security Health Score. Actions here are simulated tracking steps and do not alter external systems.
            </p>
          </div>

          <p className="text-xs text-[#64748B] pt-2 border-t border-[#E2E8F0]">
            Synthetic demonstration record. No real stolen credentials or personal information are displayed.
          </p>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-[#E2E8F0] bg-[#F5F8FC] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              openThreatInTimeMachine(selectedThreat.id);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
          >
            <History className="w-4 h-4" />
            Open in Risk Time Machine
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const id = selectedThreat.id;
              openThreatInTimeMachine(id);
              setActivePage('assistant');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-[#172554] bg-white border border-[#E2E8F0] rounded-lg hover:border-[#2563EB]/50 transition-colors whitespace-nowrap"
          >
            <Bot className="w-4 h-4 text-[#0D9488]" />
            Ask Assistant
          </button>
        </div>
      </aside>
    </div>
  );
}
