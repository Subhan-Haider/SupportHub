import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { formatDate, formatRelativeTime } from '../../lib/utils';
import {
  History,
  Shield,
  Clock,
  User,
  Filter,
  Search,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  ExternalLink,
  Activity,
  CheckCircle2,
  Database,
  ArrowUpDown,
  Smartphone,
  Globe,
  Tag,
} from 'lucide-react';

interface ActivityLogItem {
  id: string;
  adminId: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  details: any;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  admin?: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  } | null;
}

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function ActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLogItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters & Pagination
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(30);
  const [actionFilter, setActionFilter] = useState('all');
  const [adminFilter, setAdminFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 30,
    total: 0,
    totalPages: 1,
  });

  // Filter options loaded from server
  const [availableActions, setAvailableActions] = useState<string[]>([]);
  const [availableAdmins, setAvailableAdmins] = useState<Array<{ id: string; name: string; email: string }>>([]);

  // Selected item for drawer/modal
  const [selectedLog, setSelectedLog] = useState<ActivityLogItem | null>(null);

  // Load available filter options once
  useEffect(() => {
    async function loadMeta() {
      try {
        const res = await api.get('/activity/meta');
        if (res.data?.success) {
          if (Array.isArray(res.data.actions)) setAvailableActions(res.data.actions);
          if (Array.isArray(res.data.admins)) setAvailableAdmins(res.data.admins);
        }
      } catch (err) {
        // Silently fail metadata, default options remain
      }
    }
    loadMeta();
  }, []);

  const loadLogs = useCallback(
    async (targetPage = page, isBackgroundRefresh = false) => {
      try {
        if (isBackgroundRefresh) {
          setIsRefreshing(true);
        } else {
          setIsLoading(true);
        }
        setError(null);

        const params: Record<string, string | number> = {
          page: targetPage,
          limit,
        };

        if (actionFilter && actionFilter !== 'all') {
          params.action = actionFilter;
        }
        if (adminFilter && adminFilter !== 'all') {
          params.adminId = adminFilter;
        }
        if (activeSearch.trim()) {
          params.search = activeSearch.trim();
        }

        const res = await api.get('/activity', { params });
        if (res.data?.success) {
          setLogs(res.data.logs || []);
          if (res.data.pagination) {
            setPagination(res.data.pagination);
          }
        } else {
          setError(res.data?.error?.message || 'Failed to load activity logs.');
        }
      } catch (err: any) {
        console.error('Error fetching activity audit logs:', err);
        const errMsg =
          err.response?.data?.error?.message ||
          err.response?.data?.message ||
          'Failed to load activity audit logs. Check your connection or server status.';
        setError(errMsg);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [page, limit, actionFilter, adminFilter, activeSearch]
  );

  useEffect(() => {
    loadLogs(page, false);
  }, [page, limit, actionFilter, adminFilter, activeSearch, loadLogs]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setActiveSearch(searchQuery);
  };

  const handleClearFilters = () => {
    setActionFilter('all');
    setAdminFilter('all');
    setSearchQuery('');
    setActiveSearch('');
    setPage(1);
  };

  const getActionBadge = (action: string) => {
    const act = action.toLowerCase();
    if (act.includes('login') || act.includes('auth')) {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (act.includes('ticket.create') || act.includes('project.create')) {
      return 'bg-sky-50 text-sky-700 border-sky-200';
    }
    if (act.includes('reply')) {
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    }
    if (act.includes('internal_note') || act.includes('note')) {
      return 'bg-purple-50 text-purple-700 border-purple-200';
    }
    if (act.includes('delete') || act.includes('remove')) {
      return 'bg-rose-50 text-rose-700 border-rose-200';
    }
    if (act.includes('template')) {
      return 'bg-violet-50 text-violet-700 border-violet-200';
    }
    if (act.includes('update') || act.includes('settings')) {
      return 'bg-amber-50 text-amber-700 border-amber-200';
    }
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const formatDetailSummary = (details: any) => {
    if (!details) return '-';
    if (typeof details === 'string') return details;
    if (typeof details === 'object') {
      const keys = Object.keys(details);
      if (keys.length === 0) return '-';
      const preview = keys
        .slice(0, 3)
        .map((k) => `${k}: ${typeof details[k] === 'object' ? '...' : String(details[k])}`)
        .join(' · ');
      return preview + (keys.length > 3 ? ' …' : '');
    }
    return String(details);
  };

  const isFiltering =
    actionFilter !== 'all' || adminFilter !== 'all' || activeSearch.trim() !== '';

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Security &amp; Activity Audit Logs
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              {pagination.total} events
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Immutable, audit-ready record of administrator operations, ticket interactions, and configuration changes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => loadLogs(page, true)}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors shadow-xs disabled:opacity-60"
            title="Refresh logs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-600' : 'text-slate-500'}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by action, target ID, admin name, or details..."
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all placeholder:text-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Action Filter */}
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              <option value="all">All Actions</option>
              {availableActions.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>

            {/* Admin Filter */}
            {availableAdmins.length > 0 && (
              <select
                value={adminFilter}
                onChange={(e) => {
                  setAdminFilter(e.target.value);
                  setPage(1);
                }}
                className="text-xs px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              >
                <option value="all">All Administrators</option>
                {availableAdmins.map((adm) => (
                  <option key={adm.id} value={adm.id}>
                    {adm.name} ({adm.email})
                  </option>
                ))}
              </select>
            )}

            {/* Page Limit Selector */}
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="text-xs px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              <option value={15}>15 / page</option>
              <option value={30}>30 / page</option>
              <option value={50}>50 / page</option>
              <option value={100}>100 / page</option>
            </select>

            <button
              type="submit"
              className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-xs"
            >
              Search
            </button>

            {isFiltering && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                <X className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="text-xs font-bold text-rose-900">Failed to load activity logs</h3>
            <p className="text-xs text-rose-700 mt-0.5">{error}</p>
          </div>
          <button
            onClick={() => loadLogs(page, false)}
            className="px-3 py-1.5 text-xs font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition-colors shrink-0"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Audit Logs Content */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        {/* Loading Skeleton */}
        {isLoading ? (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-center py-12 text-slate-500 gap-3">
              <RefreshCw className="w-5 h-5 animate-spin text-emerald-600" />
              <span className="text-sm font-semibold text-slate-700">Loading audit activity logs...</span>
            </div>
          </div>
        ) : logs.length === 0 ? (
          /* Empty State */
          <div className="py-16 px-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto mb-3 text-slate-400">
              <History className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              {isFiltering ? 'No matching activity logs found' : 'No activity logged yet'}
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              {isFiltering
                ? 'Try adjusting your search query, action filter, or admin filter to find relevant events.'
                : 'Administrator operations and ticket activities will appear here in chronological order.'}
            </p>
            {isFiltering && (
              <button
                onClick={handleClearFilters}
                className="mt-4 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 shadow-xs"
              >
                <X className="w-3.5 h-3.5" />
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table View (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 font-semibold text-slate-500 uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Administrator</th>
                    <th className="py-3 px-4">Target Type &amp; ID</th>
                    <th className="py-3 px-4">IP Address</th>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Details</th>
                    <th className="py-3 px-4 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((log) => (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className="hover:bg-slate-50/80 cursor-pointer transition-colors group"
                    >
                      <td className="py-3.5 px-4 font-mono font-bold">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-lg border text-[11px] font-semibold ${getActionBadge(
                            log.action
                          )}`}
                        >
                          {log.action}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          {log.admin?.avatarUrl ? (
                            <img
                              src={log.admin.avatarUrl}
                              alt=""
                              className="w-6 h-6 rounded-full object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600">
                              {(log.admin?.name || 'S')[0].toUpperCase()}
                            </div>
                          )}
                          <div>
                            <span className="font-semibold text-slate-900 block leading-tight">
                              {log.admin?.name || 'System / Service'}
                            </span>
                            <span className="text-[10px] text-slate-400 leading-tight">
                              {log.admin?.email || 'automated-task'}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-semibold text-slate-700 uppercase tracking-wide text-[10px]">
                            {log.targetType || 'SYSTEM'}
                          </span>
                          {log.targetId ? (
                            <span className="font-mono text-[11px] text-slate-500 truncate max-w-[140px]" title={log.targetId}>
                              {log.targetId}
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400">-</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-slate-500 text-[11px]">
                        {log.ipAddress || '127.0.0.1'}
                      </td>

                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        <span className="font-medium text-slate-800 block">
                          {formatRelativeTime(log.createdAt)}
                        </span>
                        <span className="text-[10px] text-slate-400">{formatDate(log.createdAt)}</span>
                      </td>

                      <td className="py-3.5 px-4 max-w-xs font-mono text-[11px] text-slate-600">
                        <span className="truncate block" title={JSON.stringify(log.details)}>
                          {formatDetailSummary(log.details)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedLog(log);
                          }}
                          className="p-1 rounded-lg text-slate-400 group-hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View (< md) */}
            <div className="block md:hidden divide-y divide-slate-100">
              {logs.map((log) => (
                <div
                  key={log.id}
                  onClick={() => setSelectedLog(log)}
                  className="p-4 space-y-2.5 active:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-lg border text-[11px] font-semibold font-mono ${getActionBadge(
                        log.action
                      )}`}
                    >
                      {log.action}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500">
                      {formatRelativeTime(log.createdAt)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-700">
                        {(log.admin?.name || 'S')[0].toUpperCase()}
                      </div>
                      <span className="font-semibold text-slate-900">{log.admin?.name || 'System'}</span>
                    </div>

                    <div className="text-right text-[11px] text-slate-500">
                      <span className="font-medium text-slate-700 uppercase">{log.targetType}</span>
                      {log.targetId && (
                        <span className="block font-mono text-[10px] text-slate-400 truncate max-w-[120px]">
                          {log.targetId}
                        </span>
                      )}
                    </div>
                  </div>

                  {log.details && (
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 font-mono text-[10px] text-slate-600 truncate">
                      {formatDetailSummary(log.details)}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Pagination Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
              <div>
                Showing <span className="font-semibold text-slate-900">{(page - 1) * limit + 1}</span> to{' '}
                <span className="font-semibold text-slate-900">
                  {Math.min(page * limit, pagination.total)}
                </span>{' '}
                of <span className="font-semibold text-slate-900">{pagination.total}</span> events
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1 || isLoading}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-medium hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors shadow-xs inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Prev
                </button>

                <div className="px-3 py-1.5 font-semibold text-slate-700">
                  Page {page} of {pagination.totalPages || 1}
                </div>

                <button
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  disabled={page >= pagination.totalPages || isLoading}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-medium hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors shadow-xs inline-flex items-center gap-1"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Inspect Log Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Audit Log Event Inspection</h3>
                  <p className="text-[11px] text-slate-500 font-mono">ID: {selectedLog.id}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Action Performed
                  </span>
                  <span
                    className={`mt-1 inline-block px-2.5 py-0.5 rounded-lg border text-xs font-mono font-bold ${getActionBadge(
                      selectedLog.action
                    )}`}
                  >
                    {selectedLog.action}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Recorded At
                  </span>
                  <span className="mt-1 font-semibold text-slate-800 block">
                    {formatDate(selectedLog.createdAt)}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {formatRelativeTime(selectedLog.createdAt)}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Administrator
                  </span>
                  <span className="mt-1 font-semibold text-slate-900 block">
                    {selectedLog.admin?.name || 'System / Service'}
                  </span>
                  <span className="text-[10px] text-slate-500">{selectedLog.admin?.email || 'N/A'}</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Target Entity
                  </span>
                  <span className="mt-1 font-semibold text-slate-800 uppercase block">
                    {selectedLog.targetType}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">
                    ID: {selectedLog.targetId || 'N/A'}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Origin IP Address
                  </span>
                  <span className="mt-1 font-mono font-medium text-slate-800 block">
                    {selectedLog.ipAddress || '127.0.0.1'}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                    User Agent / Client
                  </span>
                  <span className="mt-1 font-mono text-[10px] text-slate-600 truncate block" title={selectedLog.userAgent || ''}>
                    {selectedLog.userAgent || 'Internal API Client'}
                  </span>
                </div>
              </div>

              {/* Event Details JSON */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-emerald-600" />
                  Payload &amp; Event Metadata
                </span>
                <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto max-h-60 border border-slate-800 leading-relaxed">
                  {JSON.stringify(selectedLog.details, null, 2) || '{}'}
                </pre>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition-colors shadow-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
