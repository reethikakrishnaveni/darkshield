export type AppPage =
  | 'landing'
  | 'overview'
  | 'threats'
  | 'organizations'
  | 'timemachine'
  | 'assistant'
  | 'alerts'
  | 'reports'
  | 'settings'
  | 'domino'
  | 'budget'
  | 'detective';

export type ThreatCategory =
  | 'Credential Exposure'
  | 'Sensitive Data Leaks'
  | 'Phishing Reports'
  | 'Malware Reports'
  | 'Suspicious Activity';

export type ThreatSeverity = 'Critical' | 'High' | 'Medium' | 'Low';

export type InvestigationStatus = 'Open' | 'Reviewed' | 'Investigating' | 'Resolved';

export type SecurityPosture = 'Strong' | 'Guarded' | 'At Risk' | 'Critical Watch';

export interface Organization {
  id: string;
  name: string;
  domain: string;
  industry: string;
  digitalAssets: string[];
  securityStatus: SecurityPosture;
  contactTeam: string;
  region: string;
}

export interface RawThreatRecord {
  id: string;
  title: string;
  category: ThreatCategory;
  organizationId: string;
  detectionDate: string; // ISO date YYYY-MM-DD
  detectionTime: string; // HH:MM UTC
  severity: ThreatSeverity;
  confidence: number; // 0-100
  status: InvestigationStatus;
  summary: string;
  potentialImpact: string;
  affectedAssets: string[];
  recommendedActions: string[];
  relevanceReason: string;
  sourceFeed: string;
  isDuplicateNoise?: boolean;
  isIrrelevantNoise?: boolean;
}

export interface ThreatRecord extends RawThreatRecord {
  organizationName: string;
  riskScore: number; // 0-100 computed by Risk Assessment Engine
  riskBreakdown: {
    severityBase: number;
    confidenceFactor: number;
    assetExposureFactor: number;
    categoryWeight: number;
  };
}

export interface PipelineStats {
  rawRecordsIngested: number;
  duplicatesRemoved: number;
  irrelevantFiltered: number;
  verifiedSyntheticRecords: number;
  matchedOrganizations: number;
  lastProcessedAt: string;
}

export type PreventiveActionId =
  | 'reset_passwords'
  | 'enable_mfa'
  | 'revoke_sessions'
  | 'security_review'
  | 'update_policies'
  | 'apply_patches'
  | 'increase_monitoring';

export interface PreventiveActionDef {
  id: PreventiveActionId;
  title: string;
  description: string;
  effort: 'Low' | 'Medium' | 'High';
  timeframe: string;
  baseReduction: number;
  categoryBonus: Partial<Record<ThreatCategory, number>>;
  dimensionImpacts: {
    accessExposure: number;
    dataLeakage: number;
    operationalImpact: number;
    detectionGap: number;
  };
}

export interface SimulationSnapshot {
  threatId: string;
  threatTitle: string;
  organizationName: string;
  category: ThreatCategory;
  severity: ThreatSeverity;
  originalScore: number;
  simulatedScore: number;
  riskReduction: number;
  reductionPercent: number;
  selectedActions: PreventiveActionId[];
  actionTitles: string[];
  createdAt: string;
}

export interface SavedScenario extends SimulationSnapshot {
  id: string;
  label: string;
}

export interface HealthScoreBreakdown {
  score: number; // 0-100 (higher = healthier)
  label: 'Strong' | 'Good' | 'Needs Attention' | 'Critical Watch';
  color: string;
  baseScore: number;
  unresolvedPenalty: number;
  criticalPenalty: number;
  resolvedBonus: number;
  checklistBonus: number;
  unresolvedCount: number;
  criticalOpenCount: number;
  resolvedCount: number;
  completedActionsCount: number;
  totalActionsCount: number;
  recommendations: string[];
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  source?: 'gemini' | 'demo' | 'error';
  contextLabel?: string;
}

export interface NotificationSettings {
  criticalEmailAlerts: boolean;
  dailyDigestSummary: boolean;
  simulationReminders: boolean;
  showDemoBanner: boolean;
}

export const SEVERITY_COLORS: Record<ThreatSeverity, string> = {
  Critical: '#DC2626',
  High: '#EA580C',
  Medium: '#D97706',
  Low: '#16A34A',
};

export const SEVERITY_ORDER: Record<ThreatSeverity, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export const ALL_CATEGORIES: ThreatCategory[] = [
  'Credential Exposure',
  'Sensitive Data Leaks',
  'Phishing Reports',
  'Malware Reports',
  'Suspicious Activity',
];

export const ALL_SEVERITIES: ThreatSeverity[] = ['Critical', 'High', 'Medium', 'Low'];

export const ALL_STATUSES: InvestigationStatus[] = [
  'Open',
  'Reviewed',
  'Investigating',
  'Resolved',
];
