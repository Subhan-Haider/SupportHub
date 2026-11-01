import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { TicketStatusBadge } from '../../components/shared/TicketStatusBadge';
import { PriorityBadge } from '../../components/shared/PriorityBadge';
import { PublicFooter } from '../../components/public/PublicFooter';
import { formatDate, formatBytes } from '../../lib/utils';
import logoImg from '@/assets/logo.png';
import {
  getStoredTicketToken,
  saveCustomerTicketSession,
  clearStoredTicketToken,
  getSavedCustomerEmail,
  getActiveVerifiedSessions,
  type ActiveTicketSession,
} from '../../lib/customerSession';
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
  LogOut,
  Clock,
  Sparkles,
} from 'lucide-react';

export function TicketTrackingPage() {
  const { reference: paramReference } = useParams<{ reference: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const locationState = location.state as { email?: string; reference?: string } | null;

  const initialRef =
    paramReference && paramReference !== 'lookup'
      ? paramReference.trim().toUpperCase()
      : locationState?.reference?.trim().toUpperCase() || '';

  const [reference, setReference] = useState<string>(initialRef);
  const [email, setEmail] = useState<string>(
    locationState?.email || getSavedCustomerEmail() || ''
  );
  const [code, setCode] = useState<string>('');
  const [token, setToken] = useState<string | null>(() => {
    return initialRef ? getStoredTicketToken(initialRef) : null;
  });

  const [activeSessions, setActiveSessions] = useState<ActiveTicketSession[]>([]);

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
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  // Check if currently entered reference has an active 3-day token
  const hasActiveSessionForEnteredRef = Boolean(
    reference.trim() && getStoredTicketToken(reference.trim())
  );

  useEffect(() => {
    // 1. Refresh active verified sessions
    const sessions = getActiveVerifiedSessions();
    setActiveSessions(sessions);

    // 2. Prefill customer email if not populated
    const savedEmail = getSavedCustomerEmail();
    if (savedEmail && !email) {
      setEmail(savedEmail);
    }

    // 3. Auto-load ticket if valid 3-day session exists
    if (initialRef && initialRef !== 'lookup') {
      const cleanRef = initialRef.trim().toUpperCase();
      setReference(cleanRef);
      const storedToken = getStoredTicketToken(cleanRef);
      if (storedToken) {
        setToken(storedToken);
        loadTicket(cleanRef, storedToken);
        return;
      }
    }
    setStage('lookup');
  }, [initialRef]);

  const loadTicket = async (ref: string, accessTok?: string) => {
    const cleanRef = ref.trim().toUpperCase();
    const tokenToUse = accessTok || token || getStoredTicketToken(cleanRef);
    try {
      setIsLoading(true);
      setError(null);
      const res = await api.get(`/tickets/${cleanRef}/public`, {
        params: tokenToUse ? { token: tokenToUse } : undefined,
      });
      if (res.data.success && res.data.ticket) {
        const loadedTicket = res.data.ticket;
        setTicket(loadedTicket);
        setStage('view_ticket');

        const activeTok = res.data.token || tokenToUse;
        if (activeTok) {
          setToken(activeTok);
          saveCustomerTicketSession(
            cleanRef,
            activeTok,
            loadedTicket.customer?.email || email,
            loadedTicket.subject
          );
          setActiveSessions(getActiveVerifiedSessions());
        }
      }
    } catch (err: any) {
      const isExpired =
        err.response?.status === 401 ||
        err.response?.data?.error?.code === 'SESSION_EXPIRED';
      clearStoredTicketToken(cleanRef);
      setToken(null);
      setTicket(null);
      setActiveSessions(getActiveVerifiedSessions());
      if (isExpired) {
        setError('Your 3-day verification session has expired. Please verify your email again.');
      } else {
        setError(
          err.response?.data?.error?.message ||
          'Verification required to view this ticket. Please verify your email.'
        );
      }
      setStage('lookup');
    } finally {
      setIsLoading(false);
    }
  };

  // Request a 6-digit verification code sent to the matching email (or open directly if session active)
  const handleRequestCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanRef = reference.trim().toUpperCase();
    const cleanEmail = email.trim();

    if (!cleanRef) {
      setError('Please enter your ticket reference number.');
      return;
    }

    // Check if active 3-day session exists for this ticket
    const storedToken = getStoredTicketToken(cleanRef);
    if (storedToken) {
      await loadTicket(cleanRef, storedToken);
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

    const cleanRef = reference.trim().toUpperCase();
    try {
      setIsLoading(true);
      setError(null);
      const res = await api.post(`/tickets/${cleanRef}/verify-code`, {
        code: code.trim(),
      });
      if (res.data.success && res.data.token) {
        const receivedToken = res.data.token;
        const verifiedEmail = res.data.email || email.trim();
        setToken(receivedToken);
        saveCustomerTicketSession(cleanRef, receivedToken, verifiedEmail);
        setActiveSessions(getActiveVerifiedSessions());
        await loadTicket(cleanRef, receivedToken);
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Invalid or expired verification code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyBody.trim()) return;

    const cleanRef = reference.trim().toUpperCase();
    const activeToken = token || getStoredTicketToken(cleanRef);
    if (!activeToken) {
      setError('Verification token missing. Please verify your email again.');
      return;
    }

    try {
      setIsSendingReply(true);
      setError(null);

      const formData = new FormData();
      formData.append('token', activeToken);
      formData.append('message', replyBody.trim());
      replyFiles.forEach((file) => {
        formData.append('attachments', file);
      });

      const res = await api.post(`/tickets/${cleanRef}/messages`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.success) {
        setReplyBody('');
        setReplyFiles([]);
        await loadTicket(cleanRef, activeToken);
      }
    } catch (err: any) {
      const isExpired =
        err.response?.status === 401 ||
        err.response?.data?.error?.code === 'SESSION_EXPIRED';
      if (isExpired) {
        clearStoredTicketToken(cleanRef);
        setToken(null);
        setError('Your 3-day verification session has expired. Please verify your email again.');
        setStage('lookup');
      } else {
        setError(err.response?.data?.error?.message || 'Failed to post reply.');
      }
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
    setTicket(null);
    setToken(null);
    setReference('');
    setCode('');
    setError(null);
    setInfoMessage(null);
    setStage('lookup');
    setActiveSessions(getActiveVerifiedSessions());
    navigate('/ticket/lookup');
  };

  const handleSignOutTicket = () => {
    if (reference) {
      clearStoredTicketToken(reference);
    }
    setTicket(null);
    setToken(null);
    setReference('');
    setCode('');
    setError(null);
    setInfoMessage('You have successfully signed out of this ticket session.');
    setStage('lookup');
    setActiveSessions(getActiveVerifiedSessions());
    navigate('/ticket/lookup');
  };

  return (
    <div className="min-h-screen bg-[#f7f8f7] text-slate-900 flex flex-col justify-between font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Header */}
      <header className="bg-[#f7f8f7] border-b border-slate-200/70 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <img src={logoImg} alt="SupportHub Logo" className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl object-contain shadow-xs shadow-emerald-600/20 shrink-0" />
            <span className="font-bold text-slate-900 tracking-tight text-sm sm:text-base shrink-0">SupportHub</span>
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {stage === 'view_ticket' && (
              <>
                <button
                  onClick={handleTrackAnother}
                  title="Lookup another ticket"
                  aria-label="Lookup another ticket"
                  className="whitespace-nowrap text-xs font-semibold text-slate-600 hover:text-emerald-700 flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
                >
                  <Search className="w-3.5 h-3.5 text-slate-500" />
                  <span className="hidden sm:inline">Lookup another</span>
                  <span className="sm:hidden text-[11px]">Lookup</span>
                </button>
                <button
                  onClick={handleSignOutTicket}
                  title="Sign out of this ticket session on this browser"
                  aria-label="Sign out of this ticket session"
                  className="whitespace-nowrap text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg border border-rose-200 bg-white transition-colors cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </>
            )}
            <Link
              to="/"
              title="Contact support"
              className="whitespace-nowrap text-xs sm:text-sm font-medium text-slate-600 hover:text-emerald-700 flex items-center gap-1 sm:gap-2 transition-colors shrink-0 px-2 sm:px-0 py-1.5 sm:py-0 border border-slate-200 sm:border-0 rounded-lg sm:rounded-none bg-white sm:bg-transparent"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Contact support</span>
              <span className="sm:hidden text-[11px]">New</span>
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
              Enter your ticket reference and email to view updates securely.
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

            {/* Active Verified Sessions Section (3-day remembered sessions) */}
            {activeSessions.length > 0 && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-50/90 border border-emerald-200/90 shadow-2xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    Active 3-Day Verified Sessions
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-200/70 px-2 py-0.5 rounded-full">
                    No OTP needed
                  </span>
                </div>
                <p className="text-[11px] text-emerald-800/90 mb-3 leading-relaxed">
                  Your email is already verified for the following ticket(s). Click to open instantly:
                </p>
                <div className="space-y-2">
                  {activeSessions.map((s) => (
                    <button
                      key={s.reference}
                      type="button"
                      onClick={() => {
                        setReference(s.reference);
                        if (s.email) setEmail(s.email);
                        loadTicket(s.reference, s.token);
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2.5 bg-white rounded-lg border border-emerald-200 hover:border-emerald-500 hover:shadow-xs transition-all text-left cursor-pointer group"
                    >
                      <div className="truncate pr-2">
                        <span className="font-mono text-xs font-bold text-slate-900 group-hover:text-emerald-700">
                          {s.reference}
                        </span>
                        {s.subject && (
                          <span className="text-[11px] text-slate-500 ml-2 truncate">
                            - {s.subject}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-bold text-emerald-600 group-hover:text-emerald-700 flex items-center gap-1 shrink-0">
                        Open &rarr;
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>

            <h2 className="text-xl font-semibold tracking-tight text-slate-950">
              Verify your email to view this ticket
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-500 mt-1 mb-6">
              Enter your ticket reference and email. Once verified, you will have instant access for 3 days without re-verifying.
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

            <form onSubmit={handleRequestCode} className="space-y-4">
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
                {hasActiveSessionForEnteredRef && (
                  <p className="mt-1 text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Active 3-day verification session detected. Click below to view immediately.
                  </p>
                )}
              </div>

              <div>
                <Input
                  label="Email address used for this ticket"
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
                  {hasActiveSessionForEnteredRef
                    ? 'Email already authenticated for this ticket on this device.'
                    : 'We’ll send a 6-digit verification code to this address.'}
                </p>
              </div>

              <Button
                type="submit"
                className="w-full rounded-xl py-3 font-semibold text-sm bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
                isLoading={isLoading}
              >
                {hasActiveSessionForEnteredRef ? (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Open Ticket (Active Session)
                  </>
                ) : (
                  <>
                    <Mail className="w-4 h-4 mr-2" />
                    Send verification code
                  </>
                )}
              </Button>

              <div className="pt-2 text-center">
                <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Session cookies remain active for 3 days after verification.</span>
                </p>
              </div>
            </form>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STAGE 2: ENTER CODE (Required email verification)                         */}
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
                className="w-full rounded-xl py-3 font-semibold text-sm bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
                isLoading={isLoading}
              >
                Verify &amp; View Ticket
              </Button>

              <div className="flex items-center justify-between text-xs pt-2">
                <button
                  type="button"
                  onClick={() => setStage('lookup')}
                  className="text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  &larr; Change email or reference
                </button>

                <button
                  type="button"
                  onClick={handleRequestCode}
                  disabled={isLoading}
                  className="font-semibold text-emerald-600 hover:text-emerald-700 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Resend code</span>
                </button>
              </div>

              <div className="pt-2 text-center">
                <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Verifying grants 3-day access without needing another code.</span>
                </p>
              </div>
            </form>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STAGE 3: VIEW TICKET (Conversation, Status, Replies)                      */}
        {/* ========================================================================= */}
        {stage === 'view_ticket' && ticket && (
          <div className="space-y-6">
            {/* 3-Day Session Status Banner */}
            <div className="bg-emerald-50/80 border border-emerald-200/80 rounded-xl px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-950">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  <strong>Authenticated Session:</strong> You can view and reply to this ticket on this device for <strong>3 days</strong> without re-verifying.
                </span>
              </div>
              <button
                type="button"
                onClick={handleSignOutTicket}
                className="text-xs font-semibold text-rose-600 hover:text-rose-800 hover:underline shrink-0 text-left sm:text-right cursor-pointer"
              >
                Sign out of session &rarr;
              </button>
            </div>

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
                    className={`rounded-2xl border p-5 sm:p-6 shadow-[0_14px_35px_-30px_rgba(15,23,42,0.35)] transition-colors ${isAdmin
                      ? 'bg-emerald-50/40 border-emerald-200/80 ml-0 sm:ml-8'
                      : 'bg-white border-slate-200 mr-0 sm:mr-8'
                      }`}
                  >
                    <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-full overflow-hidden flex items-center justify-center text-xs font-bold shrink-0 ${isAdmin
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200/80'
                            }`}
                        >
                          {isAdmin ? (
                            (msg.admin?.avatarUrl || msg.avatarUrl) &&
                            !failedAvatars[msg.id] ? (
                              <img
                                src={msg.admin?.avatarUrl || msg.avatarUrl}
                                alt={msg.senderName}
                                className="h-full w-full object-cover"
                                onError={() => setFailedAvatars((prev) => ({ ...prev, [msg.id]: true }))}
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <img
                                src="/default-avatar.jpg"
                                alt={msg.senderName || 'Support Agent'}
                                className="h-full w-full object-cover"
                              />
                            )
                          ) : (
                            <img
                              src="/default-avatar.jpg"
                              alt={msg.senderName || 'Customer'}
                              className="h-full w-full object-cover"
                              aria-hidden="true"
                            />
                          )}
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
                              href={`/api/v1/attachments/${att.id}?token=${token || ''}`}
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

      <PublicFooter />
    </div>
  );
}
