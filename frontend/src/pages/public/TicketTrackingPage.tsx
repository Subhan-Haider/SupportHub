import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { TicketStatusBadge } from '../../components/shared/TicketStatusBadge';
import { PriorityBadge } from '../../components/shared/PriorityBadge';
import { formatDate, formatBytes } from '../../lib/utils';
import {
  ShieldCheck,
  KeyRound,
  Send,
  Upload,
  FileText,
  AlertCircle,
  ArrowLeft,
  Clock,
  User,
  CheckCircle2,
  X,
} from 'lucide-react';

export function TicketTrackingPage() {
  const { reference: paramReference } = useParams<{ reference: string }>();
  const navigate = useNavigate();

  const [reference, setReference] = useState<string>(paramReference || '');
  const [email, setEmail] = useState<string>('');
  const [code, setCode] = useState<string>('');
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem(`tkt_token_${paramReference}`));

  // Workflow states: 'input_reference' | 'request_code' | 'enter_code' | 'view_ticket'
  const [stage, setStage] = useState<'input_reference' | 'request_code' | 'enter_code' | 'view_ticket'>('request_code');

  const [ticket, setTicket] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  // Reply state
  const [replyBody, setReplyBody] = useState<string>('');
  const [replyFiles, setReplyFiles] = useState<File[]>([]);
  const [isSendingReply, setIsSendingReply] = useState<boolean>(false);

  useEffect(() => {
    if (!paramReference || paramReference === 'lookup') {
      setStage('input_reference');
    } else {
      setReference(paramReference);
      if (token) {
        loadTicket(paramReference, token);
      } else {
        setStage('request_code');
      }
    }
  }, [paramReference, token]);

  const loadTicket = async (ref: string, accessTok: string) => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await api.get(`/tickets/${ref}/public`, {
        params: { token: accessTok },
      });
      if (res.data.success && res.data.ticket) {
        setTicket(res.data.ticket);
        setStage('view_ticket');
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Access token invalid or expired. Please verify your email again.');
      setToken(null);
      sessionStorage.removeItem(`tkt_token_${ref}`);
      setStage('request_code');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reference.trim() || !email.trim()) return;

    try {
      setIsLoading(true);
      setError(null);
      const res = await api.post(`/tickets/${reference.trim()}/verify-request`, {
        email: email.trim(),
      });
      setInfoMessage(res.data.message || 'Verification code sent to your email.');
      setStage('enter_code');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to dispatch verification code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;

    try {
      setIsLoading(true);
      setError(null);
      const res = await api.post(`/tickets/${reference.trim()}/verify-code`, {
        code: code.trim(),
      });
      if (res.data.success && res.data.token) {
        const receivedToken = res.data.token;
        setToken(receivedToken);
        sessionStorage.setItem(`tkt_token_${reference.trim()}`, receivedToken);
        await loadTicket(reference.trim(), receivedToken);
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Invalid verification code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyBody.trim() || !token) return;

    try {
      setIsSendingReply(true);
      setError(null);

      const formData = new FormData();
      formData.append('token', token);
      formData.append('message', replyBody.trim());
      replyFiles.forEach((file) => {
        formData.append('attachments', file);
      });

      const res = await api.post(`/tickets/${reference}/messages`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.success) {
        setReplyBody('');
        setReplyFiles([]);
        // Refresh ticket
        await loadTicket(reference, token);
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to post reply.');
    } finally {
      setIsSendingReply(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const added = Array.from(e.target.files);
    setReplyFiles((prev) => [...prev, ...added]);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-base shadow-xs">
              S
            </div>
            <span className="font-bold text-slate-900 tracking-tight text-base">SupportHub</span>
          </Link>
          <Link to="/" className="text-xs font-semibold text-slate-600 hover:text-emerald-600 flex items-center gap-1.5">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>New Ticket</span>
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-10">
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <p className="text-xs text-red-700">{error}</p>
          </div>
        )}

        {/* Stage 1: Input Reference if not in URL */}
        {stage === 'input_reference' && (
          <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">Track Support Ticket</h2>
            <p className="text-xs text-slate-500 mt-1 mb-6">
              Enter your ticket reference number to verify your identity and view the status.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (reference.trim()) {
                  navigate(`/ticket/${reference.trim()}`);
                }
              }}
              className="space-y-4"
            >
              <Input
                label="Ticket Reference"
                placeholder="e.g. TKT-20261031-0001"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                required
              />
              <Button type="submit" className="w-full">
                Continue
              </Button>
            </form>
          </div>
        )}

        {/* Stage 2: Request Code */}
        {stage === 'request_code' && (
          <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Security Verification</h2>
            <p className="text-xs text-slate-500 mt-1 mb-6">
              To protect your private ticket information, please verify the email address associated with ticket{' '}
              <strong className="text-slate-700 font-mono">{reference}</strong>.
            </p>
            <form onSubmit={handleRequestCode} className="space-y-4">
              <Input
                label="Your Email Address"
                type="email"
                placeholder="e.g. alex@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Button type="submit" className="w-full" isLoading={isLoading}>
                Send Verification Code
              </Button>
            </form>
          </div>
        )}

        {/* Stage 3: Enter Code */}
        {stage === 'enter_code' && (
          <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
              <KeyRound className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Enter Verification Code</h2>
            <p className="text-xs text-slate-500 mt-1 mb-6">
              We dispatched a 6-digit access code to <strong className="text-slate-800">{email}</strong>.
            </p>
            <form onSubmit={handleVerifyCode} className="space-y-4">
              <Input
                label="6-Digit Verification Code"
                placeholder="123456"
                className="text-center font-mono text-xl tracking-widest"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
              <Button type="submit" className="w-full" isLoading={isLoading}>
                Verify &amp; View Ticket
              </Button>
              <button
                type="button"
                onClick={() => setStage('request_code')}
                className="w-full text-center text-xs text-slate-500 hover:text-slate-700 pt-2"
              >
                Did not receive the code? Resend
              </button>
            </form>
          </div>
        )}

        {/* Stage 4: View Ticket Discussion */}
        {stage === 'view_ticket' && ticket && (
          <div className="space-y-6">
            {/* Ticket Header Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                      {ticket.reference}
                    </span>
                    <span className="text-xs text-slate-400">&bull;</span>
                    <span className="text-xs font-semibold text-slate-600">{ticket.project?.name}</span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                    {ticket.subject}
                  </h1>
                </div>

                <div className="flex items-center gap-2.5">
                  <TicketStatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                </div>
              </div>

              {/* Meta strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 text-xs">
                <div>
                  <span className="text-slate-400 block mb-0.5">Submitted by</span>
                  <span className="font-medium text-slate-800">{ticket.customer?.name}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Category</span>
                  <span className="font-medium text-slate-800">{ticket.category}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Created Date</span>
                  <span className="font-medium text-slate-800">{formatDate(ticket.createdAt)}</span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Last Activity</span>
                  <span className="font-medium text-slate-800">{formatDate(ticket.updatedAt)}</span>
                </div>
              </div>
            </div>

            {/* Conversation Timeline */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider px-1">
                Conversation History
              </h3>

              {ticket.messages?.map((msg: any) => {
                const isAdmin = msg.senderType === 'admin';
                return (
                  <div
                    key={msg.id}
                    className={`rounded-2xl border p-5 sm:p-6 transition-all ${
                      isAdmin
                        ? 'bg-emerald-50/40 border-emerald-200/80 ml-0 sm:ml-8'
                        : 'bg-white border-slate-200 mr-0 sm:mr-8'
                    }`}
                  >
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                            isAdmin
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {isAdmin ? 'S' : <User className="w-3.5 h-3.5" />}
                        </div>
                        <div>
                          <span className="font-bold text-xs text-slate-900">
                            {msg.senderName}
                          </span>
                          {isAdmin && (
                            <span className="ml-2 text-[10px] font-semibold uppercase bg-emerald-600 text-white px-1.5 py-0.5 rounded">
                              Support Agent
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {formatDate(msg.createdAt)}
                      </span>
                    </div>

                    <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                      {msg.body}
                    </div>

                    {msg.attachments?.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                        <span className="text-xs font-semibold text-slate-500 block">
                          Attachments:
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {msg.attachments.map((att: any) => (
                            <a
                              key={att.id}
                              href={`/api/v1/attachments/${att.id}?token=${token}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 hover:border-emerald-500 hover:text-emerald-700 transition-colors"
                            >
                              <FileText className="w-3.5 h-3.5 text-slate-400" />
                              <span className="truncate max-w-[180px]">{att.originalName}</span>
                              <span className="text-[10px] text-slate-400">
                                ({formatBytes(att.fileSize)})
                              </span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Reply Composer */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 mb-3">Post a Reply</h3>
              <form onSubmit={handleSendReply} className="space-y-4">
                <Textarea
                  placeholder="Type your reply here..."
                  rows={4}
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  required
                />

                {/* Optional attachment upload */}
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="reply-files"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-600 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Attach screenshots or files</span>
                    </label>
                    <input
                      type="file"
                      id="reply-files"
                      multiple
                      onChange={handleFileChange}
                      className="hidden"
                      accept=".png,.jpg,.jpeg,.webp,.pdf,.txt,.docx,.zip"
                    />
                  </div>

                  {replyFiles.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {replyFiles.map((f, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-1.5 bg-slate-100 text-xs px-2.5 py-1 rounded-md border border-slate-200"
                        >
                          <span className="truncate max-w-[150px]">{f.name}</span>
                          <button
                            type="button"
                            onClick={() => setReplyFiles((p) => p.filter((_, idx) => idx !== i))}
                            className="text-slate-400 hover:text-red-500"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <Button type="submit" isLoading={isSendingReply}>
                    <Send className="w-4 h-4 mr-1.5" />
                    Send Reply
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} SupportHub. Secure Ticket Management</p>
      </footer>
    </div>
  );
}

