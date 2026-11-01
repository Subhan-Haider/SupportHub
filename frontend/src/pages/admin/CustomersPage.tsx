import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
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
        fetchCustomers();
      } catch (err) {
        alert('Failed to update customer status');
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

        <Button variant="outline" size="sm" onClick={handleExportCsv}>
          <Download className="w-3.5 h-3.5 mr-1.5" />
          Export Customers CSV
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by customer name or email..."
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
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-emerald-500"
          >
            <option value="all">All Accounts</option>
            <option value="active">Active Only</option>
            <option value="blocked">Blocked / Abusive Only</option>
          </select>
          <Button size="sm" onClick={fetchCustomers}>Search</Button>
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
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

