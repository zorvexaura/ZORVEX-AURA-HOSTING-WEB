import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Loader2, Play, RotateCw, Square, Terminal, Trash2, Upload } from 'lucide-react';
import { LoadingSkeleton, ErrorState } from '@/components/Feedback';
import { StatusBadge } from '@/components/StatusBadge';
import ConfirmDialog from '@/components/ConfirmDialog';
import StorageBar from '@/components/StorageBar';
import { Button } from '@/components/Button';
import { db } from '@/lib/db';
import { formatBytes, formatDate } from '@/lib/format';
import { projectAction, deleteProject, useProjectActions } from '@/lib/projectApi';
import { useAuth } from '@/context/AuthContext';
import type { Project } from '@/lib/types';

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    const { data, error: err } = await db
      .from('projects')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (err) setError(err.message);
    else if (!data) setError('Project not found or you do not have access.');
    else setProject(data as Project);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = useProjectActions(load);

  const act = async (action: 'start' | 'stop' | 'restart' | 'deploy') => {
    if (!project || busy) return;
    setBusy(true);
    await runAction(project, action);
    setBusy(false);
  };

  const doDelete = async () => {
    if (!project) return;
    setDeleting(true);
    const res = await deleteProject(project.id);
    setDeleting(false);
    if (res.ok) navigate('/projects');
    else setError(res.error ?? 'Delete failed');
  };

  if (loading) return <LoadingSkeleton rows={3} />;
  if (error || !project) return <ErrorState message={error || 'Project not found.'} />;

  return (
    <div className="space-y-6">
      <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Back to projects
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-bold text-white">
            {project.name} <StatusBadge status={project.status} />
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Runtime: <span className="capitalize text-slate-300">{project.runtime}</span> · Created{' '}
            {formatDate(project.created_at)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={busy || project.status === 'running'} onClick={() => act('start')}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />} Start
          </Button>
          <Button variant="secondary" disabled={busy || project.status !== 'running'} onClick={() => act('stop')}>
            <Square className="h-4 w-4" /> Stop
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => act('restart')}>
            <RotateCw className="h-4 w-4" /> Restart
          </Button>
          <Button disabled={busy} onClick={() => act('deploy')}>
            <Upload className="h-4 w-4" /> Deploy
          </Button>
          <Button variant="danger" disabled={busy} onClick={() => setConfirmDelete(true)}>
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="glass-card p-6 lg:col-span-2 space-y-4">
          <h2 className="font-semibold text-white">Deployment</h2>
          <div className="grid gap-4 sm:grid-cols-2 text-sm">
            <div>
              <p className="text-slate-500">Deployment URL</p>
              {project.deployment_url ? (
                <a
                  href={project.deployment_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 text-accent-400 hover:underline break-all"
                >
                  {project.deployment_url} <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <p className="mt-1 text-slate-400">Not deployed yet</p>
              )}
            </div>
            <div>
              <p className="text-slate-500">Provider service</p>
              <p className="mt-1 font-mono text-xs text-slate-300">
                {project.provider_service_id || 'Not attached'}
              </p>
            </div>
          </div>
          <div className="border-t border-charcoal-800 pt-4">
            <StorageBar
              usedBytes={Number(project.storage_used_bytes)}
              quotaBytes={Number(profile?.storage_quota_bytes ?? 0)}
            />
          </div>
        </div>

        <div className="glass-card p-6 space-y-3">
          <h2 className="font-semibold text-white">Quick links</h2>
          <Link to={`/projects/${project.id}/files`} className="btn-secondary w-full">
            File manager
          </Link>
          <Link to={`/projects/${project.id}/console`} className="btn-secondary w-full">
            <Terminal className="h-4 w-4" /> Live console
          </Link>
          <Link to="/deployments" className="btn-secondary w-full">
            Deployment history
          </Link>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete "${project.name}"?`}
        description="All deployments, files and logs are permanently removed, and any provider service is destroyed."
        confirmLabel="Delete project"
        destructive
        loading={deleting}
        onConfirm={doDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
