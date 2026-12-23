import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Globe,
  History,
  Plus,
  Server,
  X,
} from 'lucide-react';
import { SecurityPosture } from '../types';
import { useApp } from '../context/AppContext';
import { computeOrganizationRiskScore, getRiskBand } from '../lib/riskEngine';
import { RiskGauge } from '../components/RiskGauge';
import { SeverityText, StatusText } from '../components/SeverityLabel';

export function OrganizationsPage() {
  const {
    organizations,
    selectedOrgId,
    setSelectedOrgId,
    addOrganization,
    threats,
    getOrgHealthScore,
    setSelectedThreatId,
    openThreatInTimeMachine,
  } = useApp();

  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');
  const [industry, setIndustry] = useState('Technology & SaaS');
  const [region, setRegion] = useState('North America');
  const [assetsText, setAssetsText] = useState('Corporate SSO, Customer Portal, Billing API');
  const [securityStatus, setSecurityStatus] = useState<SecurityPosture>('Guarded');
  const [formError, setFormError] = useState('');

  // Focus defaults to selected org, or first org if 'all'
  const focusedOrg = useMemo(() => {
    if (selectedOrgId !== 'all') {
      return organizations.find((o) => o.id === selectedOrgId) ?? organizations[0];
    }
    return organizations[0];
  }, [organizations, selectedOrgId]);

  const focusedThreats = useMemo(
    () =>
      threats
        .filter((t) => t.organizationId === focusedOrg.id)
        .sort((a, b) => b.riskScore - a.riskScore),
    [threats, focusedOrg.id],
  );

  const focusedRiskScore = useMemo(
    () => computeOrganizationRiskScore(focusedThreats),
    [focusedThreats],
  );

  const focusedBand = getRiskBand(focusedRiskScore);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanDomain = domain.trim().toLowerCase();
    if (!cleanName || !cleanDomain) {
      setFormError('Please provide both an organization name and a domain.');
      return;
    }
    if (!cleanDomain.includes('.')) {
      setFormError('Enter a valid fictional domain (e.g., acmecorp.example).');
      return;
    }

    const parsedAssets = assetsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const created = addOrganization({
      name: cleanName,
      domain: cleanDomain,
      industry: industry.trim() || 'Enterprise',
      region: region.trim() || 'Global',
      digitalAssets: parsedAssets.length ? parsedAssets : ['Primary Web Portal', 'Corporate SSO'],
      securityStatus,
      contactTeam: 'Security Operations',
    });

    setSelectedOrgId(created.id);
    setName('');
    setDomain('');
    setAssetsText('Corporate SSO, Customer Portal, Billing API');
    setFormError('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6 animate-panel-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0D9488] mb-1">
            Prototype Local Storage · {organizations.length} monitored profiles
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#172554]">
            Organization Monitoring
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Create and select fictional organizations to inspect matched threat intelligence and exposure context.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Organization
        </button>
      </div>

      {/* Add Organization Inline Modal */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="add-org-title">
          <div
            className="fixed inset-0 bg-[#172554]/25 backdrop-blur-[1px]"
            onClick={() => setShowAddForm(false)}
            aria-hidden="true"
          />
          <form
            onSubmit={handleCreate}
            className="relative z-10 w-full max-w-lg bg-white border border-[#E2E8F0] rounded-2xl shadow-xl p-6 space-y-4 animate-panel-in"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="add-org-title" className="text-lg font-semibold text-[#172554]">
                  Create Organization Profile
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Use a fictional organization name and .example domain for demonstration.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172554] hover:bg-[#F5F8FC]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <p className="text-xs font-medium text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                {formError}
              </p>
            )}

            <div className="grid sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="org-name" className="block text-xs font-medium text-[#172554] mb-1">
                  Organization Name
                </label>
                <input
                  id="org-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Meridian BioLabs"
                  className="w-full h-9 px-3 text-sm bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:bg-white focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="org-domain" className="block text-xs font-medium text-[#172554] mb-1">
                  Domain Name
                </label>
                <input
                  id="org-domain"
                  type="text"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="meridianbio.example"
                  className="w-full h-9 px-3 text-sm bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:bg-white focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="org-industry" className="block text-xs font-medium text-[#172554] mb-1">
                  Industry
                </label>
                <input
                  id="org-industry"
                  type="text"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full h-9 px-3 text-sm bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:bg-white focus:border-[#2563EB] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="org-status" className="block text-xs font-medium text-[#172554] mb-1">
                  Baseline Security Status
                </label>
                <select
                  id="org-status"
                  value={securityStatus}
                  onChange={(e) => setSecurityStatus(e.target.value as SecurityPosture)}
                  className="w-full h-9 px-2.5 text-sm bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:bg-white focus:border-[#2563EB] focus:outline-none"
                >
                  <option value="Strong">Strong</option>
                  <option value="Guarded">Guarded</option>
                  <option value="At Risk">At Risk</option>
                  <option value="Critical Watch">Critical Watch</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="org-region" className="block text-xs font-medium text-[#172554] mb-1">
                Primary Region
              </label>
              <input
                id="org-region"
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full h-9 px-3 text-sm bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:bg-white focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="org-assets" className="block text-xs font-medium text-[#172554] mb-1">
                Digital Assets (comma-separated)
              </label>
              <input
                id="org-assets"
                type="text"
                value={assetsText}
                onChange={(e) => setAssetsText(e.target.value)}
                className="w-full h-9 px-3 text-sm bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:bg-white focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-4 py-2 text-sm font-medium text-[#475569] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F5F8FC]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8]"
              >
                Save Organization
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Organization Selector Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {organizations.map((org) => {
          const list = threats.filter((t) => t.organizationId === org.id);
          const score = computeOrganizationRiskScore(list);
          const band = getRiskBand(score);
          const active = focusedOrg.id === org.id;

          return (
            <button
              key={org.id}
              type="button"
              onClick={() => setSelectedOrgId(org.id)}
              className={`text-left bg-white rounded-xl p-4 border transition-all ${
                active
                  ? 'border-[#2563EB] ring-2 ring-[#2563EB]/15'
                  : 'border-[#E2E8F0] hover:border-[#94A3B8]'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <Building2 className={`w-5 h-5 shrink-0 ${active ? 'text-[#2563EB]' : 'text-[#64748B]'}`} />
                <span className="text-xs font-mono font-bold tabular-nums" style={{ color: band.color }}>
                  {score}/100
                </span>
              </div>
              <div className="text-sm font-semibold text-[#172554] line-clamp-1">
                {org.name}
              </div>
              <div className="text-[11px] text-[#64748B] truncate mt-0.5">{org.domain}</div>
              <div className="text-[11px] text-[#64748B] mt-3 pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between">
                <span>{org.industry}</span>
                <span className="tabular-nums font-medium text-[#172554]">
                  {list.length} threats
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Focused Organization Overview */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#0D9488]">Selected Profile</p>
            <h2 className="text-xl font-bold text-[#172554] mt-1">{focusedOrg.name}</h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mt-1.5">
              <span className="inline-flex items-center gap-1">
                <Globe className="w-3.5 h-3.5" />
                {focusedOrg.domain}
              </span>
              <span aria-hidden="true">·</span>
              <span>{focusedOrg.industry}</span>
            </div>
          </div>

          <div className="flex justify-center py-2">
            <RiskGauge
              score={focusedRiskScore}
              size={176}
              subtitle={`${focusedBand.label} illustrative posture · ${focusedOrg.securityStatus}`}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-[#F1F5F9] text-center">
            <div>
              <div className="text-lg font-bold text-[#172554] tabular-nums">
                {focusedThreats.filter((t) => t.status !== 'Resolved').length}
              </div>
              <div className="text-[11px] text-[#64748B]">Open threats</div>
            </div>
            <div>
              <div className="text-lg font-bold text-[#16A34A] tabular-nums">
                {focusedThreats.filter((t) => t.status === 'Resolved').length}
              </div>
              <div className="text-[11px] text-[#64748B]">Resolved</div>
            </div>
            <div>
              <div
                className="text-lg font-bold font-mono tabular-nums"
                style={{ color: getOrgHealthScore(focusedOrg.id).color }}
              >
                {getOrgHealthScore(focusedOrg.id).score}
              </div>
              <div className="text-[11px] text-[#64748B]">Health score</div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0]">
            <h3 className="text-xs font-semibold text-[#172554] mb-2.5 flex items-center gap-1.5">
              <Server className="w-4 h-4 text-[#2563EB]" />
              Monitored Digital Assets
            </h3>
            <ul className="divide-y divide-[#F1F5F9]">
              {focusedOrg.digitalAssets.map((asset) => {
                const count = focusedThreats.filter((t) => t.affectedAssets.includes(asset)).length;
                return (
                  <li key={asset} className="py-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-[#172554]">{asset}</span>
                    <span className="text-[#64748B] tabular-nums">
                      {count} match{count === 1 ? '' : 'es'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Prioritized Relevant Threat List */}
        <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#172554]">
                Prioritized Threats &amp; Relevance Rationale
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Automatically matched to {focusedOrg.domain} and ranked by risk score
              </p>
            </div>
          </div>

          {focusedThreats.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-[#172554]">
                No matched synthetic threats for {focusedOrg.name}
              </p>
              <p className="text-xs text-[#64748B] mt-1 max-w-md mx-auto">
                Newly created demonstration profiles start clean until synthetic intelligence feeds match their domain or digital assets.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {focusedThreats.map((threat) => (
                <div key={threat.id} className="p-5 hover:bg-[#F5F8FC]/60 transition-colors">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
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
                      <h3 className="text-sm font-semibold text-[#172554]">{threat.title}</h3>
                      <p className="text-xs text-[#475569] leading-relaxed">
                        <span className="font-semibold text-[#172554]">Why relevant:</span>{' '}
                        {threat.relevanceReason}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        Affected: {threat.affectedAssets.join(', ')}
                      </p>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      <div className="text-right">
                        <span
                          className="text-lg font-bold font-mono tabular-nums"
                          style={{ color: getRiskBand(threat.riskScore).color }}
                        >
                          {threat.riskScore}
                        </span>
                        <span className="text-xs text-[#94A3B8]">/100</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedThreatId(threat.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#172554] bg-white border border-[#E2E8F0] rounded-lg hover:border-[#2563EB]/50 whitespace-nowrap"
                        >
                          Details
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openThreatInTimeMachine(threat.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#2563EB] bg-[#EFF6FF] rounded-lg hover:bg-[#DBEAFE] whitespace-nowrap"
                        >
                          <History className="w-3 h-3" />
                          Simulate
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
