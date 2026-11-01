import React, { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { useToast } from '../ui/Toast';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import logoImg from '@/assets/logo.png';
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
  User,
  Camera,
  CheckCircle2,
  Plus,
} from 'lucide-react';

export function AdminLayout() {
  const { admin, isLoading, logout, updateProfile } = useAuth();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [avatarRefreshKey, setAvatarRefreshKey] = useState(() => Date.now());
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState('');
  const [pendingTicketsCount, setPendingTicketsCount] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const refreshAvatarUrl = (url: string) =>
    `${url}${url.includes('?') ? '&' : '?'}avatar_refresh=${avatarRefreshKey}`;
  const displayAvatar = admin?.avatarUrl
    ? refreshAvatarUrl(admin.avatarUrl)
    : '/default-avatar.jpg';

  useEffect(() => {
    setAvatarFailed(false);
  }, [displayAvatar]);

  // Load ticket count for sidebar badge
  useEffect(() => {
    if (!admin) return;
    async function loadQuickStats() {
      try {
        const res = await api.get('/tickets/admin/list', { params: { limit: 1, status: 'open' } });
        if (res.data?.success && res.data?.pagination) {
          setPendingTicketsCount(res.data.pagination.total);
        }
      } catch {
        // silent
      }
    }
    loadQuickStats();
  }, [admin, location.pathname]);

  // Keyboard shortcut Ctrl+K / Cmd+K to jump to search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleOpenProfileModal = () => {
    setEditName(admin?.name || '');
    setEditAvatarUrl(admin?.avatarUrl || '');
    setProfileSuccessMsg('');
    setProfileModalOpen(true);
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingAvatar(true);
      const formData = new FormData();
      formData.append('avatar', file);

      const res = await api.post('/auth/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.success && res.data.avatarUrl) {
        setEditAvatarUrl(res.data.avatarUrl);
        await updateProfile({ avatarUrl: res.data.avatarUrl });
        setAvatarRefreshKey(Date.now());
        setProfileSuccessMsg('Photo uploaded and updated successfully!');
        toast.success('Profile photo uploaded and updated!');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Failed to upload photo.');
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSavingProfile(true);
      const cleanAvatar = editAvatarUrl.trim();
      await updateProfile({
        name: editName.trim(),
        avatarUrl: cleanAvatar || null,
      });
      setAvatarRefreshKey(Date.now());
      setProfileSuccessMsg('Profile updated successfully!');
      toast.success('Administrator profile updated successfully!');
      setTimeout(() => {
        setProfileModalOpen(false);
        setProfileSuccessMsg('');
      }, 1000);
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setIsSavingProfile(false);
    }
  };

  // If not logged in, redirect to login
  useEffect(() => {
    if (!isLoading && !admin) {
      navigate('/admin/login', { replace: true, state: { from: location } });
    }
  }, [admin, isLoading, location, navigate]);

  const navSections = [
    {
      title: 'OPERATIONS',
      items: [
        { label: 'Overview', path: '/admin/dashboard', icon: LayoutDashboard },
        {
          label: 'All Tickets',
          path: '/admin/tickets',
          icon: Ticket,
          badge: pendingTicketsCount > 0 ? `${pendingTicketsCount}` : undefined,
          badgeColor: 'bg-emerald-100 text-emerald-800',
        },
        { label: 'Inbox', path: '/admin/inbox', icon: Inbox },
        { label: 'Customers', path: '/admin/customers', icon: Users },
      ],
    },
    {
      title: 'MANAGEMENT',
      items: [
        ...(admin?.role === 'super_admin' ? [{ label: 'Team', path: '/admin/team', icon: UserCheck }] : []),
        { label: 'Projects', path: '/admin/projects', icon: FolderGit2 },
        { label: 'Automation', path: '/admin/automation', icon: Zap },
        { label: 'Email Templates', path: '/admin/email-templates', icon: Mail },
        { label: 'Email Providers', path: '/admin/email-providers', icon: Server },
      ],
    },
    {
      title: 'SYSTEM & AUDIT',
      items: [
        { label: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
        { label: 'Activity Logs', path: '/admin/activity', icon: History },
        { label: 'API & Integrations', path: '/admin/api', icon: Code2 },
        { label: 'Settings', path: '/admin/settings', icon: Settings },
      ],
    },
  ];

  const allNavItems = navSections.flatMap((s) => s.items);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/admin/tickets?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  // Derive current page title for breadcrumb
  const currentItem = allNavItems.find((item) =>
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
            <img src={logoImg} alt="SupportHub Logo" className="w-8 h-8 rounded-lg object-contain shadow-xs" />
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

        {/* Navigation Links - Grouped & User-Friendly */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {navSections.map((section) => (
            <div key={section.title} className="space-y-1">
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {section.title}
              </p>
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  location.pathname === item.path ||
                  (item.path !== '/admin/dashboard' && location.pathname.startsWith(item.path));

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 font-bold border border-emerald-200/60 shadow-2xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${item.badgeColor || 'bg-slate-100 text-slate-600'}`}>
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        {/* User profile footer */}
        <div className="p-3 border-t border-slate-100">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/60 flex items-center justify-between gap-1">
            <button
              onClick={handleOpenProfileModal}
              title="Click to view & edit your profile/avatar"
              className="flex items-center gap-2.5 truncate text-left hover:opacity-85 transition-opacity flex-1 min-w-0 cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 bg-slate-100 flex items-center justify-center font-bold text-xs ring-1 ring-slate-200/80">
                <img
                  src={displayAvatar && !avatarFailed ? displayAvatar : '/default-avatar.jpg'}
                  alt={admin?.name || 'Admin'}
                  className="w-full h-full object-cover"
                  onError={() => setAvatarFailed(true)}
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="truncate">
                <p className="text-xs font-bold text-slate-800 truncate">{admin?.name || 'Administrator'}</p>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-slate-400 truncate">{admin?.email}</span>
                </div>
              </div>
            </button>
            <button
              onClick={logout}
              title="Sign Out"
              className="text-slate-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-slate-200/50 transition-colors shrink-0 cursor-pointer"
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
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] bg-white flex flex-col h-full shadow-2xl">
            <div className="h-16 px-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img src={logoImg} alt="SupportHub Logo" className="w-7 h-7 rounded-lg object-contain shadow-xs" />
                <div className="flex flex-col">
                  <span className="font-bold text-slate-900 text-sm">SupportHub</span>
                  <span className="text-[10px] text-emerald-600 font-semibold tracking-wider uppercase">Admin Center</span>
                </div>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
              {navSections.map((section) => (
                <div key={section.title} className="space-y-1">
                  <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {section.title}
                  </p>
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = location.pathname === item.path || (item.path !== '/admin/dashboard' && location.pathname.startsWith(item.path));
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                          isActive
                            ? 'bg-emerald-50 text-emerald-700 font-bold border border-emerald-200/60'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                          <span className="truncate">{item.label}</span>
                        </div>
                        {item.badge && (
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${item.badgeColor || 'bg-slate-100 text-slate-600'}`}>
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Mobile Admin Profile & Sign Out Footer */}
            <div className="p-3 border-t border-slate-100 bg-slate-50/50 space-y-2">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleOpenProfileModal();
                }}
                className="w-full p-2 rounded-xl bg-white border border-slate-200/80 flex items-center gap-2.5 text-left hover:border-emerald-300 transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 bg-slate-100 flex items-center justify-center font-bold text-xs ring-1 ring-slate-200">
                  <img
                    src={displayAvatar && !avatarFailed ? displayAvatar : '/default-avatar.jpg'}
                    alt={admin?.name || 'Admin'}
                    className="w-full h-full object-cover"
                    onError={() => setAvatarFailed(true)}
                  />
                </div>
                <div className="truncate flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-800 truncate">{admin?.name || 'Administrator'}</p>
                  <p className="text-[10px] text-slate-400 truncate">{admin?.email}</p>
                </div>
              </button>

              <button
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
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
        <header className="h-16 bg-white border-b border-slate-200/90 sticky top-0 z-20 flex items-center justify-between px-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden text-slate-600 hover:text-slate-900 p-2 -ml-1 rounded-lg hover:bg-slate-100 shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumb */}
            <div className="flex items-center gap-1.5 text-xs truncate">
              <Link to="/admin/dashboard" className="text-slate-400 hover:text-slate-600 font-medium shrink-0">
                Dashboard
              </Link>
              {currentItem && currentItem.path !== '/admin/dashboard' && (
                <>
                  <ChevronRight className="w-3 h-3 text-slate-300 shrink-0" />
                  <span className="font-bold text-slate-800 truncate">{currentItem.label}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Mobile search toggle button */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
              className="md:hidden text-slate-500 hover:text-slate-800 p-2 rounded-lg hover:bg-slate-100"
              aria-label="Toggle search"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Desktop Global Search with Ctrl+K shortcut */}
            <form onSubmit={handleGlobalSearch} className="relative hidden md:block">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search tickets, customers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-52 lg:w-64 pl-9 pr-14 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all placeholder:text-slate-400"
              />
              <kbd className="pointer-events-none absolute right-2.5 top-2 hidden sm:inline-flex items-center text-[10px] font-mono text-slate-400 bg-white border border-slate-200 px-1 rounded shadow-2xs">
                Ctrl K
              </kbd>
            </form>

            {/* Quick Action Button - All Tickets */}
            <Link
              to="/admin/tickets"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs transition-colors shrink-0"
              title="View all support tickets"
            >
              <Ticket className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">All Tickets</span>
            </Link>

            {/* Role Badge (Hidden on very narrow screens) */}
            <div className="hidden sm:flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-full text-[11px] font-bold text-emerald-800 shrink-0">
              <Shield className="w-3 h-3 text-emerald-600" />
              <span>{admin?.role?.replace('_', ' ').toUpperCase() || 'ADMIN'}</span>
            </div>

            {/* Mobile avatar tap trigger */}
            <button
              onClick={handleOpenProfileModal}
              title="View profile"
              className="lg:hidden w-8 h-8 rounded-full overflow-hidden shrink-0 bg-slate-100 flex items-center justify-center ring-2 ring-emerald-500/20 cursor-pointer"
            >
              <img
                src={displayAvatar && !avatarFailed ? displayAvatar : '/default-avatar.jpg'}
                alt={admin?.name || 'Admin'}
                className="w-full h-full object-cover"
                onError={() => setAvatarFailed(true)}
              />
            </button>
          </div>
        </header>

        {/* Expandable Mobile Search Bar */}
        {mobileSearchOpen && (
          <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2.5 animate-in slide-in-from-top-2">
            <form onSubmit={(e) => { handleGlobalSearch(e); setMobileSearchOpen(false); }} className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                autoFocus
                placeholder="Search tickets, customers, reference..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>
          </div>
        )}

        {/* Page Content Outlet */}
        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Administrator Profile Modal */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-4 sm:p-6 space-y-4 sm:space-y-5 my-auto max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-slate-900 text-base">Administrator Profile</h3>
              </div>
              <button
                onClick={() => setProfileModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {profileSuccessMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{profileSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4">
              {/* Avatar Preview */}
              <div className="flex items-center gap-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="w-16 h-16 rounded-full overflow-hidden bg-slate-100 flex items-center justify-center shrink-0 ring-2 ring-emerald-500/20 shadow-xs">
                  <img
                    src={editAvatarUrl ? refreshAvatarUrl(editAvatarUrl) : displayAvatar}
                    alt="Avatar Preview"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/default-avatar.jpg';
                    }}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-slate-900 truncate">{admin?.name}</h4>
                  <p className="text-[11px] text-slate-500 truncate">{admin?.email}</p>
                  
                  {/* Photo Actions */}
                  <div className="mt-2.5 flex items-center gap-2">
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleAvatarFileChange}
                      accept="image/png,image/jpeg,image/webp,image/jpg"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingAvatar}
                      className="text-xs font-semibold px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:border-emerald-500 hover:text-emerald-700 text-slate-700 transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-slate-500" />
                      <span>{isUploadingAvatar ? 'Uploading...' : 'Upload Photo'}</span>
                    </button>

                    {editAvatarUrl && (
                      <button
                        type="button"
                        onClick={() => setEditAvatarUrl('')}
                        className="text-xs font-semibold px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                      >
                        Use Default
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Display Name */}
              <Input
                label="Display Name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />

              {/* Avatar URL */}
              <div>
                <Input
                  label="Custom Profile Picture URL (Optional)"
                  placeholder="https://example.com/avatar.png"
                  value={editAvatarUrl}
                  onChange={(e) => setEditAvatarUrl(e.target.value)}
                />
                <div className="mt-1.5 flex items-center justify-between">
                  <p className="text-[11px] text-slate-400">
                    Upload an image, paste a link, or leave blank to use the clean default avatar.
                  </p>
                  {editAvatarUrl && (
                    <button
                      type="button"
                      onClick={() => setEditAvatarUrl('')}
                      className="text-[11px] text-emerald-600 hover:underline font-semibold cursor-pointer"
                    >
                      Reset to Default
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setProfileModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" isLoading={isSavingProfile}>
                  Save Profile
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

