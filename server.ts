import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { SEED_ORGANIZATIONS, SEED_RAW_THREATS } from './src/data/seedData';
import {
  calculateThreatRisk,
  computeOrganizationRiskScore,
  getRiskBand,
  PREVENTIVE_ACTIONS,
  processSyntheticDataset,
  runRiskSimulation,
} from './src/lib/riskEngine';
import {
  applyCustomBudgetPercents,
  BudgetCategoryId,
  computeBudgetPlan,
  computeDominoImpact,
  DOMINO_CONTROLS,
  runThreatCorrelation,
} from './src/lib/advancedEngines';
import {
  ALL_CATEGORIES,
  ALL_SEVERITIES,
  ALL_STATUSES,
  InvestigationStatus,
  PreventiveActionId,
  RawThreatRecord,
  SEVERITY_ORDER,
  ThreatCategory,
  ThreatRecord,
  ThreatSeverity,
} from './src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

/* ==========================================================================
   SYNTHETIC IN-MEMORY DATA DISCLOSURE & STATE (Resets when server restarts)
   No database is used (no SQLite, MongoDB, Firebase, or SQL).
   ========================================================================== */

const SERVER_STARTED_AT = new Date().toISOString();
const SYNTHETIC_DISCLOSURE =
  'All threat records, alerts, risk scores, business impacts, and budget allocations are synthetic demonstration estimates stored temporarily in server memory and reset when the server restarts.';

const ALLOWED_ACTION_IDS = new Set<PreventiveActionId>(PREVENTIVE_ACTIONS.map((a) => a.id));
const ALLOWED_DOMINO_CONTROL_IDS = new Set<string>(DOMINO_CONTROLS.map((c) => c.id));
const ALLOWED_BUDGET_CATEGORIES = new Set<BudgetCategoryId>([
  'account_security',
  'security_monitoring',
  'employee_awareness',
  'data_protection',
  'incident_response',
  'backup_recovery',
]);
const ALLOWED_SEVERITY_SET = new Set<string>(ALL_SEVERITIES);
const ALLOWED_CATEGORY_SET = new Set<string>(ALL_CATEGORIES);
const ALLOWED_STATUS_SET = new Set<string>(ALL_STATUSES);

interface GeneratedAlert {
  alertId: string;
  threatId: string;
  organizationId: string;
  organizationName: string;
  title: string;
  category: ThreatCategory;
  severity: ThreatSeverity;
  status: InvestigationStatus;
  riskScore: number;
  riskBand: 'Critical' | 'High' | 'Moderate' | 'Low';
  detectionDate: string;
  detectionTime: string;
  affectedAssets: string[];
  recommendedActions: string[];
  summary: string;
  generatedBy: 'automatic-alert-engine';
}

interface SimulationLogEntry {
  threatId: string;
  selectedActions: PreventiveActionId[];
  originalScore: number;
  simulatedScore: number;
  executedAt: string;
}

// Temporary in-memory runtime caches (reset on server restart)
const baselinePipeline = processSyntheticDataset(SEED_RAW_THREATS, SEED_ORGANIZATIONS);
const ORG_MAP = new Map(SEED_ORGANIZATIONS.map((org) => [org.id, org]));
const ORG_NAME_MAP = new Map(SEED_ORGANIZATIONS.map((org) => [org.id, org.name]));
const THREAT_MAP = new Map<string, ThreatRecord>(
  baselinePipeline.threats.map((threat) => [threat.id, threat]),
);

function buildAutomaticAlerts(threats: ThreatRecord[]): {
  alerts: GeneratedAlert[];
  duplicatesSuppressed: number;
} {
  const seenKeys = new Set<string>();
  const alerts: GeneratedAlert[] = [];
  let duplicatesSuppressed = 0;

  for (const threat of threats) {
    const dedupeKey = `${threat.organizationId}::${threat.id}`;
    if (seenKeys.has(dedupeKey)) {
      duplicatesSuppressed += 1;
      continue;
    }
    seenKeys.add(dedupeKey);

    const band = getRiskBand(threat.riskScore);
    alerts.push({
      alertId: `ALT-${threat.id}`,
      threatId: threat.id,
      organizationId: threat.organizationId,
      organizationName: threat.organizationName,
      title: threat.title,
      category: threat.category,
      severity: threat.severity,
      status: threat.status,
      riskScore: threat.riskScore,
      riskBand: band.label,
      detectionDate: threat.detectionDate,
      detectionTime: threat.detectionTime,
      affectedAssets: threat.affectedAssets,
      recommendedActions: threat.recommendedActions,
      summary: threat.summary,
      generatedBy: 'automatic-alert-engine',
    });
  }

  alerts.sort((a, b) => {
    const aResolved = a.status === 'Resolved' ? 1 : 0;
    const bResolved = b.status === 'Resolved' ? 1 : 0;
    if (aResolved !== bResolved) return aResolved - bResolved;
    const sevDiff = SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity];
    if (sevDiff !== 0) return sevDiff;
    return `${b.detectionDate} ${b.detectionTime}`.localeCompare(
      `${a.detectionDate} ${a.detectionTime}`,
    );
  });

  return { alerts, duplicatesSuppressed };
}

const initialAlertBatch = buildAutomaticAlerts(baselinePipeline.threats);

const inMemoryStore = {
  alerts: initialAlertBatch.alerts,
  duplicatesSuppressedAtBoot: initialAlertBatch.duplicatesSuppressed,
  correlationRuns: 0,
  lastCorrelationAt: null as string | null,
  simulationHistory: [] as SimulationLogEntry[],
  budgetPlanRuns: 0,
  dominoRuns: 0,
  riskScoreRuns: 0,
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface AssistantRequestBody {
  message?: unknown;
  history?: unknown;
  context?: {
    organizationName?: unknown;
    organizationSummary?: unknown;
    selectedThreat?: {
      id?: unknown;
      title?: unknown;
      category?: unknown;
      severity?: unknown;
      confidence?: unknown;
      status?: unknown;
      riskScore?: unknown;
      summary?: unknown;
      potentialImpact?: unknown;
      affectedAssets?: unknown;
      recommendedActions?: unknown;
    } | null;
  };
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeStringArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .slice(0, maxItems)
    .map((item) => item.trim().slice(0, maxLen))
    .filter(Boolean);
}

const SYSTEM_INSTRUCTION = [
  'You are DarkShield Assistant, a defensive cybersecurity awareness and risk-communication advisor inside DarkShield AI.',
  'All data provided to you is synthetic demonstration threat intelligence created for educational analysis.',
  'Your job is to translate cybersecurity findings into clear, structured, plain-English explanations for executives, administrators, and analysts.',
  'Always follow these rules:',
  '1. Focus strictly on defensive cybersecurity awareness, risk reduction, and remediation planning.',
  '2. Never provide exploit instructions, attack steps, phishing templates, malware code, or unauthorized dark web access methods.',
  '3. Never claim to perform real security actions or claim to monitor a live external dark web feed.',
  '4. Structure answers concisely using short paragraphs, clear section headings, and prioritized bullet points.',
  '5. When risk scores or scenarios are discussed, treat them as illustrative estimates rather than guaranteed predictions.',
].join('\n');

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Clean error handler for malformed JSON request bodies
  app.use((err: Error & { status?: number }, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      res.status(400).json({
        error: 'Invalid JSON request body.',
        code: 'INVALID_JSON',
      });
      return;
    }
    next(err);
  });

  /* ------------------------------------------------------------------------
     1. GET /api/health
     ------------------------------------------------------------------------ */
  app.get('/api/health', (_req, res) => {
    const geminiConfigured = Boolean(getGeminiClient());
    res.json({
      status: 'ok',
      service: 'DarkShield AI V3 Backend',
      startedAt: SERVER_STARTED_AT,
      uptimeSeconds: Math.floor(process.uptime()),
      storage: 'in-memory',
      databaseUsed: false,
      resetsOnRestart: true,
      syntheticData: true,
      geminiConfigured,
      counts: {
        organizations: SEED_ORGANIZATIONS.length,
        rawRecords: SEED_RAW_THREATS.length,
        deduplicatedThreats: baselinePipeline.threats.length,
        generatedAlerts: inMemoryStore.alerts.length,
        duplicatesRemovedInPipeline: baselinePipeline.stats.duplicatesRemoved,
        correlationRuns: inMemoryStore.correlationRuns,
        lastCorrelationAt: inMemoryStore.lastCorrelationAt,
        recentSimulations: inMemoryStore.simulationHistory.length,
        riskScoreRuns: inMemoryStore.riskScoreRuns,
        dominoRuns: inMemoryStore.dominoRuns,
        budgetPlanRuns: inMemoryStore.budgetPlanRuns,
      },
      disclosure: SYNTHETIC_DISCLOSURE,
    });
  });

  /* ------------------------------------------------------------------------
     2. GET /api/organizations
     ------------------------------------------------------------------------ */
  app.get('/api/organizations', (_req, res) => {
    const organizations = SEED_ORGANIZATIONS.map((org) => {
      const orgThreats = baselinePipeline.threats.filter((t) => t.organizationId === org.id);
      const openCount = orgThreats.filter((t) => t.status !== 'Resolved').length;
      const criticalOpenCount = orgThreats.filter(
        (t) => t.severity === 'Critical' && t.status !== 'Resolved',
      ).length;
      const riskScore = computeOrganizationRiskScore(orgThreats);
      const riskBand = getRiskBand(riskScore);

      return {
        ...org,
        metrics: {
          totalThreats: orgThreats.length,
          openThreats: openCount,
          criticalOpenThreats: criticalOpenCount,
          riskScore,
          riskBand: riskBand.label,
        },
      };
    });

    res.json({
      organizations,
      total: organizations.length,
      storage: 'in-memory',
      resetsOnRestart: true,
      syntheticData: true,
      disclosure: SYNTHETIC_DISCLOSURE,
    });
  });

  /* ------------------------------------------------------------------------
     3. GET /api/threats (supports optional organizationId, category, severity, status, search)
     ------------------------------------------------------------------------ */
  app.get('/api/threats', (req, res) => {
    const organizationId = sanitizeText(req.query.organizationId, 60);
    const category = sanitizeText(req.query.category, 60);
    const severity = sanitizeText(req.query.severity, 30);
    const status = sanitizeText(req.query.status, 30);
    const search = sanitizeText(req.query.search, 120).toLowerCase();

    if (organizationId && organizationId !== 'all' && !ORG_MAP.has(organizationId)) {
      res.status(404).json({
        error: `Organization '${organizationId}' was not found in synthetic records.`,
        code: 'ORG_NOT_FOUND',
      });
      return;
    }

    if (category && category !== 'All' && category !== 'all' && !ALLOWED_CATEGORY_SET.has(category)) {
      res.status(400).json({
        error: 'Invalid threat category filter.',
        code: 'INVALID_CATEGORY',
      });
      return;
    }

    if (severity && severity !== 'All' && severity !== 'all' && !ALLOWED_SEVERITY_SET.has(severity)) {
      res.status(400).json({
        error: 'Invalid severity filter.',
        code: 'INVALID_SEVERITY',
      });
      return;
    }

    if (status && status !== 'All' && status !== 'all' && !ALLOWED_STATUS_SET.has(status)) {
      res.status(400).json({
        error: 'Invalid status filter.',
        code: 'INVALID_STATUS',
      });
      return;
    }

    const filtered = baselinePipeline.threats.filter((threat) => {
      if (organizationId && organizationId !== 'all' && threat.organizationId !== organizationId) {
        return false;
      }
      if (category && category !== 'All' && category !== 'all' && threat.category !== category) {
        return false;
      }
      if (severity && severity !== 'All' && severity !== 'all' && threat.severity !== severity) {
        return false;
      }
      if (status && status !== 'All' && status !== 'all' && threat.status !== status) {
        return false;
      }
      if (search) {
        const haystack = `${threat.id} ${threat.title} ${threat.organizationName} ${threat.category} ${threat.affectedAssets.join(' ')}`.toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    });

    res.json({
      threats: filtered,
      total: filtered.length,
      stats: baselinePipeline.stats,
      storage: 'in-memory',
      resetsOnRestart: true,
      syntheticData: true,
      disclosure: SYNTHETIC_DISCLOSURE,
    });
  });

  /* ------------------------------------------------------------------------
     4. GET /api/alerts — Automatic Alert Engine (deduplicated)
     ------------------------------------------------------------------------ */
  app.get('/api/alerts', (req, res) => {
    const organizationId = sanitizeText(req.query.organizationId, 60);
    const severity = sanitizeText(req.query.severity, 30);

    if (organizationId && organizationId !== 'all' && !ORG_MAP.has(organizationId)) {
      res.status(404).json({
        error: `Organization '${organizationId}' was not found.`,
        code: 'ORG_NOT_FOUND',
      });
      return;
    }

    if (severity && severity !== 'All' && severity !== 'all' && !ALLOWED_SEVERITY_SET.has(severity)) {
      res.status(400).json({
        error: 'Invalid severity filter.',
        code: 'INVALID_SEVERITY',
      });
      return;
    }

    const alerts = inMemoryStore.alerts.filter((alert) => {
      if (organizationId && organizationId !== 'all' && alert.organizationId !== organizationId) {
        return false;
      }
      if (severity && severity !== 'All' && severity !== 'all' && alert.severity !== severity) {
        return false;
      }
      return true;
    });

    const summary = {
      total: alerts.length,
      openPriority: alerts.filter(
        (a) => a.status !== 'Resolved' && (a.severity === 'Critical' || a.severity === 'High'),
      ).length,
      critical: alerts.filter((a) => a.severity === 'Critical').length,
      high: alerts.filter((a) => a.severity === 'High').length,
      medium: alerts.filter((a) => a.severity === 'Medium').length,
      low: alerts.filter((a) => a.severity === 'Low').length,
      duplicatesRemoved:
        baselinePipeline.stats.duplicatesRemoved + inMemoryStore.duplicatesSuppressedAtBoot,
    };

    res.json({
      alerts,
      summary,
      engine: 'automatic-alert-engine',
      storage: 'in-memory',
      resetsOnRestart: true,
      syntheticData: true,
      disclosure: SYNTHETIC_DISCLOSURE,
    });
  });

  /* ------------------------------------------------------------------------
     5. POST /api/correlate — Threat Correlation Engine
     ------------------------------------------------------------------------ */
  app.post('/api/correlate', (req, res) => {
    const body = (req.body ?? {}) as {
      organizationId?: unknown;
      rejectedKeys?: unknown;
    };

    const organizationId = sanitizeText(body.organizationId, 60) || 'all';
    if (organizationId !== 'all' && !ORG_MAP.has(organizationId)) {
      res.status(404).json({
        error: `Organization '${organizationId}' was not found.`,
        code: 'ORG_NOT_FOUND',
      });
      return;
    }

    const rejectedKeys = new Set(sanitizeStringArray(body.rejectedKeys, 200, 120));
    const result = runThreatCorrelation(
      SEED_RAW_THREATS,
      ORG_NAME_MAP,
      rejectedKeys,
      organizationId,
    );

    const executedAt = new Date().toISOString();
    inMemoryStore.correlationRuns += 1;
    inMemoryStore.lastCorrelationAt = executedAt;

    res.json({
      ...result,
      organizationId,
      executedAt,
      engine: 'rule-based-threat-correlation',
      storage: 'in-memory',
      resetsOnRestart: true,
      syntheticData: true,
      disclosure: SYNTHETIC_DISCLOSURE,
    });
  });

  /* ------------------------------------------------------------------------
     6. POST /api/risk-score — Risk Assessment Engine
     ------------------------------------------------------------------------ */
  app.post('/api/risk-score', (req, res) => {
    const body = (req.body ?? {}) as {
      threatId?: unknown;
      organizationId?: unknown;
      severity?: unknown;
      confidence?: unknown;
      category?: unknown;
      affectedAssets?: unknown;
    };

    inMemoryStore.riskScoreRuns += 1;

    const threatId = sanitizeText(body.threatId, 60);
    if (threatId) {
      const threat = THREAT_MAP.get(threatId);
      if (!threat) {
        res.status(404).json({
          error: `Synthetic threat '${threatId}' was not found.`,
          code: 'THREAT_NOT_FOUND',
        });
        return;
      }

      const org = ORG_MAP.get(threat.organizationId);
      const matchedAssets = org
        ? threat.affectedAssets.filter((asset) => org.digitalAssets.includes(asset))
        : [];
      const band = getRiskBand(threat.riskScore);

      res.json({
        threatId: threat.id,
        organizationId: threat.organizationId,
        organizationName: threat.organizationName,
        riskScore: threat.riskScore,
        riskBand: band.label,
        riskBreakdown: threat.riskBreakdown,
        organizationalRelevance: {
          matchedAssets,
          assetMatchCount: matchedAssets.length,
          reason: threat.relevanceReason,
        },
        engine: 'risk-assessment-engine',
        storage: 'in-memory',
        resetsOnRestart: true,
        syntheticData: true,
        disclosure: SYNTHETIC_DISCLOSURE,
      });
      return;
    }

    // Custom synthetic record evaluation with strict input validation
    const severity = sanitizeText(body.severity, 30) as ThreatSeverity;
    const category = sanitizeText(body.category, 60) as ThreatCategory;
    const confidence = Number(body.confidence);
    const affectedAssets = sanitizeStringArray(body.affectedAssets, 12, 80);
    const organizationId = sanitizeText(body.organizationId, 60);

    if (!ALLOWED_SEVERITY_SET.has(severity)) {
      res.status(400).json({
        error: `severity must be one of: ${ALL_SEVERITIES.join(', ')}.`,
        code: 'INVALID_SEVERITY',
      });
      return;
    }
    if (!ALLOWED_CATEGORY_SET.has(category)) {
      res.status(400).json({
        error: `category must be one of: ${ALL_CATEGORIES.join(', ')}.`,
        code: 'INVALID_CATEGORY',
      });
      return;
    }
    if (!Number.isFinite(confidence) || confidence < 0 || confidence > 100) {
      res.status(400).json({
        error: 'confidence must be a number between 0 and 100.',
        code: 'INVALID_CONFIDENCE',
      });
      return;
    }

    const org = organizationId ? ORG_MAP.get(organizationId) : undefined;
    const syntheticInput: RawThreatRecord = {
      id: 'CUSTOM-SYNTHETIC',
      title: 'Custom synthetic risk evaluation',
      category,
      organizationId: org?.id ?? 'org-generic',
      detectionDate: new Date().toISOString().slice(0, 10),
      detectionTime: '12:00',
      severity,
      confidence: Math.round(confidence),
      status: 'Open',
      summary: 'Temporary server-side risk evaluation.',
      potentialImpact: 'Illustrative impact assessment only.',
      affectedAssets: affectedAssets.length > 0 ? affectedAssets : ['Primary Business Portal'],
      recommendedActions: [],
      relevanceReason: 'Custom evaluation request',
      sourceFeed: 'Server Risk Assessment Engine',
    };

    const { riskScore, riskBreakdown } = calculateThreatRisk(syntheticInput);
    const band = getRiskBand(riskScore);
    const matchedAssets = org
      ? syntheticInput.affectedAssets.filter((asset) => org.digitalAssets.includes(asset))
      : [];

    res.json({
      riskScore,
      riskBand: band.label,
      riskBreakdown,
      organizationalRelevance: {
        organizationName: org?.name ?? null,
        matchedAssets,
        assetMatchCount: matchedAssets.length,
      },
      engine: 'risk-assessment-engine',
      storage: 'in-memory',
      resetsOnRestart: true,
      syntheticData: true,
      disclosure: SYNTHETIC_DISCLOSURE,
    });
  });

  /* ------------------------------------------------------------------------
     7. POST /api/simulate — Cyber Risk Time Machine Simulation
     ------------------------------------------------------------------------ */
  app.post('/api/simulate', (req, res) => {
    const body = (req.body ?? {}) as {
      threatId?: unknown;
      selectedActions?: unknown;
    };

    const threatId = sanitizeText(body.threatId, 60);
    if (!threatId) {
      res.status(400).json({
        error: 'threatId is required to run a simulation.',
        code: 'MISSING_THREAT_ID',
      });
      return;
    }

    const threat = THREAT_MAP.get(threatId);
    if (!threat) {
      res.status(404).json({
        error: `Synthetic threat '${threatId}' was not found.`,
        code: 'THREAT_NOT_FOUND',
      });
      return;
    }

    if (body.selectedActions !== undefined && !Array.isArray(body.selectedActions)) {
      res.status(400).json({
        error: 'selectedActions must be an array of preventive action IDs.',
        code: 'INVALID_ACTIONS',
      });
      return;
    }

    const selectedActions = Array.isArray(body.selectedActions)
      ? body.selectedActions
          .filter((item): item is PreventiveActionId => typeof item === 'string' && ALLOWED_ACTION_IDS.has(item as PreventiveActionId))
          .slice(0, PREVENTIVE_ACTIONS.length)
      : [];

    const uniqueActions = Array.from(new Set(selectedActions));
    const simulation = runRiskSimulation(threat, uniqueActions);
    const executedAt = new Date().toISOString();

    inMemoryStore.simulationHistory.unshift({
      threatId: threat.id,
      selectedActions: uniqueActions,
      originalScore: simulation.originalScore,
      simulatedScore: simulation.simulatedScore,
      executedAt,
    });
    if (inMemoryStore.simulationHistory.length > 25) {
      inMemoryStore.simulationHistory.length = 25;
    }

    res.json({
      threatId: threat.id,
      threatTitle: threat.title,
      organizationName: threat.organizationName,
      selectedActions: uniqueActions,
      simulation,
      originalBand: getRiskBand(simulation.originalScore).label,
      simulatedBand: getRiskBand(simulation.simulatedScore).label,
      executedAt,
      engine: 'cyber-risk-time-machine',
      storage: 'in-memory',
      resetsOnRestart: true,
      syntheticData: true,
      disclosure: SYNTHETIC_DISCLOSURE,
    });
  });

  /* ------------------------------------------------------------------------
     8. POST /api/domino-effect — Hypothetical Business Impact Engine
     ------------------------------------------------------------------------ */
  app.post('/api/domino-effect', (req, res) => {
    const body = (req.body ?? {}) as {
      threatId?: unknown;
      selectedControlIds?: unknown;
    };

    const threatId = sanitizeText(body.threatId, 60);
    if (!threatId) {
      res.status(400).json({
        error: 'threatId is required for Cyber Domino Effect analysis.',
        code: 'MISSING_THREAT_ID',
      });
      return;
    }

    const threat = THREAT_MAP.get(threatId);
    if (!threat) {
      res.status(404).json({
        error: `Synthetic threat '${threatId}' was not found.`,
        code: 'THREAT_NOT_FOUND',
      });
      return;
    }

    if (body.selectedControlIds !== undefined && !Array.isArray(body.selectedControlIds)) {
      res.status(400).json({
        error: 'selectedControlIds must be an array of control IDs.',
        code: 'INVALID_CONTROLS',
      });
      return;
    }

    const controls = Array.isArray(body.selectedControlIds)
      ? Array.from(
          new Set(
            body.selectedControlIds.filter(
              (id): id is string => typeof id === 'string' && ALLOWED_DOMINO_CONTROL_IDS.has(id),
            ),
          ),
        ).slice(0, DOMINO_CONTROLS.length)
      : [];

    const departments = computeDominoImpact(threat, controls);
    const averageBaseline = departments.length
      ? Math.round(departments.reduce((acc, d) => acc + d.baselineScore, 0) / departments.length)
      : 0;
    const averageMitigated = departments.length
      ? Math.round(departments.reduce((acc, d) => acc + d.mitigatedScore, 0) / departments.length)
      : 0;

    inMemoryStore.dominoRuns += 1;

    res.json({
      threatId: threat.id,
      threatTitle: threat.title,
      organizationName: threat.organizationName,
      controlsApplied: controls,
      departments,
      averageBaseline,
      averageMitigated,
      averageReduction: Math.max(0, averageBaseline - averageMitigated),
      executedAt: new Date().toISOString(),
      engine: 'cyber-domino-effect-engine',
      storage: 'in-memory',
      resetsOnRestart: true,
      syntheticData: true,
      hypotheticalEstimate: true,
      disclosure: SYNTHETIC_DISCLOSURE,
    });
  });

  /* ------------------------------------------------------------------------
     9. POST /api/budget-plan — Security Budget Planner Engine (INR)
     ------------------------------------------------------------------------ */
  app.post('/api/budget-plan', (req, res) => {
    const body = (req.body ?? {}) as {
      organizationId?: unknown;
      budgetINR?: unknown;
      customPercents?: unknown;
    };

    const organizationId = sanitizeText(body.organizationId, 60) || 'all';
    if (organizationId !== 'all' && !ORG_MAP.has(organizationId)) {
      res.status(404).json({
        error: `Organization '${organizationId}' was not found.`,
        code: 'ORG_NOT_FOUND',
      });
      return;
    }

    const budgetINR = Number(body.budgetINR);
    if (!Number.isFinite(budgetINR) || budgetINR < 10_000 || budgetINR > 100_000_000) {
      res.status(400).json({
        error: 'budgetINR must be a number between 10,000 and 100,000,000 INR.',
        code: 'INVALID_BUDGET',
      });
      return;
    }

    const scopedThreats =
      organizationId === 'all'
        ? baselinePipeline.threats
        : baselinePipeline.threats.filter((t) => t.organizationId === organizationId);

    const basePlan = computeBudgetPlan(Math.floor(budgetINR), scopedThreats);
    let finalPlan = basePlan;

    if (body.customPercents && typeof body.customPercents === 'object' && !Array.isArray(body.customPercents)) {
      const sanitizedPercents: Partial<Record<BudgetCategoryId, number>> = {};
      for (const [key, value] of Object.entries(body.customPercents as Record<string, unknown>)) {
        if (!ALLOWED_BUDGET_CATEGORIES.has(key as BudgetCategoryId)) continue;
        const num = Number(value);
        if (Number.isFinite(num) && num >= 0 && num <= 100) {
          sanitizedPercents[key as BudgetCategoryId] = Math.round(num);
        }
      }
      if (Object.keys(sanitizedPercents).length > 0) {
        finalPlan = applyCustomBudgetPercents(basePlan, sanitizedPercents);
      }
    }

    inMemoryStore.budgetPlanRuns += 1;

    res.json({
      organizationId,
      organizationName:
        organizationId === 'all'
          ? 'All Organizations'
          : (ORG_NAME_MAP.get(organizationId) ?? organizationId),
      activeThreatsAnalyzed: scopedThreats.filter((t) => t.status !== 'Resolved').length,
      plan: finalPlan,
      executedAt: new Date().toISOString(),
      engine: 'security-budget-planner-engine',
      storage: 'in-memory',
      resetsOnRestart: true,
      syntheticData: true,
      illustrativeEstimate: true,
      disclosure: `${SYNTHETIC_DISCLOSURE} Budget figures are illustrative planning estimates, not verified market prices.`,
    });
  });

  /* ------------------------------------------------------------------------
     Existing Gemini AI Assistant Endpoints (preserved, key strictly server-side)
     ------------------------------------------------------------------------ */
  app.get('/api/assistant/status', (_req, res) => {
    const configured = Boolean(getGeminiClient());
    res.json({
      configured,
      mode: configured ? 'gemini' : 'unavailable',
      model: configured ? 'gemini-helium' : null,
    });
  });

  app.post('/api/assistant', async (req, res) => {
    const body = (req.body ?? {}) as AssistantRequestBody;
    const message = sanitizeText(body.message, 2000);

    if (!message) {
      res.status(400).json({
        error: 'Please enter a cybersecurity question before sending.',
        code: 'INVALID_INPUT',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Live Gemini AI service is not configured in this environment. You can switch to clearly labeled demonstration responses below.',
        code: 'MISSING_KEY',
      });
      return;
    }

    try {
      const contextLines: string[] = [];
      const orgName = sanitizeText(body.context?.organizationName, 120);
      const orgSummary = sanitizeText(body.context?.organizationSummary, 1500);
      if (orgName) {
        contextLines.push(`Selected organization: ${orgName}`);
      }
      if (orgSummary) {
        contextLines.push(`Organization security snapshot (synthetic): ${orgSummary}`);
      }

      const threat = body.context?.selectedThreat;
      if (threat && typeof threat === 'object') {
        const assets = sanitizeStringArray(threat.affectedAssets, 10, 80);
        const actions = sanitizeStringArray(threat.recommendedActions, 10, 140);
        contextLines.push(
          'Focused threat record (synthetic):',
          `- ID: ${sanitizeText(threat.id, 40)}`,
          `- Title: ${sanitizeText(threat.title, 180)}`,
          `- Category: ${sanitizeText(threat.category, 80)}`,
          `- Severity: ${sanitizeText(threat.severity, 30)}`,
          `- Confidence: ${Number(threat.confidence) || 0}%`,
          `- Illustrative Risk Score: ${Number(threat.riskScore) || 0}/100`,
          `- Status: ${sanitizeText(threat.status, 30)}`,
          `- Summary: ${sanitizeText(threat.summary, 600)}`,
          `- Potential Impact: ${sanitizeText(threat.potentialImpact, 400)}`,
          assets.length ? `- Affected Assets: ${assets.join(', ')}` : '',
          actions.length ? `- Recommended Actions: ${actions.join('; ')}` : '',
        );
      }

      const historyItems = Array.isArray(body.history) ? body.history.slice(-6) : [];
      const conversationContext = historyItems
        .map((item) => {
          if (!item || typeof item !== 'object') return '';
          const role = (item as { role?: unknown }).role === 'assistant' ? 'Assistant' : 'User';
          const content = sanitizeText((item as { content?: unknown }).content, 800);
          return content ? `${role}: ${content}` : '';
        })
        .filter(Boolean)
        .join('\n');

      const promptParts = [
        contextLines.filter(Boolean).join('\n'),
        conversationContext ? `Recent conversation:\n${conversationContext}` : '',
        `User question: ${message}`,
      ].filter(Boolean);

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: promptParts.join('\n\n'),
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'The AI service returned an empty response. Please try rephrasing your question.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      res.json({
        reply,
        source: 'gemini',
        model: 'gemini-helium',
      });
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      const errMessage = err instanceof Error ? err.message : 'Unknown upstream error';
      console.error('Assistant API error:', status ?? '', errMessage);

      if (status === 429) {
        res.status(429).json({
          error: 'AI request quota has been temporarily reached. Please retry shortly or use a clearly labeled demonstration response.',
          code: 'RATE_LIMITED',
        });
        return;
      }
      if (status === 400 || status === 403) {
        res.status(502).json({
          error: 'Live Gemini AI authentication failed. Check the configured API key in Settings > Secrets.',
          code: 'AUTH_ERROR',
        });
        return;
      }

      res.status(502).json({
        error: 'Unable to reach live Gemini AI right now. You can retry or request a clearly labeled demonstration response.',
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  // Catch unknown /api routes with clean JSON 404
  app.all('/api/*', (_req, res) => {
    res.status(404).json({
      error: 'API endpoint not found.',
      code: 'ENDPOINT_NOT_FOUND',
    });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DarkShield AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DarkShield AI server:', err);
  process.exit(1);
});
