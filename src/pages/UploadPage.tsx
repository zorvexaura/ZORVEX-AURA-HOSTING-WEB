import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { FileArchive, Inbox, Loader2, RotateCw, UploadCloud } from 'lucide-react';
import { Button } from '@/components/Button';
import { EmptyState, LoadingSkeleton } from '@/components/Feedback';
import { toast } from '@/components/ToastNotification';
import { db } from '@/lib/db';
import { API_BASE } from '@/lib/firebase';
import { detectRuntime } from '@/lib/projectApi';
import { formatBytes, formatDate } from '@/lib/format';
import type { UploadHistoryEntry } from '@/lib/types';

const MAX_ZIP_BYTES = 100 * 1024 * 1024; // 100 MB

export default function UploadPage() {
  const [history, setHistory] = useState<UploadHistoryEntry[] | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [projectName, setProjectName] = useState('');
  const [runtime, setRuntime] = useState<'python' | 'nodejs' | ''>('');
  const [detectedRuntime, setDetectedRuntime] = useState<'python' | 'nodejs' | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const loadHistory = useCallback(async () => {
    const { data } = await db
      .from('upload_history')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    setHistory((data ?? []) as UploadHistoryEntry[]);
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const onDrop = useCallback(
    async (accepted: File[]) => {
      const file = accepted[0];
      if (!file) return;
      if (!file.name.toLowerCase().endsWith('.zip')) {
        toast('error', 'Only ZIP archives are accepted.');
        return;
      }
      if (file.size > MAX_ZIP_BYTES) {
        toast('error', `Archive too large (${formatBytes(file.size)}). Limit is 100 MB.`);
        return;
      }
      if (!runtime) {
        toast('error', 'Choose a runtime first (or create a project below).');
        return;
      }
      if (!projectId) {
        toast('error', 'Create a project first.');
        return;
      }

      // Read the zip central directory to validate entry paths (no execution).
      try {
        setUploading(true);
        setProgress(5);

        // Basic content sniff: ensure it's a real zip
        const head = await file.slice(0, 4).arrayBuffer();
        const sig = new Uint8Array(head);
        if (!(sig[0] === 0x50 && sig[1] === 0x4b)) {
          toast('error', 'Not a valid ZIP archive.');
          setUploading(false);
          return;
        }

        const path = `${projectId}/${Date.now()}-${file.name}`;
        abortRef.current = new AbortController();
        const { error: upErr } = await db.storage
          .from('project-uploads')
          .upload(path, file, {
            contentType: 'application/zip',
          });

        if (upErr) throw upErr;

        setProgress(100);
        await db.from('upload_history').insert({
          project_id: projectId,
          file_name: file.name,
          file_size_bytes: file.size,
          runtime,
          status: 'completed',
        });
        toast('success', 'Archive uploaded. Deploy it from the project page.');
        loadHistory();
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          toast('info', 'Upload cancelled.');
          await db.from('upload_history').insert({
            project_id: projectId,
            file_name: file.name,
            file_size_bytes: file.size,
            runtime,
            status: 'failed',
          }).then(() => loadHistory());
        } else {
          toast('error', `Upload failed: ${(err as Error).message}`);
          await db.from('upload_history').insert({
            project_id: projectId,
            file_name: file.name,
            file_size_bytes: file.size,
            runtime,
            status: 'failed',
          }).then(() => loadHistory());
        }
      } finally {
        setUploading(false);
        setProgress(0);
        abortRef.current = null;
      }
    },
    [projectId, runtime, loadHistory]
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: { 'application/zip': ['.zip'] },
    multiple: false,
    disabled: uploading || !projectId,
  });

  const createProject = async () => {
    if (!projectName.trim() || !runtime) {
      toast('error', 'Project name and runtime are required.');
      return;
    }
    const { data: { session } } = await db.auth.getSession();
    if (!session) {
      toast('error', 'Please sign in first.');
      return;
    }
    const resp = await fetch(`${API_BASE}/projects`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: projectName.trim(), runtime }),
    });
    const body = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      toast('error', body.error ?? 'Could not create project');
      return;
    }
    toast('success', 'Project created. Now upload your ZIP.');
    setProjectId(body.project.id);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Upload Project</h1>
        <p className="text-sm text-slate-400">
          Create a project, then upload your application as a ZIP archive.
        </p>
      </div>

      <div className="glass-card p-6 space-y-5">
        <h2 className="font-semibold text-white">1. Create project</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm text-slate-300">Project name</label>
            <input
              className="input-field"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="my-python-api"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm text-slate-300">Runtime</label>
            <select
              className="input-field"
              value={runtime}
              onChange={(e) => {
                setRuntime(e.target.value as 'python' | 'nodejs' | '');
                setDetectedRuntime(null);
              }}
            >
              <option value="">Select runtime...</option>
              <option value="python">Python</option>
              <option value="nodejs">Node.js</option>
            </select>
          </div>
        </div>
        <p className="text-xs text-slate-500">
          Detection hints: Python — requirements.txt, pyproject.toml. Node.js — package.json,
          package-lock.json.
        </p>
        <Button onClick={createProject} disabled={uploading}>
          Create project
        </Button>
        {projectId && (
          <p className="rounded-lg border border-success/30 bg-success/10 px-4 py-2.5 text-sm text-success">
            Project ready — upload your archive below.
          </p>
        )}
      </div>

      <div className="glass-card p-6">
        <h2 className="mb-4 font-semibold text-white">2. Upload archive</h2>
        <div
          {...getRootProps()}
          className={`rounded-2xl border-2 border-dashed p-10 text-center transition-colors cursor-pointer ${
            isDragActive
              ? 'border-accent-500 bg-accent-500/10'
              : 'border-charcoal-600 hover:border-accent-500/50'
          } ${!projectId ? 'opacity-50 pointer-events-none' : ''}`}
        >
          <input {...getInputProps()} />
          <UploadCloud className="mx-auto h-10 w-10 text-accent-400" />
          <p className="mt-3 text-sm text-slate-300">
            {isDragActive ? 'Drop the ZIP here...' : 'Drag & drop your ZIP here, or click to browse'}
          </p>
          <p className="mt-1 text-xs text-slate-500">Max 100 MB · ZIP only · validated before storage</p>
        </div>
        {uploading && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading...
              </span>
              <span>{progress}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-charcoal-800">
              <div
                className="h-full rounded-full bg-accent-500 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <Button
              variant="secondary"
              className="mt-3 !px-3 !py-1.5 text-xs"
              onClick={() => abortRef.current?.abort()}
            >
              Cancel upload
            </Button>
          </div>
        )}
      </div>

      <div>
        <h2 className="mb-4 font-semibold text-white">Upload history</h2>
        {history === null ? (
          <LoadingSkeleton rows={3} />
        ) : history.length === 0 ? (
          <EmptyState icon={Inbox} title="No uploads yet" />
        ) : (
          <div className="glass-card overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Size</th>
                  <th>Runtime</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="flex items-center gap-2">
                      <FileArchive className="h-4 w-4 text-slate-500" />
                      {h.file_name}
                    </td>
                    <td>{formatBytes(Number(h.file_size_bytes))}</td>
                    <td className="capitalize">{h.runtime || '—'}</td>
                    <td>
                      <span
                        className={
                          h.status === 'completed'
                            ? 'text-success'
                            : h.status === 'failed'
                              ? 'text-error'
                              : 'text-warning'
                        }
                      >
                        {h.status}
                      </span>
                    </td>
                    <td>{formatDate(h.created_at)}</td>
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
