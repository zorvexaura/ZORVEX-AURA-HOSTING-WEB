import { useCallback, useEffect, useState } from 'react';
import { HardDrive, User } from 'lucide-react';
import { ErrorState, LoadingSkeleton } from '@/components/Feedback';
import StorageBar from '@/components/StorageBar';
import { db } from '@/lib/db';
import { formatBytes } from '@/lib/format';
import type { Profile, Project } from '@/lib/types';

export default function AdminStoragePage() {
  const [rows, setRows] = useState<{ user: Profile; used: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [uRes, pRes] = await Promise.all([
      db.from('users').select('*').order('storage_used_bytes', { ascending: false }),
      db.from('projects').all().select('user_id, storage_used_bytes'),
    ]);
    if (uRes.error) {
      setError(uRes.error.message);
      setLoading(false);
      return;
    }
    const projects = (pRes.data ?? []) as Project[];
    const users = (uRes.data ?? []) as Profile[];
    setRows(
      users.map((u) => ({
        user: u,
        used: projects
          .filter((p) => p.user_id === u.id)
          .reduce((a, p) => a + Number(p.storage_used_bytes), 0),
      }))
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} />;

  const total = rows.reduce((a, r) => a + r.used, 0);
  const totalQuota = rows.reduce((a, r) => a + Number(r.user.storage_quota_bytes), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Storage Management</h1>
        <p className="text-sm text-slate-400">Platform-wide and per-user storage accounting.</p>
      </div>

      <div className="glass-card p-6">
        <div className="flex items-center gap-3">
          <HardDrive className="h-5 w-5 text-accent-400" />
          <h2 className="font-semibold text-white">Platform total</h2>
        </div>
        <p className="mt-3 text-2xl font-bold text-white font-display">
          {formatBytes(total)} <span className="text-sm font-normal text-slate-500">/ {formatBytes(totalQuota)} allocated</span>
        </p>
      </div>

      <div className="space-y-3">
        {rows.map(({ user, used }) => (
          <div key={user.id} className="glass-card p-5">
            <div className="mb-3 flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-slate-500" />
              <span className="text-slate-200">{user.email}</span>
            </div>
            <StorageBar usedBytes={used} quotaBytes={Number(user.storage_quota_bytes)} />
          </div>
        ))}
      </div>
    </div>
  );
}
