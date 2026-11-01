import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/button';
import { Textarea } from '../../components/ui/textarea';
import { TicketStatusBadge } from '../../components/shared/TicketStatusBadge';
import { PriorityBadge } from '../../components/shared/PriorityBadge';
import { formatDate } from '../../lib/utils';
import {
  ArrowLeft,
  User,
  Mail,
  Ban,
  CheckCircle,
  FileText,
  Calendar,
  Save,
} from 'lucide-react';

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [customer, setCustomer] = useState<any | null>(null);
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingNotes, setIsSavingNotes] = useState(false);

  const loadCustomer = async () => {
    try {
      setIsLoading(true);
      const res = await api.get(`/customers/${id}`);
      if (res.data.success) {
        setCustomer(res.data.customer);
        setNotes(res.data.customer.notes || '');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCustomer();
  }, [id]);

  const handleSaveNotes = async () => {
    try {
      setIsSavingNotes(true);
      await api.patch(`/customers/${id}`, { notes });
      toast.success('Customer notes saved successfully');
    } catch (e) {
      toast.error('Failed to save notes');
    } finally {
      setIsSavingNotes(false);
    }
  };

  const handleToggleBlock = async () => {
    if (!customer) return;
    try {
      await api.patch(`/customers/${id}`, { isBlocked: !customer.isBlocked });
      toast.success(customer.isBlocked ? 'Customer unblocked' : 'Customer account blocked');
      loadCustomer();
    } catch (e) {
      toast.error('Failed to update customer status');
    }
  };

  if (isLoading) {
    return <div className="py-20 text-center text-xs text-slate-400">Loading customer profile...</div>;
  }

  if (!customer) {
    return <div className="py-20 text-center text-xs text-slate-400">Customer not found.</div>;
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/customers"
            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="truncate">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">{customer.name}</h1>
            <p className="text-xs text-slate-400 truncate">{customer.email}</p>
          </div>
        </div>

        <Button
          variant={customer.isBlocked ? 'primary' : 'danger'}
          size="sm"
          onClick={handleToggleBlock}
          className="w-full sm:w-auto justify-center"
        >
          {customer.isBlocked ? 'Unblock Customer' : 'Block Customer'}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Customer Profile & Private Notes */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Account Summary</h3>
            <div>
              <span className="text-[11px] text-slate-400 block mb-0.5">Status</span>
              <span className={`inline-block text-xs font-bold px-2 py-0.5 rounded ${customer.isBlocked ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
                {customer.isBlocked ? 'Blocked' : 'Active'}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block mb-0.5">First Contact</span>
              <span className="text-xs font-semibold text-slate-700">{formatDate(customer.createdAt)}</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block mb-0.5">Total Tickets Submitted</span>
              <span className="text-sm font-bold text-slate-900">{customer.tickets?.length || 0}</span>
            </div>
          </div>

          {/* Private Notes */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Staff Notes (Private)</h3>
            <Textarea
              placeholder="Add internal notes about this customer (e.g. VIP, frequent reporter, special SLA)..."
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <Button size="sm" onClick={handleSaveNotes} isLoading={isSavingNotes} className="w-full">
              <Save className="w-3.5 h-3.5 mr-1.5" />
              Save Notes
            </Button>
          </div>
        </div>

        {/* Right: Ticket History across all projects */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-bold text-slate-800">Complete Ticket History</h3>

          <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-xs">
            {customer.tickets?.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">No tickets found for this customer.</div>
            ) : (
              customer.tickets.map((t: any) => (
                <div
                  key={t.id}
                  onClick={() => navigate(`/admin/tickets/${t.id}`)}
                  className="p-3.5 sm:p-4 hover:bg-slate-50 cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="truncate">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-xs font-bold text-slate-800">{t.reference}</span>
                      <span className="text-slate-300">&bull;</span>
                      <span className="text-xs font-semibold text-slate-600">{t.project?.name}</span>
                    </div>
                    <p className="text-xs font-bold text-slate-900 truncate">{t.subject}</p>
                    <span className="text-[11px] text-slate-400">{formatDate(t.createdAt)}</span>
                  </div>

                  <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
                    <TicketStatusBadge status={t.status} />
                    <PriorityBadge priority={t.priority} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

