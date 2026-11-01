import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';

export function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-base">
              S
            </div>
            <span className="font-bold text-slate-900 tracking-tight text-base">SupportHub</span>
          </Link>
          <Link to="/" className="text-xs font-semibold text-slate-600 hover:text-emerald-600 flex items-center gap-1.5">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 shadow-xs">
          <div className="flex items-center gap-3 mb-6">
            <FileText className="w-8 h-8 text-emerald-600" />
            <h1 className="text-3xl font-extrabold text-slate-900">Terms of Service</h1>
          </div>
          <p className="text-xs text-slate-400 mb-8">Effective Date: October 31, 2026</p>

          <div className="prose prose-slate text-sm leading-relaxed space-y-6 text-slate-700">
            <section>
              <h2 className="text-base font-bold text-slate-900 mb-2">1. Acceptance of Terms</h2>
              <p>
                By accessing or submitting messages through SupportHub (support.subhanh.com), you agree to abide by these Terms of Service. If you do not agree, please do not use the service.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900 mb-2">2. Acceptable Use</h2>
              <p>
                SupportHub is provided to facilitate legitimate communications, customer inquiries, and technical support. You agree not to:
              </p>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>Submit spam, commercial advertising, or automated bot traffic.</li>
                <li>Upload malicious software, viruses, malware, or unlawful content.</li>
                <li>Harass, abuse, or threaten support personnel.</li>
                <li>Attempt to bypass rate limiting, access controls, or security barriers.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900 mb-2">3. Service Availability</h2>
              <p>
                While we strive for high reliability and rapid response times, SupportHub is provided on an &quot;as-is&quot; basis without warranty of immediate response. Critical outages should follow dedicated escalation channels.
              </p>
            </section>
          </div>
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} SupportHub. Terms of Service</p>
      </footer>
    </div>
  );
}

