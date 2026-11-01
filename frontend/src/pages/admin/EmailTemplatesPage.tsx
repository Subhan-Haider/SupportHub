import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import {
  Mail,
  Eye,
  Send,
  Save,
  RotateCcw,
  Palette,
  Code,
  FileText,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';

export function EmailTemplatesPage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Edit fields
  const [subject, setSubject] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [theme, setTheme] = useState('minimal_light');
  const [activeTab, setActiveTab] = useState<'html' | 'text' | 'preview'>('preview');

  // Test email state
  const [testEmail, setTestEmail] = useState('');
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchTemplates = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/email/admin/templates');
      if (res.data.success) {
        setTemplates(res.data.templates);
        if (res.data.templates.length > 0 && !selectedTemplate) {
          selectTemplate(res.data.templates[0]);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const selectTemplate = (tpl: any) => {
    setSelectedTemplate(tpl);
    setSubject(tpl.subject);
    setBodyHtml(tpl.bodyHtml);
    setBodyText(tpl.bodyText);
    setTheme(tpl.theme || 'minimal_light');
    setMessage(null);
  };

  const handleSave = async () => {
    if (!selectedTemplate) return;
    try {
      setIsSaving(true);
      await api.put(`/email/admin/templates/${selectedTemplate.id}`, {
        subject,
        bodyHtml,
        bodyText,
        theme,
      });
      setMessage({ type: 'success', text: 'Template saved successfully.' });
      fetchTemplates();
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Failed to save template.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendTest = async () => {
    if (!selectedTemplate) return;
    try {
      setIsSendingTest(true);
      await api.post(`/email/admin/templates/${selectedTemplate.id}/test`, {
        recipient: testEmail.trim() || undefined,
      });
      setMessage({ type: 'success', text: 'Test preview email sent!' });
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Failed to dispatch test email.' });
    } finally {
      setIsSendingTest(false);
    }
  };

  // Generate live preview with sample data
  const renderPreviewHtml = () => {
    const sampleData: Record<string, string> = {
      customer_name: 'Customer Name',
      customer_email: 'customer@example.com',
      ticket_id: 'TKT-2026-0001',
      ticket_subject: 'General Support Inquiry',
      ticket_status: 'Open',
      ticket_priority: 'Normal',
      project_name: 'SupportHub',
      agent_name: 'Support Specialist',
      message: 'This is a sample preview message demonstrating template variables substitution and theme styling.',
      ticket_url: 'https://support.subhanh.com/ticket/TKT-2026-0001',
      company_name: 'SupportHub',
      code: '894210',
    };

    let rendered = bodyHtml;
    for (const [key, val] of Object.entries(sampleData)) {
      rendered = rendered.replace(new RegExp(`{{\\s*${key}\\s*}}`, 'g'), val);
    }

    return rendered;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Email Template Manager</h1>
          <p className="text-xs text-slate-500 mt-1">
            Customize HTML and plain-text email layouts, select themes, and test customer dispatches.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="primary" size="sm" onClick={handleSave} isLoading={isSaving}>
            <Save className="w-3.5 h-3.5 mr-1.5" />
            Save Template
          </Button>
        </div>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Two column layout: Templates list (Left 28%) & Editor/Preview (Right 72%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Mobile Template Selector (visible on < lg) */}
        <div className="lg:hidden bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">Select Template to Edit</label>
          <select
            value={selectedTemplate?.id || ''}
            onChange={(e) => {
              const found = templates.find((t) => t.id === e.target.value);
              if (found) selectTemplate(found);
            }}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:ring-1 focus:ring-emerald-500"
          >
            {templates.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.name} ({tpl.eventKey})
              </option>
            ))}
          </select>
        </div>

        {/* Desktop Templates Sidebar (hidden on < lg) */}
        <div className="hidden lg:block lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-2 mb-2">
            Automated Events ({templates.length})
          </h3>
          <div className="space-y-1">
            {templates.map((tpl) => {
              const isSelected = selectedTemplate?.id === tpl.id;
              return (
                <button
                  key={tpl.id}
                  onClick={() => selectTemplate(tpl)}
                  className={`w-full text-left p-3 rounded-xl text-xs transition-colors flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50 text-emerald-900 font-bold border border-emerald-200'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="truncate mr-2">
                    <p className="truncate">{tpl.name}</p>
                    <span className="text-[10px] text-slate-400 font-mono font-normal">
                      {tpl.eventKey}
                    </span>
                  </div>
                  <Mail className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-emerald-600' : 'text-slate-300'}`} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Editor & Preview Pane */}
        <div className="lg:col-span-8 space-y-5">
          {selectedTemplate ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
              {/* Subject & Theme selector */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <Input
                    label="Email Subject Line"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Theme</label>
                  <select
                    value={theme}
                    onChange={(e) => setTheme(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="minimal_light">Simple &amp; Clean Email</option>
                  </select>
                </div>
              </div>

              {/* Supported Variables Pills */}
              <div>
                <span className="text-[11px] font-semibold text-slate-400 block mb-1">
                  Available Template Placeholders:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTemplate.variables?.map((v: string) => (
                    <span
                      key={v}
                      className="bg-slate-100 text-slate-700 font-mono text-[10px] px-2 py-0.5 rounded cursor-pointer hover:bg-emerald-100 hover:text-emerald-800 transition-colors"
                      title="Click to copy placeholder"
                      onClick={() => navigator.clipboard.writeText(`{{${v}}}`)}
                    >
                      {`{{${v}}}`}
                    </span>
                  ))}
                </div>
              </div>

              {/* Editor Tabs: Preview | HTML Code | Plain Text */}
              <div>
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('preview')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
                        activeTab === 'preview'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Live Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('html')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
                        activeTab === 'html'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Code className="w-3.5 h-3.5" />
                      <span>HTML Body</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('text')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
                        activeTab === 'text'
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Plain-Text Fallback</span>
                    </button>
                  </div>

                  {/* Send Test Dispatch */}
                  <div className="flex items-center gap-2">
                    <input
                      type="email"
                      placeholder="test@example.com"
                      value={testEmail}
                      onChange={(e) => setTestEmail(e.target.value)}
                      className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg w-40"
                    />
                    <Button size="sm" variant="outline" onClick={handleSendTest} isLoading={isSendingTest}>
                      <Send className="w-3 h-3 mr-1" />
                      Send Test
                    </Button>
                  </div>
                </div>

                {activeTab === 'preview' && (
                  <div
                    className={`p-6 rounded-xl border border-slate-200 overflow-x-auto min-h-[300px] ${
                      theme === 'premium_dark' ? 'bg-slate-900 text-white' : 'bg-slate-50'
                    }`}
                  >
                    <div
                      className="max-w-xl mx-auto bg-white text-slate-800 p-6 rounded-lg shadow-xs"
                      dangerouslySetInnerHTML={{ __html: renderPreviewHtml() }}
                    />
                  </div>
                )}

                {activeTab === 'html' && (
                  <Textarea
                    rows={14}
                    value={bodyHtml}
                    onChange={(e) => setBodyHtml(e.target.value)}
                    className="font-mono text-xs"
                  />
                )}

                {activeTab === 'text' && (
                  <Textarea
                    rows={12}
                    value={bodyText}
                    onChange={(e) => setBodyText(e.target.value)}
                    className="font-mono text-xs"
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="py-20 text-center text-xs text-slate-400">Select an email template to edit.</div>
          )}
        </div>
      </div>
    </div>
  );
}

