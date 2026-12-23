import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { LandingPage } from './components/LandingPage';
import { OverviewPage } from './components/OverviewPage';
import { ThreatIntelligencePage } from './components/ThreatIntelligencePage';
import { OrganizationsPage } from './components/OrganizationsPage';
import { RiskTimeMachinePage } from './components/RiskTimeMachinePage';
import { AssistantPage } from './components/AssistantPage';
import { AlertsPage } from './components/AlertsPage';
import { ReportsPage } from './components/ReportsPage';
import { SettingsPage } from './components/SettingsPage';
import { DominoEffectPage } from './components/DominoEffectPage';
import { BudgetPlannerPage } from './components/BudgetPlannerPage';
import { ThreatDetectivePage } from './components/ThreatDetectivePage';
import { ThreatDetailPanel } from './components/ThreatDetailPanel';

function DarkShieldWorkspace() {
  const { activePage } = useApp();

  if (activePage === 'landing') {
    return <LandingPage />;
  }

  return (
    <>
      <AppShell>
        {activePage === 'overview' && <OverviewPage />}
        {activePage === 'threats' && <ThreatIntelligencePage />}
        {activePage === 'organizations' && <OrganizationsPage />}
        {activePage === 'timemachine' && <RiskTimeMachinePage />}
        {activePage === 'assistant' && <AssistantPage />}
        {activePage === 'alerts' && <AlertsPage />}
        {activePage === 'reports' && <ReportsPage />}
        {activePage === 'settings' && <SettingsPage />}
        {activePage === 'domino' && <DominoEffectPage />}
        {activePage === 'budget' && <BudgetPlannerPage />}
        {activePage === 'detective' && <ThreatDetectivePage />}
      </AppShell>
      <ThreatDetailPanel />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <DarkShieldWorkspace />
    </AppProvider>
  );
}
