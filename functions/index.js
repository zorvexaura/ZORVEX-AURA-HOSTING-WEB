/**
 * ZORVEX HOST API — Firebase Cloud Function (2nd gen).
 *
 * Handles the operations that must be trusted server-side: project creation
 * with quota checks, deletion, Render deploy/start/stop/restart, status, and
 * admin ban/unban. Everything else the web app does directly with Firestore and
 * Storage under firestore.rules / storage.rules.
 *
 * Routes (with the Hosting rewrite they live under /api):
 *   GET    /health
 *   GET    /user/profile
 *   GET    /projects          POST /projects
 *   DELETE /projects/:id
 *   POST   /projects/:id/{upload|deploy|start|stop|restart}
 *   GET    /projects/:id/{status|logs|files}
 *   GET    /admin/users       POST /admin/users/:id/{ban|unban}
 *   GET    /admin/analytics
 */
import { onRequest } from 'firebase-functions/v2/https';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';

initializeApp();
const db = getFirestore();

const ID = '([A-Za-z0-9_-]{10,40})';
const now = () => new Date().toISOString();

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const renderKey = () => process.env.RENDER_API_KEY || '';

async function render(path, init = {}) {
  return fetch(`https://api.render.com/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${renderKey()}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
}

function notConfigured(proj) {
  if (!renderKey()) throw new HttpError(503, 'Deployment provider not configured.');
  if (!proj.provider_service_id) throw new HttpError(503, 'No provider service attached to this project.');
}

async function getOwnedProject(projectId, uid) {
  const snap = await db.collection('projects').doc(projectId).get();
  if (!snap.exists || snap.data().user_id !== uid) throw new HttpError(404, 'Project not found');
  return { id: snap.id, ...snap.data() };
}

async function queryByUser(collection, uid, projectId) {
  let q = db.collection(collection).where('user_id', '==', uid);
  if (projectId) q = q.where('project_id', '==', projectId);
  const snap = await q.get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

async function deleteWhere(collection, field, value) {
  const snap = await db.collection(collection).where(field, '==', value).get();
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = db.batch();
    snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
}

async function route(req, user, profile) {
  const path = req.path.replace(/^\/api/, '') || '/';
  const method = req.method;
  const uid = user.uid;

  if (path === '/health' && method === 'GET') {
    return { body: { status: 'ok', user: uid, banned: false, renderConfigured: Boolean(renderKey()) } };
  }

  if (path === '/user/profile' && method === 'GET') return { body: { profile } };

  // ── projects collection ──
  if (path === '/projects' && method === 'GET') {
    const projects = await queryByUser('projects', uid);
    projects.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    return { body: { projects } };
  }

  if (path === '/projects' && method === 'POST') {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const runtime = req.body?.runtime;
    if (!name || name.length > 80) throw new HttpError(400, 'Invalid project name');
    if (runtime !== 'python' && runtime !== 'nodejs') throw new HttpError(400, 'Invalid runtime');

    const count = (await db.collection('projects').where('user_id', '==', uid).count().get()).data().count;
    if (count >= profile.max_projects) {
      throw new HttpError(403, `Project limit reached (${profile.max_projects})`);
    }

    const ref = db.collection('projects').doc();
    const project = {
      id: ref.id,
      user_id: uid,
      name,
      runtime,
      status: 'stopped',
      deployment_url: '',
      provider_service_id: '',
      provider_deployment_id: '',
      storage_used_bytes: 0,
      created_at: now(),
      updated_at: now(),
    };
    await ref.set(project);
    await db.collection('activity_logs').add({
      user_id: uid,
      action: 'project.create',
      details: { project_id: ref.id, name },
      created_at: now(),
    });
    return { status: 201, body: { project } };
  }

  // ── single project ──
  let m = path.match(new RegExp(`^/projects/${ID}$`));
  if (m && method === 'DELETE') {
    const proj = await getOwnedProject(m[1], uid);

    let providerDeleted = false;
    if (proj.provider_service_id && renderKey()) {
      try {
        const resp = await render(`/services/${proj.provider_service_id}`, { method: 'DELETE' });
        providerDeleted = resp.ok || resp.status === 404;
      } catch {
        throw new HttpError(502, 'Provider delete failed; project kept');
      }
      if (!providerDeleted) throw new HttpError(502, 'Provider delete failed; project kept');
    }

    for (const c of ['deployments', 'project_files', 'project_logs', 'upload_history']) {
      await deleteWhere(c, 'project_id', proj.id);
    }
    await getStorage().bucket().deleteFiles({ prefix: `project-uploads/${proj.id}/` }).catch(() => undefined);
    await db.collection('projects').doc(proj.id).delete();
    await db.collection('activity_logs').add({
      user_id: uid,
      action: 'project.delete',
      details: { project_id: proj.id },
      created_at: now(),
    });
    return { body: { deleted: true, providerDeleted } };
  }

  m = path.match(new RegExp(`^/projects/${ID}/(upload|deploy|start|stop|restart|files|logs|status)$`));
  if (m) {
    const [, projectId, action] = m;
    const proj = await getOwnedProject(projectId, uid);
    const projRef = db.collection('projects').doc(projectId);

    if (action === 'upload' && method === 'POST') {
      const fileName = typeof req.body?.file_name === 'string' ? req.body.file_name : '';
      const size = Number(req.body?.file_size_bytes);
      if (!fileName || !Number.isFinite(size) || size <= 0) throw new HttpError(400, 'Invalid upload metadata');
      if (size > 100 * 1024 * 1024) throw new HttpError(413, 'Archive exceeds 100 MB limit');
      return { body: { accepted: true, note: 'Upload the archive to Firebase Storage with your signed-in session.' } };
    }

    if (action === 'deploy' && method === 'POST') {
      if (!renderKey()) {
        throw new HttpError(
          503,
          'Deployment provider not configured. Set RENDER_API_KEY in functions/.env to enable real deployments. No deployment was started.'
        );
      }
      if (!proj.provider_service_id) {
        throw new HttpError(
          409,
          'No provider service exists for this project yet. The build worker must create the container image before Render hosting is attached.'
        );
      }
      const resp = await render(`/services/${proj.provider_service_id}/deploys`, { method: 'POST', body: '{}' });
      const payload = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new HttpError(502, `Provider deploy failed (${resp.status}): ${payload?.message ?? 'unknown error'}`);
      await projRef.update({ status: 'deploying', provider_deployment_id: payload.id ?? '', updated_at: now() });
      const dep = db.collection('deployments').doc();
      await dep.set({
        id: dep.id,
        project_id: projectId,
        user_id: uid,
        status: 'deploying',
        provider_deployment_id: payload.id ?? '',
        commit_message: '',
        log_excerpt: '',
        error_message: '',
        created_at: now(),
        finished_at: null,
      });
      return { body: { deployment: payload } };
    }

    if (action === 'start' && method === 'POST') {
      notConfigured(proj);
      const resp = await render(`/services/${proj.provider_service_id}/resume`, { method: 'POST' });
      if (!resp.ok) throw new HttpError(502, `Provider start failed (${resp.status})`);
      await projRef.update({ status: 'running', updated_at: now() });
      return { body: { status: 'running' } };
    }

    if (action === 'stop' && method === 'POST') {
      notConfigured(proj);
      const resp = await render(`/services/${proj.provider_service_id}/suspend`, { method: 'POST' });
      if (!resp.ok) throw new HttpError(502, `Provider stop failed (${resp.status})`);
      await projRef.update({ status: 'stopped', updated_at: now() });
      return { body: { status: 'stopped' } };
    }

    if (action === 'restart' && method === 'POST') {
      notConfigured(proj);
      const resp = await render(`/services/${proj.provider_service_id}/restart`, { method: 'POST' });
      if (!resp.ok) throw new HttpError(502, `Provider restart failed (${resp.status})`);
      await projRef.update({ status: 'restarting', updated_at: now() });
      return { body: { status: 'restarting' } };
    }

    if (action === 'status' && method === 'GET') {
      if (!renderKey() || !proj.provider_service_id) {
        return { body: { status: proj.status, source: 'database', providerConfigured: Boolean(renderKey()) } };
      }
      const resp = await render(`/services/${proj.provider_service_id}`);
      if (!resp.ok) return { body: { status: 'unknown', source: 'provider-error' } };
      const svc = await resp.json();
      const status = svc?.suspended === 'suspended' ? 'stopped' : 'running';
      await projRef.update({ status, updated_at: now() });
      return { body: { status, source: 'provider' } };
    }

    if (action === 'logs' && method === 'GET') {
      const limit = Math.min(Number(req.query.limit ?? 200) || 200, 500);
      const logs = await queryByUser('project_logs', uid, projectId);
      logs.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
      return { body: { logs: logs.slice(0, limit) } };
    }

    if (action === 'files' && method === 'GET') {
      const files = await queryByUser('project_files', uid, projectId);
      files.sort((a, b) => (a.path < b.path ? -1 : 1));
      return { body: { files } };
    }
  }

  // ── admin ──
  if (path.startsWith('/admin')) {
    if (profile.role !== 'admin') throw new HttpError(403, 'Admin access required');

    if (path === '/admin/users' && method === 'GET') {
      const snap = await db.collection('users').get();
      return { body: { users: snap.docs.map((d) => d.data()) } };
    }

    m = path.match(new RegExp(`^/admin/users/${ID}/(ban|unban)$`));
    if (m && method === 'POST') {
      const [, targetId, verb] = m;
      if (targetId === uid) throw new HttpError(400, 'You cannot ban yourself');
      const ref = db.collection('users').doc(targetId);
      if (!(await ref.get()).exists) throw new HttpError(404, 'User not found');
      const banned = verb === 'ban';
      await ref.update({ banned, updated_at: now() });
      // Hard enforcement: disable sign-in and drop existing sessions when banning.
      await getAuth().updateUser(targetId, { disabled: banned }).catch(() => undefined);
      if (banned) await getAuth().revokeRefreshTokens(targetId).catch(() => undefined);
      await db.collection('admin_logs').add({
        admin_id: uid,
        action: verb,
        target_user_id: targetId,
        details: {},
        created_at: now(),
      });
      return { body: { target: targetId, banned } };
    }

    if (path === '/admin/analytics' && method === 'GET') {
      const snap = await db.collection('analytics_daily').get();
      const daily = snap.docs.map((d) => d.data()).sort((a, b) => (a.date < b.date ? -1 : 1));
      return { body: { daily } };
    }
  }

  throw new HttpError(404, 'Not found');
}

export const api = onRequest({ cors: true, maxInstances: 5, timeoutSeconds: 60 }, async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }
  try {
    const header = req.get('Authorization') || '';
    if (!header.startsWith('Bearer ')) throw new HttpError(401, 'Missing authorization');

    let user;
    try {
      user = await getAuth().verifyIdToken(header.slice(7), true);
    } catch {
      throw new HttpError(401, 'Invalid or expired token');
    }

    const profileSnap = await db.collection('users').doc(user.uid).get();
    if (!profileSnap.exists) throw new HttpError(403, 'Profile not found');
    const profile = profileSnap.data();
    if (profile.banned) throw new HttpError(403, 'Account banned');

    const result = await route(req, user, profile);
    res.status(result.status ?? 200).json(result.body);
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    res.status(status).json({ error: err instanceof Error ? err.message : 'Internal error' });
  }
});
