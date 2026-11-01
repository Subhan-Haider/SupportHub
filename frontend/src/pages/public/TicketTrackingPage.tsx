import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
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
  User,
  X,
  Search,
  Mail,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';

export function TicketTrackingPage() {
  const { reference: paramReference } = useParams<{ reference: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const locationState = location.state as { email?: string; reference?: string } | null;

  const initialRef =
    paramReference && paramReference !== 'lookup'
      ? paramReference
      : locationState?.reference || '';

  const [reference, setReference] = useState<string>(initialRef);
  const [email, setEmail] = useState<string>(locationState?.email || '');
  const [code, setCode] = useState<string>('');
  const [token, setToken] = useState<string | null>(() => {
    return initialRef ? sessionStorage.getItem(`tkt_token_${initialRef}`) : null;
  });

  // Workflow states: 'lookup' | 'enter_code' | 'view_ticket'
  const [stage, setStage] = useState<'lookup' | 'enter_code' | 'view_ticket'>('lookup');

  const [ticket, setTicket] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  // Reply state
  const [replyBody, setReplyBody] = useState<string>('');
  const [replyFiles, setReplyFiles] = useState<File[]>([]);
  const [isSendingReply, setIsSendingReply] = useState<boolean>(false);

  useEffect(() => {
    if (initialRef && initialRef !== 'lookup') {
      setReference(initialRef);
      const savedToken = sessionStorage.getItem(`tkt_token_${initialRef}`);
      if (savedToken) {
        setToken(savedToken);
        loadTicket(initialRef, savedToken);
      } else {
        setStage('lookup');
      }
    } else {
      setStage('lookup');
    }
  }, [initialRef]);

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
      setStage('lookup');
    } finally {
      setIsLoading(false);
    }
  };

  // Direct verification by matching the email used to submit the ticket
  const handleVerifyMatchingEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRef = reference.trim();
    const cleanEmail = email.trim();

    if (!cleanRef) {
      setError('Please enter your ticket reference number.');
      return;
    }
    if (!cleanEmail) {
      setError('Please enter the matching email address used for this ticket.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      setInfoMessage(null);

      const res = await api.post(`/tickets/${cleanRef}/verify-email`, {
        email: cleanEmail,
      });

      if (res.data.success && res.data.token) {
        const receivedToken = res.data.token;
        setToken(receivedToken);
        sessionStorage.setItem(`tkt_token_${cleanRef}`, receivedToken);
        await loadTicket(cleanRef, receivedToken);
      }
    } catch (err: any) {
      const msg =
        err.response?.data?.error?.message ||
        'The email address entered does not match this ticket. Please enter the email address used when submitting this ticket.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // Request a 6-digit verification code sent to the matching email
  const handleRequestCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanRef = reference.trim();
    const cleanEmail = email.trim();

    if (!cleanRef) {
      setError('Please enter your ticket reference number.');
      return;
    }
    if (!cleanEmail) {
      setError('Please enter the matching email address.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const res = await api.post(`/tickets/${cleanRef}/verify-request`, {
        email: cleanEmail,
      });
      setInfoMessage(res.data.message || 'Verification code dispatched to your email.');
      setStage('enter_code');
    } catch (err: any) {
      const msg =
        err.response?.data?.error?.message ||
        'The email address entered does not match this ticket. Please verify your email and ticket reference.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // Submit the 6-digit verification code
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
      setError(err.response?.data?.error?.message || 'Invalid or expired verification code.');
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

  const handleTrackAnother = () => {
    if (reference) {
      sessionStorage.removeItem(`tkt_token_${reference}`);
    }
    setTicket(null);
    setToken(null);
    setReference('');
    setEmail('');
    setCode('');
    setError(null);
    setInfoMessage(null);
    setStage('lookup');
    navigate('/ticket/lookup');
  };

  return (
    <div className="min-h-screen bg-[#f7f8f7] text-slate-900 flex flex-col justify-between font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Header */}
      <header className="bg-[#f7f8f7] border-b border-slate-200/70 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-xs shadow-emerald-600/30">
              S
            </div>
            <span className="font-bold text-slate-900 tracking-tight text-base">SupportHub</span>
          </Link>
          <div className="flex items-center gap-3">
            {stage === 'view_ticket' && (
              <button
                onClick={handleTrackAnother}
                className="text-xs font-semibold text-slate-600 hover:text-emerald-700 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Track another ticket</span>
              </button>
            )}
            <Link
              to="/"
              className="text-sm font-medium text-slate-600 hover:text-emerald-700 flex items-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Contact support</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className={`flex-1 w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 ${stage === 'view_ticket' ? 'max-w-5xl' : 'max-w-6xl'}`}>
        {stage !== 'view_ticket' && (
          <div className="max-w-md mx-auto text-center mb-8 sm:mb-10">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700 mb-3">
              Ticket Support
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.04em] text-slate-950">
              Track Your Request
            </h1>
            <p className="mt-2 text-sm sm:text-base leading-relaxed text-slate-600">
              Enter your ticket reference and matching email address to view updates.
            </p>
          </div>
        )}

        {/* Global Error Alert */}
        {error && stage === 'view_ticket' && (
          <div role="alert" className="max-w-5xl mx-auto mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <p className="text-xs font-medium text-red-800 leading-relaxed">{error}</p>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STAGE 1: LOOKUP FORM (Ticket Reference + Matching Email Address)         */}
        {/* ========================================================================= */}
        {stage === 'lookup' && (
          <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.28)] relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1.5 bg-emerald-600" />

            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>

            <h2 className="text-xl font-semibold tracking-tight text-slate-950">
              Verify &amp; Track Ticket
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-500 mt-1 mb-6">
              To protect your privacy, enter your ticket reference and the matching email address used when submitting.
            </p>

            {error && (
              <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 flex items-start gap-2.5 text-left">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                <p className="text-xs font-medium leading-5 text-red-800">{error}</p>
              </div>
            )}

            <form onSubmit={handleVerifyMatchingEmail} className="space-y-4">
              <div>
                <Input
                  label="Ticket Reference"
                  placeholder="e.g. TKT-20261031-0001"
                  value={reference}
                  onChange={(e) => {
                    setReference(e.target.value.toUpperCase());
                    setError(null);
                  }}
                  required
                />
              </div>

              <div>
                <Input
                  label="Matching Email Address"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError(null);
                  }}
                  required
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Must match the email address associated with this ticket
                </p>
              </div>

              <Button
                type="submit"
                className="w-full rounded-xl py-3 font-semibold text-sm bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                isLoading={isLoading}
              >
                <Search className="w-4 h-4 mr-2" />
                View Ticket
              </Button>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-100" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-slate-400 font-semibold tracking-wider">
                    Or
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRequestCode}
                disabled={isLoading || !reference.trim() || !email.trim()}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50/50 transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Mail className="w-3.5 h-3.5 text-emerald-600" />
                <span>Send 6-digit email verification code</span>
              </button>
            </form>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STAGE 2: ENTER CODE (Optional 6-Digit Email Code Verification)            */}
        {/* ========================================================================= */}
        {stage === 'enter_code' && (
          <div className="max-w-md mx-auto bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.28)] relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1.5 bg-emerald-600" />

            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
              <KeyRound className="w-6 h-6" />
            </div>

            <h2 className="text-xl font-semibold tracking-tight text-slate-950">
              Enter Verification Code
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-500 mt-1 mb-5">
              We sent a 6-digit access code to <strong className="text-slate-800">{email}</strong> for ticket{' '}
              <strong className="text-slate-800 font-mono">{reference}</strong>.
            </p>

            {error && (
              <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 flex items-start gap-2.5 text-left">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                <p className="text-xs font-medium leading-5 text-red-800">{error}</p>
              </div>
            )}

            {infoMessage && (
              <div className="mb-5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{infoMessage}</span>
              </div>
            )}

            <form onSubmit={handleVerifyCode} className="space-y-4">
              <Input
                label="6-Digit Verification Code"
                placeholder="123456"
                className="text-center font-mono text-xl tracking-widest"
                maxLength={6}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setError(null);
                }}
                required
              />

              <Button
                type="submit"
                className="w-full rounded-xl py-3 font-semibold text-sm bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
                isLoading={isLoading}
              >
                Verify &amp; View Ticket
              </Button>

              <div className="flex items-center justify-between text-xs pt-2">
                <button
                  type="button"
                  onClick={() => setStage('lookup')}
                  className="text-slate-500 hover:text-slate-800 transition-colors"
                >
                  &larr; Change email or reference
                </button>

                <button
                  type="button"
                  onClick={handleRequestCode}
                  disabled={isLoading}
                  className="font-semibold text-emerald-600 hover:text-emerald-700 transition-colors flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Resend code</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STAGE 3: VIEW TICKET (Conversation, Status, Replies)                      */}
        {/* ========================================================================= */}
        {stage === 'view_ticket' && ticket && (
          <div className="space-y-6">
            {/* Ticket Header Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.24)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                      {ticket.reference}
                    </span>
                    <span className="text-xs text-slate-400">&bull;</span>
                    <span className="text-xs font-semibold text-slate-600">{ticket.project?.name}</span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-semibold text-slate-950 tracking-tight">
                    {ticket.subject}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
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
                  <span className="text-slate-400 block mb-0.5">Registered Email</span>
                  <span className="font-medium text-slate-800">{ticket.customer?.email}</span>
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
              <div className="px-1">
                <h3 className="text-lg font-semibold tracking-tight text-slate-950">Conversation</h3>
                <p className="mt-1 text-sm text-slate-500">Messages and responses from our support team.</p>
              </div>

              {ticket.messages?.map((msg: any) => {
                const isAdmin = msg.senderType === 'admin';
                return (
                  <div
                    key={msg.id}
                    className={`rounded-2xl border p-5 sm:p-6 shadow-[0_14px_35px_-30px_rgba(15,23,42,0.35)] transition-colors ${
                      isAdmin
                        ? 'bg-emerald-50/40 border-emerald-200/80 ml-0 sm:ml-8'
                        : 'bg-white border-slate-200 mr-0 sm:mr-8'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                            isAdmin
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200'
                          }`}
                        >
                          {isAdmin ? 'S' : msg.senderName?.trim()?.charAt(0)?.toUpperCase() || <User className="w-3.5 h-3.5" />}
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
                      <span className="text-[11px] text-slate-400 text-right shrink-0">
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
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.24)]">
              <h3 className="text-lg font-semibold tracking-tight text-slate-950 mb-4">Reply to this ticket</h3>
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
                            aria-label={`Remove ${f.name}`}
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
