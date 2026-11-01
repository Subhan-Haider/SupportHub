import React from 'react';
import { Link } from 'react-router-dom';

export function PublicFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto w-full border-t border-slate-200/80 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex flex-wrap items-center text-xs text-slate-500" style={{ columnGap: 12, rowGap: 4 }}>
          <Link to="/" className="inline-flex items-center gap-2 font-semibold text-slate-800 transition-colors hover:text-emerald-700">
            <img src="/logo.png" alt="SupportHub Logo" className="h-6 w-6 rounded-md object-contain" />
            SupportHub
          </Link>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>&copy; {currentYear} <strong className="font-semibold text-slate-700">SupportHub</strong>. S. Tech Studio. All rights reserved.</span>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600 sm:gap-6">
          <Link to="/ticket/lookup" className="transition-colors hover:text-emerald-700">Track a ticket</Link>
          <span className="text-slate-300" aria-hidden="true">&bull;</span>
          <Link to="/privacy" className="transition-colors hover:text-emerald-700">Privacy</Link>
          <span className="text-slate-300" aria-hidden="true">&bull;</span>
          <Link to="/terms" className="transition-colors hover:text-emerald-700">Terms</Link>
          <span className="text-slate-300" aria-hidden="true">&bull;</span>
          <Link to="/admin" className="transition-colors hover:text-emerald-700">Staff Center</Link>
        </nav>
      </div>
    </footer>
  );
}
