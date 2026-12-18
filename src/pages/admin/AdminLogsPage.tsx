import { useCallback, useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/Feedback';
import { db } from '@/lib/db';
import { formatDateTime } from '@/lib/format';
import type { AdminLog, ActivityLog } from '@/lib/types';

export default function AdminLogsPage() {
  const [adminLogs, setAdminLogs] = useState<AdminLog[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [aRes, actRes] = await Promise.all([
      db.from('admin_logs').select('*').order('created_at', { ascending: false }).limit(100),
      db.from('activity_logs').all().select('*').order('created_at', { ascending: false }).limit(100),
    ]);
    if (aRes.error) setError(aRes.error.message);
    else setAdminLogs(aRes.data ?? []);
    if (actRes.data) setActivity(actRes.data as ActivityLog[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Activity Logs</h1>
        <p className="text-sm text-slate-400">Admin actions and user activity across the platform.</p>
      </div>

      <div>
        <h2 className="mb-4 font-semibold text-white">Admin actions</h2>
        {adminLogs.length === 0 ? (
          <EmptyState icon={FileText} title="No admin actions recorded" />
        ) : (
          <div className="glass-card overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Action</th>
                  <th>Target user</th>
                  <th>Admin</th>
                </tr>
              </thead>
              <tbody>
                {adminLogs.map((l) => (
                  <tr key={l.id}>
                    <td>{formatDateTime(l.created_at)}</td>
                    <td className="capitalize text-slate-200">{l.action}</td>
                    <td className="font-mono text-xs text-slate-400">{l.target_user_id?.slice(0, 8) ?? '—'}…</td>
                    <td className="font-mono text-xs text-slate-400">{l.admin_id.slice(0, 8)}…</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div>
        <h2 className="mb-4 font-semibold text-white">Recent user activity</h2>
        {activity.length === 0 ? (
          <EmptyState icon={FileText} title="No user activity yet" />
        ) : (
          <div className="glass-card overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Action</th>
                  <th>User</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {activity.map((l) => (
                  <tr key={l.id}>
                    <td>{formatDateTime(l.created_at)}</td>
                    <td className="text-slate-200">{l.action}</td>
                    <td className="font-mono text-xs text-slate-400">{l.user_id.slice(0, 8)}…</td>
                    <td className="max-w-[280px] truncate text-slate-500">{JSON.stringify(l.details)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
