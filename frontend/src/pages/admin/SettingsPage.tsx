import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import {
  Settings,
  Save,
  CheckCircle2,
  ShieldCheck,
  Server,
  Database,
  Lock,
} from 'lucide-react';

export function SettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    async function fetchSettings() {
      try {
        setIsLoading(true);
        const res = await api.get('/settings');
        if (res.data.success) {
          setSettings(res.data.settings);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    }
    fetchSettings();
  }, []);

  const handleChange = (key: string, val: string) => {
    setSettings((prev) => ({ ...prev, [key]: val }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      await api.put('/settings', settings);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (e) {
      alert('Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">System Settings</h1>
          <p className="text-xs text-slate-500 mt-1">
            Global SupportHub application configuration, upload restrictions, and spam thresholds.
          </p>
        </div>

        <Button size="sm" onClick={handleSave} isLoading={isSaving}>
          <Save className="w-3.5 h-3.5 mr-1.5" />
          Save Changes
        </Button>
      </div>

      {saveSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>System configuration updated successfully.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Branding & Platform Details */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            Platform Identity &amp; URLs
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Brand / Site Name"
              value={settings['site_name'] || ''}
              onChange={(e) => handleChange('site_name', e.target.value)}
            />
            <Input
              label="Parent Organization"
              value={settings['company_name'] || ''}
              onChange={(e) => handleChange('company_name', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Public Application URL"
              value={settings['app_url'] || ''}
              onChange={(e) => handleChange('app_url', e.target.value)}
            />
            <Input
              label="Default Ticket Initial Status"
              value={settings['default_ticket_status'] || 'new'}
              onChange={(e) => handleChange('default_ticket_status', e.target.value)}
            />
          </div>
        </div>

        {/* Security & File Uploads */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100">
            File Attachments &amp; Spam Protection
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Max File Size Limit (MB)"
              type="number"
              value={settings['max_file_size_mb'] || '15'}
              onChange={(e) => handleChange('max_file_size_mb', e.target.value)}
            />
            <Input
              label="Max Ticket Submissions Per Hour per IP"
              type="number"
              value={settings['spam_protection_threshold'] || '5'}
              onChange={(e) => handleChange('spam_protection_threshold', e.target.value)}
            />
          </div>

          <Input
            label="Allowed Upload MIME Types"
            value={settings['allowed_mime_types'] || ''}
            onChange={(e) => handleChange('allowed_mime_types', e.target.value)}
          />
        </div>

        {/* Environment & Architecture Summary */}
        <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 text-xs text-slate-600 space-y-2">
          <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Infrastructure Security Status
          </h4>
          <p>
            &bull; External Authentication Gateway: <code className="text-slate-800">https://server.lootops.me</code><br/>
            &bull; Credential Encryption: <strong className="text-emerald-700">Active (AES-256-GCM)</strong><br/>
            &bull; Attachment Storage: <code className="text-slate-800">Private Disk (/uploads)</code> served via secure authenticated endpoints.
          </p>
        </div>
      </form>
    </div>
  );
}

