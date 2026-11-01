import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { api } from '../../lib/api';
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
} from 'lucide-react';

export function TicketsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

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

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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

  const executeBulkAction = async () => {
    if (!bulkAction || selectedIds.length === 0) return;

    try {
      setIsPerformingBulk(true);
      await api.post('/tickets/admin/bulk', {
        ticketIds: selectedIds,
        action: bulkAction,
        value: bulkValue,
      });

      setSelectedIds([]);
      setBulkAction('');
      setBulkValue('');
      fetchTickets(pagination.page);
    } catch (e) {
      alert('Bulk action failed');
    } finally {
      setIsPerformingBulk(false);
    }
  };

  const handleExportCsv = () => {
    window.location.href = '/api/v1/tickets/admin/export/csv';
  };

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

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-semibold">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs focus:ring-1 focus:ring-emerald-500"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="waiting_customer">Waiting for Customer</option>
              <option value="waiting_team">Waiting for Team</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-semibold">Priority:</span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs focus:ring-1 focus:ring-emerald-500"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="normal">Normal</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-semibold">Project:</span>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs focus:ring-1 focus:ring-emerald-500"
            >
              <option value="all">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <span className="text-slate-400 font-semibold">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs focus:ring-1 focus:ring-emerald-500"
            >
              <option value="createdAt">Date Created</option>
              <option value="updatedAt">Last Updated</option>
              <option value="priority">Priority</option>
              <option value="status">Status</option>
            </select>
            <button
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="p-1 border border-slate-200 rounded-lg hover:bg-slate-100 text-slate-600"
              title="Toggle sort direction"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar (Visible when tickets selected) */}
      {selectedIds.length > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl flex items-center justify-between text-xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <span className="font-bold text-emerald-900">{selectedIds.length} ticket(s) selected</span>
          </div>

          <div className="flex items-center gap-2">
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

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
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
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    Loading tickets...
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No tickets found matching your search and filter criteria.
                  </td>
                </tr>
              ) : (
                tickets.map((t) => {
                  const isSelected = selectedIds.includes(t.id);
                  return (
                    <tr
                      key={t.id}
                      className={`hover:bg-slate-50/80 transition-colors cursor-pointer ${
                        isSelected ? 'bg-emerald-50/30' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => toggleSelect(t.id)}
                          className="text-slate-400 hover:text-slate-600"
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
                        <div className="font-mono font-bold text-slate-900 hover:text-emerald-600">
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
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: t.project?.brandingColor || '#10b981' }}
                          />
                          <span className="font-semibold text-slate-700">{t.project?.name}</span>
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
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span>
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
    </div>
  );
}

