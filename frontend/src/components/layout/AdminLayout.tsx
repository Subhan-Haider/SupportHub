import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import {
  LayoutDashboard,
  Ticket,
  Inbox,
  Users,
  FolderGit2,
  Mail,
  Server,
  Zap,
  BookOpen,
  UserCheck,
  BarChart3,
  History,
  Code2,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Search,
  ExternalLink,
  Shield,
} from 'lucide-react';

export function AdminLayout() {
  const { admin, isLoading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // If not logged in, redirect to login
  React.useEffect(() => {
    if (!isLoading && !admin) {
      navigate('/admin/login', { replace: true, state: { from: location } });
    }
  }, [admin, isLoading, location, navigate]);

  const navItems = [
    { label: 'Overview', path: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'All Tickets', path: '/admin/tickets', icon: Ticket },
    { label: 'Inbox', path: '/admin/inbox', icon: Inbox },
    { label: 'Customers', path: '/admin/customers', icon: Users },
    { label: 'Projects', path: '/admin/projects', icon: FolderGit2 },
    { label: 'Email Templates', path: '/admin/email-templates', icon: Mail },
    { label: 'Email Providers', path: '/admin/email-providers', icon: Server },
    { label: 'Automation', path: '/admin/automation', icon: Zap },
    { label: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
    { label: 'Activity Logs', path: '/admin/activity', icon: History },
    { label: 'API & Integrations', path: '/admin/api', icon: Code2 },
    { label: 'Settings', path: '/admin/settings', icon: Settings },
  ];

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/admin/tickets?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  // Derive current page title for breadcrumb
  const currentItem = navItems.find((item) =>
    location.pathname === item.path || (item.path !== '/admin/dashboard' && location.pathname.startsWith(item.path))
  );

  if (isLoading || !admin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <p className="text-sm text-slate-500">Checking administrator access…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-white border-r border-slate-200/90 fixed inset-y-0 z-30">
        {/* Brand header */}
        <div className="h-16 px-6 border-b border-slate-100 flex items-center justify-between">
          <Link to="/admin/dashboard" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-base shadow-xs">
              S
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-slate-900 text-sm tracking-tight leading-tight">
                SupportHub
              </span>
              <span className="text-[10px] text-emerald-600 font-semibold tracking-wider uppercase">
                Admin Center
              </span>
            </div>
          </Link>
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            title="Open Public Site"
            className="text-slate-400 hover:text-slate-600 p-1"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              location.pathname === item.path ||
              (item.path !== '/admin/dashboard' && location.pathname.startsWith(item.path));

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 font-bold border border-emerald-200/60'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* User profile footer */}
        <div className="p-3 border-t border-slate-100">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 flex items-center justify-between">
            <div className="flex items-center gap-2.5 truncate">
              {admin?.avatarUrl ? (
                <img
                  src={admin.avatarUrl}
                  alt={admin.name}
                  className="w-8 h-8 rounded-full object-cover shrink-0"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-xs shrink-0">
                  {admin?.name?.charAt(0) || 'A'}
                </div>
              )}
              <div className="truncate">
                <p className="text-xs font-bold text-slate-800 truncate">{admin?.name || 'Administrator'}</p>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-slate-400 truncate">{admin?.email}</span>
                </div>
              </div>
            </div>
            <button
              onClick={logout}
              title="Sign Out"
              className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-slate-200/50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 bg-white flex flex-col h-full shadow-xl">
            <div className="h-16 px-6 border-b border-slate-100 flex items-center justify-between">
              <span className="font-bold text-slate-900 text-sm">SupportHub</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="text-slate-400 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
            <div className="p-4 border-t border-slate-100">
              <button
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold text-red-600 bg-red-50 rounded-lg hover:bg-red-100"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200/90 sticky top-0 z-20 flex items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden text-slate-600 hover:text-slate-900 p-1.5 rounded-md hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumb */}
            <div className="flex items-center gap-1.5 text-xs">
              <Link to="/admin/dashboard" className="text-slate-400 hover:text-slate-600">
                Dashboard
              </Link>
              {currentItem && currentItem.path !== '/admin/dashboard' && (
                <>
                  <ChevronRight className="w-3 h-3 text-slate-300" />
                  <span className="font-semibold text-slate-800">{currentItem.label}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Global Search */}
            <form onSubmit={handleGlobalSearch} className="relative hidden md:block">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search tickets, customers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64 pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
              />
            </form>

            {/* Role Badge */}
            <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full text-[11px] font-bold text-emerald-800">
              <Shield className="w-3 h-3 text-emerald-600" />
              <span>{admin?.role?.replace('_', ' ').toUpperCase() || 'ADMIN'}</span>
            </div>
          </div>
        </header>

        {/* Page Content Outlet */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

