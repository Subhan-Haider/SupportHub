import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/button';
import { ShieldCheck, Users, Clock, Save, Trash2, LockKeyhole } from 'lucide-react';

type TeamMember = {
  id: string;
  name: string;
  email: string;
  role: 'super_admin' | 'admin' | 'support_agent' | 'read_only';
  avatarUrl?: string | null;
  isActive: boolean;
  lastLoginAt?: string | null;
};

type MemberDraft = Pick<TeamMember, 'role' | 'isActive'>;

const roleLabels: Record<TeamMember['role'], string> = {
  super_admin: 'Super administrator',
  admin: 'Administrator',
  support_agent: 'Support agent',
  read_only: 'Read only',
};

export function TeamPage() {
  const { admin } = useAuth();
  const { toast } = useToast();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [drafts, setDrafts] = useState<Record<string, MemberDraft>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    api.get('/auth/team')
      .then((res) => {
        const list: TeamMember[] = res.data.members || [];
        setMembers(list);
        setDrafts(Object.fromEntries(list.map((member) => [member.id, {
          role: member.role,
          isActive: member.isActive,
        }])));
      })
      .catch((error) => {
        toast.error(error.response?.data?.error?.message || 'Could not load the team.');
      })
      .finally(() => setLoading(false));
  }, []);

  const saveMember = async (member: TeamMember) => {
    const draft = drafts[member.id];
    if (!draft) return;
    try {
      setSavingId(member.id);
      const res = await api.patch(`/auth/team/${member.id}`, draft);
      const updated: TeamMember = res.data.member;
      setMembers((current) => current.map((item) => item.id === updated.id ? updated : item));
      setDrafts((current) => ({
        ...current,
        [updated.id]: { role: updated.role, isActive: updated.isActive },
      }));
      toast.success(`${updated.name}'s team settings were saved.`);
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || 'Could not update this team member.');
    } finally {
      setSavingId(null);
    }
  };

  const deleteMember = async (member: TeamMember) => {
    if (!window.confirm(`Remove ${member.name} (${member.email}) from the team? They will lose access immediately.`)) return;
    try {
      setDeletingId(member.id);
      await api.delete(`/auth/team/${member.id}`);
      setMembers((current) => current.filter((item) => item.id !== member.id));
      setDrafts((current) => {
        const next = { ...current };
        delete next[member.id];
        return next;
      });
      toast.success(`${member.name} was removed from the team.`);
    } catch (error: any) {
      toast.error(error.response?.data?.error?.message || 'Could not remove this team member.');
    } finally {
      setDeletingId(null);
    }
  };

  if (admin?.role !== 'super_admin') {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Only a super administrator can manage team members.
      </div>
    );
  }

  const activeCount = members.filter((member) => member.isActive).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
            <Users className="h-4 w-4" /> Workspace access
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">Team management</h1>
          <p className="mt-1 text-sm text-slate-500">Manage profiles, roles, and access to the support workspace.</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
          <span className="font-semibold text-slate-900">{activeCount}</span> active {activeCount === 1 ? 'member' : 'members'}
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-400">Loading team...</div>
      ) : members.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Users className="mx-auto mb-3 h-8 w-8 text-slate-300" />
          <p className="font-semibold text-slate-800">No team members found</p>
          <p className="mt-1 text-sm text-slate-500">Authorized admins appear here after they sign in.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {members.map((member) => {
            const draft = drafts[member.id] || { role: member.role, isActive: member.isActive };
            const dirty = draft.role !== member.role || draft.isActive !== member.isActive;
            const isSelf = member.id === admin?.id;
            return (
              <section key={member.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200">
                      <img
                        src={member.avatarUrl || '/default-avatar.jpg'}
                        alt=""
                        className="h-full w-full object-cover"
                        onError={(event) => { event.currentTarget.src = '/default-avatar.jpg'; }}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-sm font-semibold text-slate-900">{member.name}</h2>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${draft.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                          {draft.isActive ? 'Active' : 'Disabled'}
                        </span>
                        {isSelf && <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700"><LockKeyhole className="h-3 w-3" /> Protected account</span>}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{member.email}</p>
                      <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                        <Clock className="h-3 w-3" />
                        {member.lastLoginAt ? `Last sign-in ${new Date(member.lastLoginAt).toLocaleDateString()}` : 'Not signed in yet'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:w-[390px]">
                    <label className="block text-xs font-medium text-slate-600">
                      Role
                      <select
                        value={draft.role}
                        disabled={isSelf}
                        onChange={(event) => setDrafts((current) => ({
                          ...current,
                          [member.id]: { ...draft, role: event.target.value as TeamMember['role'] },
                        }))}
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                      >
                        {Object.entries(roleLabels).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs font-medium text-slate-600">
                      Account access
                      <select
                        value={draft.isActive ? 'active' : 'disabled'}
                        disabled={isSelf}
                        onChange={(event) => setDrafts((current) => ({
                          ...current,
                          [member.id]: { ...draft, isActive: event.target.value === 'active' },
                        }))}
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
                      >
                        <option value="active">Active</option>
                        <option value="disabled">Disabled</option>
                      </select>
                    </label>
                  </div>

                  <div className="flex w-full shrink-0 gap-2 lg:w-auto">
                    <Button
                      type="button"
                      variant={dirty && !isSelf ? 'primary' : 'outline'}
                      size="sm"
                      disabled={!dirty || isSelf || savingId === member.id || deletingId === member.id}
                      isLoading={savingId === member.id}
                      className="min-w-24 flex-1 lg:flex-none"
                      onClick={() => saveMember(member)}
                    >
                      <Save className="mr-1.5 h-3.5 w-3.5" /> Save
                    </Button>
                    {!isSelf && <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={savingId === member.id || deletingId === member.id}
                      isLoading={deletingId === member.id}
                      className="border-rose-200 text-rose-700 hover:bg-rose-50"
                      onClick={() => deleteMember(member)}
                      aria-label={`Remove ${member.name} from team`}
                    >
                      <Trash2 className="h-3.5 w-3.5" /><span className="ml-1.5 lg:sr-only">Remove</span>
                    </Button>}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      <div className="flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/60 p-3.5 text-xs leading-5 text-blue-800">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <p>Role and access changes take effect immediately. Disabled members can no longer sign in or use an existing session.</p>
      </div>
    </div>
  );
}
