import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { formatDate } from '../../lib/utils';
import {
  Users,
  Search,
  Download,
  Ban,
  CheckCircle,
  FileText,
  ExternalLink,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';

export function CustomersPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [customers, setCustomers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [isLoading, setIsLoading] = useState(true);

  const fetchCustomers = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/customers', {
        params: { search: search.trim() || undefined, status: status !== 'all' ? status : undefined },
      });
      if (res.data.success) {
        setCustomers(res.data.customers);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, [status]);

  const toggleBlock = async (id: string, currentBlocked: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    const action = currentBlocked ? 'unblock' : 'block';
    if (window.confirm(`Are you sure you want to ${action} this customer email address?`)) {
      try {
        await api.patch(`/customers/${id}`, { isBlocked: !currentBlocked });
        toast.success(`Customer ${action}ed successfully`);
        fetchCustomers();
      } catch (err) {
        toast.error('Failed to update customer status');
      }
    }
  };

  const handleExportCsv = () => {
    window.location.href = '/api/v1/customers/export/csv';
  };

  return (
    <div className="space-y-6">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Customer Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Directory of customers who have submitted inquiries across all projects.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={handleExportCsv} className="w-full sm:w-auto justify-center">
          <Download className="w-3.5 h-3.5 mr-1.5" />
          Export Customers CSV
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search customer name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchCustomers()}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="flex-1 sm:flex-none bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-emerald-500"
          >
            <option value="all">All Accounts</option>
            <option value="active">Active Only</option>
            <option value="blocked">Blocked / Abusive Only</option>
          </select>
          <Button size="sm" onClick={fetchCustomers}>Search</Button>
        </div>
      </div>

      {/* Mobile Customer Cards (visible on < md) */}
      <div className="block md:hidden space-y-3">
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">
            Loading customers...
          </div>
        ) : customers.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">
            No customers found.
          </div>
        ) : (
          customers.map((c) => (
            <div
              key={c.id}
              onClick={() => navigate(`/admin/customers/${c.id}`)}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3 cursor-pointer hover:border-emerald-300 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">{c.name}</h3>
                  <p className="text-xs text-slate-500">{c.email}</p>
                </div>
                {c.isBlocked ? (
                  <span className="inline-flex items-center gap-1 bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded text-[11px] font-bold shrink-0">
                    <Ban className="w-3 h-3" /> Blocked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded text-[11px] font-bold shrink-0">
                    Active
                  </span>
                )}
              </div>

              {/* Counts strip */}
              <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-center text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Total</span>
                  <span className="font-bold text-slate-800">{c.totalTickets}</span>
                </div>
                <div>
                  <span className="text-[10px] text-blue-500 uppercase font-bold block">Open</span>
                  <span className="font-bold text-blue-600">{c.openTickets}</span>
                </div>
                <div>
                  <span className="text-[10px] text-emerald-500 uppercase font-bold block">Resolved</span>
                  <span className="font-bold text-emerald-600">{c.resolvedTickets}</span>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-[11px] text-slate-400">Since {formatDate(c.firstContact).split(',')[0]}</span>
                <button
                  onClick={(e) => toggleBlock(c.id, c.isBlocked, e)}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                    c.isBlocked
                      ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                      : 'text-red-700 bg-red-50 hover:bg-red-100'
                  }`}
                >
                  {c.isBlocked ? 'Unblock' : 'Block Address'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Customers Table (hidden on < md) */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/75 border-b border-slate-200 font-semibold text-slate-500 uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-center">Total Tickets</th>
                <th className="py-3 px-4 text-center">Open</th>
                <th className="py-3 px-4 text-center">Resolved</th>
                <th className="py-3 px-4">Projects</th>
                <th className="py-3 px-4">First Contact</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">Loading customers...</td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">No customers found.</td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => navigate(`/admin/customers/${c.id}`)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{c.name}</p>
                      <p className="text-[11px] text-slate-400">{c.email}</p>
                    </td>

                    <td className="py-3.5 px-4">
                      {c.isBlocked ? (
                        <span className="inline-flex items-center gap-1 bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded text-[11px] font-bold">
                          <Ban className="w-3 h-3" /> Blocked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded text-[11px] font-bold">
                          Active
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-center font-bold text-slate-800">{c.totalTickets}</td>
                    <td className="py-3.5 px-4 text-center font-semibold text-blue-600">{c.openTickets}</td>
                    <td className="py-3.5 px-4 text-center font-semibold text-emerald-600">{c.resolvedTickets}</td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1 max-w-[180px]">
                        {c.associatedProjects?.map((proj: string, idx: number) => (
                          <span key={idx} className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[10px]">
                            {proj}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-500">{formatDate(c.firstContact).split(',')[0]}</td>

                    <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => toggleBlock(c.id, c.isBlocked, e)}
                        className={`text-xs font-semibold px-2 py-1 rounded-md transition-colors ${
                          c.isBlocked
                            ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                            : 'text-red-700 bg-red-50 hover:bg-red-100'
                        }`}
                      >
                        {c.isBlocked ? 'Unblock' : 'Block Address'}
                      </button>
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

