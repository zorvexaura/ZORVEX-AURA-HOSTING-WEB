import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Ban,
  Database,
  DollarSign,
  FolderTree,
  HardDrive,
  PlayCircle,
  StopCircle,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import DashboardCard from '@/components/DashboardCard';
import { ErrorState, LoadingSkeleton } from '@/components/Feedback';
import { db } from '@/lib/db';
import { formatBytes } from '@/lib/format';
import type { Profile, Project } from '@/lib/types';

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<{
    users: number;
    projects: number;
    running: number;
    stopped: number;
    failed: number;
    storage: number;
    banned: number;
  } | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [uRes, pRes] = await Promise.all([
      db.from('users').select('id, banned, storage_used_bytes'),
      db.from('projects').all().select('id, status, storage_used_bytes'),
    ]);
    if (uRes.error || pRes.error) {
      setError(uRes.error?.message ?? pRes.error?.message ?? 'Failed to load');
      return;
    }
    const users = (uRes.data ?? []) as Profile[];
    const projects = (pRes.data ?? []) as Project[];
    setStats({
      users: users.length,
      projects: projects.length,
      running: projects.filter((p) => p.status === 'running').length,
      stopped: projects.filter((p) => p.status === 'stopped').length,
      failed: projects.filter((p) => p.status === 'failed').length,
      storage: projects.reduce((a, p) => a + Number(p.storage_used_bytes), 0),
      banned: users.filter((u) => u.banned).length,
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorState message={error} />;
  if (!stats) return <LoadingSkeleton rows={4} />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Admin Overview</h1>
        <p className="text-sm text-slate-400">Platform-wide statistics, computed live from the database.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard title="Total Users" value={stats.users} icon={Users} tone="accent" />
        <DashboardCard title="Total Projects" value={stats.projects} icon={FolderTree} tone="accent" />
        <DashboardCard title="Running" value={stats.running} icon={PlayCircle} tone="success" />
        <DashboardCard title="Stopped" value={stats.stopped} icon={StopCircle} tone="neutral" />
        <DashboardCard title="Failed" value={stats.failed} icon={XCircle} tone="error" />
        <DashboardCard title="Total Storage" value={formatBytes(stats.storage)} icon={HardDrive} tone="warning" />
        <DashboardCard title="Banned Users" value={stats.banned} icon={Ban} tone="error" />
        <DashboardCard title="Active Sessions" value="—" icon={Activity} tone="neutral" hint="Not tracked in dev mode" />
      </div>
    </div>
  );
}
