import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { formatDate } from '../../lib/utils';
import {
  UserCheck,
  Plus,
  Shield,
  Trash2,
  Edit2,
  Mail,
  UserX,
} from 'lucide-react';

export function TeamPage() {
  const [members, setMembers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('support_agent');
  const [externalUid, setExternalUid] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const fetchTeam = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/team');
      if (res.data.success) {
        setMembers(res.data.members);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTeam();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      await api.post('/team', {
        name,
        email,
        role,
        externalUid: externalUid || undefined,
      });

      setShowModal(false);
      setName('');
      setEmail('');
      setExternalUid('');
      fetchTeam();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to add team member');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (id: string, currentActive: boolean) => {
    try {
      await api.patch(`/team/${id}`, { isActive: !currentActive });
      fetchTeam();
    } catch (e) {
      alert('Failed to update member status');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Remove this administrator mapping from SupportHub?')) {
      try {
        await api.delete(`/team/${id}`);
        fetchTeam();
      } catch (err: any) {
        alert(err.response?.data?.error?.message || 'Failed to remove member');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Team Members &amp; Permissions</h1>
          <p className="text-xs text-slate-500 mt-1">
            Map LootOps authentication profiles to local SupportHub administrator and agent roles.
          </p>
        </div>

        <Button size="sm" onClick={() => setShowModal(true)}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Add Team Member
        </Button>
      </div>

      {/* Team Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-500 uppercase tracking-wider text-[11px]">
              <th className="py-3 px-4">Member</th>
              <th className="py-3 px-4">SupportHub Role</th>
              <th className="py-3 px-4">External LootOps UID</th>
              <th className="py-3 px-4 text-center">Assigned Tickets</th>
              <th className="py-3 px-4">Last Login</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((m) => (
              <tr key={m.id} className="hover:bg-slate-50">
                <td className="py-3.5 px-4">
                  <p className="font-bold text-slate-900">{m.name}</p>
                  <p className="text-[11px] text-slate-400">{m.email}</p>
                </td>

                <td className="py-3.5 px-4">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    m.role === 'super_admin'
                      ? 'bg-purple-50 text-purple-700 border border-purple-200'
                      : m.role === 'admin'
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : 'bg-slate-100 text-slate-700'
                  }`}>
                    <Shield className="w-3 h-3" />
                    {m.role.replace('_', ' ')}
                  </span>
                </td>

                <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">{m.externalUid}</td>
                <td className="py-3.5 px-4 text-center font-bold text-slate-800">{m.assignedTicketsCount}</td>
                <td className="py-3.5 px-4 text-slate-400">{m.lastLoginAt ? formatDate(m.lastLoginAt) : 'Never'}</td>

                <td className="py-3.5 px-4">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    m.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                  }`}>
                    {m.isActive ? 'Active' : 'Disabled'}
                  </span>
                </td>

                <td className="py-3.5 px-4 text-right space-x-2">
                  <button
                    onClick={() => handleToggleStatus(m.id, m.isActive)}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    {m.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    onClick={() => handleDelete(m.id)}
                    className="text-slate-400 hover:text-red-600 ml-2"
                  >
                    <Trash2 className="w-3.5 h-3.5 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Member Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 animate-in fade-in">
            <h3 className="text-base font-bold text-slate-900 mb-1">Add Team Member</h3>
            <p className="text-xs text-slate-500 mb-4">
              Map a user from the LootOps auth service to a local SupportHub role.
            </p>

            <form onSubmit={handleCreate} className="space-y-4">
              <Input
                label="Full Name"
                placeholder="e.g. John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <Input
                label="LootOps Email"
                type="email"
                placeholder="john@lootops.me"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">SupportHub Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
                >
                  <option value="super_admin">Super Administrator (Full System Control)</option>
                  <option value="admin">Administrator (Manage Tickets, Projects, Email)</option>
                  <option value="support_agent">Support Agent (Reply &amp; Manage Assigned Tickets)</option>
                  <option value="read_only">Read-only Staff (View Access Only)</option>
                </select>
              </div>

              <Input
                label="External UID (Optional)"
                placeholder="Auto-assigned upon first login if blank"
                value={externalUid}
                onChange={(e) => setExternalUid(e.target.value)}
              />

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <Button variant="ghost" size="sm" type="button" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" isLoading={isSaving}>
                  Add Member
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

