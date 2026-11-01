import React, { useState } from 'react';
import { useLocation, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import {
  CheckCircle2,
  Copy,
  Check,
  Send,
  Search,
  ShieldCheck,
  Clock,
  ArrowRight,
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

  const handleCopy = () => {
    navigator.clipboard.writeText(reference);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#fafbfc] text-slate-900 flex flex-col justify-between font-sans selection:bg-emerald-100 selection:text-emerald-900">
      {/* Top Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/70 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-xs shadow-emerald-600/30 group-hover:bg-emerald-700 transition-colors">
              S
            </div>
            <span className="font-bold text-slate-900 tracking-tight text-base group-hover:text-emerald-700 transition-colors">
              SupportHub
            </span>
          </Link>

          <Link
            to="/ticket/lookup"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700 bg-slate-50 hover:bg-emerald-50/50 px-3 py-1.5 rounded-lg border border-slate-200/80 hover:border-emerald-200 transition-all"
          >
            <Search className="w-3.5 h-3.5 text-slate-500" />
            <span>Track Ticket</span>
          </Link>
        </div>
      </header>

      {/* Main Success Container */}
      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-12 sm:py-20 flex flex-col justify-center">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xl shadow-slate-200/40 p-8 sm:p-12 text-center relative overflow-hidden">
          
          {/* Subtle decorative top accent */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-400" />

          {/* Green Success Icon */}
          <div className="relative w-20 h-20 mx-auto mb-6 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full bg-emerald-100 animate-ping opacity-25" />
            <div className="w-20 h-20 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center shadow-xs">
              <CheckCircle2 className="w-10 h-10" />
            </div>
          </div>

          {/* Heading */}
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Message Sent Successfully!
          </h1>

          {/* Supporting Text */}
          <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-md mx-auto">
            Thank you for contacting us. Our support team has received your message.
          </p>

          {/* Unique Ticket Reference Box */}
          <div className="mt-8 p-6 bg-slate-50/80 rounded-2xl border border-slate-200/80 text-center">
            <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block mb-1.5">
              Your Ticket Reference
            </span>

            <div className="inline-flex items-center justify-center gap-2.5 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-2xs">
              <span className="font-mono text-xl sm:text-2xl font-bold text-emerald-700 tracking-tight select-all">
                {reference}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="p-1.5 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                title="Copy reference number"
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

          {/* Quick Metrics Bar */}
          <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 gap-4 text-left">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-800">Fast Response</p>
                <p className="text-[11px] text-slate-500">Average reply in &lt; 2 hours</p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-800">Direct Support</p>
                <p className="text-[11px] text-slate-500">Handled directly by staff</p>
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
              onClick={() => navigate(`/ticket/${reference}`)}
            >
              <Search className="w-4 h-4 mr-2 text-slate-500" />
              Track Ticket Status Online
            </Button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200/80 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>&copy; {new Date().getFullYear()} SupportHub. All rights reserved.</p>
          <div className="flex items-center gap-4 text-slate-600">
            <Link to="/privacy" className="hover:text-emerald-600 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-emerald-600 transition-colors">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
