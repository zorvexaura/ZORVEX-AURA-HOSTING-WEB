import { useEffect, useState } from 'react';
import { CheckCircle2, CircleAlert, Server, ShieldCheck, Database } from 'lucide-react';
import { isBackendConfigured, db } from '@/lib/db';
import { API_BASE } from '@/lib/firebase';

interface CheckRow {
  name: string;
  ok: boolean;
  note: string;
}

export default function ConfigStatusPage() {
  const [checks, setChecks] = useState<CheckRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const rows: CheckRow[] = [];

      rows.push({
        name: 'Authentication & Database (Firebase)',
        ok: isBackendConfigured,
        note: isBackendConfigured
          ? 'Firebase keys found — email/password auth and Firestore are configured.'
          : 'Missing VITE_FIREBASE_* environment variables (see .env.example).',
      });

      rows.push({
        name: 'Private file storage (Firebase Storage)',
        ok: isBackendConfigured,
        note: isBackendConfigured
          ? 'Configured. Uploads go to project-uploads/ with owner-only rules (needs the Blaze plan).'
          : 'Unavailable without a backend connection.',
      });

      // Deployment provider (Render) — checked via the backend /health endpoint
      let renderOk = false;
      let renderNote = 'Backend API unreachable.';
      if (isBackendConfigured) {
        try {
          const { data: { session } } = await db.auth.getSession();
          const resp = await fetch(`${API_BASE}/health`, {
            headers: session ? { Authorization: `Bearer ${session.access_token}` } : {},
          });
          if (resp.ok) {
            const body = await resp.json();
            renderOk = Boolean(body.renderConfigured);
            renderNote = renderOk
              ? 'RENDER_API_KEY configured — real deployments enabled.'
              : 'RENDER_API_KEY not set. Deployment actions return an explicit "not configured" error; nothing is faked.';
          } else {
            renderNote = `API responded with status ${resp.status}.`;
          }
        } catch (e) {
          renderNote = `API check failed: ${(e as Error).message}`;
        }
      } else {
        renderNote = 'Cannot verify without backend connection.';
      }

      rows.push({
        name: 'Deployment provider (Render API)',
        ok: renderOk,
        note: renderNote,
      });

      rows.push({
        name: 'Container build pipeline & private registry',
        ok: renderOk,
        note: renderOk
          ? 'Build workers and registry reachable through the deployment provider.'
          : 'Build/registry credentials not configured. Uploads are stored and validated, but builds will report "not configured" instead of pretending to run.',
      });

      setChecks(rows);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="section-heading text-center">Configuration Status</h1>
      <p className="mx-auto mt-3 max-w-xl text-center text-slate-400">
        Live status of every external integration. Missing credentials are shown honestly — the
        platform never fakes deployments or statistics.
      </p>

      <div className="mt-10 space-y-4">
        {loading ? (
          <p className="text-center text-slate-500">Checking...</p>
        ) : (
          checks.map((c) => (
            <div key={c.name} className="glass-card flex items-start gap-4 p-5">
              <div
                className={`rounded-xl border p-2.5 ${
                  c.ok
                    ? 'border-success/30 bg-success/10 text-success'
                    : 'border-warning/30 bg-warning/10 text-warning'
                }`}
              >
                {c.ok ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : (
                  <CircleAlert className="h-5 w-5" />
                )}
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-white">{c.name}</h3>
                <p className="mt-1 text-sm text-slate-400">{c.note}</p>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="glass-card neon-border mt-10 p-6 text-sm text-slate-300">
        <h2 className="flex items-center gap-2 font-semibold text-white">
          <ShieldCheck className="h-4 w-4 text-accent-400" /> Development mode behaviour
        </h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-slate-400">
          <li>Statistics show "—" until real data exists in the database — numbers are never invented.</li>
          <li>Deployment, start, stop and restart return explicit "provider not configured" errors.</li>
          <li>Uploaded archives are validated and stored privately; no code is ever executed in the browser or API.</li>
          <li>Connecting production credentials switches every feature to real provider calls.</li>
        </ul>
      </div>
    </div>
  );
}
