import { ThreatCategory, ThreatRecord } from '../types';

export interface PlaybookStep {
  id: string;
  phase: 'Contain' | 'Verify' | 'Remediate' | 'Monitor';
  title: string;
  detail: string;
  priority: 'Immediate' | 'High' | 'Standard';
}

export const INCIDENT_PLAYBOOKS: Record<ThreatCategory, PlaybookStep[]> = {
  'Credential Exposure': [
    {
      id: 'cred-1',
      phase: 'Contain',
      title: 'Reset potentially exposed passwords',
      detail: 'Require immediate password resets on matched synthetic user accounts using strong unique passphrases.',
      priority: 'Immediate',
    },
    {
      id: 'cred-2',
      phase: 'Contain',
      title: 'Revoke active sessions and tokens',
      detail: 'Terminate open SSO, VPN, and API refresh tokens linked to the affected identity scope.',
      priority: 'Immediate',
    },
    {
      id: 'cred-3',
      phase: 'Verify',
      title: 'Audit recent authentication logs',
      detail: 'Inspect sign-in histories for unfamiliar locations, unusual times, or repeated failed attempts.',
      priority: 'High',
    },
    {
      id: 'cred-4',
      phase: 'Remediate',
      title: 'Enforce phishing-resistant MFA',
      detail: 'Verify MFA enrollment on every affected portal, administrative role, and remote access endpoint.',
      priority: 'High',
    },
    {
      id: 'cred-5',
      phase: 'Monitor',
      title: 'Complete credential hygiene security review',
      detail: 'Document findings, block commonly reused passwords, and enable heightened login alerts.',
      priority: 'Standard',
    },
  ],
  'Sensitive Data Leaks': [
    {
      id: 'leak-1',
      phase: 'Contain',
      title: 'Restrict external data export permissions',
      detail: 'Temporarily tighten bulk-export and API download privileges on potentially referenced systems.',
      priority: 'Immediate',
    },
    {
      id: 'leak-2',
      phase: 'Verify',
      title: 'Validate scope of synthetic data reference',
      detail: 'Check whether the flagged structure corresponds to internal schemas, staging artifacts, or public docs.',
      priority: 'Immediate',
    },
    {
      id: 'leak-3',
      phase: 'Contain',
      title: 'Rotate exposed integration keys and secrets',
      detail: 'Replace service credentials, storage tokens, and partner exchange certificates associated with affected assets.',
      priority: 'High',
    },
    {
      id: 'leak-4',
      phase: 'Remediate',
      title: 'Conduct access-control security review',
      detail: 'Audit storage bucket settings, third-party vendor access rights, and least-privilege policies.',
      priority: 'High',
    },
    {
      id: 'leak-5',
      phase: 'Monitor',
      title: 'Increase outbound data transfer monitoring',
      detail: 'Configure anomaly alerts for unusually large API responses or unexpected repository changes.',
      priority: 'Standard',
    },
  ],
  'Phishing Reports': [
    {
      id: 'phish-1',
      phase: 'Contain',
      title: 'Block reported lookalike domain and URLs',
      detail: 'Add synthetic impersonation URLs to internal web and email filtering deny lists.',
      priority: 'Immediate',
    },
    {
      id: 'phish-2',
      phase: 'Verify',
      title: 'Check mail gateway logs for user clicks',
      detail: 'Identify any simulated recipients who opened or responded to the suspicious message.',
      priority: 'Immediate',
    },
    {
      id: 'phish-3',
      phase: 'Contain',
      title: 'Reset passwords and revoke sessions if exposed',
      detail: 'Protect any account that may have interacted with the spoofed sign-in portal.',
      priority: 'High',
    },
    {
      id: 'phish-4',
      phase: 'Remediate',
      title: 'Confirm DMARC, DKIM, and SPF policy alignment',
      detail: 'Ensure anti-spoofing email authentication controls are actively rejecting forged sender domains.',
      priority: 'High',
    },
    {
      id: 'phish-5',
      phase: 'Monitor',
      title: 'Publish concise team awareness guidance',
      detail: 'Share verified login URLs and remind staff how to report suspicious messages promptly.',
      priority: 'Standard',
    },
  ],
  'Malware Reports': [
    {
      id: 'mal-1',
      phase: 'Contain',
      title: 'Isolate flagged workstation or gateway',
      detail: 'Contain affected demonstration endpoints from shared internal networks pending triage.',
      priority: 'Immediate',
    },
    {
      id: 'mal-2',
      phase: 'Verify',
      title: 'Run endpoint integrity and extension audit',
      detail: 'Verify installed software, browser extensions, and startup entries against approved inventories.',
      priority: 'Immediate',
    },
    {
      id: 'mal-3',
      phase: 'Remediate',
      title: 'Apply relevant security patches and updates',
      detail: 'Update browsers, OS builds, firmware, and third-party dependencies with verified vendor fixes.',
      priority: 'High',
    },
    {
      id: 'mal-4',
      phase: 'Contain',
      title: 'Revoke sessions and rotate local credentials',
      detail: 'Invalidate cached tokens and refresh passwords stored on any impacted system.',
      priority: 'High',
    },
    {
      id: 'mal-5',
      phase: 'Monitor',
      title: 'Perform post-remediation security review',
      detail: 'Confirm clean endpoint telemetry and expand alerting for anomalous script or process behavior.',
      priority: 'Standard',
    },
  ],
  'Suspicious Activity': [
    {
      id: 'susp-1',
      phase: 'Verify',
      title: 'Correlate anomalous traffic and request spikes',
      detail: 'Review source IP ranges, user agents, and request rates hitting the affected endpoint.',
      priority: 'Immediate',
    },
    {
      id: 'susp-2',
      phase: 'Contain',
      title: 'Tighten rate limits and conditional access',
      detail: 'Apply adaptive throttling, bot challenges, or IP allowlisting where appropriate.',
      priority: 'Immediate',
    },
    {
      id: 'susp-3',
      phase: 'Contain',
      title: 'Revoke unexpected temporary tokens or sessions',
      detail: 'Clear anomalous session grants or service role assumptions pending review.',
      priority: 'High',
    },
    {
      id: 'susp-4',
      phase: 'Remediate',
      title: 'Review configuration and trust policies',
      detail: 'Confirm staging boundaries, IAM rules, and API error messages follow least-exposure defaults.',
      priority: 'High',
    },
    {
      id: 'susp-5',
      phase: 'Monitor',
      title: 'Extend audit log monitoring window',
      detail: 'Keep heightened detection alerts active for 14 days to catch recurring probing patterns.',
      priority: 'Standard',
    },
  ],
};

export function getPlaybookForThreat(threat: ThreatRecord): PlaybookStep[] {
  return INCIDENT_PLAYBOOKS[threat.category];
}

export function getChecklistProgress(
  threat: ThreatRecord,
  completedIds: string[] = [],
): {
  steps: PlaybookStep[];
  completedCount: number;
  totalCount: number;
  percent: number;
  isComplete: boolean;
} {
  const steps = getPlaybookForThreat(threat);
  const completedSet = new Set(completedIds);
  const completedCount = steps.filter((s) => completedSet.has(s.id)).length;
  const totalCount = steps.length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  return {
    steps,
    completedCount,
    totalCount,
    percent,
    isComplete: completedCount === totalCount && totalCount > 0,
  };
}
