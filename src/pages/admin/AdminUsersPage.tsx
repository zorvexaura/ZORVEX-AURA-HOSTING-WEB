import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ban, Eye, ShieldCheck } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/Feedback';
import { Button } from '@/components/Button';
import ConfirmDialog from '@/components/ConfirmDialog';
import { toast } from '@/components/ToastNotification';
import { db } from '@/lib/db';
import { API_BASE } from '@/lib/firebase';
import { formatBytes, formatDate } from '@/lib/format';
import type { Profile, Project } from '@/lib/types';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewTarget, setViewTarget] = useState<Profile | null>(null);
  const [banTarget, setBanTarget] = useState<Profile | null>(null);
  const [banAction, setBanAction] = useState<'ban' | 'unban'>('ban');
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    const [uRes, pRes] = await Promise.all([
      db.from('users').select('*').order('created_at', { ascending: false }),
      db.from('projects').all().select('user_id, storage_used_bytes'),
    ]);
    if (uRes.error) setError(uRes.error.message);
    else setUsers(uRes.data as Profile[]);
    if (pRes.data) setProjects(pRes.data as Project[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const doBan = async () => {
    if (!banTarget) return;
    setWorking(true);
    const { data: { session } } = await db.auth.getSession();
    if (!session) {
      setWorking(false);
      return;
    }
    const resp = await fetch(
      `${API_BASE}/admin/users/${banTarget.id}/${banAction}`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      }
    );
    const body = await resp.json().catch(() => ({}));
    setWorking(false);
    setBanTarget(null);
    if (!resp.ok) {
      toast('error', body.error ?? 'Action failed');
      return;
    }
    toast('success', `User ${banAction === 'ban' ? 'banned' : 'unbanned'}.`);
    load();
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Users</h1>
        <p className="text-sm text-slate-400">Registered accounts, quotas and status.</p>
      </div>

      {users.length === 0 ? (
        <EmptyState title="No users registered yet" />
      ) : (
        <div className="glass-card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Registered</th>
                <th>Projects</th>
                <th>Storage</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const count = projects.filter((p) => p.user_id === u.id).length;
                const used = projects
                  .filter((p) => p.user_id === u.id)
                  .reduce((a, p) => a + Number(p.storage_used_bytes), 0);
                return (
                  <tr key={u.id}>
                    <td className="font-mono text-xs text-slate-400">{u.id.slice(0, 8)}…</td>
                    <td className="text-slate-200">{u.full_name || '—'}</td>
                    <td>{u.email}</td>
                    <td>{formatDate(u.created_at)}</td>
                    <td>{count}</td>
                    <td>{formatBytes(used)}</td>
                    <td>
                      {u.banned ? (
                        <span className="text-error">Banned</span>
                      ) : u.role === 'admin' ? (
                        <span className="inline-flex items-center gap-1 text-accent-400">
                          <ShieldCheck className="h-3.5 w-3.5" /> Admin
                        </span>
                      ) : (
                        <span className="text-success">Active</span>
                      )}
                    </td>
                    <td className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="secondary"
                          className="!px-2.5 !py-1 text-xs"
                          onClick={() => setViewTarget(u)}
                        >
                          <Eye className="h-3.5 w-3.5" /> View
                        </Button>
                        {u.role !== 'admin' && (
                          <Button
                            variant={u.banned ? 'secondary' : 'danger'}
                            className="!px-2.5 !py-1 text-xs"
                            onClick={() => {
                              setBanAction(u.banned ? 'unban' : 'ban');
                              setBanTarget(u);
                            }}
                          >
                            <Ban className="h-3.5 w-3.5" /> {u.banned ? 'Unban' : 'Ban'}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {viewTarget && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setViewTarget(null)} />
          <div className="glass-card relative w-full max-w-lg p-7">
            <h3 className="text-lg font-semibold text-white">{viewTarget.email}</h3>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-slate-500">Name</dt><dd className="text-slate-200">{viewTarget.full_name || '—'}</dd></div>
              <div><dt className="text-slate-500">Role</dt><dd className="capitalize text-slate-200">{viewTarget.role}</dd></div>
              <div><dt className="text-slate-500">Quota</dt><dd className="text-slate-200">{formatBytes(Number(viewTarget.storage_quota_bytes))}</dd></div>
              <div><dt className="text-slate-500">Max projects</dt><dd className="text-slate-200">{viewTarget.max_projects}</dd></div>
            </dl>
            <Link to="/admin/projects" className="btn-secondary mt-6 w-full" onClick={() => setViewTarget(null)}>
              View all projects
            </Link>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(banTarget)}
        title={banAction === 'ban' ? `Ban ${banTarget?.email}?` : `Unban ${banTarget?.email}?`}
        description={
          banAction === 'ban'
            ? 'The user is blocked from every protected operation immediately. This is enforced server-side.'
            : 'The user regains full access to their account.'
        }
        confirmLabel={banAction === 'ban' ? 'Ban user' : 'Unban user'}
        destructive={banAction === 'ban'}
        loading={working}
        onConfirm={doBan}
        onCancel={() => setBanTarget(null)}
      />
    </div>
  );
}
