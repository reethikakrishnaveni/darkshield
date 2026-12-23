import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  ALL_SEVERITIES,
  ALL_STATUSES,
  SEVERITY_ORDER,
} from '../types';
import { useApp } from '../context/AppContext';
import { SeverityText, StatusText } from '../components/SeverityLabel';

type SortField = 'date' | 'severity' | 'confidence' | 'riskScore';

const PAGE_SIZE = 10;

export function ThreatIntelligencePage() {
  const {
    orgThreats,
    selectedOrganization,
    globalSearch,
    setGlobalSearch,
    threatCategoryFilter,
    setThreatCategoryFilter,
    threatSeverityFilter,
    setThreatSeverityFilter,
    setSelectedThreatId,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const list = orgThreats.filter((t) => {
      if (threatCategoryFilter !== 'All' && t.category !== threatCategoryFilter) return false;
      if (threatSeverityFilter !== 'All' && t.severity !== threatSeverityFilter) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.organizationName.toLowerCase().includes(q) ||
        t.affectedAssets.some((a) => a.toLowerCase().includes(q))
      );
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'date') {
        cmp = `${a.detectionDate} ${a.detectionTime}`.localeCompare(
          `${b.detectionDate} ${b.detectionTime}`,
        );
      } else if (sortBy === 'severity') {
        cmp = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
      } else if (sortBy === 'confidence') {
        cmp = a.confidence - b.confidence;
      } else {
        cmp = a.riskScore - b.riskScore;
      }
      return sortDir === 'desc' ? -cmp : cmp;
    });

    return list;
  }, [
    orgThreats,
    globalSearch,
    threatCategoryFilter,
    threatSeverityFilter,
    statusFilter,
    sortBy,
    sortDir,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  useEffect(() => {
    setPage(1);
  }, [globalSearch, threatCategoryFilter, threatSeverityFilter, statusFilter, sortBy, sortDir, selectedOrganization]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  const hasFilters =
    Boolean(globalSearch.trim()) ||
    threatCategoryFilter !== 'All' ||
    threatSeverityFilter !== 'All' ||
    statusFilter !== 'All';

  const clearFilters = () => {
    setGlobalSearch('');
    setThreatCategoryFilter('All');
    setThreatSeverityFilter('All');
    setStatusFilter('All');
  };

  return (
    <div className="space-y-6 animate-panel-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0D9488] mb-1">
            {selectedOrganization ? selectedOrganization.name : 'All Organizations'} · Synthetic intelligence records
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-[#172554]">
            Threat Intelligence
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Search, filter, and inspect deduplicated demonstration findings. Click any row for full context.
          </p>
        </div>
        <div className="text-xs text-[#64748B] tabular-nums">
          Showing <span className="font-semibold text-[#172554]">{filtered.length}</span> of{' '}
          <span className="font-semibold text-[#172554]">{orgThreats.length}</span> records
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-4">
            <label htmlFor="ti-search" className="block text-[11px] font-medium text-[#64748B] mb-1">
              Search Records
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="ti-search"
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="ID, title, organization, asset..."
                className="w-full h-9 pl-9 pr-3 text-sm bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="ti-category" className="block text-[11px] font-medium text-[#64748B] mb-1">
              Category
            </label>
            <select
              id="ti-category"
              value={threatCategoryFilter}
              onChange={(e) => setThreatCategoryFilter(e.target.value)}
              className="w-full h-9 px-2.5 text-xs font-medium bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="All">All Categories</option>
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="ti-severity" className="block text-[11px] font-medium text-[#64748B] mb-1">
              Severity
            </label>
            <select
              id="ti-severity"
              value={threatSeverityFilter}
              onChange={(e) => setThreatSeverityFilter(e.target.value)}
              className="w-full h-9 px-2.5 text-xs font-medium bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="All">All Severities</option>
              {ALL_SEVERITIES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="ti-status" className="block text-[11px] font-medium text-[#64748B] mb-1">
              Status
            </label>
            <select
              id="ti-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full h-9 px-2.5 text-xs font-medium bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="All">All Statuses</option>
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="ti-sort" className="block text-[11px] font-medium text-[#64748B] mb-1">
              Sort By
            </label>
            <div className="flex gap-1.5">
              <select
                id="ti-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortField)}
                className="flex-1 min-w-0 h-9 px-2 text-xs font-medium bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] focus:border-[#2563EB] focus:outline-none"
              >
                <option value="date">Detection Date</option>
                <option value="severity">Severity</option>
                <option value="confidence">Confidence</option>
                <option value="riskScore">Risk Score</option>
              </select>
              <button
                type="button"
                onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
                className="h-9 px-2.5 text-xs font-medium bg-[#F5F8FC] border border-[#E2E8F0] rounded-lg text-[#172554] hover:border-[#2563EB]/50 whitespace-nowrap"
                title={`Sort order: ${sortDir === 'desc' ? 'Descending' : 'Ascending'}`}
              >
                {sortDir === 'desc' ? 'Desc' : 'Asc'}
              </button>
            </div>
          </div>
        </div>

        {hasFilters && (
          <div className="mt-3 pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
            <span className="text-xs text-[#64748B]">Filters active</span>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] hover:underline"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset filters
            </button>
          </div>
        )}
      </div>

      {/* Data Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        {paginated.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="text-sm font-semibold text-[#172554]">No matching threat records</p>
            <p className="text-xs text-[#64748B] mt-1">
              Try loosening your search terms or clearing active filters.
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8]"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F5F8FC] border-b border-[#E2E8F0] text-[11px] font-semibold text-[#64748B]">
                  <th className="py-3 px-5 whitespace-nowrap">Threat ID</th>
                  <th className="py-3 px-4">Threat Title</th>
                  <th className="py-3 px-4 whitespace-nowrap">Category</th>
                  <th className="py-3 px-4 whitespace-nowrap">Organization</th>
                  <th className="py-3 px-4 whitespace-nowrap">Date</th>
                  <th className="py-3 px-4 whitespace-nowrap">Severity</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Confidence</th>
                  <th className="py-3 px-5 whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-[13px]">
                {paginated.map((record) => (
                  <tr
                    key={record.id}
                    onClick={() => setSelectedThreatId(record.id)}
                    className="hover:bg-[#F5F8FC] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-5 font-mono text-xs font-medium text-[#172554] tabular-nums whitespace-nowrap">
                      {record.id}
                    </td>
                    <td className="py-3.5 px-4 max-w-[290px]">
                      <div className="font-medium text-[#172554] truncate">{record.title}</div>
                      <div className="text-[11px] text-[#64748B] truncate mt-0.5 tabular-nums">
                        Risk score {record.riskScore}/100 · {record.affectedAssets.length} asset{record.affectedAssets.length === 1 ? '' : 's'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#475569] whitespace-nowrap">
                      {record.category}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#475569] whitespace-nowrap">
                      {record.organizationName}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                      {record.detectionDate}
                    </td>
                    <td className="py-3.5 px-4">
                      <SeverityText severity={record.severity} />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-medium text-[#172554] tabular-nums whitespace-nowrap">
                      {record.confidence}%
                    </td>
                    <td className="py-3.5 px-5">
                      <StatusText status={record.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F5F8FC] flex items-center justify-between gap-4 text-xs text-[#64748B]">
          <span className="tabular-nums">
            Page <strong className="text-[#172554]">{page}</strong> of{' '}
            <strong className="text-[#172554]">{totalPages}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 font-medium bg-white border border-[#E2E8F0] rounded-lg text-[#172554] hover:border-[#2563EB]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 font-medium bg-white border border-[#E2E8F0] rounded-lg text-[#172554] hover:border-[#2563EB]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <p className="text-xs text-[#64748B]">
        All records are synthetic demonstration entries. No real credentials, breach dumps, or personal data are stored or displayed.
      </p>
    </div>
  );
}
