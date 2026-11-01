import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Search,
  Mail,
  ArrowUpRight,
  Clock,
  ExternalLink,
  Lock,
} from 'lucide-react';

export function PublicFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white border-t border-slate-200/90 text-slate-600 font-sans mt-20">
      {/* Upper Main Footer Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12">
          
          {/* Brand & Mission Column */}
          <div className="lg:col-span-5 space-y-5">
            <Link to="/" className="inline-flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold text-base shadow-xs shadow-emerald-600/30 group-hover:bg-emerald-700 transition-colors">
                S
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-slate-900 tracking-tight text-lg group-hover:text-emerald-700 transition-colors leading-tight">
                  SupportHub
                </span>
                <span className="text-[10px] text-emerald-700 font-semibold uppercase tracking-wider">
                  Customer Care &amp; Inquiries
                </span>
              </div>
            </Link>

            <p className="text-sm text-slate-600 leading-relaxed max-w-sm">
              A centralized, privacy-first customer helpdesk and contact management platform. 
              Submit inquiries, track updates, and receive dedicated assistance.
            </p>

            {/* Operational Status Pill */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/70 shadow-2xs">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>All Systems Operational</span>
              <span className="text-slate-300">&bull;</span>
              <span className="text-emerald-700 font-semibold">24/7 Monitoring</span>
            </div>
          </div>

          {/* Column 2: Assistance & Lookup */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Customer Support
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  to="/"
                  className="text-slate-600 hover:text-emerald-700 transition-colors inline-flex items-center gap-1.5"
                >
                  <span>Submit Inquiry</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/ticket/lookup"
                  className="text-slate-600 hover:text-emerald-700 transition-colors inline-flex items-center gap-1.5"
                >
                  <Search className="w-3.5 h-3.5 text-slate-400" />
                  <span>Track Ticket Online</span>
                </Link>
              </li>
              <li>
                <a
                  href="mailto:support@subhan.tech"
                  className="text-slate-600 hover:text-emerald-700 transition-colors inline-flex items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>support@subhan.tech</span>
                </a>
              </li>
              <li className="pt-1 flex items-center gap-1.5 text-xs text-slate-500">
                <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Typical response within 4 hours</span>
              </li>
            </ul>
          </div>

          {/* Column 3: Trust & Security */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Trust &amp; Legal
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  to="/privacy"
                  className="text-slate-600 hover:text-emerald-700 transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  to="/terms"
                  className="text-slate-600 hover:text-emerald-700 transition-colors"
                >
                  Terms of Service
                </Link>
              </li>
              <li className="pt-1 flex items-center gap-1.5 text-xs text-slate-500">
                <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Zero third-party tracking</span>
              </li>
            </ul>
          </div>

          {/* Column 4: Platform & Admin */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Management
            </h3>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  to="/admin"
                  className="text-slate-600 hover:text-emerald-700 transition-colors inline-flex items-center gap-1"
                >
                  <span>Admin Dashboard</span>
                  <ArrowUpRight className="w-3 h-3 text-slate-400" />
                </Link>
              </li>
              <li>
                <span className="text-xs text-slate-500 block">Host Domain:</span>
                <span className="font-mono text-xs text-slate-700 font-semibold">
                  support.subhanh.com
                </span>
              </li>
              <li className="pt-1 flex items-center gap-1 text-xs text-slate-500">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>SSL TLS Encrypted</span>
              </li>
            </ul>
          </div>

        </div>
      </div>

      {/* Bottom Bar: Copyright & Subtle Badges */}
      <div className="border-t border-slate-100 bg-slate-50/60 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            &copy; {currentYear} <strong className="font-semibold text-slate-700">SupportHub</strong>. Subhan H Technologies. All rights reserved.
          </p>

          <div className="flex items-center gap-6">
            <Link to="/privacy" className="hover:text-slate-800 transition-colors">
              Privacy
            </Link>
            <span className="text-slate-300">&bull;</span>
            <Link to="/terms" className="hover:text-slate-800 transition-colors">
              Terms
            </Link>
            <span className="text-slate-300">&bull;</span>
            <Link to="/ticket/lookup" className="hover:text-slate-800 transition-colors">
              Ticket Status
            </Link>
            <span className="text-slate-300">&bull;</span>
            <Link to="/admin" className="hover:text-slate-800 transition-colors">
              Staff Center
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
