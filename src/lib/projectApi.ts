import { db } from '@/lib/db';
import { API_BASE } from '@/lib/firebase';
import { toast } from '@/components/ToastNotification';
import type { Project } from '@/lib/types';

/**
 * Calls the backend API function for a project control operation.
 * Real network call to the deployed edge function - no mocked responses.
 */
export async function projectAction(
  projectId: string,
  action: 'deploy' | 'start' | 'stop' | 'restart' | 'status'
): Promise<{ ok: boolean; data?: Record<string, unknown>; error?: string }> {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return { ok: false, error: 'Not signed in' };

  const url = `${API_BASE}/projects/${projectId}/${action}`;
  try {
    const resp = await fetch(url, {
      method: action === 'status' ? 'GET' : 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
    });
    const body = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return { ok: false, error: typeof body.error === 'string' ? body.error : `Request failed (${resp.status})` };
    }
    return { ok: true, data: body };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export async function deleteProject(projectId: string): Promise<{ ok: boolean; error?: string }> {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return { ok: false, error: 'Not signed in' };

  const url = `${API_BASE}/projects/${projectId}`;
  try {
    const resp = await fetch(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    const body = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return { ok: false, error: typeof body.error === 'string' ? body.error : `Request failed (${resp.status})` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export async function createProject(
  name: string,
  runtime: 'python' | 'nodejs'
): Promise<{ ok: boolean; project?: Project; error?: string }> {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return { ok: false, error: 'Not signed in' };

  const url = `${API_BASE}/projects`;
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, runtime }),
    });
    const body = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return { ok: false, error: typeof body.error === 'string' ? body.error : `Request failed (${resp.status})` };
    }
    return { ok: true, project: body.project };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

/** Detect runtime from files inside an (unzipped) listing of names. */
export function detectRuntime(fileNames: string[]): 'python' | 'nodejs' | null {
  const lower = fileNames.map((n) => n.toLowerCase());
  if (lower.some((n) => n === 'package.json' || n === 'package-lock.json')) return 'nodejs';
  if (lower.some((n) => n === 'requirements.txt' || n === 'pyproject.toml')) return 'python';
  return null;
}

export function useProjectActions(reload: () => void) {
  const run = async (project: Project, action: 'start' | 'stop' | 'restart' | 'deploy') => {
    toast('info', `${action.charAt(0).toUpperCase() + action.slice(1)}ing ${project.name}...`);
    const res = await projectAction(project.id, action);
    if (res.ok) {
      toast('success', `${project.name}: ${action} accepted.`);
    } else {
      toast('error', `${project.name}: ${res.error}`);
    }
    reload();
  };
  return run;
}
