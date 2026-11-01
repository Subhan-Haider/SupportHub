import { Link } from 'react-router-dom';

export function PublicFooter() {
  return (
    <footer className="mt-auto w-full border-t border-slate-200/80 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex flex-wrap items-center text-sm text-slate-500" style={{ columnGap: 12, rowGap: 4 }}>
          <Link to="/" className="inline-flex items-center gap-2 font-semibold text-slate-800 transition-colors hover:text-emerald-700">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white">S</span>
            SupportHub
          </Link>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>© {new Date().getFullYear()} All rights reserved.</span>
        </div>

        <nav aria-label="Footer navigation" className="grid grid-cols-2 gap-2 text-sm font-medium text-slate-600 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
          <Link to="/ticket/lookup" className="inline-flex min-h-11 items-center rounded-lg bg-slate-50 px-3 transition-colors hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:min-h-10 sm:bg-transparent sm:px-2">Track a ticket</Link>
          <Link to="/privacy" className="inline-flex min-h-11 items-center rounded-lg bg-slate-50 px-3 transition-colors hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:min-h-10 sm:bg-transparent sm:px-2">Privacy</Link>
          <Link to="/terms" className="inline-flex min-h-11 items-center rounded-lg bg-slate-50 px-3 transition-colors hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:min-h-10 sm:bg-transparent sm:px-2">Terms</Link>
          <a href="mailto:hello@subhanh.com" className="inline-flex min-h-11 items-center rounded-lg bg-slate-50 px-3 transition-colors hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:min-h-10 sm:bg-transparent sm:px-2">Email support</a>
        </nav>
      </div>
    </footer>
  );
}
