import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, File, FileText, Folder, Search, Trash2 } from 'lucide-react';
import { EmptyState, ErrorState, LoadingSkeleton } from '@/components/Feedback';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Button } from '@/components/Button';
import { toast } from '@/components/ToastNotification';
import { db } from '@/lib/db';
import { formatBytes, formatDate } from '@/lib/format';
import type { ProjectFile } from '@/lib/types';

export default function FileManagerPage() {
  const { id } = useParams<{ id: string }>();
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [folder, setFolder] = useState(''); // current prefix
  const [deleteTarget, setDeleteTarget] = useState<ProjectFile | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    const { data, error: err } = await db
      .from('project_files')
      .select('*')
      .eq('project_id', id)
      .order('path');
    if (err) setError(err.message);
    else setFiles((data ?? []) as ProjectFile[]);
    setLoading(false);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Ownership check happens server-side via RLS; a missing project yields empty list.
  const visible = files.filter((f) => {
    if (query && !f.path.toLowerCase().includes(query.toLowerCase())) return false;
    if (folder) return f.path.startsWith(folder);
    return true;
  });

  // Build folder + file listing for the current prefix
  const folders = new Set<string>();
  const currentFiles: ProjectFile[] = [];
  for (const f of visible) {
    const rest = f.path.startsWith(folder) ? f.path.slice(folder.length) : f.path;
    const slash = rest.indexOf('/');
    if (slash === -1) {
      currentFiles.push(f);
    } else {
      folders.add(folder + rest.slice(0, slash + 1));
    }
  }

  const download = async (f: ProjectFile) => {
    if (!f.storage_key) {
      toast('info', 'File content is stored with the archive; metadata only in dev mode.');
      return;
    }
    const { data, error: err } = await db.storage
      .from('project-uploads')
      .createSignedUrl(f.storage_key, 300);
    if (err || !data) {
      toast('error', 'Could not create download link.');
      return;
    }
    window.open(data.signedUrl, '_blank');
  };

  const doDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    if (deleteTarget.storage_key) {
      await db.storage.from('project-uploads').remove([deleteTarget.storage_key]);
    }
    const { error: delErr } = await db
      .from('project_files')
      .delete()
      .eq('id', deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
    if (delErr) toast('error', delErr.message);
    else {
      toast('success', 'File deleted.');
      load();
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-6">
      <Link to={`/projects/${id}`} className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Back to project
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">File Manager</h1>
          <p className="text-sm text-slate-400">
            {folder ? `Browsing ${folder}` : 'All files in this project.'}
          </p>
        </div>
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            className="input-field pl-9"
            placeholder="Search files..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {folder && (
        <Button variant="secondary" onClick={() => setFolder('')}>
          <ArrowLeft className="h-3.5 w-3.5" /> Root
        </Button>
      )}

      {currentFiles.length === 0 && folders.size === 0 ? (
        <EmptyState
          icon={Folder}
          title="No files found"
          description="Files you upload with your project archive appear here."
        />
      ) : (
        <div className="glass-card overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Name</th>
                <th>Size</th>
                <th>Modified</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {[...folders].map((f) => (
                <tr key={f} className="cursor-pointer hover:bg-charcoal-800/50" onClick={() => setFolder(f)}>
                  <td className="flex items-center gap-2 text-accent-400">
                    <Folder className="h-4 w-4" /> {f.slice(folder.length, -1)}
                  </td>
                  <td>—</td>
                  <td>—</td>
                  <td />
                </tr>
              ))}
              {currentFiles.map((f) => (
                <tr key={f.id}>
                  <td className="flex items-center gap-2 text-slate-200">
                    {f.path.endsWith('.txt') || f.path.endsWith('.md') ? (
                      <FileText className="h-4 w-4 text-slate-500" />
                    ) : (
                      <File className="h-4 w-4 text-slate-500" />
                    )}
                    {f.path.slice(folder.length)}
                  </td>
                  <td>{formatBytes(Number(f.size_bytes))}</td>
                  <td>{formatDate(f.updated_at)}</td>
                  <td className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" className="!px-2.5 !py-1 text-xs" onClick={() => download(f)}>
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="danger" className="!px-2.5 !py-1 text-xs" onClick={() => setDeleteTarget(f)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete file?"
        description={`"${deleteTarget?.path}" will be permanently removed.`}
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={doDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
