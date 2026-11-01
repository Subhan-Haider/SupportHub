import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import {
  BarChart3,
  Download,
  Calendar,
  Clock,
  CheckCircle2,
  Ticket,
  TrendingUp,
} from 'lucide-react';

export function AnalyticsPage() {
  const [range, setRange] = useState('30d');
  const [metrics, setMetrics] = useState<any>(null);
  const [charts, setCharts] = useState<any>(null);
  const [agentPerformance, setAgentPerformance] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadAnalytics() {
      try {
        setIsLoading(true);
        const res = await api.get('/analytics/overview', { params: { range } });
        if (res.data.success) {
          setMetrics(res.data.metrics);
          setCharts(res.data.charts);
          setAgentPerformance(res.data.agentPerformance || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    }
    loadAnalytics();
  }, [range]);

  const exportCsv = () => {
    window.location.href = '/api/v1/tickets/admin/export/csv';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Support Analytics</h1>
          <p className="text-xs text-slate-500 mt-1">
            Calculated key performance indicators, SLA response metrics, and agent resolution logs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-xl shadow-2xs">
            {['today', '7d', '30d', '90d'].map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase ${
                  range === r ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export Tickets CSV
          </Button>
        </div>
      </div>

      {/* Primary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Inquiries</span>
          <p className="text-2xl font-black text-slate-900 mt-2">{metrics?.totalTickets ?? 0}</p>
          <span className="text-xs text-emerald-600 font-semibold">Across all projects</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Avg First Response</span>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {metrics?.avgFirstResponseMinutes ?? 0}m
          </p>
          <span className="text-xs text-slate-400 font-medium">From submission to first agent reply</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Avg Resolution Time</span>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {metrics?.avgResolutionHours ?? 0}h
          </p>
          <span className="text-xs text-slate-400 font-medium">To mark ticket resolved</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Resolution Rate</span>
          <p className="text-2xl font-black text-slate-900 mt-2">
            {metrics?.totalTickets
              ? `${Math.round(((metrics.resolvedTickets + metrics.closedTickets) / metrics.totalTickets) * 100)}%`
              : '0%'}
          </p>
          <span className="text-xs text-emerald-600 font-semibold">{metrics?.resolvedTickets ?? 0} resolved</span>
        </div>
      </div>

      {/* Agent Performance Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900">Agent Performance &amp; Workload</h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-500 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4 text-center">Tickets Assigned</th>
                <th className="py-3 px-4 text-center">Tickets Resolved</th>
                <th className="py-3 px-4 text-center">Avg Response</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {agentPerformance.map((ag) => (
                <tr key={ag.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <p className="font-bold text-slate-900">{ag.name}</p>
                    <p className="text-[11px] text-slate-400">{ag.email}</p>
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-600 uppercase text-[10px]">
                    {ag.role.replace('_', ' ')}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-slate-800">{ag.assignedCount}</td>
                  <td className="py-3 px-4 text-center font-bold text-emerald-600">{ag.resolvedCount}</td>
                  <td className="py-3 px-4 text-center text-slate-600">{ag.avgResponseMinutes}m</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Category and Project breakdown grids */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">Volume by Category</h3>
          <div className="space-y-3">
            {charts?.byCategory?.map((cat: any) => {
              const total = metrics?.totalTickets || 1;
              const pct = Math.round((cat.count / total) * 100);
              return (
                <div key={cat.category}>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-slate-700">{cat.category}</span>
                    <span className="text-slate-500">{cat.count} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2">
                    <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${Math.max(5, pct)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <h3 className="text-base font-bold text-slate-900 mb-4">Volume by Project</h3>
          <div className="space-y-3">
            {charts?.byProject?.map((proj: any) => {
              const total = metrics?.totalTickets || 1;
              const pct = Math.round((proj.count / total) * 100);
              return (
                <div key={proj.projectId}>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span className="text-slate-700 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: proj.color }} />
                      {proj.name}
                    </span>
                    <span className="text-slate-500">{proj.count} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2">
                    <div className="h-2 rounded-full" style={{ backgroundColor: proj.color, width: `${Math.max(5, pct)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

