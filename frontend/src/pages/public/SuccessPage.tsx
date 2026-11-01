import React, { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { PublicFooter } from '../../components/public/PublicFooter';
import {
  CheckCircle2,
  Copy,
  Check,
  Send,
  Search,
  ShieldCheck,
  Clock,
  Mail,
} from 'lucide-react';

export function SuccessPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [copied, setCopied] = useState(false);

  const state = location.state as { reference?: string; email?: string; subject?: string } | null;
  const reference = state?.reference || searchParams.get('ref') || 'TKT-PENDING';
  const email = state?.email || searchParams.get('email') || 'your email';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#f7f8f7] text-slate-900 flex flex-col items-center font-sans selection:bg-emerald-100 selection:text-emerald-900">
      <main className="flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-8 sm:py-12">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.3)] p-6 sm:p-10 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-600" />

          {/* Green Success Icon */}
          <div className="relative w-20 h-20 mx-auto mb-6 flex items-center justify-center">
            <div className="w-20 h-20 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10" />
            </div>
          </div>

          {/* Heading */}
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-950 tracking-tight">
            Message Sent Successfully!
          </h1>

          {/* Supporting Text */}
          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-md mx-auto">
            Thank you for contacting us. Our support team has received your message.
          </p>

          {/* Unique Ticket Reference Box */}
          <div className="mt-8 p-5 sm:p-6 bg-slate-50/80 rounded-2xl border border-slate-200/80 text-center">
            <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
              Your Ticket Reference
            </span>

            <div className="inline-flex max-w-full items-center justify-center gap-2 bg-white px-3 sm:px-4 py-2 rounded-xl border border-slate-200 shadow-2xs">
              <span className="font-mono text-lg sm:text-2xl font-bold text-emerald-700 tracking-tight select-all break-all">
                {reference}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="p-1.5 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                title="Copy reference number"
                aria-label={copied ? 'Ticket reference copied' : 'Copy ticket reference'}
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Email Confirmation Notice */}
            <div className="mt-3.5 flex items-center justify-center gap-1.5 text-xs text-slate-500">
              <Mail className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>
                A confirmation email has been sent to{' '}
                <strong className="text-slate-800 font-medium">{email}</strong>.
              </span>
            </div>
          </div>

          {/* Helpful details */}
          <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 gap-4 text-left">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-800">Email updates</p>
                <p className="text-[11px] text-slate-500">We’ll reply to your email</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-800">Private ticket</p>
                <p className="text-[11px] text-slate-500">Verify your email to view it</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-8 space-y-3">
            <Button
              type="button"
              size="lg"
              className="w-full text-base font-semibold py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-md shadow-emerald-600/20 hover:shadow-lg hover:shadow-emerald-600/30 transition-all cursor-pointer"
              onClick={() => navigate('/')}
            >
              <Send className="w-4 h-4 mr-2" />
              Send Another Message
            </Button>

            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full text-sm font-semibold py-3 rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              onClick={() => navigate(`/ticket/${reference}`, { state: { reference, email } })}
            >
              <Search className="w-4 h-4 mr-2 text-slate-500" />
              Track Ticket Status Online
            </Button>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
