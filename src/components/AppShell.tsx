import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  Bot,
  Building2,
  ChevronLeft,
  ChevronRight,
  FileText,
  GitBranch,
  History,
  Home,
  IndianRupee,
  LayoutDashboard,
  Menu,
  ScanSearch,
  Search,
  Settings,
  ShieldAlert,
  X,
} from 'lucide-react';
import { AppPage } from '../types';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { SeverityText } from './SeverityLabel';

const ANALYST_AVATAR = '/src/assets/images/analyst_avatar_1797932936891.jpg';

const NAV_ITEMS: Array<{
  id: AppPage;
  label: string;
  Icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'threats', label: 'Threat Intelligence', Icon: ShieldAlert },
  { id: 'organizations', label: 'Organization Monitoring', Icon: Building2 },
  { id: 'timemachine', label: 'Cyber Risk Time Machine', Icon: History },
  { id: 'assistant', label: 'AI Threat Assistant', Icon: Bot },
  { id: 'alerts', label: 'Alerts', Icon: Bell },
  { id: 'reports', label: 'Reports', Icon: FileText },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

const ADVANCED_TOOL_ITEMS: Array<{
  id: AppPage;
  label: string;
  Icon: typeof GitBranch;
}> = [
  { id: 'domino', label: 'Cyber Domino Effect', Icon: GitBranch },
  { id: 'budget', label: 'Security Budget Planner', Icon: IndianRupee },
  { id: 'detective', label: 'AI Threat Detective', Icon: ScanSearch },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activePage,
    setActivePage,
    organizations,
    selectedOrgId,
    setSelectedOrgId,
    globalSearch,
    setGlobalSearch,
    unresolvedAlertCount,
    orgThreats,
    setSelectedThreatId,
  } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const topAlerts = orgThreats
    .filter((t) => t.status !== 'Resolved' && (t.severity === 'Critical' || t.severity === 'High'))
    .slice(0, 5);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activePage !== 'threats') {
      setActivePage('threats');
    }
  };

  const navigate = (page: AppPage) => {
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F5F8FC] text-[#475569]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#172554]/25 lg:hidden print-hide"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-white border-r border-[#E2E8F0] transition-all duration-200 lg:sticky lg:top-0 lg:h-screen print-hide ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-[260px]'
        } ${mobileMenuOpen ? 'translate-x-0 w-[260px]' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Row */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#E2E8F0] shrink-0">
          <button
            type="button"
            onClick={() => navigate('overview')}
            className="flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
            title="DarkShield AI"
          >
            <BrandLogo compact={collapsed} />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-lg text-[#64748B] hover:text-[#172554] hover:bg-[#F5F8FC] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activePage === id;
            const showCount = id === 'alerts' && unresolvedAlertCount > 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                title={collapsed ? label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                  collapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  isActive
                    ? 'bg-[#EFF6FF] text-[#2563EB]'
                    : 'text-[#475569] hover:bg-[#F5F8FC] hover:text-[#172554]'
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive ? 'text-[#2563EB]' : 'text-[#64748B]'
                  }`}
                  strokeWidth={isActive ? 2.1 : 1.8}
                />
                <span className={`truncate flex-1 text-left ${collapsed ? 'lg:hidden' : ''}`}>
                  {label}
                </span>
                {showCount && !collapsed && (
                  <span className="text-[11px] font-semibold font-mono tabular-nums text-[#DC2626] shrink-0">
                    {unresolvedAlertCount}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-[#E2E8F0]">
            {!collapsed && (
              <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Advanced Security Tools
              </div>
            )}
            <div className="space-y-1">
              {ADVANCED_TOOL_ITEMS.map(({ id, label, Icon }) => {
                const isActive = activePage === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => navigate(id)}
                    title={collapsed ? label : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                      collapsed ? 'lg:justify-center lg:px-0' : ''
                    } ${
                      isActive
                        ? 'bg-[#EFF6FF] text-[#2563EB]'
                        : 'text-[#475569] hover:bg-[#F5F8FC] hover:text-[#172554]'
                    }`}
                  >
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        isActive ? 'text-[#2563EB]' : 'text-[#0D9488]'
                      }`}
                      strokeWidth={isActive ? 2.1 : 1.8}
                    />
                    <span className={`truncate flex-1 text-left ${collapsed ? 'lg:hidden' : ''}`}>
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Bottom Utility Links */}
        <div className="p-3 border-t border-[#E2E8F0] space-y-1 shrink-0">
          <button
            type="button"
            onClick={() => navigate('landing')}
            title="View Landing Page"
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-[#64748B] hover:bg-[#F5F8FC] hover:text-[#172554] transition-colors whitespace-nowrap ${
              collapsed ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            <Home className="w-[17px] h-[17px] shrink-0" />
            <span className={collapsed ? 'lg:hidden' : ''}>Landing Page</span>
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className={`hidden lg:flex w-full items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium text-[#64748B] hover:bg-[#F5F8FC] hover:text-[#172554] transition-colors whitespace-nowrap ${
              collapsed ? 'justify-center px-0' : ''
            }`}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="w-[17px] h-[17px] shrink-0" />
            ) : (
              <>
                <ChevronLeft className="w-[17px] h-[17px] shrink-0" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-[#E2E8F0] px-4 lg:px-7 flex items-center justify-between gap-4 print-hide">
          <div className="flex items-center gap-3 flex-1 min-w-0 max-w-md">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-lg text-[#475569] hover:bg-[#F5F8FC] hover:text-[#172554] lg:hidden shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <form onSubmit={handleSearchSubmit} className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search threats, IDs, or assets..."
                aria-label="Search threats, IDs, or assets"
                className="w-full h-9 pl-9 pr-3 text-sm bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#2563EB] focus:outline-none transition-colors"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Company Selector (Demonstration Mode) */}
            <div className="hidden sm:flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-[#64748B] shrink-0 hidden md:block" aria-hidden="true" />
              <select
                value={selectedOrgId}
                onChange={(e) => setSelectedOrgId(e.target.value)}
                aria-label="Select company (demonstration mode, not secure authentication)"
                title="Company switcher — demonstration mode only, not secure authentication"
                className="h-9 pl-2.5 pr-7 text-xs sm:text-[13px] font-medium bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] hover:border-[#2563EB]/50 focus:border-[#2563EB] focus:outline-none cursor-pointer max-w-[190px] truncate"
              >
                <option value="all">All Organizations</option>
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
              </select>
              <span className="hidden xl:inline text-[11px] font-medium text-[#0D9488] whitespace-nowrap shrink-0">
                Demo mode
              </span>
            </div>

            {/* Notification Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#172554] hover:border-[#CBD5E1] transition-colors"
                aria-label={`Notifications (${unresolvedAlertCount} unresolved priority alerts)`}
              >
                <Bell className="w-4 h-4" />
                {unresolvedAlertCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-semibold tabular-nums flex items-center justify-center">
                    {unresolvedAlertCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E2E8F0] rounded-xl shadow-lg overflow-hidden animate-panel-in">
                  <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#172554]">Priority Alerts</span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('alerts');
                      }}
                      className="text-xs font-medium text-[#2563EB] hover:underline whitespace-nowrap"
                    >
                      View all
                    </button>
                  </div>
                  <div className="divide-y divide-[#F1F5F9] max-h-72 overflow-y-auto">
                    {topAlerts.length === 0 ? (
                      <p className="px-4 py-6 text-xs text-[#64748B] text-center">
                        No open Critical or High priority alerts for this scope.
                      </p>
                    ) : (
                      topAlerts.map((alert) => (
                        <button
                          key={alert.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            setSelectedThreatId(alert.id);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-[#F5F8FC] transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <SeverityText severity={alert.severity} />
                            <span className="text-[11px] font-mono text-[#64748B] tabular-nums">
                              {alert.detectionDate}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-[#172554] line-clamp-1">
                            {alert.title}
                          </p>
                          <p className="text-[11px] text-[#64748B] mt-0.5">
                            {alert.organizationName}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Popover */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-lg hover:bg-[#F5F8FC] transition-colors"
                aria-label="User profile menu"
              >
                {!avatarFailed ? (
                  <img
                    src={ANALYST_AVATAR}
                    alt="Ananya Rao"
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="w-8 h-8 rounded-full object-cover border border-[#E2E8F0] shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[#172554] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                    AR
                  </div>
                )}
                <div className="hidden md:block text-left leading-tight">
                  <div className="text-xs font-semibold text-[#172554] whitespace-nowrap">
                    Ananya Rao
                  </div>
                  <div className="text-[11px] text-[#64748B] whitespace-nowrap">
                    Security Lead
                  </div>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-[#E2E8F0] rounded-xl shadow-lg py-1.5 animate-panel-in">
                  <div className="px-3.5 py-2 border-b border-[#F1F5F9]">
                    <p className="text-xs font-semibold text-[#172554]">Ananya Rao</p>
                    <p className="text-[11px] text-[#64748B]">ananya.rao@darkshield.example</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('organizations');
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#475569] hover:bg-[#F5F8FC] hover:text-[#172554]"
                  >
                    Manage Organizations
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('settings');
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#475569] hover:bg-[#F5F8FC] hover:text-[#172554]"
                  >
                    Workspace Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('landing');
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs text-[#475569] hover:bg-[#F5F8FC] hover:text-[#172554] border-t border-[#F1F5F9] mt-1 pt-2"
                  >
                    Back to Landing Page
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
