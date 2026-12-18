import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EmptyState, LoadingSkeleton } from '@/components/Feedback';
import LogViewer from '@/components/LogViewer';
import { db } from '@/lib/db';
import { maskSecrets } from '@/lib/format';
import { projectAction } from '@/lib/projectApi';
import type { Project, ProjectLog } from '@/lib/types';

export default function ConsolePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeId, setActiveId] = useState<string | null>(id ?? null);
  const [logs, setLogs] = useState<ProjectLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [polling, setPolling] = useState(false);

  // Load user's projects for the picker
  useEffect(() => {
    (async () => {
      const { data } = await db.from('projects').select('*').order('name');
      const list = (data ?? []) as Project[];
      setProjects(list);
      if (!id && list.length > 0) setActiveId(list[0].id);
      setLoading(false);
    })();
  }, [id]);

  const fetchLogs = useCallback(async () => {
    if (!activeId) return;
    // Refresh status truthfully from the backend
    projectAction(activeId, 'status').catch(() => undefined);
    const { data } = await db
      .from('project_logs')
      .select('*')
      .eq('project_id', activeId)
      .order('created_at', { ascending: false })
      .limit(300);
    setLogs((data ?? []).reverse().map((l) => ({ ...l, message: maskSecrets(l.message) })));
  }, [activeId]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Poll every 5s while visible (the provider supports polling, not streaming)
  useEffect(() => {
    if (!activeId || !polling) return;
    const t = setInterval(() => {
      (async () => {
        await fetchLogs();
      })();
    }, 5000);
    return () => clearInterval(t);
  }, [activeId, polling, fetchLogs]);

  if (loading) return <LoadingSkeleton rows={3} />;

  if (projects.length === 0) {
    return (
      <EmptyState
        title="No projects to monitor"
        description="Create and deploy a project to see its logs here."
        action={
          <button className="btn-primary mt-2" onClick={() => navigate('/upload')}>
            Upload a project
          </button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Live Console</h1>
          <p className="text-sm text-slate-400">
            Polling every 5 seconds while enabled — the hosting provider does not support true
            streaming, so this is an honest poll loop.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            className="input-field !w-auto"
            value={activeId ?? ''}
            onChange={(e) => {
              setActiveId(e.target.value);
              navigate(`/projects/${e.target.value}/console`);
            }}
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            className={`btn-secondary ${polling ? '!text-accent-400' : ''}`}
            onClick={() => setPolling((p) => !p)}
          >
            {polling ? 'Polling on' : 'Polling off'}
          </button>
        </div>
      </div>

      <LogViewer
        logs={logs}
        onClear={() => setLogs([])}
        emptyHint="No log entries yet for this project."
      />
    </div>
  );
}
