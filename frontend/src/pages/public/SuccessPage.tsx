import React, { useState } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { CheckCircle2, Copy, Check, ArrowRight, Home, Search } from 'lucide-react';

export function SuccessPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const state = location.state as { reference?: string; email?: string; subject?: string } | null;
  const reference = state?.reference || 'TKT-PENDING';
  const email = state?.email || 'your email';

  const handleCopy = () => {
    navigator.clipboard.writeText(reference);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Header */}
      <header className="bg-white border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-base shadow-xs">
              S
            </div>
            <span className="font-bold text-slate-900 tracking-tight text-base">SupportHub</span>
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-lg w-full mx-auto px-4 py-16 flex flex-col justify-center">
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-8 sm:p-10 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Thank you for getting in touch!
          </h1>

          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            Your message has been successfully submitted. Our support team will review your request and get back to you as soon as possible.
          </p>

          {/* Reference Pill */}
          <div className="mt-8 p-5 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-xs uppercase font-semibold text-slate-400 tracking-wider block mb-1">
              Your Ticket Reference
            </span>
            <div className="flex items-center justify-center gap-3">
              <span className="font-mono text-xl sm:text-2xl font-bold text-emerald-700 select-all">
                {reference}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="p-1.5 text-slate-400 hover:text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
                title="Copy Reference"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-2">
              A confirmation email has also been dispatched to <strong className="text-slate-700">{email}</strong>.
            </p>
          </div>

          {/* Action buttons */}
          <div className="mt-8 space-y-3">
            <Button
              variant="primary"
              size="lg"
              className="w-full font-semibold"
              onClick={() => navigate(`/ticket/${reference}`)}
            >
              <Search className="w-4 h-4 mr-2" />
              Track Ticket Status
            </Button>

            <Button
              variant="outline"
              size="lg"
              className="w-full text-slate-700 font-semibold"
              onClick={() => navigate('/')}
            >
              <Home className="w-4 h-4 mr-2" />
              Submit Another Message
            </Button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} SupportHub. All rights reserved.</p>
      </footer>
    </div>
  );
}

