import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import DashboardCard from '@/components/DashboardCard';
import { EmptyState, LoadingSkeleton } from '@/components/Feedback';
import { db } from '@/lib/db';
import { useAuth } from '@/context/AuthContext';
import { formatBytes } from '@/lib/format';

interface OwnAnalytics {
  projects: number;
  deployments: number;
  storageBytes: number;
  uploads: number;
}

export default function AnalyticsPage() {
  const { profile } = useAuth();
  const [stats, setStats] = useState<OwnAnalytics | null>(null);
  const [deployTrend, setDeployTrend] = useState<{ day: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [projRes, depRes, upRes] = await Promise.all([
      db.from('projects').select('storage_used_bytes'),
      db.from('deployments').select('created_at'),
      db.from('upload_history').select('id', { count: 'exact', head: true }),
    ]);

    const projects = projRes.data ?? [];
    const deployments = depRes.data ?? [];

    // Build a 14-day deployment trend
    const days: { day: string; count: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      days.push({
        day: key.slice(5),
        count: deployments.filter((dep) => (dep.created_at ?? '').slice(0, 10) === key).length,
      });
    }

    setStats({
      projects: projects.length,
      deployments: deployments.length,
      storageBytes: projects.reduce((a, p) => a + Number(p.storage_used_bytes), 0),
      uploads: upRes.count ?? 0,
    });
    setDeployTrend(days);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Analytics</h1>
        <p className="text-sm text-slate-400">Your own usage across the platform.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard title="Projects" value={stats!.projects} icon={BarChart3} tone="accent" />
        <DashboardCard title="Total Deployments" value={stats!.deployments} tone="success" icon={BarChart3} />
        <DashboardCard title="Uploads" value={stats!.uploads} tone="warning" icon={BarChart3} />
        <DashboardCard title="Storage" value={formatBytes(stats!.storageBytes)} tone="neutral" icon={BarChart3} />
      </div>

      <div className="glass-card p-6">
        <h2 className="mb-4 font-semibold text-white">Deployments (last 14 days)</h2>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={deployTrend}>
            <CartesianGrid strokeDasharray="3 3" stroke="#242b36" />
            <XAxis dataKey="day" stroke="#64748b" fontSize={11} />
            <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
            <Tooltip contentStyle={{ background: '#14181f', border: '1px solid #323b49', borderRadius: 8 }} />
            <Line type="monotone" dataKey="count" stroke="#0ea5e9" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="glass-card p-6">
        <h2 className="mb-2 font-semibold text-white">Quota</h2>
        <p className="text-sm text-slate-400">
          Storage quota:{' '}
          <span className="text-slate-200">{formatBytes(Number(profile?.storage_quota_bytes ?? 0))}</span>{' '}
          · Max projects: <span className="text-slate-200">{profile?.max_projects ?? '—'}</span>
        </p>
      </div>
    </div>
  );
}
