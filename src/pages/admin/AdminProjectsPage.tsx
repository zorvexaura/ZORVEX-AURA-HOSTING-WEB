import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Database } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/Feedback';
import { StatusBadge } from '@/components/StatusBadge';
import { db } from '@/lib/db';
import { formatBytes, formatDate, shortId } from '@/lib/format';
import type { Profile, Project } from '@/lib/types';

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [pRes, uRes] = await Promise.all([
      db.from('projects').all().select('*').order('created_at', { ascending: false }),
      db.from('users').select('id, email'),
    ]);
    if (pRes.error) setError(pRes.error.message);
    else setProjects(pRes.data as Project[]);
    if (uRes.data) setUsers(uRes.data as Profile[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={error} />;

  const emailOf = (uid: string) => users.find((u) => u.id === uid)?.email ?? shortId(uid);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">All Projects</h1>
        <p className="text-sm text-slate-400">Every project across the platform.</p>
      </div>

      {projects.length === 0 ? (
        <EmptyState icon={Database} title="No projects yet" />
      ) : (
        <div className="glass-card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Project</th>
                <th>Owner</th>
                <th>Runtime</th>
                <th>Status</th>
                <th>Storage</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link to={`/projects/${p.id}`} className="text-accent-400 hover:underline">
                      {p.name}
                    </Link>
                    <span className="ml-2 font-mono text-xs text-slate-600">{shortId(p.id)}</span>
                  </td>
                  <td className="text-slate-300">{emailOf(p.user_id)}</td>
                  <td className="capitalize">{p.runtime}</td>
                  <td><StatusBadge status={p.status} /></td>
                  <td>{formatBytes(Number(p.storage_used_bytes))}</td>
                  <td>{formatDate(p.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
