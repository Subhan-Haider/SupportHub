import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Button } from '../../components/ui/button';
import { Textarea } from '../../components/ui/textarea';
import { TicketStatusBadge } from '../../components/shared/TicketStatusBadge';
import { PriorityBadge } from '../../components/shared/PriorityBadge';
import { formatDate, formatRelativeTime, formatBytes } from '../../lib/utils';
import {
  Inbox,
  User,
  Clock,
  Send,
  Lock,
  Search,
  Filter,
  CheckCircle,
  FileText,
  Upload,
  X,
  ChevronRight,
} from 'lucide-react';

export function InboxPage() {
  const { admin } = useAuth();
  const [filter, setFilter] = useState<'all' | 'assigned_me' | 'unassigned' | 'waiting_reply' | 'resolved'>('all');
  const [tickets, setTickets] = useState<any[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [activeTicket, setActiveTicket] = useState<any | null>(null);
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);

  // Quick reply state
  const [composerMode, setComposerMode] = useState<'reply' | 'note'>('reply');
  const [replyText, setReplyText] = useState('');
  const [replyFiles, setReplyFiles] = useState<File[]>([]);
  const [isSending, setIsSending] = useState(false);

  const fetchInbox = async () => {
    try {
      setIsLoadingList(true);
      const params: any = { limit: 50 };
      if (filter === 'assigned_me' && admin) {
        params.assignedAdminId = admin.id;
      } else if (filter === 'unassigned') {
        params.assignedAdminId = 'unassigned';
      } else if (filter === 'waiting_reply') {
        params.status = 'waiting_team';
      } else if (filter === 'resolved') {
        params.status = 'resolved';
      }

      const res = await api.get('/tickets/admin/list', { params });
      if (res.data.success) {
        setTickets(res.data.tickets);
        if (res.data.tickets.length > 0 && !selectedTicketId) {
          setSelectedTicketId(res.data.tickets[0].id);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingList(false);
    }
  };

  useEffect(() => {
    fetchInbox();
  }, [filter]);

  useEffect(() => {
    if (!selectedTicketId) return;
    async function loadActive() {
      try {
        setIsLoadingDetail(true);
        const res = await api.get(`/tickets/admin/${selectedTicketId}`);
        if (res.data.success) {
          setActiveTicket(res.data.ticket);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoadingDetail(false);
      }
    }
    loadActive();
  }, [selectedTicketId]);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedTicketId) return;

    try {
      setIsSending(true);
      const formData = new FormData();
      formData.append('message', replyText.trim());
      replyFiles.forEach((f) => formData.append('attachments', f));

      const endpoint =
        composerMode === 'reply'
          ? `/tickets/admin/${selectedTicketId}/replies`
          : `/tickets/admin/${selectedTicketId}/notes`;

      await api.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setReplyText('');
      setReplyFiles([]);
      // Refresh active ticket
      const res = await api.get(`/tickets/admin/${selectedTicketId}`);
      if (res.data.success) setActiveTicket(res.data.ticket);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to send reply');
    } finally {
      setIsSending(false);
    }
  };

  const markResolved = async () => {
    if (!selectedTicketId) return;
    await api.patch(`/tickets/admin/${selectedTicketId}`, { status: 'resolved' });
    const res = await api.get(`/tickets/admin/${selectedTicketId}`);
    if (res.data.success) setActiveTicket(res.data.ticket);
    fetchInbox();
  };

  return (
    <div className="h-[calc(100vh-8.5rem)] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Top Filter Bar */}
      <div className="px-6 py-3 border-b border-slate-200 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
          {[
            { label: 'All Inquiries', value: 'all' },
            { label: 'Assigned to Me', value: 'assigned_me' },
            { label: 'Unassigned', value: 'unassigned' },
            { label: 'Waiting for Reply', value: 'waiting_reply' },
            { label: 'Resolved', value: 'resolved' },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setFilter(tab.value as any)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                filter === tab.value
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-xs font-semibold text-slate-400">
          {tickets.length} conversation{tickets.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Two-Panel Split Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel: Conversation List (35%) */}
        <div className="w-full md:w-80 lg:w-96 border-r border-slate-200 overflow-y-auto flex flex-col divide-y divide-slate-100 bg-white">
          {isLoadingList ? (
            <div className="p-8 text-center text-xs text-slate-400">Loading inbox...</div>
          ) : tickets.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              <Inbox className="w-8 h-8 mx-auto mb-2 opacity-50" />
              No conversations in this filter.
            </div>
          ) : (
            tickets.map((t) => {
              const isSelected = t.id === selectedTicketId;
              return (
                <div
                  key={t.id}
                  onClick={() => setSelectedTicketId(t.id)}
                  className={`p-4 cursor-pointer transition-colors text-xs ${
                    isSelected ? 'bg-emerald-50/50 border-l-4 border-l-emerald-600' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-slate-900 truncate mr-2">{t.customer?.name}</span>
                    <span className="text-[10px] text-slate-400 shrink-0">{formatRelativeTime(t.updatedAt)}</span>
                  </div>
                  <p className="font-semibold text-slate-800 truncate mb-1">{t.subject}</p>
                  <p className="text-slate-500 line-clamp-1 mb-2">{t.description}</p>
                  <div className="flex items-center gap-1.5">
                    <TicketStatusBadge status={t.status} />
                    <span className="text-[10px] font-mono text-slate-400">{t.reference}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Panel: Active Thread (65%) */}
        <div className="hidden md:flex flex-1 flex-col overflow-hidden bg-slate-50/30">
          {isLoadingDetail ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
              Loading conversation...
            </div>
          ) : !activeTicket ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
              Select a conversation from the left to view the thread.
            </div>
          ) : (
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              {/* Thread Header */}
              <div className="px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-slate-800">{activeTicket.reference}</span>
                    <span className="text-slate-300">&bull;</span>
                    <span className="text-xs text-slate-500 font-medium">{activeTicket.customer?.name} ({activeTicket.customer?.email})</span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 truncate">{activeTicket.subject}</h2>
                </div>

                <div className="flex items-center gap-2">
                  <TicketStatusBadge status={activeTicket.status} />
                  {activeTicket.status !== 'resolved' && (
                    <Button variant="outline" size="sm" onClick={markResolved}>
                      <CheckCircle className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                      Resolve
                    </Button>
                  )}
                </div>
              </div>

              {/* Messages Timeline */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {activeTicket.messages?.map((msg: any) => {
                  const isAdmin = msg.senderType === 'admin';
                  const isInternal = msg.isInternal;

                  return (
                    <div
                      key={msg.id}
                      className={`p-4 rounded-xl border text-xs leading-relaxed ${
                        isInternal
                          ? 'bg-amber-50/80 border-amber-200'
                          : isAdmin
                          ? 'bg-emerald-50/40 border-emerald-200'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-6 h-6 rounded-full overflow-hidden flex items-center justify-center text-[10px] font-bold shrink-0 ${
                              isInternal
                                ? 'bg-amber-600 text-white'
                                : isAdmin
                                ? 'bg-emerald-600 text-white shadow-2xs'
                                : 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200'
                            }`}
                          >
                            {isInternal ? (
                              <Lock className="w-3 h-3 text-white" />
                            ) : isAdmin && (msg.admin?.avatarUrl || msg.avatarUrl || (msg.senderEmail === admin?.email ? admin?.avatarUrl : undefined)) ? (
                              <img
                                src={msg.admin?.avatarUrl || msg.avatarUrl || (msg.senderEmail === admin?.email ? admin?.avatarUrl : undefined)}
                                alt={msg.senderName}
                                className="h-full w-full object-cover"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = '/default-avatar.jpg';
                                }}
                              />
                            ) : (
                              <img
                                src="/default-avatar.jpg"
                                alt={msg.senderName || (isAdmin ? 'Admin' : 'Customer')}
                                className="h-full w-full object-cover"
                              />
                            )}
                          </div>
                          <span className="font-bold text-slate-900">{msg.senderName}</span>
                          {isInternal ? (
                            <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-1 rounded">
                              Internal Note
                            </span>
                          ) : isAdmin ? (
                            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1 rounded">
                              Support Agent
                            </span>
                          ) : null}
                        </div>
                        <span className="text-[10px] text-slate-400">{formatDate(msg.createdAt)}</span>
                      </div>
                      <div className="whitespace-pre-wrap text-slate-800">{msg.body}</div>

                      {msg.attachments?.length > 0 && (
                        <div className="mt-3 pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                          {msg.attachments.map((a: any) => (
                            <a
                              key={a.id}
                              href={`/api/v1/attachments/${a.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded px-2 py-1 text-[11px] text-slate-700"
                            >
                              <FileText className="w-3 h-3 text-slate-400" />
                              <span>{a.originalName}</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Bottom Quick Reply Editor */}
              <div className="p-4 bg-white border-t border-slate-200">
                <div className="flex items-center gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setComposerMode('reply')}
                    className={`text-xs font-semibold px-2.5 py-1 rounded-md transition-colors ${
                      composerMode === 'reply' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Reply Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerMode('note')}
                    className={`text-xs font-semibold px-2.5 py-1 rounded-md transition-colors ${
                      composerMode === 'note' ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Internal Note
                  </button>
                </div>

                <form onSubmit={handleSendReply} className="space-y-2">
                  <Textarea
                    placeholder={composerMode === 'reply' ? 'Write a reply to the customer...' : 'Write an internal staff note...'}
                    rows={3}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    required
                  />
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="inbox-files"
                      className="cursor-pointer text-xs text-slate-500 hover:text-emerald-600 flex items-center gap-1"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{replyFiles.length > 0 ? `${replyFiles.length} file(s)` : 'Attach'}</span>
                    </label>
                    <input
                      type="file"
                      id="inbox-files"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files) setReplyFiles(Array.from(e.target.files));
                      }}
                    />

                    <Button type="submit" size="sm" isLoading={isSending}>
                      <Send className="w-3.5 h-3.5 mr-1" />
                      {composerMode === 'reply' ? 'Send Email Reply' : 'Save Note'}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

