import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { TicketStatusBadge } from '../../components/shared/TicketStatusBadge';
import { formatRelativeTime } from '../../lib/utils';
import {
  Ticket,
  Clock,
  CheckCircle2,
  Inbox,
  ArrowRight,
  BarChart3,
} from 'lucide-react';

export function DashboardOverviewPage() {
  const navigate = useNavigate();
  const [range, setRange] = useState('30d');
  const [metrics, setMetrics] = useState<any>(null);
  const [charts, setCharts] = useState<any>(null);
  const [recentTickets, setRecentTickets] = useState<any[]>([]);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const volumeTimeline = charts?.volumeTimeline || [];
  const maxDailyVolume = Math.max(
    1,
    ...volumeTimeline.map((item: any) => Math.max(item.created || 0, item.resolved || 0)),
  );
  const chartMax = Math.max(4, Math.ceil(maxDailyVolume / 4) * 4);
  const chartLeft = 44;
  const chartRight = 786;
  const chartTop = 18;
  const chartBottom = 198;
  const chartX = (index: number) =>
    volumeTimeline.length < 2
      ? chartLeft
      : chartLeft + (index / (volumeTimeline.length - 1)) * (chartRight - chartLeft);
  const chartY = (value: number) => chartBottom - (value / chartMax) * (chartBottom - chartTop);
  const createdPoints = volumeTimeline.map((item: any, index: number) => `${chartX(index)},${chartY(item.created || 0)}`).join(' ');
  const resolvedPoints = volumeTimeline.map((item: any, index: number) => `${chartX(index)},${chartY(item.resolved || 0)}`).join(' ');
  const hasVolume = volumeTimeline.some((item: any) => item.created > 0 || item.resolved > 0);

  useEffect(() => {
    async function fetchAnalytics() {
      try {
        setIsLoading(true);
        const res = await api.get('/analytics/overview', { params: { range } });
        if (res.data.success) {
          setMetrics(res.data.metrics);
          setCharts(res.data.charts);
          setRecentTickets(res.data.recentTickets);
          setRecentActivity(res.data.recentActivity);
        }
      } catch (err) {
        console.error('Failed to load dashboard overview', err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchAnalytics();
  }, [range]);

  return (
    <div className="space-y-8">
      {/* Page Title & Date Range Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Overview</h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time platform ticket metrics, response performance, and activity.
          </p>
        </div>

        {/* Date Filter Buttons */}
        <div className="flex items-center gap-1.5 bg-white border border-slate-200 p-1 rounded-xl shadow-2xs overflow-x-auto max-w-full">
          {[
            { label: 'Today', value: 'today' },
            { label: '7 Days', value: '7d' },
            { label: '30 Days', value: '30d' },
            { label: '90 Days', value: '90d' },
          ].map((item) => (
            <button
              key={item.value}
              onClick={() => setRange(item.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                range === item.value
                  ? 'bg-emerald-600 text-white shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Total Tickets */}
        <Link
          to="/admin/tickets"
          className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group cursor-pointer block"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 group-hover:text-emerald-700 transition-colors">Total Tickets</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <Ticket className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{metrics?.totalTickets ?? 0}</span>
            <span className="text-xs text-emerald-600 font-semibold">+{metrics?.ticketsToday ?? 0} today</span>
          </div>
        </Link>

        {/* New / Action Required */}
        <Link
          to="/admin/tickets?status=new"
          className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:border-blue-300 hover:shadow-md transition-all group cursor-pointer block"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 group-hover:text-blue-700 transition-colors">New Tickets</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Inbox className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{metrics?.newTickets ?? 0}</span>
            <span className="text-xs text-blue-600 font-semibold">{metrics?.unassignedTickets ?? 0} unassigned</span>
          </div>
        </Link>

        {/* Avg First Response */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Avg First Response</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">
              {metrics?.avgFirstResponseMinutes ? `${metrics.avgFirstResponseMinutes}m` : '0m'}
            </span>
            <span className="text-xs text-slate-400 font-medium">response SLA</span>
          </div>
        </div>

        {/* Resolved Count */}
        <Link
          to="/admin/tickets?status=resolved"
          className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group cursor-pointer block"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 group-hover:text-emerald-700 transition-colors">Resolved</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{metrics?.resolvedTickets ?? 0}</span>
            <span className="text-xs text-slate-400 font-medium">{metrics?.avgResolutionHours ?? 0}h avg res</span>
          </div>
        </Link>
      </div>

      {/* Secondary Status Pipeline Strip (Clickable 1-Click Navigation) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 bg-white p-2.5 sm:p-3 rounded-2xl border border-slate-200 shadow-2xs">
        <Link
          to="/admin/tickets?status=open"
          className="text-center p-2 sm:p-2.5 rounded-xl hover:bg-slate-50 transition-colors sm:border-r border-slate-100 block group cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-slate-400 group-hover:text-slate-800 block mb-1">Open Tickets</span>
          <span className="text-base sm:text-lg font-bold text-slate-800">{metrics?.openTickets ?? 0}</span>
        </Link>
        <Link
          to="/admin/tickets?status=in_progress"
          className="text-center p-2 sm:p-2.5 rounded-xl hover:bg-purple-50 transition-colors sm:border-r border-slate-100 block group cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-slate-400 group-hover:text-purple-700 block mb-1">In Progress</span>
          <span className="text-base sm:text-lg font-bold text-purple-700">{metrics?.inProgressTickets ?? 0}</span>
        </Link>
        <Link
          to="/admin/tickets?status=waiting_customer"
          className="text-center p-2 sm:p-2.5 rounded-xl hover:bg-amber-50 transition-colors sm:border-r border-slate-100 block group cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-slate-400 group-hover:text-amber-700 block mb-1">Waiting Customer</span>
          <span className="text-base sm:text-lg font-bold text-amber-600">{metrics?.waitingCustomerTickets ?? 0}</span>
        </Link>
        <Link
          to="/admin/tickets?status=closed"
          className="text-center p-2 sm:p-2.5 rounded-xl hover:bg-slate-50 transition-colors block group cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-slate-400 group-hover:text-slate-700 block mb-1">Closed</span>
          <span className="text-base sm:text-lg font-bold text-slate-500">{metrics?.closedTickets ?? 0}</span>
        </Link>
      </div>

      {/* Real Visual Charts Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ticket Volume Timeline (CSS / SVG Bar representation) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="text-base font-bold text-slate-900">Ticket activity</h3>
              <p className="text-xs text-slate-500">Daily tickets created and resolved</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Created
              </span>
              <span className="flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300 inline-block" /> Resolved
              </span>
            </div>
          </div>

          {isLoading ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">Loading ticket trends...</div>
          ) : hasVolume ? (
            <div className="overflow-x-auto">
              <svg viewBox="0 0 800 250" role="img" aria-label="Daily tickets created and resolved chart" className="h-64 w-full min-w-[560px]">
                <defs>
                  <linearGradient id="createdArea" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
                  </linearGradient>
                </defs>
                {[0, 1, 2, 3, 4].map((step) => {
                  const value = chartMax - (chartMax / 4) * step;
                  const y = chartY(value);
                  return (
                    <g key={step}>
                      <line x1={chartLeft} x2={chartRight} y1={y} y2={y} stroke="#e9eef3" strokeDasharray={step === 4 ? undefined : '3 5'} />
                      <text x="32" y={y + 4} textAnchor="end" fill="#94a3b8" fontSize="10">{Math.round(value)}</text>
                    </g>
                  );
                })}
                <polygon points={`${chartLeft},${chartBottom} ${createdPoints} ${chartRight},${chartBottom}`} fill="url(#createdArea)" />
                <polyline points={createdPoints} fill="none" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                <polyline points={resolvedPoints} fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                {volumeTimeline.map((item: any, index: number) => (
                  <g key={item.date || index}>
                    <circle cx={chartX(index)} cy={chartY(item.created || 0)} r="3.5" fill="#059669" stroke="#fff" strokeWidth="1.5">
                      <title>{`${item.date}: ${item.created || 0} created`}</title>
                    </circle>
                    <circle cx={chartX(index)} cy={chartY(item.resolved || 0)} r="3.5" fill="#94a3b8" stroke="#fff" strokeWidth="1.5">
                      <title>{`${item.date}: ${item.resolved || 0} resolved`}</title>
                    </circle>
                  </g>
                ))}
                {volumeTimeline.map((item: any, index: number) => {
                  const showLabel = index === 0 || index === volumeTimeline.length - 1 || index % Math.max(1, Math.ceil(volumeTimeline.length / 5)) === 0;
                  return showLabel ? (
                    <text key={`date-${item.date || index}`} x={chartX(index)} y="226" textAnchor="middle" fill="#94a3b8" fontSize="10">
                      {item.date?.slice(5)}
                    </text>
                  ) : null;
                })}
              </svg>
            </div>
          ) : (
            <div className="h-52 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-center">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
                <BarChart3 className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-slate-700">No ticket activity yet</p>
              <p className="mt-1 text-xs text-slate-500">New tickets will appear here for this date range.</p>
            </div>
          )}
        </div>

        {/* Tickets by Priority & Project */}
        <div className="space-y-6">
          {/* Priority */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-4">Tickets by Priority</h3>
            <div className="space-y-3">
              {charts?.byPriority?.map((p: any) => {
                const total = metrics?.totalTickets || 1;
                const pct = Math.round((p.count / total) * 100);
                return (
                  <div key={p.priority}>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="capitalize text-slate-700">{p.priority}</span>
                      <span className="text-slate-500">{p.count} ({pct}%)</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          p.priority === 'urgent'
                            ? 'bg-red-500'
                            : p.priority === 'high'
                            ? 'bg-amber-500'
                            : p.priority === 'normal'
                            ? 'bg-blue-500'
                            : 'bg-slate-400'
                        }`}
                        style={{ width: `${Math.max(5, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Project Distribution */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h3 className="text-base font-bold text-slate-900 mb-4">Tickets by Project</h3>
            <div className="space-y-2.5">
              {charts?.byProject?.map((proj: any) => (
                <div key={proj.projectId} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: proj.color }} />
                    <span className="font-semibold text-slate-800">{proj.name}</span>
                  </div>
                  <span className="font-bold text-slate-900">{proj.count} tickets</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Conversations & Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Conversations */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">Recent Conversations</h3>
            <Link
              to="/admin/tickets"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
            >
              <span>View all tickets</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentTickets?.map((t: any) => (
              <div
                key={t.id}
                onClick={() => navigate(`/admin/tickets/${t.id}`)}
                className="py-3 px-2 flex items-center justify-between hover:bg-slate-50 rounded-lg cursor-pointer transition-colors"
              >
                <div className="truncate mr-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-[11px] font-bold text-slate-700">
                      {t.reference}
                    </span>
                    <span className="text-[10px] text-slate-400">&bull;</span>
                    <span className="text-xs text-slate-500 font-medium truncate">{t.customer?.name}</span>
                  </div>
                  <p className="text-xs font-semibold text-slate-900 truncate">{t.subject}</p>
                </div>
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <TicketStatusBadge status={t.status} />
                  <span className="text-[10px] text-slate-400">{formatRelativeTime(t.updatedAt)}</span>
                </div>
              </div>
            ))}
            {!isLoading && !recentTickets?.length && (
              <div className="py-10 text-center">
                <p className="text-sm font-semibold text-slate-700">No recent tickets</p>
                <p className="mt-1 text-xs text-slate-500">New customer requests will show up here.</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent System Activity */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900">Recent Activity</h3>
            <Link
              to="/admin/activity"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
            >
              <span>Full audit log</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentActivity?.map((act: any) => (
              <div key={act.id} className="py-3 px-2 flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                <div className="flex-1 truncate">
                  <p className="text-xs font-semibold text-slate-800">
                    <span className="text-emerald-700 font-bold">{act.admin?.name || 'System'}</span>{' '}
                    <span className="text-slate-500">·</span>{' '}
                    <span className="capitalize text-slate-600">{String(act.action).replace(/[._]/g, ' ')}</span>
                  </p>
                  <p className="text-[11px] text-slate-400">{formatRelativeTime(act.createdAt)}</p>
                </div>
              </div>
            ))}
            {!isLoading && !recentActivity?.length && (
              <div className="py-10 text-center">
                <p className="text-sm font-semibold text-slate-700">No recent activity</p>
                <p className="mt-1 text-xs text-slate-500">Updates to tickets and customers will appear here.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

