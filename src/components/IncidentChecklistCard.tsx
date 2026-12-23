import React from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
} from 'lucide-react';
import { ThreatRecord } from '../types';
import { useApp } from '../context/AppContext';
import { getChecklistProgress } from '../lib/incidentPlaybooks';
import { SeverityText, StatusText } from './SeverityLabel';

interface IncidentChecklistCardProps {
  threat: ThreatRecord;
  compact?: boolean;
}

export function IncidentChecklistCard({
  threat,
  compact = false,
}: IncidentChecklistCardProps) {
  const {
    checklistProgress,
    toggleChecklistStep,
    completeAllChecklistSteps,
    resetChecklistForThreat,
    updateThreatStatus,
  } = useApp();

  // If the threat is already marked Resolved, treat steps as complete in UI display unless unchecked manually
  const completedIds =
    threat.status === 'Resolved'
      ? getChecklistProgress(threat).steps.map((s) => s.id)
      : checklistProgress[threat.id] ?? [];

  const progress = getChecklistProgress(threat, completedIds);

  const phaseColor = (phase: string) => {
    if (phase === 'Contain') return '#DC2626';
    if (phase === 'Verify') return '#2563EB';
    if (phase === 'Remediate') return '#0D9488';
    return '#64748B';
  };

  return (
    <div
      className={`bg-white border border-[#E2E8F0] rounded-xl ${
        compact ? 'p-4' : 'p-5'
      } space-y-4`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mb-1">
            <span className="font-mono font-medium text-[#172554] tabular-nums">
              {threat.id}
            </span>
            <span aria-hidden="true">·</span>
            <span>{threat.category}</span>
            <span aria-hidden="true">·</span>
            <SeverityText severity={threat.severity} />
            <span aria-hidden="true">·</span>
            <StatusText status={threat.status} />
          </div>
          <h3 className={`${compact ? 'text-sm' : 'text-base'} font-semibold text-[#172554] flex items-center gap-2`}>
            <ClipboardCheck className="w-4 h-4 text-[#0D9488] shrink-0" />
            <span className="truncate">
              {compact ? 'Automatic Incident Response Plan' : threat.title}
            </span>
          </h3>
          {!compact && (
            <p className="text-xs text-[#64748B] mt-0.5">
              {threat.organizationName} · Generated defensive checklist for {threat.category}
            </p>
          )}
        </div>

        <div className="text-left sm:text-right shrink-0">
          <div className="text-lg font-bold font-mono text-[#172554] tabular-nums leading-none">
            {progress.percent}%
          </div>
          <div className="text-[11px] text-[#64748B] mt-1 tabular-nums">
            {progress.completedCount} of {progress.totalCount} actions done
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${progress.percent}%`,
            backgroundColor: progress.isComplete ? '#16A34A' : '#2563EB',
          }}
        />
      </div>

      {/* Checklist Steps */}
      <ul className="divide-y divide-[#F1F5F9] border-t border-b border-[#E2E8F0]">
        {progress.steps.map((step) => {
          const checked = completedIds.includes(step.id);
          return (
            <li key={step.id} className="py-2.5">
              <button
                type="button"
                onClick={() => {
                  if (threat.status === 'Resolved') {
                    // Reopen if user unchecks a step on a resolved threat
                    updateThreatStatus(threat.id, 'Investigating');
                  }
                  toggleChecklistStep(threat.id, step.id);
                }}
                className="w-full text-left flex items-start gap-3 group"
                aria-pressed={checked}
              >
                <span
                  className={`mt-0.5 w-4.5 h-4.5 rounded flex items-center justify-center border shrink-0 transition-colors ${
                    checked
                      ? 'bg-[#0D9488] border-[#0D9488] text-white'
                      : 'bg-white border-[#CBD5E1] group-hover:border-[#2563EB]'
                  }`}
                >
                  {checked && <Check className="w-3 h-3" strokeWidth={3} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-semibold transition-colors ${
                        checked ? 'line-through text-[#94A3B8]' : 'text-[#172554]'
                      }`}
                    >
                      {step.title}
                    </span>
                    <span
                      className="text-[11px] font-medium"
                      style={{ color: phaseColor(step.phase) }}
                    >
                      {step.phase}
                    </span>
                  </div>
                  <p className={`text-[11.5px] leading-relaxed mt-0.5 ${checked ? 'text-[#94A3B8]' : 'text-[#475569]'}`}>
                    {step.detail}
                  </p>
                </div>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Actions Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          {!progress.isComplete && (
            <button
              type="button"
              onClick={() => completeAllChecklistSteps(threat.id)}
              className="px-2.5 py-1.5 font-medium text-[#0D9488] bg-[#F0FDFA] rounded-lg hover:bg-[#CCFBF1] transition-colors whitespace-nowrap"
            >
              Mark All Complete
            </button>
          )}
          {progress.completedCount > 0 && threat.status !== 'Resolved' && (
            <button
              type="button"
              onClick={() => resetChecklistForThreat(threat.id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 font-medium text-[#64748B] bg-[#F5F8FC] rounded-lg hover:text-[#172554] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
        </div>

        {threat.status !== 'Resolved' ? (
          <button
            type="button"
            onClick={() => {
              completeAllChecklistSteps(threat.id);
              updateThreatStatus(threat.id, 'Resolved');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold rounded-lg transition-colors whitespace-nowrap ${
              progress.isComplete
                ? 'bg-[#16A34A] text-white hover:bg-[#15803D]'
                : 'bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {progress.isComplete ? 'Ready — Mark Resolved' : 'Resolve Threat'}
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 font-medium text-[#16A34A]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Resolved · saved locally
          </span>
        )}
      </div>
    </div>
  );
}
