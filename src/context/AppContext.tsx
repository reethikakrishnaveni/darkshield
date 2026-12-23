import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppPage,
  AssistantMessage,
  HealthScoreBreakdown,
  InvestigationStatus,
  NotificationSettings,
  Organization,
  PipelineStats,
  SavedScenario,
  SimulationSnapshot,
  ThreatRecord,
} from '../types';
import { SEED_ORGANIZATIONS, SEED_RAW_THREATS } from '../data/seedData';
import { computeSecurityHealthScore, processSyntheticDataset } from '../lib/riskEngine';
import { getPlaybookForThreat } from '../lib/incidentPlaybooks';

const STORAGE_KEY = 'darkshield_ai_demo_state_v1';

interface PersistedState {
  organizations: Organization[];
  statusOverrides: Record<string, InvestigationStatus>;
  selectedOrgId: string;
  latestSimulation: SimulationSnapshot | null;
  savedScenarios: SavedScenario[];
  checklistProgress: Record<string, string[]>;
  notificationSettings: NotificationSettings;
}

const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  criticalEmailAlerts: true,
  dailyDigestSummary: true,
  simulationReminders: false,
  showDemoBanner: true,
};

function loadPersistedState(): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed || !Array.isArray(parsed.organizations)) return null;
    return {
      organizations: parsed.organizations.length ? parsed.organizations : SEED_ORGANIZATIONS,
      statusOverrides:
        parsed.statusOverrides && typeof parsed.statusOverrides === 'object'
          ? parsed.statusOverrides
          : {},
      selectedOrgId: typeof parsed.selectedOrgId === 'string' ? parsed.selectedOrgId : 'all',
      latestSimulation: parsed.latestSimulation ?? null,
      savedScenarios: Array.isArray(parsed.savedScenarios) ? parsed.savedScenarios : [],
      checklistProgress:
        parsed.checklistProgress && typeof parsed.checklistProgress === 'object'
          ? parsed.checklistProgress
          : {},
      notificationSettings: {
        ...DEFAULT_NOTIFICATIONS,
        ...(parsed.notificationSettings ?? {}),
      },
    };
  } catch {
    return null;
  }
}

interface AppContextValue {
  activePage: AppPage;
  setActivePage: (page: AppPage) => void;
  organizations: Organization[];
  selectedOrgId: string;
  setSelectedOrgId: (id: string) => void;
  selectedOrganization: Organization | null;
  addOrganization: (org: Omit<Organization, 'id'>) => Organization;
  threats: ThreatRecord[];
  orgThreats: ThreatRecord[];
  pipelineStats: PipelineStats;
  updateThreatStatus: (threatId: string, status: InvestigationStatus) => void;
  globalSearch: string;
  setGlobalSearch: (query: string) => void;
  threatCategoryFilter: string;
  setThreatCategoryFilter: (cat: string) => void;
  threatSeverityFilter: string;
  setThreatSeverityFilter: (sev: string) => void;
  selectedThreatId: string | null;
  setSelectedThreatId: (id: string | null) => void;
  selectedThreat: ThreatRecord | null;
  timeMachineThreatId: string;
  setTimeMachineThreatId: (id: string) => void;
  openThreatInTimeMachine: (threatId: string) => void;
  navigateToFilteredThreats: (opts?: { category?: string; severity?: string; search?: string }) => void;
  latestSimulation: SimulationSnapshot | null;
  saveSimulationSnapshot: (snapshot: SimulationSnapshot) => void;
  savedScenarios: SavedScenario[];
  addSavedScenario: (scenario: Omit<SavedScenario, 'id'>) => void;
  removeSavedScenario: (id: string) => void;
  clearSavedScenarios: () => void;
  checklistProgress: Record<string, string[]>;
  toggleChecklistStep: (threatId: string, stepId: string) => void;
  completeAllChecklistSteps: (threatId: string) => void;
  resetChecklistForThreat: (threatId: string) => void;
  securityHealth: HealthScoreBreakdown;
  getOrgHealthScore: (orgId: string) => HealthScoreBreakdown;
  alertsSubView: 'queue' | 'playbooks';
  setAlertsSubView: (view: 'queue' | 'playbooks') => void;
  assistantMessages: AssistantMessage[];
  setAssistantMessages: React.Dispatch<React.SetStateAction<AssistantMessage[]>>;
  notificationSettings: NotificationSettings;
  updateNotificationSettings: (partial: Partial<NotificationSettings>) => void;
  resetDemoData: () => void;
  unresolvedAlertCount: number;
  backendHealth: {
    status: 'connecting' | 'connected' | 'offline';
    resetsOnRestart: boolean;
    startedAt: string | null;
    error: string | null;
  };
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadPersistedState(), []);

  const [activePage, setActivePage] = useState<AppPage>('landing');
  const [organizations, setOrganizations] = useState<Organization[]>(
    initial?.organizations ?? SEED_ORGANIZATIONS,
  );
  const [statusOverrides, setStatusOverrides] = useState<Record<string, InvestigationStatus>>(
    initial?.statusOverrides ?? {},
  );
  const [selectedOrgId, setSelectedOrgId] = useState<string>(initial?.selectedOrgId ?? 'all');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [threatCategoryFilter, setThreatCategoryFilter] = useState<string>('All');
  const [threatSeverityFilter, setThreatSeverityFilter] = useState<string>('All');
  const [selectedThreatId, setSelectedThreatId] = useState<string | null>(null);
  const [timeMachineThreatId, setTimeMachineThreatId] = useState<string>('DS-2026-008');
  const [latestSimulation, setLatestSimulation] = useState<SimulationSnapshot | null>(
    initial?.latestSimulation ?? null,
  );
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>(
    initial?.savedScenarios ?? [],
  );
  const [checklistProgress, setChecklistProgress] = useState<Record<string, string[]>>(
    initial?.checklistProgress ?? {},
  );
  const [alertsSubView, setAlertsSubView] = useState<'queue' | 'playbooks'>('queue');
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>(
    initial?.notificationSettings ?? DEFAULT_NOTIFICATIONS,
  );
  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      content:
        'Hello — I am **DarkShield Assistant**. I translate synthetic threat intelligence findings into plain, actionable guidance for your team.\n\nSelect an organization or specific threat record above, or click one of the suggested questions below to get started.',
      timestamp: '09:30 UTC',
      source: 'demo',
      contextLabel: 'Defensive cybersecurity advisor',
    },
  ]);

  const [serverThreats, setServerThreats] = useState<ThreatRecord[] | null>(null);
  const [serverStats, setServerStats] = useState<PipelineStats | null>(null);
  const [backendHealth, setBackendHealth] = useState<{
    status: 'connecting' | 'connected' | 'offline';
    resetsOnRestart: boolean;
    startedAt: string | null;
    error: string | null;
  }>({
    status: 'connecting',
    resetsOnRestart: true,
    startedAt: null,
    error: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadFromBackend() {
      try {
        const [healthRes, orgsRes, threatsRes] = await Promise.all([
          fetch('/api/health', { signal: controller.signal }),
          fetch('/api/organizations', { signal: controller.signal }),
          fetch('/api/threats', { signal: controller.signal }),
        ]);

        if (!healthRes.ok || !orgsRes.ok || !threatsRes.ok) {
          throw new Error('Backend API returned an unexpected status.');
        }

        const [healthData, orgsData, threatsData] = await Promise.all([
          healthRes.json(),
          orgsRes.json(),
          threatsRes.json(),
        ]);

        if (!active) return;

        if (Array.isArray(orgsData?.organizations) && orgsData.organizations.length > 0) {
          setOrganizations((prev) => {
            const existingCustom = prev.filter((o) => o.id.startsWith('org-custom-'));
            const baseOrgs = orgsData.organizations.map(
              ({ metrics: _m, ...org }: Organization & { metrics?: unknown }) => org,
            );
            return [...baseOrgs, ...existingCustom];
          });
        }

        if (Array.isArray(threatsData?.threats)) {
          setServerThreats(threatsData.threats);
        }
        if (threatsData?.stats) {
          setServerStats(threatsData.stats);
        }

        setBackendHealth({
          status: 'connected',
          resetsOnRestart: Boolean(healthData?.resetsOnRestart ?? true),
          startedAt: typeof healthData?.startedAt === 'string' ? healthData.startedAt : null,
          error: null,
        });
      } catch (err) {
        if (!active || (err instanceof DOMException && err.name === 'AbortError')) return;
        setBackendHealth({
          status: 'offline',
          resetsOnRestart: true,
          startedAt: null,
          error: 'Could not reach backend API; showing local synthetic records.',
        });
      }
    }

    loadFromBackend();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const { threats, stats: pipelineStats } = useMemo(() => {
    if (serverThreats && serverStats) {
      const merged = serverThreats.map((item) =>
        statusOverrides[item.id] ? { ...item, status: statusOverrides[item.id] } : item,
      );
      return { threats: merged, stats: serverStats };
    }
    const mergedRaw = SEED_RAW_THREATS.map((raw) =>
      !raw.isDuplicateNoise && !raw.isIrrelevantNoise && statusOverrides[raw.id]
        ? { ...raw, status: statusOverrides[raw.id] }
        : raw,
    );
    return processSyntheticDataset(mergedRaw, organizations);
  }, [organizations, statusOverrides, serverThreats, serverStats]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        organizations,
        statusOverrides,
        selectedOrgId,
        latestSimulation,
        savedScenarios,
        checklistProgress,
        notificationSettings,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or sandbox errors gracefully
    }
  }, [
    organizations,
    statusOverrides,
    selectedOrgId,
    latestSimulation,
    savedScenarios,
    checklistProgress,
    notificationSettings,
  ]);

  const selectedOrganization = useMemo(
    () => (selectedOrgId === 'all' ? null : organizations.find((o) => o.id === selectedOrgId) ?? null),
    [organizations, selectedOrgId],
  );

  const orgThreats = useMemo(
    () =>
      selectedOrgId === 'all'
        ? threats
        : threats.filter((t) => t.organizationId === selectedOrgId),
    [threats, selectedOrgId],
  );

  const selectedThreat = useMemo(
    () => (selectedThreatId ? threats.find((t) => t.id === selectedThreatId) ?? null : null),
    [threats, selectedThreatId],
  );

  const unresolvedAlertCount = useMemo(
    () =>
      orgThreats.filter(
        (t) => t.status !== 'Resolved' && (t.severity === 'Critical' || t.severity === 'High'),
      ).length,
    [orgThreats],
  );

  const computeHealthForList = (list: ThreatRecord[]): HealthScoreBreakdown => {
    let completed = 0;
    let total = 0;
    for (const threat of list) {
      const steps = getPlaybookForThreat(threat);
      total += steps.length;
      if (threat.status === 'Resolved') {
        completed += steps.length;
      } else {
        const doneSet = new Set(checklistProgress[threat.id] ?? []);
        completed += steps.filter((s) => doneSet.has(s.id)).length;
      }
    }
    return computeSecurityHealthScore(list, completed, total);
  };

  const securityHealth = useMemo(
    () => computeHealthForList(orgThreats),
    [orgThreats, checklistProgress],
  );

  const getOrgHealthScore = (orgId: string) =>
    computeHealthForList(threats.filter((t) => t.organizationId === orgId));

  const updateThreatStatus = (threatId: string, status: InvestigationStatus) => {
    setStatusOverrides((prev) => ({
      ...prev,
      [threatId]: status,
    }));
  };

  const toggleChecklistStep = (threatId: string, stepId: string) => {
    setChecklistProgress((prev) => {
      const current = prev[threatId] ?? [];
      const exists = current.includes(stepId);
      const next = exists ? current.filter((id) => id !== stepId) : [...current, stepId];
      return {
        ...prev,
        [threatId]: next,
      };
    });
  };

  const completeAllChecklistSteps = (threatId: string) => {
    const threat = threats.find((t) => t.id === threatId);
    if (!threat) return;
    const allIds = getPlaybookForThreat(threat).map((s) => s.id);
    setChecklistProgress((prev) => ({
      ...prev,
      [threatId]: allIds,
    }));
  };

  const resetChecklistForThreat = (threatId: string) => {
    setChecklistProgress((prev) => {
      const next = { ...prev };
      delete next[threatId];
      return next;
    });
  };

  const addOrganization = (input: Omit<Organization, 'id'>): Organization => {
    const id = `org-custom-${Date.now()}`;
    const newOrg: Organization = {
      ...input,
      id,
    };
    setOrganizations((prev) => [...prev, newOrg]);
    return newOrg;
  };

  const openThreatInTimeMachine = (threatId: string) => {
    setTimeMachineThreatId(threatId);
    setSelectedThreatId(null);
    setActivePage('timemachine');
  };

  const navigateToFilteredThreats = (opts?: {
    category?: string;
    severity?: string;
    search?: string;
  }) => {
    setThreatCategoryFilter(opts?.category ?? 'All');
    setThreatSeverityFilter(opts?.severity ?? 'All');
    if (opts?.search !== undefined) {
      setGlobalSearch(opts.search);
    }
    setActivePage('threats');
  };

  const saveSimulationSnapshot = (snapshot: SimulationSnapshot) => {
    setLatestSimulation(snapshot);
  };

  const addSavedScenario = (scenario: Omit<SavedScenario, 'id'>) => {
    const entry: SavedScenario = {
      ...scenario,
      id: `scn-${Date.now()}`,
    };
    setSavedScenarios((prev) => [entry, ...prev].slice(0, 6));
    setLatestSimulation(scenario);
  };

  const removeSavedScenario = (id: string) => {
    setSavedScenarios((prev) => prev.filter((s) => s.id !== id));
  };

  const clearSavedScenarios = () => {
    setSavedScenarios([]);
  };

  const updateNotificationSettings = (partial: Partial<NotificationSettings>) => {
    setNotificationSettings((prev) => ({ ...prev, ...partial }));
  };

  const resetDemoData = () => {
    setOrganizations(SEED_ORGANIZATIONS);
    setStatusOverrides({});
    setSelectedOrgId('all');
    setGlobalSearch('');
    setThreatCategoryFilter('All');
    setThreatSeverityFilter('All');
    setSelectedThreatId(null);
    setTimeMachineThreatId('DS-2026-008');
    setLatestSimulation(null);
    setSavedScenarios([]);
    setChecklistProgress({});
    setAlertsSubView('queue');
    setNotificationSettings(DEFAULT_NOTIFICATIONS);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <AppContext.Provider
      value={{
        activePage,
        setActivePage,
        organizations,
        selectedOrgId,
        setSelectedOrgId,
        selectedOrganization,
        addOrganization,
        threats,
        orgThreats,
        pipelineStats,
        updateThreatStatus,
        globalSearch,
        setGlobalSearch,
        threatCategoryFilter,
        setThreatCategoryFilter,
        threatSeverityFilter,
        setThreatSeverityFilter,
        selectedThreatId,
        setSelectedThreatId,
        selectedThreat,
        timeMachineThreatId,
        setTimeMachineThreatId,
        openThreatInTimeMachine,
        navigateToFilteredThreats,
        latestSimulation,
        saveSimulationSnapshot,
        savedScenarios,
        addSavedScenario,
        removeSavedScenario,
        clearSavedScenarios,
        checklistProgress,
        toggleChecklistStep,
        completeAllChecklistSteps,
        resetChecklistForThreat,
        securityHealth,
        getOrgHealthScore,
        alertsSubView,
        setAlertsSubView,
        assistantMessages,
        setAssistantMessages,
        notificationSettings,
        updateNotificationSettings,
        resetDemoData,
        unresolvedAlertCount,
        backendHealth,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
