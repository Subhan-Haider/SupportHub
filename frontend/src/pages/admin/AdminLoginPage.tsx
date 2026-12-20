import SupportHubName from '../../components/SupportHubName';
import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { useAuth } from '../../lib/auth';
import logoImg from '@/assets/supporthub.svg';

export function AdminLoginPage() {
  const { admin, isLoading, login, forgotPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const destination = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/admin/dashboard';

  useEffect(() => {
    if (!isLoading && admin) navigate(destination, { replace: true });
  }, [admin, destination, isLoading, navigate]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate(destination, { replace: true });
    } catch (err: any) {
      setError(err.response?.data?.error?.message || err.message || 'We could not sign you in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError('Enter your account email first, then choose “Forgot password?” again.');
      return;
    }
    setError(null);
    setNotice(null);
    setIsResetting(true);
    try {
      setNotice(await forgotPassword(email));
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'We could not send reset instructions. Please try again.');
    } finally {
      setIsResetting(false);
    }
  };

  if (isLoading) {
    return <main className="min-h-screen bg-[#f7f8f7] flex items-center justify-center px-4"><p className="text-sm text-slate-500">Checking your admin session…</p></main>;
  }

  return (
    <div className="min-h-screen bg-[#f7f8f7] text-slate-900 selection:bg-emerald-100 selection:text-emerald-900">
      <header className="border-b border-slate-200/70">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="inline-flex items-center gap-3 font-semibold tracking-tight text-slate-900 hover:text-emerald-700">
            <img src={logoImg} alt="" className="h-8 w-8 shrink-0" />
            <SupportHubName />
          </Link>
          <Link to="/" className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-white hover:text-emerald-700">
            <ArrowLeft className="h-4 w-4" /> Back to support
          </Link>
        </div>
      </header>

      <main className="mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-md items-center justify-center px-4 py-10 sm:px-6">
        <section className="relative w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.32)] sm:p-9">
          <div className="absolute inset-x-0 top-0 h-1 bg-emerald-600" />
          <div className="mb-7">
            <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-700">
              <LockKeyhole className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">Administrator access</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-slate-950">Sign in</h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">Use your authorized LootOps account to continue.</p>
          </div>

          {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">{error}</div>}
          {notice && <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800">{notice}</div>}

          <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="admin-email" className="mb-1.5 block text-sm font-medium text-slate-700">Email address</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input id="admin-email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-password" className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input id="admin-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-12 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" />
                    <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <Button type="submit" className="h-12 w-full rounded-xl bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700" isLoading={isSubmitting}>Sign in</Button>
          </form>

          <div className="mt-4 flex justify-end text-sm">
            <button type="button" onClick={handleForgotPassword} disabled={isResetting} className="min-h-10 rounded-lg px-2 font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-60">{isResetting ? 'Sending reset instructions…' : 'Forgot password?'}</button>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 border-t border-slate-100 pt-5 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Only approved administrator accounts can sign in.</span>
          </div>
        </section>
      </main>
    </div>
  );
}
