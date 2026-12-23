import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { InvestigationStatus, SEVERITY_COLORS, ThreatSeverity } from '../types';

/**
 * Clean unboxed semantic label with icon (never hue-only, never pill badge clutter).
 */
export function SeverityText({ severity }: { severity: ThreatSeverity }) {
  const color = SEVERITY_COLORS[severity];
  const Icon =
    severity === 'Critical'
      ? AlertOctagon
      : severity === 'High'
        ? AlertTriangle
        : severity === 'Medium'
          ? Info
          : ShieldCheck;

  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
      style={{ color }}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      {severity}
    </span>
  );
}

export function StatusText({ status }: { status: InvestigationStatus }) {
  const config: Record<InvestigationStatus, { color: string; Icon: typeof Clock }> = {
    Open: { color: '#DC2626', Icon: AlertOctagon },
    Reviewed: { color: '#2563EB', Icon: Clock },
    Investigating: { color: '#D97706', Icon: Search },
    Resolved: { color: '#16A34A', Icon: CheckCircle2 },
  };
  const { color, Icon } = config[status];

  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0"
      style={{ color }}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      {status}
    </span>
  );
}
