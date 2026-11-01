import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import { Textarea } from '../../components/ui/textarea';
import { TicketStatusBadge } from '../../components/shared/TicketStatusBadge';
import { PriorityBadge } from '../../components/shared/PriorityBadge';
import { formatDate, formatRelativeTime, formatBytes } from '../../lib/utils';
import { useAuth } from '../../lib/auth';
import {
  ArrowLeft,
  Send,
  Lock,
  User,
  Shield,
  Upload,
  FileText,
  Tag,
  CheckCircle,
  AlertTriangle,
  Trash2,
  X,
  MessageSquare,
  Clock,
  Eye,
  Check,
} from 'lucide-react';

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { admin: currentAdmin } = useAuth();

  const [ticket, setTicket] = useState<any>(null);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [failedMessageAvatars, setFailedMessageAvatars] = useState<Record<string, boolean>>({});

  // Tabs for Composer: 'reply' (public email to customer) | 'note' (private internal note)
  const [composerMode, setComposerMode] = useState<'reply' | 'note'>('reply');
  const [composerText, setComposerText] = useState('');
  const [composerStatus, setComposerStatus] = useState('waiting_customer');
  const [composerFiles, setComposerFiles] = useState<File[]>([]);
  const [isSubmittingMessage, setIsSubmittingMessage] = useState(false);

  // Tag editing
  const [tagInput, setTagInput] = useState('');

  const loadTicket = async () => {
    try {
      setIsLoading(true);
      const res = await api.get(`/tickets/admin/${id}`);
      if (res.data.success) {
        setTicket(res.data.ticket);
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to load ticket details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTicket();
    api.get('/team').then((res) => {
      if (res.data.success) setTeamMembers(res.data.members);
    });
  }, [id]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composerText.trim()) return;

    try {
      setIsSubmittingMessage(true);
      const formData = new FormData();
      formData.append('message', composerText.trim());

      if (composerMode === 'reply') {
        formData.append('newStatus', composerStatus);
      }

      composerFiles.forEach((f) => formData.append('attachments', f));

      const endpoint =
        composerMode === 'reply'
          ? `/tickets/admin/${id}/replies`
          : `/tickets/admin/${id}/notes`;

      await api.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setComposerText('');
      setComposerFiles([]);
      await loadTicket();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to send message');
    } finally {
      setIsSubmittingMessage(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      await api.patch(`/tickets/admin/${id}`, { status: newStatus });
      loadTicket();
    } catch (e) {
      alert('Failed to update status');
    }
  };

  const handlePriorityChange = async (newPriority: string) => {
    try {
      await api.patch(`/tickets/admin/${id}`, { priority: newPriority });
      loadTicket();
    } catch (e) {
      alert('Failed to update priority');
    }
  };

  const handleAssigneeChange = async (newAdminId: string) => {
    try {
      await api.patch(`/tickets/admin/${id}`, {
        assignedAdminId: newAdminId === '' ? null : newAdminId,
      });
      loadTicket();
    } catch (e) {
      alert('Failed to update assignee');
    }
  };

  const handleAddTag = async (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      const currentTags = ticket.tags?.map((t: any) => t.name) || [];
      const newTag = tagInput.trim().toLowerCase();
      if (!currentTags.includes(newTag)) {
        await api.patch(`/tickets/admin/${id}`, {
          tags: [...currentTags, newTag],
        });
        setTagInput('');
        loadTicket();
      }
    }
  };

  const handleRemoveTag = async (tagName: string) => {
    const currentTags = ticket.tags?.map((t: any) => t.name) || [];
    await api.patch(`/tickets/admin/${id}`, {
      tags: currentTags.filter((t: string) => t !== tagName),
    });
    loadTicket();
  };

  const handleDeleteTicket = async () => {
    if (window.confirm(`Are you sure you want to permanently delete ticket ${ticket.reference}?`)) {
      try {
        await api.delete(`/tickets/admin/${id}`);
        navigate('/admin/tickets');
      } catch (e) {
        alert('Failed to delete ticket');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 text-center text-slate-400">
        <p className="text-sm">Loading ticket conversation...</p>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="py-12 text-center">
        <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-900">{error || 'Ticket not found'}</h2>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => navigate('/admin/tickets')}>
          Back to Tickets
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Top action row */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/tickets"
            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="font-mono text-base font-bold text-slate-900">{ticket.reference}</span>
            <TicketStatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {ticket.status !== 'resolved' && (
            <Button
              variant="outline"
              size="sm"
              className="text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300"
              onClick={() => handleStatusChange('resolved')}
            >
              <Check className="w-3.5 h-3.5 mr-1" />
              Mark Resolved
            </Button>
          )}
          {ticket.status === 'resolved' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleStatusChange('open')}
            >
              Reopen Ticket
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="text-red-600 hover:bg-red-50"
            onClick={handleDeleteTicket}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Two-column layout: Conversation (Left 65%) vs Sidebar Details (Right 35%) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Conversation Stream */}
        <div className="lg:col-span-2 space-y-6">
          {/* Subject banner */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-2">
              <span style={{ color: ticket.project?.brandingColor || '#10b981' }}>
                {ticket.project?.name}
              </span>
              <span>&bull;</span>
              <span>{ticket.category}</span>
            </div>
            <h1 className="text-xl font-bold text-slate-900">{ticket.subject}</h1>
          </div>

          {/* Messages list */}
          <div className="space-y-4">
            {ticket.messages?.map((msg: any) => {
              const isAdmin = msg.senderType === 'admin';
              const isInternal = msg.isInternal;
              const isCurrentAdminMessage =
                msg.senderEmail?.trim().toLowerCase() === currentAdmin?.email?.trim().toLowerCase();
              const adminAvatarUrl = isAdmin && !isInternal
                ? msg.admin?.avatarUrl ||
                  (isCurrentAdminMessage ? currentAdmin?.avatarUrl : undefined) ||
                  (msg.senderEmail ? `https://unavatar.io/${encodeURIComponent(msg.senderEmail)}` : undefined)
                : undefined;
              const customerAvatarUrl = !isAdmin && !isInternal
                ? (msg.senderEmail ? `https://unavatar.io/${encodeURIComponent(msg.senderEmail)}` : undefined)
                : undefined;

              return (
                <div
                  key={msg.id}
                  className={`rounded-2xl border p-5 sm:p-6 transition-all ${
                    isInternal
                      ? 'bg-amber-50/70 border-amber-200/90 shadow-2xs'
                      : isAdmin
                      ? 'bg-emerald-50/30 border-emerald-200/70'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-full overflow-hidden shrink-0 flex items-center justify-center text-xs font-bold ${
                          isInternal
                            ? 'bg-amber-600 text-white'
                            : isAdmin
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {adminAvatarUrl && !failedMessageAvatars[msg.id] ? (
                          <img
                            src={adminAvatarUrl}
                            alt={`${msg.senderName || 'Admin'} profile`}
                            className="h-full w-full object-cover"
                            onError={() =>
                              setFailedMessageAvatars((current) => ({ ...current, [msg.id]: true }))
                            }
                            referrerPolicy="no-referrer"
                          />
                        ) : customerAvatarUrl && !failedMessageAvatars[msg.id] ? (
                          <img
                            src={customerAvatarUrl}
                            alt={`${msg.senderName || 'Customer'} profile`}
                            className="h-full w-full object-cover"
                            onError={() =>
                              setFailedMessageAvatars((current) => ({ ...current, [msg.id]: true }))
                            }
                            referrerPolicy="no-referrer"
                          />
                        ) : isInternal ? (
                          <Lock className="w-3.5 h-3.5" />
                        ) : isAdmin ? (
                          (msg.senderName?.trim()?.[0] || 'A').toUpperCase()
                        ) : (
                          <User className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-slate-900">{msg.senderName}</span>
                          {isInternal ? (
                            <span className="text-[10px] font-bold uppercase bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded">
                              Internal Note (Private)
                            </span>
                          ) : isAdmin ? (
                            <span className="text-[10px] font-bold uppercase bg-emerald-600 text-white px-1.5 py-0.5 rounded">
                              Public Reply
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold uppercase bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded">
                              Customer
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400">{msg.senderEmail}</span>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400">{formatDate(msg.createdAt)}</span>
                  </div>

                  <div className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                    {msg.body}
                  </div>

                  {msg.attachments?.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                      <span className="text-xs font-semibold text-slate-500 block">Attachments:</span>
                      <div className="flex flex-wrap gap-2">
                        {msg.attachments.map((att: any) => (
                          <a
                            key={att.id}
                            href={`/api/v1/attachments/${att.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5 text-slate-400" />
                            <span className="truncate max-w-[180px]">{att.originalName}</span>
                            <span className="text-[10px] text-slate-400">({formatBytes(att.fileSize)})</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Reply / Note Composer */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            {/* Mode switch tabs */}
            <div className="flex items-center gap-2 mb-4 border-b border-slate-100 pb-3">
              <button
                type="button"
                onClick={() => setComposerMode('reply')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  composerMode === 'reply'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>Reply to Customer</span>
              </button>
              <button
                type="button"
                onClick={() => setComposerMode('note')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  composerMode === 'note'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Internal Note (Staff Only)</span>
              </button>
            </div>

            <form onSubmit={handleSendMessage} className="space-y-4">
              {composerMode === 'note' && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  <strong>Internal Note:</strong> This note is stored securely and will <em>never</em> be emailed or visible to the customer.
                </div>
              )}

              <Textarea
                placeholder={
                  composerMode === 'reply'
                    ? `Reply to ${ticket.customer?.name} (will dispatch an email)...`
                    : 'Add a private note for other support agents...'
                }
                rows={5}
                value={composerText}
                onChange={(e) => setComposerText(e.target.value)}
                required
              />

              {/* Attachments & Next Status */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="detail-files"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-600 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Attach files</span>
                  </label>
                  <input
                    type="file"
                    id="detail-files"
                    multiple
                    onChange={(e) => {
                      if (e.target.files) setComposerFiles(Array.from(e.target.files));
                    }}
                    className="hidden"
                  />

                  {composerMode === 'reply' && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <span>Status after reply:</span>
                      <select
                        value={composerStatus}
                        onChange={(e) => setComposerStatus(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs"
                      >
                        <option value="waiting_customer">Waiting for Customer</option>
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>
                  )}
                </div>

                <Button
                  type="submit"
                  variant={composerMode === 'reply' ? 'primary' : 'secondary'}
                  className={composerMode === 'note' ? 'bg-amber-600 text-white hover:bg-amber-700' : ''}
                  isLoading={isSubmittingMessage}
                >
                  {composerMode === 'reply' ? (
                    <>
                      <Send className="w-3.5 h-3.5 mr-1.5" />
                      Send Customer Reply
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5 mr-1.5" />
                      Save Internal Note
                    </>
                  )}
                </Button>
              </div>

              {composerFiles.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {composerFiles.map((f, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-1.5 bg-slate-100 text-xs px-2.5 py-1 rounded border border-slate-200"
                    >
                      <span className="truncate max-w-[140px]">{f.name}</span>
                      <button
                        type="button"
                        onClick={() => setComposerFiles((p) => p.filter((_, idx) => idx !== i))}
                        className="text-slate-400 hover:text-red-500"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </form>
          </div>
        </div>

        {/* Sidebar Controls & Customer Details */}
        <div className="space-y-6">
          {/* Triage / Management Widget */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Ticket Details
            </h3>

            {/* Status Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Status</label>
              <select
                value={ticket.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:ring-1 focus:ring-emerald-500"
              >
                <option value="new">New</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="waiting_customer">Waiting for Customer</option>
                <option value="waiting_team">Waiting for Team</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            {/* Priority Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Priority</label>
              <select
                value={ticket.priority}
                onChange={(e) => handlePriorityChange(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:ring-1 focus:ring-emerald-500"
              >
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>

            {/* Assignee Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Assignee</label>
              <select
                value={ticket.assignedAdminId || ''}
                onChange={(e) => handleAssigneeChange(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:ring-1 focus:ring-emerald-500"
              >
                <option value="">Unassigned</option>
                {teamMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>

            {/* Tags */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Tags</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {ticket.tags?.map((t: any) => (
                  <span
                    key={t.id}
                    className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-medium border border-slate-200"
                  >
                    #{t.name}
                    <button onClick={() => handleRemoveTag(t.name)} className="text-slate-400 hover:text-red-500">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <input
                type="text"
                placeholder="Type tag & hit Enter..."
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleAddTag}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Customer Information Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Customer Info
            </h3>

            <div>
              <span className="text-[11px] text-slate-400 block mb-0.5">Name</span>
              <span className="text-xs font-bold text-slate-800">{ticket.customer?.name}</span>
            </div>

            <div>
              <span className="text-[11px] text-slate-400 block mb-0.5">Email</span>
              <a
                href={`mailto:${ticket.customer?.email}`}
                className="text-xs font-semibold text-emerald-600 hover:underline"
              >
                {ticket.customer?.email}
              </a>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs"
                onClick={() => navigate(`/admin/customers/${ticket.customer?.id}`)}
              >
                View Customer History
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

