import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { formatDate } from '../../lib/utils';
import {
  Zap,
  Plus,
  Play,
  CheckCircle2,
  Trash2,
  ToggleLeft,
  ToggleRight,
  ShieldAlert,
} from 'lucide-react';

export function AutomationPage() {
  const [rules, setRules] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Form
  const [name, setName] = useState('');
  const [trigger, setTrigger] = useState('ticket_created');
  const [conditionCategory, setConditionCategory] = useState('');
  const [conditionPriority, setConditionPriority] = useState('');
  const [actionSetPriority, setActionSetPriority] = useState('');
  const [actionAddTag, setActionAddTag] = useState('');
  const [actionNotifyAdmins, setActionNotifyAdmins] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const fetchRules = async () => {
    try {
      setIsLoading(true);
      const res = await api.get('/automation/admin');
      if (res.data.success) {
        setRules(res.data.rules);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const toggleRule = async (id: string, currentEnabled: boolean) => {
    try {
      await api.patch(`/automation/admin/${id}`, { isEnabled: !currentEnabled });
      fetchRules();
    } catch (e) {
      alert('Failed to update rule');
    }
  };

  const deleteRule = async (id: string) => {
    if (window.confirm('Delete this automation rule?')) {
      try {
        await api.delete(`/automation/admin/${id}`);
        fetchRules();
      } catch (e) {
        alert('Failed to delete rule');
      }
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const conditions: any = {};
      if (conditionCategory) conditions.category = conditionCategory;
      if (conditionPriority) conditions.priority = conditionPriority;

      const actions: any = {};
      if (actionSetPriority) actions.setPriority = actionSetPriority;
      if (actionAddTag) actions.addTag = actionAddTag;
      if (actionNotifyAdmins) actions.notifyAdmins = true;

      await api.post('/automation/admin', {
        name,
        trigger,
        conditions,
        actions,
        isEnabled: true,
      });

      setShowModal(false);
      setName('');
      setConditionCategory('');
      setConditionPriority('');
      setActionSetPriority('');
      setActionAddTag('');
      fetchRules();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to create rule');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Automation Engine</h1>
          <p className="text-xs text-slate-500 mt-1">
            Create automated routing, auto-tagging, priority escalation, and reminder triggers.
          </p>
        </div>

        <Button size="sm" onClick={() => setShowModal(true)}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Create Rule
        </Button>
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {isLoading ? (
          <div className="col-span-2 py-16 text-center text-xs text-slate-400">Loading rules...</div>
        ) : (
          rules.map((rule) => (
            <div key={rule.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                      <Zap className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{rule.name}</h3>
                      <span className="text-[10px] font-mono font-semibold text-slate-400 uppercase">
                        Trigger: {rule.trigger}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => toggleRule(rule.id, rule.isEnabled)}
                    className="text-slate-400 hover:text-slate-700"
                    title={rule.isEnabled ? 'Disable' : 'Enable'}
                  >
                    {rule.isEnabled ? (
                      <ToggleRight className="w-7 h-7 text-emerald-600" />
                    ) : (
                      <ToggleLeft className="w-7 h-7 text-slate-300" />
                    )}
                  </button>
                </div>

                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs space-y-2 mt-3">
                  <div>
                    <span className="text-slate-400 font-bold block text-[10px] uppercase">IF Conditions:</span>
                    <pre className="font-mono text-[11px] text-slate-700 mt-0.5">
                      {JSON.stringify(rule.conditions, null, 2)}
                    </pre>
                  </div>
                  <div className="pt-1 border-t border-slate-200">
                    <span className="text-slate-400 font-bold block text-[10px] uppercase">THEN Actions:</span>
                    <pre className="font-mono text-[11px] text-emerald-700 mt-0.5">
                      {JSON.stringify(rule.actions, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                <span>Executed <strong>{rule.executionCount}</strong> times</span>
                <button
                  onClick={() => deleteRule(rule.id)}
                  className="text-slate-400 hover:text-red-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Rule Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-4 sm:p-6 shadow-xl border border-slate-200 animate-in fade-in my-auto max-h-[92vh] overflow-y-auto">
            <h3 className="text-base font-bold text-slate-900 mb-1">Create Automation Rule</h3>
            <p className="text-xs text-slate-500 mb-4">
              Define triggers, condition matchers, and automatic actions.
            </p>

            <form onSubmit={handleCreate} className="space-y-4">
              <Input
                label="Rule Name"
                placeholder="e.g. Route Urgent Technical Issues"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Trigger Event</label>
                <select
                  value={trigger}
                  onChange={(e) => setTrigger(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
                >
                  <option value="ticket_created">When Ticket is Created</option>
                  <option value="status_changed">When Status Changes</option>
                  <option value="time_elapsed">When Time Elapses without Activity</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Match Category"
                  placeholder="e.g. Technical Issue"
                  value={conditionCategory}
                  onChange={(e) => setConditionCategory(e.target.value)}
                />
                <Input
                  label="Match Priority"
                  placeholder="e.g. urgent"
                  value={conditionPriority}
                  onChange={(e) => setConditionPriority(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Action: Set Priority"
                  placeholder="e.g. urgent"
                  value={actionSetPriority}
                  onChange={(e) => setActionSetPriority(e.target.value)}
                />
                <Input
                  label="Action: Add Tag"
                  placeholder="e.g. priority-escalation"
                  value={actionAddTag}
                  onChange={(e) => setActionAddTag(e.target.value)}
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="notify-admin"
                  checked={actionNotifyAdmins}
                  onChange={(e) => setActionNotifyAdmins(e.target.checked)}
                />
                <label htmlFor="notify-admin" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Send immediate urgent email notification to admins
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <Button variant="ghost" size="sm" type="button" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" isLoading={isSaving}>
                  Create Rule
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

