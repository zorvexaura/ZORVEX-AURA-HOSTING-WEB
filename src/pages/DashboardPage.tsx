import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Database,
  FileArchive,
  FolderTree,
  HardDrive,
  PlayCircle,
  StopCircle,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DashboardCard from '@/components/DashboardCard';
import { LoadingSkeleton, ErrorState } from '@/components/Feedback';
import { StatusBadge } from '@/components/StatusBadge';
import StorageBar from '@/components/StorageBar';
import { db } from '@/lib/db';
import { useAuth } from '@/context/AuthContext';
import { formatBytes, formatDate, shortId } from '@/lib/format';
import type { Project } from '@/lib/types';

export default function DashboardPage() {
  const { profile } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data, error: err } = await db
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false });
    if (err) setError(err.message);
    else setProjects((data ?? []) as Project[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} />;

  const running = projects.filter((p) => p.status === 'running').length;
  const stopped = projects.filter((p) => p.status === 'stopped').length;
  const failed = projects.filter((p) => p.status === 'failed').length;
  const activeDeployments = projects.filter((p) =>
    ['building', 'deploying', 'restarting'].includes(p.status)
  ).length;
  const totalStorage = projects.reduce((acc, p) => acc + Number(p.storage_used_bytes), 0);

  const statusData = ['running', 'stopped', 'building', 'deploying', 'failed'].map((s) => ({
    status: s.charAt(0).toUpperCase() + s.slice(1),
    count: projects.filter((p) => p.status === s).length,
  }));

  const storageData = projects.slice(0, 8).map((p) => ({
    name: p.name.length > 10 ? `${p.name.slice(0, 10)}…` : p.name,
    mb: Number((Number(p.storage_used_bytes) / (1024 * 1024)).toFixed(2)),
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-sm text-slate-400">Overview of your projects and resources.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardCard title="Total Projects" value={projects.length} icon={FolderTree} tone="accent" />
        <DashboardCard title="Running Projects" value={running} icon={PlayCircle} tone="success" />
        <DashboardCard title="Stopped Projects" value={stopped} icon={StopCircle} tone="neutral" />
        <DashboardCard title="Failed Deployments" value={failed} icon={XCircle} tone="error" />
        <DashboardCard title="Storage Used" value={formatBytes(totalStorage)} icon={HardDrive} tone="warning" />
        <DashboardCard title="Active Deployments" value={activeDeployments} icon={Activity} tone="accent" />
      </div>

      <div className="glass-card p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-white">Storage quota</h2>
          <Link to="/settings" className="text-xs text-accent-400 hover:underline">
            Storage settings
          </Link>
        </div>
        <StorageBar
          usedBytes={Number(profile?.storage_used_bytes ?? totalStorage)}
          quotaBytes={Number(profile?.storage_quota_bytes ?? 0)}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-card p-6">
          <h2 className="mb-4 font-semibold text-white">Deployment status</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={statusData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#242b36" />
              <XAxis dataKey="status" stroke="#64748b" fontSize={11} />
              <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
              <Tooltip
                contentStyle={{ background: '#14181f', border: '1px solid #323b49', borderRadius: 8 }}
              />
              <Bar dataKey="count" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-6">
          <h2 className="mb-4 font-semibold text-white">Storage by project</h2>
          {storageData.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">No projects yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={storageData}>
                <defs>
                  <linearGradient id="storageFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#0ea5e9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#242b36" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} unit=" MB" />
                <Tooltip
                  contentStyle={{ background: '#14181f', border: '1px solid #323b49', borderRadius: 8 }}
                />
                <Area type="monotone" dataKey="mb" stroke="#0ea5e9" fill="url(#storageFill)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-white">Recent projects</h2>
          <Link to="/projects" className="text-xs text-accent-400 hover:underline">
            View all
          </Link>
        </div>
        {projects.length === 0 ? (
          <div className="glass-card p-10 text-center">
            <FileArchive className="mx-auto h-8 w-8 text-slate-500" />
            <p className="mt-3 text-sm text-slate-400">No projects yet.</p>
            <Link to="/upload" className="btn-primary mt-5">
              Upload your first project
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {projects.slice(0, 6).map((p) => (
              <Link
                key={p.id}
                to={`/projects/${p.id}`}
                className="glass-card p-5 hover:border-accent-500/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-white">{p.name}</h3>
                    <p className="mt-0.5 font-mono text-xs text-slate-500">{shortId(p.id)}</p>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
                <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                  <span className="capitalize">{p.runtime}</span>
                  <span>{formatBytes(Number(p.storage_used_bytes))}</span>
                  <span>{formatDate(p.created_at)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
