import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { formatDate, formatRelativeTime } from '../../lib/utils';
import {
  History,
  Shield,
  Clock,
  User,
  Filter,
} from 'lucide-react';

export function ActivityLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadLogs() {
      try {
        setIsLoading(true);
        const res = await api.get('/activity');
        if (res.data.success) {
          setLogs(res.data.logs);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    }
    loadLogs();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Security &amp; Activity Audit Logs</h1>
        <p className="text-xs text-slate-500 mt-1">
          Immutable event log of administrator actions, ticket modifications, and system configuration updates.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-500 uppercase tracking-wider text-[11px]">
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">Administrator</th>
              <th className="py-3 px-4">Target Type</th>
              <th className="py-3 px-4">IP Address</th>
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400">No activity logged yet.</td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                    <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded text-[11px]">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-slate-900">{log.admin?.name || 'System / Service'}</span>
                    <span className="block text-[10px] text-slate-400">{log.admin?.email}</span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-600 uppercase text-[10px]">
                    {log.targetType}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-500">{log.ipAddress || '127.0.0.1'}</td>
                  <td className="py-3.5 px-4 text-slate-400">
                    <span className="font-medium text-slate-700 block">{formatRelativeTime(log.createdAt)}</span>
                    <span className="text-[10px]">{formatDate(log.createdAt)}</span>
                  </td>
                  <td className="py-3.5 px-4 max-w-xs truncate font-mono text-[11px] text-slate-500">
                    {log.details ? JSON.stringify(log.details) : '-'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
}

