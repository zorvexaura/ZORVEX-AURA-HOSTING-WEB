import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/Feedback';
import { DeploymentBadge } from '@/components/StatusBadge';
import { db } from '@/lib/db';
import { formatDateTime } from '@/lib/format';
import type { Deployment, Project } from '@/lib/types';

export default function DeploymentsPage() {
  const [rows, setRows] = useState<(Deployment & { project?: Project })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data, error: err } = await db
      .from('deployments')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (err) {
      setError(err.message);
    } else {
      const { data: projects } = await db.from('projects').select('id, name, runtime');
      const byId = new Map<string, Project>(((projects ?? []) as Project[]).map((p) => [p.id, p]));
      setRows(((data ?? []) as Deployment[]).map((d) => ({ ...d, project: byId.get(d.project_id) })));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Deployment History</h1>
        <p className="text-sm text-slate-400">Every deployment recorded for your projects.</p>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={History}
          title="No deployments yet"
          description="Deploy a project to see its history here."
          action={
            <Link to="/upload" className="btn-primary mt-2">
              Upload & deploy
            </Link>
          }
        />
      ) : (
        <div className="glass-card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Project</th>
                <th>Status</th>
                <th>Deployment ID</th>
                <th>Started</th>
                <th>Finished</th>
                <th>Error</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id}>
                  <td>
                    <Link to={`/projects/${d.project_id}`} className="text-accent-400 hover:underline">
                      {d.project?.name ?? d.project_id.slice(0, 8)}
                    </Link>
                  </td>
                  <td>
                    <DeploymentBadge status={d.status} />
                  </td>
                  <td className="font-mono text-xs text-slate-400">
                    {d.provider_deployment_id || '—'}
                  </td>
                  <td>{formatDateTime(d.created_at)}</td>
                  <td>{formatDateTime(d.finished_at)}</td>
                  <td className="max-w-[240px] truncate text-error" title={d.error_message}>
                    {d.error_message || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
