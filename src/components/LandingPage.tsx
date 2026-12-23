import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bot,
  Building2,
  Database,
  FileBarChart2,
  Filter,
  GitBranch,
  History,
  IndianRupee,
  Layers,
  Radar,
  ScanSearch,
  ShieldCheck,
  BellRing,
  Cpu,
} from 'lucide-react';
import { AppPage } from '../types';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';

const HERO_IMAGE = '/src/assets/images/hero_security_shield_1797932934160.jpg';
const HORIZON_IMAGE = '/src/assets/images/risk_horizon_visual_1797932933460.jpg';

const WORKFLOW_STAGES = [
  {
    step: '01',
    title: 'Detect',
    description: 'Consolidate synthetic exposure indicators, phishing reports, and suspicious activity alerts.',
    Icon: Radar,
    accent: '#2563EB',
  },
  {
    step: '02',
    title: 'Analyze',
    description: 'Deduplicate records, match them to monitored domains, and calculate transparent risk scores.',
    Icon: Activity,
    accent: '#0D9488',
  },
  {
    step: '03',
    title: 'Alert',
    description: 'Prioritize critical findings into calm, actionable queues with clear plain-language context.',
    Icon: BellRing,
    accent: '#EA580C',
  },
  {
    step: '04',
    title: 'Prevent',
    description: 'Simulate security controls inside the Cyber Risk Time Machine before deciding next steps.',
    Icon: ShieldCheck,
    accent: '#16A34A',
  },
];

const PIPELINE_STEPS = [
  { label: 'Synthetic Dataset', sub: 'Authorized intel feed', Icon: Database },
  { label: 'Preprocessing', sub: 'Deduplicate & filter', Icon: Filter },
  { label: 'Classification', sub: 'Org domain matching', Icon: Layers },
  { label: 'Risk Engine', sub: 'Transparent scoring', Icon: Cpu },
  { label: 'Actionable Output', sub: 'Alerts, reports & sim', Icon: FileBarChart2 },
];

const ADVANCED_TOOLS: Array<{
  page: AppPage;
  title: string;
  description: string;
  Icon: typeof GitBranch;
  accent: string;
}> = [
  {
    page: 'domino',
    title: 'Cyber Domino Effect',
    description: 'Visualize how one threat could ripple across Finance, HR, IT, Customer Data, and Operations.',
    Icon: GitBranch,
    accent: '#2563EB',
  },
  {
    page: 'budget',
    title: 'Security Budget Planner',
    description: 'Plan an illustrative INR cybersecurity budget across six core defensive categories.',
    Icon: IndianRupee,
    accent: '#0D9488',
  },
  {
    page: 'detective',
    title: 'AI Threat Detective',
    description: 'Correlate related records and remove duplicate alert noise with transparent matching reasons.',
    Icon: ScanSearch,
    accent: '#2563EB',
  },
];

export function LandingPage() {
  const { setActivePage, pipelineStats, organizations } = useApp();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [horizonImgFailed, setHorizonImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F5F8FC] text-[#475569] flex flex-col">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-5 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="whitespace-nowrap shrink-0 focus:outline-none"
          >
            <BrandLogo />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569]">
            <a href="#workflow" className="hover:text-[#172554] transition-colors whitespace-nowrap shrink-0">
              Workflow
            </a>
            <a href="#capabilities" className="hover:text-[#172554] transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#time-machine" className="hover:text-[#172554] transition-colors whitespace-nowrap shrink-0">
              Time Machine
            </a>
            <a href="#advanced-tools" className="hover:text-[#172554] transition-colors whitespace-nowrap shrink-0">
              Advanced Tools
            </a>
            <a href="#architecture" className="hover:text-[#172554] transition-colors whitespace-nowrap shrink-0">
              Architecture
            </a>
          </nav>

          <button
            type="button"
            onClick={() => setActivePage('overview')}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
          >
            Launch Dashboard
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-5 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold tracking-wide text-[#0D9488]">
                Detect Early. Understand Risk. Prevent Damage.
              </p>
              <h1
                className="text-[#172554] font-bold tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.65rem)', textWrap: 'balance' }}
              >
                See Threats Before They Become Damage.
              </h1>
              <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-xl">
                DarkShield AI transforms complex threat intelligence into actionable insights,
                helping organizations identify risks early and make proactive security decisions.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => setActivePage('overview')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
                >
                  Launch Dashboard
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActivePage('timemachine')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#172554] bg-white border border-[#E2E8F0] rounded-lg hover:border-[#2563EB]/60 hover:text-[#2563EB] transition-colors whitespace-nowrap"
                >
                  <History className="w-4 h-4 text-[#0D9488]" />
                  Explore Risk Time Machine
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-4 text-xs text-[#64748B]">
                <span className="tabular-nums font-medium text-[#172554]">
                  {pipelineStats.verifiedSyntheticRecords} synthetic threat records
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-medium text-[#172554]">
                  {organizations.length} demo organizations
                </span>
                <span aria-hidden="true">·</span>
                <span>Interactive demonstration mode</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm">
                {!heroImgFailed ? (
                  <img
                    src={HERO_IMAGE}
                    alt="Digital security shield surrounded by connected protective network nodes"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full aspect-[4/3] object-cover"
                  />
                ) : (
                  <div className="aspect-[4/3] bg-gradient-to-br from-[#EFF6FF] via-[#F5F8FC] to-[#F0FDFA] flex flex-col items-center justify-center p-10 text-center">
                    <ShieldCheck className="w-16 h-16 text-[#2563EB] mb-3" />
                    <p className="text-sm font-semibold text-[#172554]">
                      Protective Threat Intelligence Network
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Four-Stage Visual Workflow */}
        <section id="workflow" className="bg-white border-y border-[#E2E8F0] py-16">
          <div className="max-w-7xl mx-auto px-5 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold text-[#2563EB] mb-2">Security Workflow</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#172554]">
                Four clear steps from early signal to prevention
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {WORKFLOW_STAGES.map(({ step, title, description, Icon, accent }, idx) => (
                <div key={title} className="relative bg-[#F5F8FC] border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div
                        className="w-10 h-10 rounded-lg bg-white border border-[#E2E8F0] flex items-center justify-center"
                        style={{ color: accent }}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-mono font-semibold text-[#94A3B8] tabular-nums">
                        {step}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#172554] mb-2">{title}</h3>
                    <p className="text-sm text-[#475569] leading-relaxed">{description}</p>
                  </div>
                  {idx < WORKFLOW_STAGES.length - 1 && (
                    <ArrowRight
                      className="hidden lg:block w-4 h-4 text-[#94A3B8] absolute -right-5 top-1/2 -translate-y-1/2 z-10"
                      aria-hidden="true"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Core Capabilities Asymmetric Grid */}
        <section id="capabilities" className="max-w-7xl mx-auto px-5 lg:px-8 py-16 lg:py-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-[#0D9488] mb-2">Platform Capabilities</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#172554]">
                Built for calm, confident security decisions
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('threats')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] whitespace-nowrap shrink-0"
            >
              Browse Threat Intelligence
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 bg-white border border-[#E2E8F0] rounded-xl p-7 flex flex-col justify-between">
              <div>
                <Building2 className="w-6 h-6 text-[#2563EB] mb-4" />
                <h3 className="text-lg font-semibold text-[#172554] mb-2">
                  Organization-Specific Monitoring
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed max-w-2xl">
                  Track digital assets, domains, and threat matches tailored to each organization profile. Every finding explains clearly why it applies to your environment so teams skip irrelevant noise.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-[#F1F5F9] flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#64748B]">
                <span>Credential Exposure</span>
                <span aria-hidden="true">·</span>
                <span>Sensitive Data Leaks</span>
                <span aria-hidden="true">·</span>
                <span>Phishing Reports</span>
                <span aria-hidden="true">·</span>
                <span>Malware Reports</span>
                <span aria-hidden="true">·</span>
                <span>Suspicious Activity</span>
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-7 flex flex-col justify-between">
              <div>
                <Bot className="w-6 h-6 text-[#0D9488] mb-4" />
                <h3 className="text-lg font-semibold text-[#172554] mb-2">
                  DarkShield Assistant
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  Translate technical alerts into plain, executive-ready defensive guidance with contextual Q&amp;A powered by Gemini AI when configured.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('assistant')}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D9488] hover:text-[#0F766E] whitespace-nowrap"
              >
                Open Assistant
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Cyber Risk Time Machine Spotlight */}
        <section id="time-machine" className="max-w-7xl mx-auto px-5 lg:px-8 pb-16 lg:pb-20">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden grid lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 p-8 lg:p-10 flex flex-col justify-center">
              <p className="text-xs font-semibold text-[#2563EB] mb-2">Featured Innovation</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#172554] mb-3">
                Cyber Risk Time Machine
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed mb-6">
                Compare how today&apos;s preventive actions—such as MFA rollout, password resets, session revocation, and timely patching—could shift an organization&apos;s illustrative risk score over the next 12 weeks.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setActivePage('timemachine')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
                >
                  Open Risk Time Machine
                  <ArrowRight className="w-4 h-4" />
                </button>
                <span className="text-xs text-[#64748B]">
                  Rule-based illustrative simulation
                </span>
              </div>
            </div>
            <div className="lg:col-span-7 bg-[#F5F8FC] border-t lg:border-t-0 lg:border-l border-[#E2E8F0]">
              {!horizonImgFailed ? (
                <img
                  src={HORIZON_IMAGE}
                  alt="Layered translucent timeline planes shifting from risk ripples to calm protected contours"
                  referrerPolicy="no-referrer"
                  onError={() => setHorizonImgFailed(true)}
                  className="w-full h-full object-cover min-h-[260px]"
                />
              ) : (
                <div className="w-full h-full min-h-[260px] flex items-center justify-center p-8 bg-gradient-to-r from-[#FFF7ED] via-[#EFF6FF] to-[#F0FDFA]">
                  <History className="w-12 h-12 text-[#2563EB]" />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Advanced Security Tools (Version 3.0) */}
        <section id="advanced-tools" className="max-w-7xl mx-auto px-5 lg:px-8 pb-16 lg:pb-20">
          <div className="max-w-2xl mb-9">
            <p className="text-xs font-semibold text-[#0D9488] mb-2">Version 3.0 Suite</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#172554]">
              Advanced Security Tools
            </h2>
            <p className="text-sm sm:text-base text-[#475569] mt-2">
              Three interactive decision-support tools connected to the same fictional organizations and synthetic threat records.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {ADVANCED_TOOLS.map(({ page, title, description, Icon, accent }) => (
              <button
                key={page}
                type="button"
                onClick={() => setActivePage(page)}
                className="text-left bg-white border border-[#E2E8F0] rounded-xl p-6 hover:border-[#2563EB]/60 hover:shadow-sm transition-all flex flex-col justify-between group"
              >
                <div>
                  <div
                    className="w-10 h-10 rounded-lg bg-[#F5F8FC] border border-[#E2E8F0] flex items-center justify-center mb-4"
                    style={{ color: accent }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-[#172554] mb-1.5 group-hover:text-[#2563EB] transition-colors">
                    {title}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">{description}</p>
                </div>
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB]">
                  Open tool
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* System Architecture Pipeline */}
        <section id="architecture" className="bg-white border-t border-[#E2E8F0] py-16">
          <div className="max-w-7xl mx-auto px-5 lg:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold text-[#0D9488] mb-2">System Workflow</p>
              <h2 className="text-2xl font-bold tracking-tight text-[#172554]">
                Unified synthetic intelligence pipeline
              </h2>
              <p className="text-sm text-[#475569] mt-2">
                Dashboard totals, alerts, reports, and risk simulations are computed directly from the same deduplicated dataset—never hardcoded per screen.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {PIPELINE_STEPS.map(({ label, sub, Icon }) => (
                <div key={label} className="bg-[#F5F8FC] border border-[#E2E8F0] rounded-xl p-4">
                  <Icon className="w-5 h-5 text-[#2563EB] mb-3" />
                  <div className="text-sm font-semibold text-[#172554]">{label}</div>
                  <div className="text-xs text-[#64748B] mt-0.5">{sub}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E2E8F0] bg-[#F5F8FC] py-8">
        <div className="max-w-7xl mx-auto px-5 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#64748B]">
          <div>
            <span className="font-semibold text-[#172554]">DarkShield AI</span> · Detect Early. Understand Risk. Prevent Damage.
          </div>
          <div>
            Synthetic demonstration environment · No real leaked credentials or unauthorized scanning.
          </div>
        </div>
      </footer>
    </div>
  );
}
