import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { formatDate } from '../../lib/utils';
import {
  Server,
  Plus,
  CheckCircle2,
  AlertCircle,
  Play,
  RotateCw,
  Mail,
  ShieldCheck,
  Trash2,
  Edit2,
  Send,
} from 'lucide-react';

export function EmailProvidersPage() {
  const [providers, setProviders] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'providers' | 'logs'>('providers');
  const [isLoading, setIsLoading] = useState(true);

  // New provider modal
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState('smtp');
  const [host, setHost] = useState('smtp.gmail.com');
  const [port, setPort] = useState(587);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [fromName, setFromName] = useState('SupportHub Team');
  const [fromEmail, setFromEmail] = useState('support@subhanh.com');
  const [replyTo, setReplyTo] = useState('support@subhanh.com');
  const [encryption, setEncryption] = useState('tls');
  const [isDefault, setIsDefault] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Test modal
  const [testProviderId, setTestProviderId] = useState<string | null>(null);
  const [testEmail, setTestEmail] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<any | null>(null);

  const fetchProviders = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/email/admin/providers');
      if (res.data.success) {
        setProviders(res.data.providers);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await api.get('/email/admin/logs');
      if (res.data.success) {
        setLogs(res.data.logs);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchProviders();
    fetchLogs();
  }, []);

  const handleSaveProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      await api.post('/email/admin/providers', {
        name,
        type,
        host: type === 'smtp' || type === 'gmail_smtp' ? host : undefined,
        port: type === 'smtp' || type === 'gmail_smtp' ? Number(port) : undefined,
        username: type === 'smtp' || type === 'gmail_smtp' ? username : undefined,
        password: type === 'smtp' || type === 'gmail_smtp' ? password : undefined,
        apiKey: type === 'mailhub' || type === 'resend' || type === 'sendgrid' ? apiKey : undefined,
        fromName,
        fromEmail,
        replyTo,
        encryption,
        isDefault,
      });

      setShowModal(false);
      fetchProviders();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to create provider');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProvider = async (id: string) => {
    if (window.confirm('Delete this email provider configuration?')) {
      try {
        await api.delete(`/email/admin/providers/${id}`);
        fetchProviders();
      } catch (e) {
        alert('Failed to delete provider');
      }
    }
  };

  const runTestConnection = async (id: string) => {
    setTestProviderId(id);
    setTestResult(null);
  };

  const submitTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testProviderId) return;

    try {
      setIsTesting(true);
      const res = await api.post(`/email/admin/providers/${testProviderId}/test`, {
        testEmail: testEmail.trim() || undefined,
      });
      setTestResult(res.data);
      fetchLogs();
    } catch (err: any) {
      setTestResult({
        success: false,
        connection: { success: false, message: err.message },
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleRetryLog = async (logId: string) => {
    try {
      await api.post(`/email/admin/logs/${logId}/retry`);
      fetchLogs();
      alert('Retry triggered');
    } catch (e) {
      alert('Retry failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Email Provider Settings</h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure Mailhub, SMTP, Gmail, Resend, SendGrid, and SES delivery backends with AES-256 credential encryption.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" onClick={() => setShowModal(true)}>
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Add Provider
          </Button>
        </div>
      </div>

      {/* Tabs: Providers vs Delivery Logs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('providers')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'providers' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Configured Adapters ({providers.length})
        </button>
        <button
          onClick={() => {
            setActiveTab('logs');
            fetchLogs();
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'logs' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Live Delivery Logs ({logs.length})
        </button>
      </div>

      {/* Tab 1: Providers Grid */}
      {activeTab === 'providers' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {providers.map((p) => (
            <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{p.name}</h3>
                    {p.isDefault && (
                      <span className="text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                        Default Provider
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{p.type}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button variant="outline" size="sm" onClick={() => runTestConnection(p.id)}>
                    <Play className="w-3 h-3 mr-1 text-emerald-600" />
                    Test
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDeleteProvider(p.id)} className="text-red-500">
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              {/* Specs */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">From Address:</span>
                  <span className="font-semibold text-slate-800">{p.fromName} &lt;{p.fromEmail}&gt;</span>
                </div>
                {p.host && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Host &amp; Port:</span>
                    <span className="font-mono text-slate-700">{p.host}:{p.port} ({p.encryption})</span>
                  </div>
                )}
                {p.username && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Username:</span>
                    <span className="font-mono text-slate-700">{p.username}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-400">Credential Storage:</span>
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> AES-256-GCM Encrypted
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Logs Table */}
      {activeTab === 'logs' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] font-semibold">
                <th className="py-3 px-4">Event</th>
                <th className="py-3 px-4">Recipient</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Attempts</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">No outgoing email logs yet.</td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-slate-700">{log.eventKey}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{log.recipient}</td>
                    <td className="py-3 px-4 text-slate-600 truncate max-w-xs">{log.subject}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        log.status === 'delivered' || log.status === 'accepted'
                          ? 'bg-emerald-50 text-emerald-700'
                          : log.status === 'sending'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-red-50 text-red-700'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{log.attempts}</td>
                    <td className="py-3 px-4 text-slate-400">{formatDate(log.createdAt)}</td>
                    <td className="py-3 px-4 text-right">
                      {log.status === 'failed' && (
                        <button
                          onClick={() => handleRetryLog(log.id)}
                          className="text-xs font-semibold text-emerald-600 hover:underline"
                        >
                          Retry
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {/* Add Provider Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 animate-in fade-in my-8">
            <h3 className="text-base font-bold text-slate-900 mb-1">Add Email Provider</h3>
            <p className="text-xs text-slate-500 mb-4">
              Credentials are encrypted using AES-256-GCM before storage.
            </p>

            <form onSubmit={handleSaveProvider} className="space-y-4">
              <Input
                label="Provider Friendly Name"
                placeholder="e.g. Production Gmail SMTP"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Provider Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
                >
                  <option value="smtp">Standard SMTP (Nodemailer)</option>
                  <option value="gmail_smtp">Gmail SMTP</option>
                  <option value="mailhub">Mailhub API</option>
                  <option value="resend">Resend API</option>
                  <option value="sendgrid">SendGrid API</option>
                  <option value="ses">Amazon SES</option>
                  <option value="mock">Built-in Test Dispatcher (Log Only)</option>
                </select>
              </div>

              {(type === 'smtp' || type === 'gmail_smtp') && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="SMTP Host" value={host} onChange={(e) => setHost(e.target.value)} required />
                    <Input label="Port" type="number" value={port} onChange={(e) => setPort(Number(e.target.value))} required />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
                    <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                  </div>
                </>
              )}

              {(type === 'mailhub' || type === 'resend' || type === 'sendgrid') && (
                <Input
                  label="API Key"
                  type="password"
                  placeholder="Enter provider API key"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  required
                />
              )}

              <div className="grid grid-cols-2 gap-3">
                <Input label="Sender Name" value={fromName} onChange={(e) => setFromName(e.target.value)} required />
                <Input label={type === 'mailhub' ? 'Reply-to Email' : 'Sender Email'} type="email" value={fromEmail} onChange={(e) => setFromEmail(e.target.value)} required />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="set-default"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="rounded text-emerald-600"
                />
                <label htmlFor="set-default" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Set as default system email provider
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <Button variant="ghost" size="sm" type="button" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" isLoading={isSaving}>
                  Save Provider
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Test Connection Modal */}
      {testProviderId && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 animate-in fade-in">
            <h3 className="text-base font-bold text-slate-900 mb-1">Test Email Provider</h3>
            <p className="text-xs text-slate-500 mb-4">
              Verify credentials and dispatch a test email to ensure deliverability.
            </p>

            <form onSubmit={submitTest} className="space-y-4">
              <Input
                label="Recipient Email"
                type="email"
                placeholder="your-email@example.com"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                required
              />

              {testResult && (
                <div className={`p-3 rounded-lg border text-xs ${testResult.success ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'}`}>
                  <strong>{testResult.success ? 'Success:' : 'Error:'}</strong> {testResult.connection?.message || testResult.sendResult?.error || 'Test complete'}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" size="sm" type="button" onClick={() => setTestProviderId(null)}>
                  Close
                </Button>
                <Button variant="primary" size="sm" type="submit" isLoading={isTesting}>
                  <Send className="w-3.5 h-3.5 mr-1" />
                  Run Test
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

