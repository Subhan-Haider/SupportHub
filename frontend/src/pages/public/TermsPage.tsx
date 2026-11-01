import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';

export function TermsPage() {
  return (
    <div className="min-h-screen bg-[#f7f8f7] text-slate-900 flex flex-col justify-between font-sans selection:bg-emerald-100 selection:text-emerald-900">
      <header className="bg-[#f7f8f7] border-b border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-xs shadow-emerald-600/30 group-hover:bg-emerald-700 transition-colors">
              S
            </div>
            <span className="font-bold text-slate-900 tracking-tight text-base group-hover:text-emerald-700 transition-colors">SupportHub</span>
          </Link>
          <Link to="/" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-10 lg:p-12 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.28)] relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-1 bg-emerald-600" />
          <div className="flex items-center gap-4 mb-5">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
              <FileText className="w-6 h-6 text-emerald-700" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700 mb-1">Using SupportHub</p>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.035em] text-slate-950">Terms of Service</h1>
            </div>
          </div>
          <p className="text-xs text-slate-500 mb-8 sm:mb-10">Effective date: October 31, 2026</p>

          <div className="text-sm sm:text-[15px] leading-7 space-y-7 text-slate-600">
            <section>
              <h2 className="text-base font-semibold text-slate-950 mb-2">1. Acceptance of Terms</h2>
              <p>
                By accessing or submitting messages through SupportHub (support.subhanh.com), you agree to abide by these Terms of Service. If you do not agree, please do not use the service.
              </p>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-950 mb-2">2. Acceptable Use</h2>
              <p>
                SupportHub is provided to facilitate legitimate communications, customer inquiries, and technical support. You agree not to:
              </p>
              <ul className="list-disc marker:text-emerald-600 pl-5 mt-2 space-y-1">
                <li>Submit spam, commercial advertising, or automated bot traffic.</li>
                <li>Upload malicious software, viruses, malware, or unlawful content.</li>
                <li>Harass, abuse, or threaten support personnel.</li>
                <li>Attempt to bypass rate limiting, access controls, or security barriers.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-semibold text-slate-950 mb-2">3. Service Availability</h2>
              <p>
                While we strive for high reliability and rapid response times, SupportHub is provided on an &quot;as-is&quot; basis without warranty of immediate response. Critical outages should follow dedicated escalation channels.
              </p>
            </section>
          </div>
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200/80 py-6 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} SupportHub. Terms of Service</p>
      </footer>
    </div>
  );
}

