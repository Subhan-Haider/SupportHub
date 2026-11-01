import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';

export function PrivacyPage() {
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
            <Shield className="w-8 h-8 text-emerald-600" />
            <h1 className="text-3xl font-extrabold text-slate-900">Privacy Policy</h1>
          </div>
          <p className="text-xs text-slate-400 mb-8">Last Updated: October 31, 2026</p>

          <div className="prose prose-slate text-sm leading-relaxed space-y-6 text-slate-700">
            <section>
              <h2 className="text-base font-bold text-slate-900 mb-2">1. Information We Collect</h2>
              <p>
                When you submit a contact inquiry or support ticket through SupportHub, we collect the information you voluntarily provide:
              </p>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>Your full name and email address.</li>
                <li>The subject and description of your inquiry.</li>
                <li>Any diagnostic files, logs, or screenshots you choose to attach.</li>
                <li>Technical network metadata (IP address and browser user-agent) strictly for spam prevention and rate limiting.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900 mb-2">2. How We Use Your Information</h2>
              <p>
                The information collected is used solely to provide customer assistance, diagnose technical issues, communicate ticket updates, and maintain the security and integrity of our systems. We do not sell, rent, or monetize your contact information.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900 mb-2">3. Storage &amp; Security</h2>
              <p>
                All support messages, customer records, and ticket conversations are stored in secure databases. Sensitive provider credentials and API keys are protected using AES-256-GCM encryption at rest. Uploaded attachments are stored privately and accessible only through authenticated or verified single-use tokens.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-slate-900 mb-2">4. Data Retention and Rights</h2>
              <p>
                You may request the deletion or export of your customer support history at any time by contacting our support team at <a href="mailto:support@subhanh.com" className="text-emerald-600 underline">support@subhanh.com</a>.
              </p>
            </section>
          </div>
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} SupportHub. Privacy Protection</p>
      </footer>
    </div>
  );
}

