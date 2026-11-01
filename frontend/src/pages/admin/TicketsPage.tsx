import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { TicketStatusBadge } from '../../components/shared/TicketStatusBadge';
import { PriorityBadge } from '../../components/shared/PriorityBadge';
import { formatDate, formatRelativeTime } from '../../lib/utils';
import {
  Search,
  Filter,
  Download,
  Trash2,
  CheckSquare,
  Square,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  CheckCircle,
  Clock,
  UserCheck,
  RefreshCw,
  FolderGit2,
  X,
  Check,
  Eye,
} from 'lucide-react';

export function TicketsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  const [tickets, setTickets] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [projects, setProjects] = useState<any[]>([]);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter states
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [priorityFilter, setPriorityFilter] = useState(searchParams.get('priority') || 'all');
  const [projectFilter, setProjectFilter] = useState(searchParams.get('projectId') || 'all');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState<string>('');
  const [bulkValue, setBulkValue] = useState<string>('');
  const [isPerformingBulk, setIsPerformingBulk] = useState<boolean>(false);

  // Keep state synced with searchParams on back/forward
  useEffect(() => {
    const urlStatus = searchParams.get('status') || 'all';
    const urlSearch = searchParams.get('search') || '';
    const urlPriority = searchParams.get('priority') || 'all';
    const urlProject = searchParams.get('projectId') || 'all';
    setStatusFilter(urlStatus);
    setSearch(urlSearch);
    setPriorityFilter(urlPriority);
    setProjectFilter(urlProject);
  }, [searchParams]);

  const fetchTickets = async (page = 1) => {
    try {
      setIsLoading(true);
      const res = await api.get('/tickets/admin/list', {
        params: {
          page,
          limit: 20,
          search: search.trim() || undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          priority: priorityFilter !== 'all' ? priorityFilter : undefined,
          projectId: projectFilter !== 'all' ? projectFilter : undefined,
          sortBy,
          sortOrder,
        },
      });

      if (res.data.success) {
        setTickets(res.data.tickets);
        setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error('Failed to load tickets', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets(1);
  }, [statusFilter, priorityFilter, projectFilter, sortBy, sortOrder]);

  // Load projects & team members for filter dropdowns
  useEffect(() => {
    async function loadMeta() {
      try {
        const [projRes, teamRes] = await Promise.all([
          api.get('/projects/admin'),
          api.get('/team'),
        ]);
        if (projRes.data.success) setProjects(projRes.data.projects);
        if (teamRes.data.success) setTeamMembers(teamRes.data.members);
      } catch (e) {
        // ignore
      }
    }
    loadMeta();
  }, []);

  const handleStatusFilterChange = (newStatus: string) => {
    setStatusFilter(newStatus);
    const params = new URLSearchParams(searchParams);
    if (newStatus === 'all') {
      params.delete('status');
    } else {
      params.set('status', newStatus);
    }
    setSearchParams(params, { replace: true });
  };

  const handleClearAllFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setProjectFilter('all');
    setSearchParams({}, { replace: true });
    toast.info('Filters cleared');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams);
    if (search.trim()) {
      params.set('search', search.trim());
    } else {
      params.delete('search');
    }
    setSearchParams(params, { replace: true });
    fetchTickets(1);
  };

  const handleSelectAll = () => {
    if (selectedIds.length === tickets.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(tickets.map((t) => t.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleQuickResolve = async (e: React.MouseEvent, ticketId: string, ref: string) => {
    e.stopPropagation();
    try {
      await api.patch(`/tickets/admin/${ticketId}`, { status: 'resolved' });
      setTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? { ...t, status: 'resolved' } : t))
      );
      toast.success(`Ticket ${ref} marked as resolved!`);
    } catch {
      toast.error('Failed to resolve ticket');
    }
  };

  const executeBulkAction = async () => {
    if (!bulkAction || selectedIds.length === 0) return;

    try {
      setIsPerformingBulk(true);
      await api.post('/tickets/admin/bulk', {
        ticketIds: selectedIds,
        action: bulkAction,
        value: bulkValue,
      });

      toast.success(`Successfully updated ${selectedIds.length} ticket(s)`);
      setSelectedIds([]);
      setBulkAction('');
      setBulkValue('');
      fetchTickets(pagination.page);
    } catch (e) {
      toast.error('Bulk action failed');
    } finally {
      setIsPerformingBulk(false);
    }
  };

  const handleExportCsv = () => {
    toast.info('Downloading tickets CSV export...');
    window.location.href = '/api/v1/tickets/admin/export/csv';
  };

  const hasActiveFilters = search.trim() !== '' || statusFilter !== 'all' || priorityFilter !== 'all' || projectFilter !== 'all';

  return (
    <div className="space-y-6">
      {/* Header & Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Ticket Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Browse, filter, assign, triage, and manage conversations across all projects.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => fetchTickets(pagination.page)}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Quick Status Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {[
          { label: 'All Tickets', value: 'all' },
          { label: 'New', value: 'new' },
          { label: 'Open', value: 'open' },
          { label: 'In Progress', value: 'in_progress' },
          { label: 'Waiting Customer', value: 'waiting_customer' },
          { label: 'Resolved', value: 'resolved' },
          { label: 'Closed', value: 'closed' },
        ].map((tab) => {
          const isActive = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              onClick={() => handleStatusFilterChange(tab.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-xs font-bold'
                  : 'bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active Filter Chips */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between bg-emerald-50/70 border border-emerald-200/80 px-4 py-2.5 rounded-xl text-xs text-emerald-900 animate-in fade-in">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-emerald-800">Active filters:</span>
            {statusFilter !== 'all' && (
              <span className="bg-white px-2 py-0.5 rounded-md border border-emerald-300 font-medium text-[11px]">
                Status: {statusFilter.replace('_', ' ')}
              </span>
            )}
            {priorityFilter !== 'all' && (
              <span className="bg-white px-2 py-0.5 rounded-md border border-emerald-300 font-medium text-[11px]">
                Priority: {priorityFilter}
              </span>
            )}
            {projectFilter !== 'all' && (
              <span className="bg-white px-2 py-0.5 rounded-md border border-emerald-300 font-medium text-[11px]">
                Project: {projects.find((p) => p.id === projectFilter)?.name || projectFilter}
              </span>
            )}
            {search.trim() && (
              <span className="bg-white px-2 py-0.5 rounded-md border border-emerald-300 font-medium text-[11px]">
                Query: "{search}"
              </span>
            )}
          </div>
          <button
            onClick={handleClearAllFilters}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-900 hover:underline flex items-center gap-1 cursor-pointer ml-3 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Clear all
          </button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search reference, subject, customer name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            />
          </div>
          <Button type="submit" size="sm">Search</Button>
        </form>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-slate-400 font-semibold text-[11px] sm:text-xs">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-lg px-2 sm:px-2.5 py-1 text-xs focus:ring-1 focus:ring-emerald-500"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="waiting_customer">Waiting Customer</option>
              <option value="waiting_team">Waiting Team</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-slate-400 font-semibold text-[11px] sm:text-xs">Priority:</span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-lg px-2 sm:px-2.5 py-1 text-xs focus:ring-1 focus:ring-emerald-500"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="normal">Normal</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-slate-400 font-semibold text-[11px] sm:text-xs">Project:</span>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-lg px-2 sm:px-2.5 py-1 text-xs focus:ring-1 focus:ring-emerald-500"
            >
              <option value="all">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 sm:ml-auto">
            <span className="text-slate-400 font-semibold text-[11px] sm:text-xs">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-lg px-2 sm:px-2.5 py-1 text-xs focus:ring-1 focus:ring-emerald-500"
            >
              <option value="createdAt">Date Created</option>
              <option value="updatedAt">Last Updated</option>
              <option value="priority">Priority</option>
              <option value="status">Status</option>
            </select>
            <button
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="p-1 border border-slate-200 rounded-lg hover:bg-slate-100 text-slate-600 shrink-0"
              title="Toggle sort direction"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar (Visible when tickets selected) */}
      {selectedIds.length > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <span className="font-bold text-emerald-900">{selectedIds.length} ticket(s) selected</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={bulkAction}
              onChange={(e) => setBulkAction(e.target.value)}
              className="bg-white border border-emerald-300 rounded-lg px-2.5 py-1 text-xs"
            >
              <option value="">Select Bulk Action...</option>
              <option value="change_status">Change Status</option>
              <option value="change_priority">Change Priority</option>
              <option value="assign">Assign to Agent</option>
              <option value="delete">Delete Tickets</option>
            </select>

            {bulkAction === 'change_status' && (
              <select
                value={bulkValue}
                onChange={(e) => setBulkValue(e.target.value)}
                className="bg-white border border-emerald-300 rounded-lg px-2.5 py-1 text-xs"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="waiting_customer">Waiting for Customer</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            )}

            {bulkAction === 'change_priority' && (
              <select
                value={bulkValue}
                onChange={(e) => setBulkValue(e.target.value)}
                className="bg-white border border-emerald-300 rounded-lg px-2.5 py-1 text-xs"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            )}

            {bulkAction === 'assign' && (
              <select
                value={bulkValue}
                onChange={(e) => setBulkValue(e.target.value)}
                className="bg-white border border-emerald-300 rounded-lg px-2.5 py-1 text-xs"
              >
                <option value="">Unassigned</option>
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            )}

            <Button
              size="sm"
              variant="primary"
              onClick={executeBulkAction}
              isLoading={isPerformingBulk}
            >
              Apply
            </Button>
          </div>
        </div>
      )}

      {/* Mobile Ticket Cards View (visible on < md) */}
      <div className="block md:hidden space-y-3">
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-400 text-xs">
            Loading tickets...
          </div>
        ) : tickets.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
            <FolderGit2 className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="font-bold text-slate-700 text-sm">No tickets found</p>
            <p className="text-xs text-slate-400">
              {hasActiveFilters
                ? 'No tickets match the current filters. Try resetting your search or filters.'
                : 'No support tickets have been created yet.'}
            </p>
            {hasActiveFilters && (
              <Button variant="outline" size="sm" onClick={handleClearAllFilters} className="mt-2">
                Reset All Filters
              </Button>
            )}
          </div>
        ) : (
          tickets.map((t) => {
            const isSelected = selectedIds.includes(t.id);
            return (
              <div
                key={t.id}
                className={`bg-white rounded-2xl border p-4 shadow-2xs space-y-3 transition-colors ${
                  isSelected ? 'border-emerald-500 bg-emerald-50/20 ring-1 ring-emerald-500/20' : 'border-slate-200/90'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      onClick={() => toggleSelect(t.id)}
                      className="text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                    >
                      {isSelected ? <CheckSquare className="w-4 h-4 text-emerald-600" /> : <Square className="w-4 h-4" />}
                    </button>
                    <span
                      onClick={() => navigate(`/admin/tickets/${t.id}`)}
                      className="font-mono font-bold text-slate-900 hover:text-emerald-600 text-xs truncate cursor-pointer"
                    >
                      {t.reference}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <PriorityBadge priority={t.priority} />
                    <TicketStatusBadge status={t.status} />
                  </div>
                </div>

                <div onClick={() => navigate(`/admin/tickets/${t.id}`)} className="cursor-pointer space-y-1">
                  <h4 className="font-bold text-slate-900 text-sm line-clamp-1">{t.subject}</h4>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">{t.customer?.name}</span>
                    <span>&bull;</span>
                    <span className="truncate">{t.customer?.email}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-xs">
                  <div className="flex items-center gap-2 text-slate-500 text-[11px]">
                    <div className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: t.project?.brandingColor || '#10b981' }} />
                      <span className="truncate max-w-[90px]">{t.project?.name}</span>
                    </div>
                    <span>&bull;</span>
                    <span>{formatRelativeTime(t.createdAt)}</span>
                  </div>

                  <div className="flex items-center gap-1">
                    {t.status !== 'resolved' && (
                      <button
                        onClick={(e) => handleQuickResolve(e, t.id, t.reference)}
                        title="Quick Resolve"
                        className="p-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => navigate(`/admin/tickets/${t.id}`)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      <span>View</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Main Table (Visible on md+) */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200 font-semibold text-slate-500 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4 w-10">
                  <button onClick={handleSelectAll} className="text-slate-400 hover:text-slate-600">
                    {selectedIds.length > 0 && selectedIds.length === tickets.length ? (
                      <CheckSquare className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="py-3 px-4">Ticket</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Project</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Assigned</th>
                <th className="py-3 px-4 text-right">Created</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    Loading tickets...
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-14 text-center">
                    <div className="max-w-sm mx-auto space-y-2">
                      <FolderGit2 className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="font-bold text-slate-700 text-sm">No tickets found</p>
                      <p className="text-xs text-slate-400">
                        {hasActiveFilters
                          ? 'No tickets match the current filters. Try resetting your search or filters.'
                          : 'No support tickets have been created yet.'}
                      </p>
                      {hasActiveFilters && (
                        <Button variant="outline" size="sm" onClick={handleClearAllFilters} className="mt-2">
                          Reset All Filters
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                tickets.map((t) => {
                  const isSelected = selectedIds.includes(t.id);
                  return (
                    <tr
                      key={t.id}
                      className={`hover:bg-slate-50/80 transition-colors cursor-pointer group ${
                        isSelected ? 'bg-emerald-50/30' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => toggleSelect(t.id)}
                          className="text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>

                      {/* Ticket Ref & Subject */}
                      <td className="py-3.5 px-4 max-w-xs" onClick={() => navigate(`/admin/tickets/${t.id}`)}>
                        <div className="font-mono font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                          {t.reference}
                        </div>
                        <p className="text-slate-700 font-semibold truncate mt-0.5">{t.subject}</p>
                        <span className="text-[10px] text-slate-400">{t.category}</span>
                      </td>

                      {/* Customer Name & Email */}
                      <td className="py-3.5 px-4" onClick={() => navigate(`/admin/tickets/${t.id}`)}>
                        <p className="font-bold text-slate-800">{t.customer?.name}</p>
                        <p className="text-[11px] text-slate-400">{t.customer?.email}</p>
                      </td>

                      {/* Project */}
                      <td className="py-3.5 px-4" onClick={() => navigate(`/admin/tickets/${t.id}`)}>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: t.project?.brandingColor || '#10b981' }}
                          />
                          <span className="font-semibold text-slate-700 truncate max-w-[100px]">{t.project?.name}</span>
                        </div>
                      </td>

                      {/* Priority */}
                      <td className="py-3.5 px-4" onClick={() => navigate(`/admin/tickets/${t.id}`)}>
                        <PriorityBadge priority={t.priority} />
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4" onClick={() => navigate(`/admin/tickets/${t.id}`)}>
                        <TicketStatusBadge status={t.status} />
                      </td>

                      {/* Assignee */}
                      <td className="py-3.5 px-4" onClick={() => navigate(`/admin/tickets/${t.id}`)}>
                        {t.assignedAdmin ? (
                          <span className="font-medium text-slate-800">{t.assignedAdmin.name}</span>
                        ) : (
                          <span className="text-slate-400 italic">Unassigned</span>
                        )}
                      </td>

                      {/* Created date */}
                      <td className="py-3.5 px-4 text-right" onClick={() => navigate(`/admin/tickets/${t.id}`)}>
                        <span className="text-slate-600 font-medium block">
                          {formatRelativeTime(t.createdAt)}
                        </span>
                        <span className="text-[10px] text-slate-400">{formatDate(t.createdAt).split(',')[0]}</span>
                      </td>

                      {/* Quick Actions */}
                      <td className="py-3.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          {t.status !== 'resolved' ? (
                            <button
                              onClick={(e) => handleQuickResolve(e, t.id, t.reference)}
                              title="1-Click: Mark as Resolved"
                              className="p-1 rounded-md text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                          ) : (
                            <span title="Ticket is resolved" className="text-emerald-600 p-1">
                              <Check className="w-4 h-4" />
                            </span>
                          )}
                          <button
                            onClick={() => navigate(`/admin/tickets/${t.id}`)}
                            title="Open ticket details"
                            className="p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination controls (Shared for mobile cards and desktop table) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 shadow-2xs">
        <span className="text-center sm:text-left">
          Showing page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages || 1}</strong> ({pagination.total} tickets)
        </span>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={pagination.page <= 1}
            onClick={() => fetchTickets(pagination.page - 1)}
          >
            <ChevronLeft className="w-3.5 h-3.5 mr-1" />
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => fetchTickets(pagination.page + 1)}
          >
            Next
            <ChevronRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}

