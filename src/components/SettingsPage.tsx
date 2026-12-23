import React, { useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Database,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function SettingsPage() {
  const {
    notificationSettings,
    updateNotificationSettings,
    pipelineStats,
    organizations,
    resetDemoData,
  } = useApp();

  const [confirmReset, setConfirmReset] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [aiStatus, setAiStatus] = useState<'checking' | 'gemini' | 'unavailable'>('checking');

  useEffect(() => {
    let active = true;
    fetch('/api/assistant/status')
      .then((res) => (res.ok ? res.json() : { configured: false }))
      .then((data) => {
        if (active) setAiStatus(data?.configured ? 'gemini' : 'unavailable');
      })
      .catch(() => {
        if (active) setAiStatus('unavailable');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleConfirmReset = () => {
    resetDemoData();
    setConfirmReset(false);
    setResetSuccess(true);
    setTimeout(() => setResetSuccess(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl animate-panel-in">
      <div>
        <p className="text-xs font-medium text-[#0D9488] mb-1">
          Workspace Preferences &amp; Data Transparency
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#172554]">Settings</h1>
        <p className="text-sm text-[#475569] mt-1">
          Inspect prototype storage details, notification preferences, and the synthetic preprocessing pipeline.
        </p>
      </div>

      {/* Data Pipeline Transparency */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Database className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-semibold text-[#172554]">
              Data Pipeline &amp; Prototype Storage
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Changes made during your demonstration are persisted locally in browser storage (prototype storage). No external database or live dark web crawler is connected.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-4 gap-3 pt-2">
          <div className="bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg p-3.5">
            <div className="text-[11px] text-[#64748B]">Raw Synthetic Input</div>
            <div className="text-xl font-bold font-mono text-[#172554] tabular-nums mt-1">
              {pipelineStats.rawRecordsIngested}
            </div>
          </div>
          <div className="bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg p-3.5">
            <div className="text-[11px] text-[#64748B]">Duplicates Removed</div>
            <div className="text-xl font-bold font-mono text-[#D97706] tabular-nums mt-1">
              {pipelineStats.duplicatesRemoved}
            </div>
          </div>
          <div className="bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg p-3.5">
            <div className="text-[11px] text-[#64748B]">Irrelevant Filtered</div>
            <div className="text-xl font-bold font-mono text-[#64748B] tabular-nums mt-1">
              {pipelineStats.irrelevantFiltered}
            </div>
          </div>
          <div className="bg-[#F0FDFA] border border-[#99F6E4] rounded-lg p-3.5">
            <div className="text-[11px] text-[#0D9488]">Active Records</div>
            <div className="text-xl font-bold font-mono text-[#0D9488] tabular-nums mt-1">
              {pipelineStats.verifiedSyntheticRecords}
            </div>
          </div>
        </div>

        <p className="text-xs text-[#64748B]">
          Matched across <strong className="text-[#172554] tabular-nums">{organizations.length}</strong> fictional organization profiles. Last processed: {pipelineStats.lastProcessedAt}.
        </p>
      </section>

      {/* AI Assistant Status */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Bot className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-semibold text-[#172554]">DarkShield Assistant Service</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Server-side Gemini integration status. Credentials are managed exclusively in server configuration.
            </p>
          </div>
        </div>
        <div className="text-xs font-semibold whitespace-nowrap">
          {aiStatus === 'checking' ? (
            <span className="text-[#64748B]">Checking status...</span>
          ) : aiStatus === 'gemini' ? (
            <span className="text-[#0D9488] inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Live Gemini AI Connected
            </span>
          ) : (
            <span className="text-[#D97706]">Demonstration Fallback Active</span>
          )}
        </div>
      </section>

      {/* Preferences */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#172554]">Notification &amp; Display Preferences</h2>
        <div className="divide-y divide-[#F1F5F9]">
          {(
            [
              {
                key: 'showDemoBanner',
                title: 'Show demonstration mode label on Overview',
                desc: 'Keep the subtle synthetic demonstration indicator visible during presentations.',
              },
              {
                key: 'criticalEmailAlerts',
                title: 'Critical alert notification preference (simulated)',
                desc: 'Prototype preference flag indicating immediate escalation for Critical findings.',
              },
              {
                key: 'dailyDigestSummary',
                title: 'Daily executive digest preference (simulated)',
                desc: 'Prototype preference flag for scheduled risk summary briefings.',
              },
              {
                key: 'simulationReminders',
                title: 'Periodic Risk Time Machine review reminder',
                desc: 'Encourages revisiting unmitigated high-priority controls after policy changes.',
              },
            ] as const
          ).map((item) => {
            const checked = notificationSettings[item.key];
            return (
              <div key={item.key} className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-[#172554]">{item.title}</div>
                  <div className="text-xs text-[#64748B] mt-0.5">{item.desc}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  onClick={() => updateNotificationSettings({ [item.key]: !checked })}
                  className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                    checked ? 'bg-[#2563EB] justify-end' : 'bg-[#CBD5E1] justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Reset Demonstration State */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#172554] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-semibold text-[#172554]">Reset Demonstration Data</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Restore the original 5 fictional organizations, 36 synthetic threat records, and default status values.
            </p>
            {resetSuccess && (
              <p className="text-xs font-medium text-[#16A34A] mt-1.5">
                Demonstration data has been reset to defaults.
              </p>
            )}
          </div>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg hover:bg-[#FEE2E2] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Data
          </button>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-2 text-xs font-medium text-[#475569] bg-white border border-[#E2E8F0] rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#DC2626] rounded-lg hover:bg-[#B91C1C]"
            >
              Confirm Reset
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
