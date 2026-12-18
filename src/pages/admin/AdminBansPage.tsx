import { useCallback, useEffect, useState } from 'react';
import { Ban } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/Feedback';
import { Button } from '@/components/Button';
import ConfirmDialog from '@/components/ConfirmDialog';
import { toast } from '@/components/ToastNotification';
import { db } from '@/lib/db';
import { API_BASE } from '@/lib/firebase';
import type { Profile } from '@/lib/types';

export default function AdminBansPage() {
  const [banned, setBanned] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [target, setTarget] = useState<Profile | null>(null);
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    const { data, error: err } = await db
      .from('users')
      .select('*')
      .eq('banned', true)
      .order('updated_at', { ascending: false });
    if (err) setError(err.message);
    else setBanned((data ?? []) as Profile[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const unban = async () => {
    if (!target) return;
    setWorking(true);
    const { data: { session } } = await db.auth.getSession();
    if (!session) {
      setWorking(false);
      return;
    }
    const resp = await fetch(
      `${API_BASE}/admin/users/${target.id}/unban`,
      { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` } }
    );
    const body = await resp.json().catch(() => ({}));
    setWorking(false);
    setTarget(null);
    if (!resp.ok) {
      toast('error', body.error ?? 'Unban failed');
      return;
    }
    toast('success', 'User unbanned.');
    load();
  };

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Ban Management</h1>
        <p className="text-sm text-slate-400">All banned accounts. Ban status is enforced server-side on every operation.</p>
      </div>

      {banned.length === 0 ? (
        <EmptyState icon={Ban} title="No banned users" description="The platform currently has no banned accounts." />
      ) : (
        <div className="glass-card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Email</th>
                <th>Name</th>
                <th>Role</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {banned.map((u) => (
                <tr key={u.id}>
                  <td>{u.email}</td>
                  <td>{u.full_name || '—'}</td>
                  <td className="capitalize">{u.role}</td>
                  <td className="text-right">
                    <Button variant="secondary" className="!px-3 !py-1 text-xs" onClick={() => setTarget(u)}>
                      Unban
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        title={`Unban ${target?.email}?`}
        description="The user regains full access immediately."
        confirmLabel="Unban user"
        loading={working}
        onConfirm={unban}
        onCancel={() => setTarget(null)}
      />
    </div>
  );
}
