import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink,
  FolderTree,
  Loader2,
  Play,
  RotateCw,
  Square,
  Terminal,
  Trash2,
  Upload,
} from 'lucide-react';
import { LoadingSkeleton, EmptyState, ErrorState } from '@/components/Feedback';
import { StatusBadge } from '@/components/StatusBadge';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Button } from '@/components/Button';
import { db } from '@/lib/db';
import { formatBytes, formatDate, shortId } from '@/lib/format';
import { projectAction, deleteProject, useProjectActions } from '@/lib/projectApi';
import type { Project } from '@/lib/types';

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  const runAction = useProjectActions(load);

  const act = async (project: Project, action: 'start' | 'stop' | 'restart') => {
    if (busyId) return; // prevent duplicate simultaneous operations
    setBusyId(project.id);
    await runAction(project, action);
    setBusyId(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteProject(deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
    if (res.ok) load();
    else setError(res.error ?? 'Delete failed');
  };

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">My Projects</h1>
          <p className="text-sm text-slate-400">All hosted applications you own.</p>
        </div>
        <Link to="/upload" className="btn-primary">
          <Upload className="h-4 w-4" /> Upload Project
        </Link>
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderTree}
          title="No projects yet"
          description="Upload a ZIP archive to create your first hosted project."
          action={
            <Link to="/upload" className="btn-primary mt-2">
              <Upload className="h-4 w-4" /> Upload Project
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <div key={p.id} className="glass-card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <Link to={`/projects/${p.id}`} className="font-semibold text-white hover:text-accent-400">
                    {p.name}
                  </Link>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">ID: {shortId(p.id)}</p>
                </div>
                <StatusBadge status={p.status} />
              </div>

              <dl className="mt-4 space-y-1.5 text-xs text-slate-400">
                <div className="flex justify-between">
                  <dt>Runtime</dt>
                  <dd className="capitalize text-slate-300">{p.runtime}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Created</dt>
                  <dd>{formatDate(p.created_at)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Storage</dt>
                  <dd>{formatBytes(Number(p.storage_used_bytes))}</dd>
                </div>
                {p.deployment_url && (
                  <div className="flex justify-between">
                    <dt>URL</dt>
                    <dd className="truncate max-w-[60%]">
                      <a
                        href={p.deployment_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-accent-400 hover:underline"
                      >
                        {p.deployment_url.replace(/^https?:\/\//, '').slice(0, 28)}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </dd>
                  </div>
                )}
              </dl>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-charcoal-800 pt-4">
                <Button
                  variant="secondary"
                  className="!px-3 !py-1.5 text-xs"
                  disabled={busyId === p.id || p.status === 'running'}
                  onClick={() => act(p, 'start')}
                  title="Start"
                >
                  {busyId === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                  Start
                </Button>
                <Button
                  variant="secondary"
                  className="!px-3 !py-1.5 text-xs"
                  disabled={busyId === p.id || p.status !== 'running'}
                  onClick={() => act(p, 'stop')}
                  title="Stop"
                >
                  <Square className="h-3.5 w-3.5" /> Stop
                </Button>
                <Button
                  variant="secondary"
                  className="!px-3 !py-1.5 text-xs"
                  disabled={busyId === p.id}
                  onClick={() => act(p, 'restart')}
                  title="Restart"
                >
                  <RotateCw className="h-3.5 w-3.5" /> Restart
                </Button>
                <Link
                  to={`/projects/${p.id}/console`}
                  className="btn-secondary !px-3 !py-1.5 text-xs"
                  title="Logs"
                >
                  <Terminal className="h-3.5 w-3.5" /> Logs
                </Link>
                <Button
                  variant="danger"
                  className="!px-3 !py-1.5 text-xs"
                  disabled={busyId === p.id}
                  onClick={() => setDeleteTarget(p)}
                  title="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name}"?`}
        description="This permanently removes the project, its deployments, files and logs. The provider service (if any) will also be destroyed. This cannot be undone."
        confirmLabel="Delete project"
        destructive
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
