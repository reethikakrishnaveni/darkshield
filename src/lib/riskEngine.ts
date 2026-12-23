import {
  HealthScoreBreakdown,
  Organization,
  PipelineStats,
  PreventiveActionDef,
  PreventiveActionId,
  RawThreatRecord,
  ThreatCategory,
  ThreatRecord,
  ThreatSeverity,
} from '../types';

export const PREVENTIVE_ACTIONS: PreventiveActionDef[] = [
  {
    id: 'reset_passwords',
    title: 'Reset affected passwords',
    description: 'Rotate potentially exposed account credentials and enforce strong passphrase policies.',
    effort: 'Low',
    timeframe: 'Immediate (0–2 hrs)',
    baseReduction: 12,
    categoryBonus: {
      'Credential Exposure': 8,
      'Phishing Reports': 5,
    },
    dimensionImpacts: {
      accessExposure: 26,
      dataLeakage: 10,
      operationalImpact: 8,
      detectionGap: 4,
    },
  },
  {
    id: 'enable_mfa',
    title: 'Enable multi-factor authentication',
    description: 'Require phishing-resistant MFA across SSO, VPN, and administrative portals.',
    effort: 'Medium',
    timeframe: 'Short-term (1–3 days)',
    baseReduction: 16,
    categoryBonus: {
      'Credential Exposure': 10,
      'Phishing Reports': 9,
      'Suspicious Activity': 5,
    },
    dimensionImpacts: {
      accessExposure: 34,
      dataLeakage: 14,
      operationalImpact: 12,
      detectionGap: 6,
    },
  },
  {
    id: 'revoke_sessions',
    title: 'Revoke compromised sessions',
    description: 'Invalidate active access tokens, refresh keys, and lingering remote sessions.',
    effort: 'Low',
    timeframe: 'Immediate (0–1 hr)',
    baseReduction: 11,
    categoryBonus: {
      'Credential Exposure': 7,
      'Suspicious Activity': 8,
      'Sensitive Data Leaks': 4,
    },
    dimensionImpacts: {
      accessExposure: 24,
      dataLeakage: 16,
      operationalImpact: 10,
      detectionGap: 6,
    },
  },
  {
    id: 'security_review',
    title: 'Perform security review',
    description: 'Audit exposed assets, access permissions, third-party integrations, and alert logs.',
    effort: 'Medium',
    timeframe: 'Short-term (1–3 days)',
    baseReduction: 10,
    categoryBonus: {
      'Sensitive Data Leaks': 9,
      'Suspicious Activity': 7,
      'Phishing Reports': 4,
      'Malware Reports': 5,
    },
    dimensionImpacts: {
      accessExposure: 16,
      dataLeakage: 22,
      operationalImpact: 14,
      detectionGap: 26,
    },
  },
  {
    id: 'update_policies',
    title: 'Update security policies',
    description: 'Tighten least-privilege access rules, email authentication (DMARC), and data handling controls.',
    effort: 'Medium',
    timeframe: 'Medium-term (1–2 weeks)',
    baseReduction: 9,
    categoryBonus: {
      'Sensitive Data Leaks': 8,
      'Phishing Reports': 6,
    },
    dimensionImpacts: {
      accessExposure: 14,
      dataLeakage: 24,
      operationalImpact: 12,
      detectionGap: 10,
    },
  },
  {
    id: 'apply_patches',
    title: 'Apply relevant security patches',
    description: 'Remediate known software flaws on exposed gateways, endpoints, and cloud services.',
    effort: 'High',
    timeframe: 'Short-term (2–5 days)',
    baseReduction: 13,
    categoryBonus: {
      'Malware Reports': 11,
      'Sensitive Data Leaks': 6,
      'Suspicious Activity': 4,
    },
    dimensionImpacts: {
      accessExposure: 16,
      dataLeakage: 18,
      operationalImpact: 28,
      detectionGap: 8,
    },
  },
  {
    id: 'increase_monitoring',
    title: 'Increase security monitoring',
    description: 'Expand alerting thresholds, anomalous login checks, and audit log retention.',
    effort: 'Low',
    timeframe: 'Immediate (2–6 hrs)',
    baseReduction: 8,
    categoryBonus: {
      'Suspicious Activity': 9,
      'Malware Reports': 6,
      'Sensitive Data Leaks': 5,
    },
    dimensionImpacts: {
      accessExposure: 8,
      dataLeakage: 12,
      operationalImpact: 10,
      detectionGap: 36,
    },
  },
];

const SEVERITY_BASE_SCORE: Record<ThreatSeverity, number> = {
  Critical: 68,
  High: 52,
  Medium: 36,
  Low: 20,
};

const CATEGORY_WEIGHT: Record<ThreatCategory, number> = {
  'Credential Exposure': 11,
  'Sensitive Data Leaks': 13,
  'Malware Reports': 10,
  'Phishing Reports': 8,
  'Suspicious Activity': 7,
};

export function calculateThreatRisk(record: RawThreatRecord): {
  riskScore: number;
  riskBreakdown: ThreatRecord['riskBreakdown'];
} {
  const severityBase = SEVERITY_BASE_SCORE[record.severity];
  const confidenceFactor = Math.round(((record.confidence - 50) / 50) * 10);
  const assetExposureFactor = Math.min(10, Math.max(2, record.affectedAssets.length * 3));
  const categoryWeight = CATEGORY_WEIGHT[record.category];

  const rawTotal = severityBase + confidenceFactor + assetExposureFactor + categoryWeight;
  const riskScore = Math.min(98, Math.max(12, Math.round(rawTotal)));

  return {
    riskScore,
    riskBreakdown: {
      severityBase,
      confidenceFactor,
      assetExposureFactor,
      categoryWeight,
    },
  };
}

/**
 * Runs the transparent preprocessing workflow:
 * Raw Synthetic Dataset -> Deduplication -> Relevance Filtering -> Organization Matching -> Risk Assessment
 */
export function processSyntheticDataset(
  rawRecords: RawThreatRecord[],
  organizations: Organization[],
): { threats: ThreatRecord[]; stats: PipelineStats } {
  const orgMap = new Map(organizations.map((o) => [o.id, o]));
  const seenIds = new Set<string>();
  const seenSignatures = new Set<string>();

  let duplicatesRemoved = 0;
  let irrelevantFiltered = 0;
  const threats: ThreatRecord[] = [];
  const matchedOrgIds = new Set<string>();

  for (const record of rawRecords) {
    if (record.isIrrelevantNoise) {
      irrelevantFiltered += 1;
      continue;
    }

    const signature = `${record.organizationId}:${record.title.toLowerCase().trim()}`;
    if (record.isDuplicateNoise || seenIds.has(record.id) || seenSignatures.has(signature)) {
      duplicatesRemoved += 1;
      continue;
    }

    const org = orgMap.get(record.organizationId);
    if (!org) {
      irrelevantFiltered += 1;
      continue;
    }

    seenIds.add(record.id);
    seenSignatures.add(signature);
    matchedOrgIds.add(org.id);

    const { riskScore, riskBreakdown } = calculateThreatRisk(record);
    threats.push({
      ...record,
      organizationName: org.name,
      riskScore,
      riskBreakdown,
    });
  }

  threats.sort((a, b) => {
    const dateDiff = `${b.detectionDate} ${b.detectionTime}`.localeCompare(
      `${a.detectionDate} ${a.detectionTime}`,
    );
    if (dateDiff !== 0) return dateDiff;
    return b.riskScore - a.riskScore;
  });

  return {
    threats,
    stats: {
      rawRecordsIngested: rawRecords.length,
      duplicatesRemoved,
      irrelevantFiltered,
      verifiedSyntheticRecords: threats.length,
      matchedOrganizations: matchedOrgIds.size,
      lastProcessedAt: '2026-12-22 09:30 UTC',
    },
  };
}

export function getRiskBand(score: number): {
  label: 'Critical' | 'High' | 'Moderate' | 'Low';
  color: string;
  bgTint: string;
} {
  if (score >= 75) {
    return { label: 'Critical', color: '#DC2626', bgTint: '#FEF2F2' };
  }
  if (score >= 55) {
    return { label: 'High', color: '#EA580C', bgTint: '#FFF7ED' };
  }
  if (score >= 35) {
    return { label: 'Moderate', color: '#D97706', bgTint: '#FFFBEB' };
  }
  return { label: 'Low', color: '#16A34A', bgTint: '#F0FDF4' };
}

export function computeOrganizationRiskScore(threats: ThreatRecord[]): number {
  const activeThreats = threats.filter((t) => t.status !== 'Resolved');
  if (activeThreats.length === 0) {
    return threats.length > 0 ? 18 : 12;
  }
  const topScores = [...activeThreats]
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 5)
    .map((t) => t.riskScore);

  const avgTop = topScores.reduce((acc, s) => acc + s, 0) / topScores.length;
  const criticalCount = activeThreats.filter((t) => t.severity === 'Critical').length;
  const volumePenalty = Math.min(12, criticalCount * 3);
  return Math.min(97, Math.max(14, Math.round(avgTop * 0.88 + volumePenalty)));
}

/**
 * Transparent rule-based Company Security Health Score (0-100, higher = healthier).
 * Dynamically reacts when threats are resolved or incident-response checklist actions are completed.
 */
export function computeSecurityHealthScore(
  threats: ThreatRecord[],
  completedActionsCount: number,
  totalActionsCount: number,
): HealthScoreBreakdown {
  const baseScore = 88;
  const unresolved = threats.filter((t) => t.status !== 'Resolved');
  const unresolvedCount = unresolved.length;
  const criticalOpenCount = unresolved.filter((t) => t.severity === 'Critical').length;
  const highOpenCount = unresolved.filter((t) => t.severity === 'High').length;
  const resolvedCount = threats.length - unresolvedCount;

  // Bounded penalties based on open threat burden
  const unresolvedPenalty = Math.min(34, unresolvedCount * 3);
  const criticalPenalty = Math.min(26, criticalOpenCount * 7 + Math.min(6, highOpenCount * 1.5));

  // Positive credit for verified resolution & completed incident response actions
  const resolvedRatio = threats.length > 0 ? resolvedCount / threats.length : 1;
  const resolvedBonus = Math.round(resolvedRatio * 14);
  const checklistRatio = totalActionsCount > 0 ? completedActionsCount / totalActionsCount : 0;
  const checklistBonus = Math.min(16, Math.round(checklistRatio * 16));

  const score = Math.min(
    99,
    Math.max(12, Math.round(baseScore - unresolvedPenalty - criticalPenalty + resolvedBonus + checklistBonus)),
  );

  let label: HealthScoreBreakdown['label'] = 'Strong';
  let color = '#16A34A';
  if (score < 45) {
    label = 'Critical Watch';
    color = '#DC2626';
  } else if (score < 65) {
    label = 'Needs Attention';
    color = '#EA580C';
  } else if (score < 82) {
    label = 'Good';
    color = '#0D9488';
  }

  const recommendations: string[] = [];
  if (criticalOpenCount > 0) {
    recommendations.push(
      `Prioritize ${criticalOpenCount} unresolved Critical finding${criticalOpenCount === 1 ? '' : 's'} using their incident response checklists.`,
    );
  }
  const hasCredExposure = unresolved.some((t) => t.category === 'Credential Exposure');
  if (hasCredExposure) {
    recommendations.push('Enable MFA, reset affected passwords, and revoke active sessions for credential exposure items.');
  }
  const hasDataLeak = unresolved.some((t) => t.category === 'Sensitive Data Leaks');
  if (hasDataLeak) {
    recommendations.push('Complete a least-privilege access and API key rotation security review on flagged data assets.');
  }
  if (completedActionsCount === 0 && unresolvedCount > 0) {
    recommendations.push('Check off preventive steps inside Incident Response Plans to track mitigation progress.');
  }
  if (recommendations.length < 3) {
    recommendations.push('Test layered controls inside Cyber Risk Time Machine 2.0 to compare recovery scenarios.');
  }

  return {
    score,
    label,
    color,
    baseScore,
    unresolvedPenalty,
    criticalPenalty: Math.round(criticalPenalty),
    resolvedBonus,
    checklistBonus,
    unresolvedCount,
    criticalOpenCount,
    resolvedCount,
    completedActionsCount,
    totalActionsCount,
    recommendations: recommendations.slice(0, 3),
  };
}

export interface SimulationOutcome {
  originalScore: number;
  simulatedScore: number;
  riskReduction: number;
  reductionPercent: number;
  synergyBonus: number;
  timeline: Array<{
    stage: string;
    unmitigated: number;
    mitigated: number;
  }>;
  dimensionComparison: Array<{
    dimension: string;
    before: number;
    after: number;
  }>;
  recommendedPlan: Array<{
    order: number;
    title: string;
    timeframe: string;
    status: 'Selected' | 'Recommended next';
    impactPoints: number;
  }>;
}

/**
 * Transparent rule-based Cyber Risk Time Machine calculation.
 * Applies category-aware reductions with diminishing returns so risk never reaches zero.
 */
export function runRiskSimulation(
  threat: ThreatRecord,
  selectedActionIds: PreventiveActionId[],
): SimulationOutcome {
  const originalScore = threat.riskScore;
  const selectedSet = new Set(selectedActionIds);

  let rawReduction = 0;
  const dimReductions = {
    accessExposure: 0,
    dataLeakage: 0,
    operationalImpact: 0,
    detectionGap: 0,
  };

  for (const action of PREVENTIVE_ACTIONS) {
    if (!selectedSet.has(action.id)) continue;
    const bonus = action.categoryBonus[threat.category] ?? 0;
    rawReduction += action.baseReduction + bonus;
    dimReductions.accessExposure += action.dimensionImpacts.accessExposure;
    dimReductions.dataLeakage += action.dimensionImpacts.dataLeakage;
    dimReductions.operationalImpact += action.dimensionImpacts.operationalImpact;
    dimReductions.detectionGap += action.dimensionImpacts.detectionGap;
  }

  // Transparent layered-defense synergy bonus
  let synergyBonus = 0;
  if (selectedSet.has('reset_passwords') && selectedSet.has('enable_mfa')) {
    synergyBonus += 4;
  }
  if (selectedSet.has('revoke_sessions') && selectedSet.has('increase_monitoring')) {
    synergyBonus += 3;
  }
  if (selectedSet.has('apply_patches') && selectedSet.has('update_policies')) {
    synergyBonus += 3;
  }
  if (selectedSet.has('security_review') && selectedSet.has('enable_mfa')) {
    synergyBonus += 3;
  }

  const effectiveInput = rawReduction + synergyBonus;
  // Smooth diminishing returns curve capped at 74% illustrative reduction (residual risk always remains)
  const maxReducible = Math.max(0, originalScore - 12);
  const reductionRatio = 1 - Math.exp(-effectiveInput / 42);
  const cappedRatio = Math.min(0.74, reductionRatio);
  const riskReduction =
    selectedActionIds.length === 0 ? 0 : Math.min(maxReducible, Math.round(originalScore * cappedRatio));
  const simulatedScore = Math.max(12, originalScore - riskReduction);
  const reductionPercent = originalScore > 0 ? Math.round((riskReduction / originalScore) * 100) : 0;

  // Baseline dimension scores scaled from threat category & risk score
  const baseAccess = Math.min(
    96,
    Math.round(originalScore * (threat.category === 'Credential Exposure' || threat.category === 'Phishing Reports' ? 1.06 : 0.85)),
  );
  const baseData = Math.min(
    96,
    Math.round(originalScore * (threat.category === 'Sensitive Data Leaks' ? 1.08 : 0.82)),
  );
  const baseOps = Math.min(
    96,
    Math.round(originalScore * (threat.category === 'Malware Reports' ? 1.05 : 0.78)),
  );
  const baseDetect = Math.min(
    94,
    Math.round(originalScore * (threat.category === 'Suspicious Activity' ? 1.02 : 0.88)),
  );

  const applyDimCut = (base: number, cut: number) =>
    Math.max(10, Math.round(base * (1 - Math.min(0.72, 1 - Math.exp(-cut / 52)))));

  const dimensionComparison = [
    {
      dimension: 'Access Exposure',
      before: baseAccess,
      after: selectedActionIds.length ? applyDimCut(baseAccess, dimReductions.accessExposure) : baseAccess,
    },
    {
      dimension: 'Data Leakage',
      before: baseData,
      after: selectedActionIds.length ? applyDimCut(baseData, dimReductions.dataLeakage) : baseData,
    },
    {
      dimension: 'Operational Impact',
      before: baseOps,
      after: selectedActionIds.length ? applyDimCut(baseOps, dimReductions.operationalImpact) : baseOps,
    },
    {
      dimension: 'Detection Gap',
      before: baseDetect,
      after: selectedActionIds.length ? applyDimCut(baseDetect, dimReductions.detectionGap) : baseDetect,
    },
  ];

  // 12-week illustrative trajectory
  const timeline = [
    {
      stage: 'Day 0',
      unmitigated: originalScore,
      mitigated: originalScore,
    },
    {
      stage: 'Week 1',
      unmitigated: Math.min(98, originalScore + 2),
      mitigated: Math.round(originalScore - riskReduction * 0.42),
    },
    {
      stage: 'Week 2',
      unmitigated: Math.min(98, originalScore + 4),
      mitigated: Math.round(originalScore - riskReduction * 0.68),
    },
    {
      stage: 'Week 4',
      unmitigated: Math.min(99, originalScore + 6),
      mitigated: Math.round(originalScore - riskReduction * 0.86),
    },
    {
      stage: 'Week 8',
      unmitigated: Math.min(99, originalScore + 8),
      mitigated: Math.round(originalScore - riskReduction * 0.95),
    },
    {
      stage: 'Week 12',
      unmitigated: Math.min(99, originalScore + 9),
      mitigated: simulatedScore,
    },
  ];

  const sortedActions = [...PREVENTIVE_ACTIONS]
    .map((a) => ({
      ...a,
      totalWeight: a.baseReduction + (a.categoryBonus[threat.category] ?? 0),
      isSelected: selectedSet.has(a.id),
    }))
    .sort((a, b) => {
      if (a.isSelected !== b.isSelected) return a.isSelected ? -1 : 1;
      return b.totalWeight - a.totalWeight;
    });

  const recommendedPlan = sortedActions.slice(0, 5).map((item, idx) => ({
    order: idx + 1,
    title: item.title,
    timeframe: item.timeframe,
    status: item.isSelected ? ('Selected' as const) : ('Recommended next' as const),
    impactPoints: item.totalWeight,
  }));

  return {
    originalScore,
    simulatedScore,
    riskReduction,
    reductionPercent,
    synergyBonus,
    timeline,
    dimensionComparison,
    recommendedPlan,
  };
}
