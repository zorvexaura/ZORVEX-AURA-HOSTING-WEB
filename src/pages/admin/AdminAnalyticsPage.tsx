import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { EmptyState, LoadingSkeleton } from '@/components/Feedback';
import DashboardCard from '@/components/DashboardCard';
import { db } from '@/lib/db';
import type { AnalyticsDay } from '@/lib/types';

export default function AdminAnalyticsPage() {
  const [days, setDays] = useState<AnalyticsDay[]>([]);
  const [range, setRange] = useState<7 | 14 | 30>(14);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data } = await db
      .from('analytics_daily')
      .select('*')
      .order('date', { ascending: true });
    setDays((data ?? []) as AnalyticsDay[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingSkeleton rows={4} />;

  const sliced = days.slice(-range);
  const totals = sliced.reduce(
    (a, d) => ({
      views: a.views + Number(d.page_views),
      visitors: a.visitors + Number(d.unique_visitors),
      registrations: a.registrations + Number(d.registrations),
    }),
    { views: 0, visitors: 0, registrations: 0 }
  );

  const fmt = (d: AnalyticsDay) => d.date.slice(5);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Website Analytics</h1>
          <p className="text-sm text-slate-400">
            Privacy-conscious aggregates. No IP addresses are stored or shown.
          </p>
        </div>
        <select
          className="input-field !w-auto"
          value={range}
          onChange={(e) => setRange(Number(e.target.value) as 7 | 14 | 30)}
        >
          <option value={7}>Last 7 days</option>
          <option value={14}>Last 14 days</option>
          <option value={30}>Last 30 days</option>
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <DashboardCard title="Page Views" value={totals.views} icon={BarChart3} tone="accent" />
        <DashboardCard title="Unique Visitors" value={totals.visitors} icon={BarChart3} tone="success" />
        <DashboardCard title="Registrations" value={totals.registrations} icon={BarChart3} tone="warning" />
      </div>

      {days.length === 0 ? (
        <EmptyState title="No analytics data yet" description="Data appears once traffic is recorded." />
      ) : (
        <>
          <div className="glass-card p-6">
            <h2 className="mb-4 font-semibold text-white">Views & visitors</h2>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={sliced.map((d) => ({ ...d, date: fmt(d) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#242b36" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                <Tooltip contentStyle={{ background: '#14181f', border: '1px solid #323b49', borderRadius: 8 }} />
                <Legend />
                <Line type="monotone" dataKey="page_views" name="Page views" stroke="#0ea5e9" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="unique_visitors" name="Unique visitors" stroke="#22c55e" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="glass-card p-6">
            <h2 className="mb-4 font-semibold text-white">Daily registrations</h2>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={sliced.map((d) => ({ ...d, date: fmt(d) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#242b36" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#64748b" fontSize={11} />
                <Tooltip contentStyle={{ background: '#14181f', border: '1px solid #323b49', borderRadius: 8 }} />
                <Bar dataKey="registrations" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
