import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import {
  FolderGit2,
  Plus,
  Key,
  RefreshCw,
  Copy,
  Check,
  Mail,
  Globe,
  Archive,
  Edit2,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

export function ProjectsPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingProject, setEditingProject] = useState<any | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formDomain, setFormDomain] = useState('');
  const [formSupportEmail, setFormSupportEmail] = useState('');
  const [formColor, setFormColor] = useState('#10b981');
  const [formCategories, setFormCategories] = useState('General Support,Technical Issue,Billing & Account,Bug Report');
  const [formNotificationEmails, setFormNotificationEmails] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const fetchProjects = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/projects/admin');
      if (res.data.success) {
        setProjects(res.data.projects);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const openCreateModal = () => {
    setEditingProject(null);
    setFormName('');
    setFormSlug('');
    setFormDescription('');
    setFormDomain('');
    setFormSupportEmail('');
    setFormColor('#10b981');
    setFormCategories('General Support,Technical Issue,Billing & Account,Bug Report');
    setFormNotificationEmails('');
    setShowCreateModal(true);
  };

  const openEditModal = (proj: any) => {
    setEditingProject(proj);
    setFormName(proj.name);
    setFormSlug(proj.slug);
    setFormDescription(proj.description || '');
    setFormDomain(proj.domain || '');
    setFormSupportEmail(proj.supportEmail);
    setFormColor(proj.brandingColor || '#10b981');
    setFormCategories(proj.categories || '');
    setFormNotificationEmails(proj.notificationEmails?.join(', ') || '');
    setShowCreateModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const notifArr = formNotificationEmails
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        name: formName,
        slug: formSlug,
        description: formDescription,
        domain: formDomain || undefined,
        supportEmail: formSupportEmail,
        brandingColor: formColor,
        categories: formCategories,
        notificationEmails: notifArr,
      };

      if (editingProject) {
        await api.patch(`/projects/admin/${editingProject.id}`, payload);
      } else {
        await api.post('/projects/admin', payload);
      }

      setShowCreateModal(false);
      fetchProjects();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to save project');
    } finally {
      setIsSaving(false);
    }
  };

  const rotateKey = async (id: string, type: 'public' | 'secret') => {
    if (window.confirm(`Are you sure you want to rotate the ${type} key? External services using the old key will need to be updated.`)) {
      try {
        await api.post(`/projects/admin/${id}/rotate-keys`, { type });
        fetchProjects();
      } catch (e) {
        alert('Failed to rotate key');
      }
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Multi-Project Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage data-isolated websites, applications, and support channels with unique public integration keys.
          </p>
        </div>

        <Button size="sm" onClick={openCreateModal}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Add New Project
        </Button>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {isLoading ? (
          <div className="col-span-2 py-16 text-center text-xs text-slate-400">Loading projects...</div>
        ) : (
          projects.map((proj) => (
            <div
              key={proj.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs flex flex-col justify-between space-y-6"
            >
              <div>
                {/* Project Header */}
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="w-4 h-4 rounded-full shrink-0 shadow-2xs"
                      style={{ backgroundColor: proj.brandingColor }}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{proj.name}</h3>
                        {proj.isDefault && (
                          <span className="text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                            Default Project
                          </span>
                        )}
                        {!proj.enabled && (
                          <span className="text-[10px] font-bold uppercase bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                            Disabled
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400 font-mono">slug: {proj.slug}</span>
                    </div>
                  </div>

                  <Button variant="outline" size="sm" onClick={() => openEditModal(proj)}>
                    <Edit2 className="w-3.5 h-3.5 mr-1" />
                    Edit
                  </Button>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {proj.description || 'No description provided.'}
                </p>

                {/* Details Strip */}
                <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100 mb-4">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Domain</span>
                    <span className="font-semibold text-slate-700 truncate block">
                      {proj.domain || 'support.subhanh.com'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">Support Email</span>
                    <span className="font-semibold text-slate-700 truncate block">{proj.supportEmail}</span>
                  </div>
                </div>

                {/* API Keys */}
                <div className="space-y-2 text-xs">
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 mb-1">
                      <span>Public Project Key (for React &amp; Android Apps)</span>
                      <button
                        onClick={() => rotateKey(proj.id, 'public')}
                        className="text-[10px] text-slate-400 hover:text-emerald-600"
                      >
                        Rotate
                      </button>
                    </div>
                    <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg p-2 font-mono text-[11px] text-slate-800">
                      <span className="truncate mr-2">{proj.publicKey}</span>
                      <button
                        onClick={() => copyToClipboard(proj.publicKey, `pub_${proj.id}`)}
                        className="p-1 text-slate-400 hover:text-slate-700"
                      >
                        {copiedKey === `pub_${proj.id}` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Stats Footer */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Total: <strong className="text-slate-800">{proj.stats?.totalTickets || 0}</strong> tickets
                </span>
                <span>
                  Open: <strong className="text-blue-600">{proj.stats?.openTickets || 0}</strong>
                </span>
                <span>
                  Resolved: <strong className="text-emerald-600">{proj.stats?.resolvedTickets || 0}</strong>
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create / Edit Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95 my-auto max-h-[92vh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              {editingProject ? 'Edit Project' : 'Create New Project'}
            </h3>
            <p className="text-xs text-slate-500 mb-4 sm:mb-6">
              Configure project branding, domain, support email, and ticket categories.
            </p>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Project Name"
                  placeholder="e.g. My Website"
                  value={formName}
                  onChange={(e) => {
                    setFormName(e.target.value);
                    if (!editingProject) {
                      setFormSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ''));
                    }
                  }}
                  required
                />
                <Input
                  label="Identifier Slug"
                  placeholder="my-website"
                  value={formSlug}
                  onChange={(e) => setFormSlug(e.target.value.toLowerCase())}
                  disabled={Boolean(editingProject)}
                  required
                />
              </div>

              <Textarea
                label="Description"
                placeholder="Product or website description..."
                rows={2}
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Domain (Optional)"
                  placeholder="example.com"
                  value={formDomain}
                  onChange={(e) => setFormDomain(e.target.value)}
                />
                <Input
                  label="Support Email"
                  type="email"
                  placeholder="support@example.com"
                  value={formSupportEmail}
                  onChange={(e) => setFormSupportEmail(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Branding Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formColor}
                      onChange={(e) => setFormColor(e.target.value)}
                      className="w-10 h-10 rounded cursor-pointer border border-slate-200 p-0.5"
                    />
                    <span className="font-mono text-xs">{formColor}</span>
                  </div>
                </div>

                <Input
                  label="Notification Admin Emails"
                  placeholder="admin@lootops.me"
                  value={formNotificationEmails}
                  onChange={(e) => setFormNotificationEmails(e.target.value)}
                />
              </div>

              <Input
                label="Categories (Comma Separated)"
                value={formCategories}
                onChange={(e) => setFormCategories(e.target.value)}
                required
              />

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <Button variant="ghost" size="sm" type="button" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" isLoading={isSaving}>
                  {editingProject ? 'Save Changes' : 'Create Project'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

