import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Check,
  ChevronDown,
  FileArchive,
  FolderTree,
  Lock,
  Rocket,
  ServerCog,
  ShieldCheck,
  Terminal,
  UploadCloud,
} from 'lucide-react';
import { db, isBackendConfigured } from '@/lib/db';

/* ───────────────────────── live (honest) stats ───────────────────────── */

interface PublicStats {
  users: number | null;
  projects: number | null;
  running: number | null;
}

function usePublicStats() {
  const [stats, setStats] = useState<PublicStats>({ users: null, projects: null, running: null });

  useEffect(() => {
    if (!isBackendConfigured) return;
    (async () => {
      const [usersRes, projectsRes, runningRes] = await Promise.all([
        db.from('users').select('id', { count: 'exact', head: true }),
        db.from('projects').select('id', { count: 'exact', head: true }),
        db.from('projects').select('id', { count: 'exact', head: true }).eq('status', 'running'),
      ]);
      setStats({ users: usersRes.count, projects: projectsRes.count, running: runningRes.count });
    })();
  }, []);

  return { stats, configured: isBackendConfigured };
}

/* ───────────────────────── static content ───────────────────────── */

const stack = [
  'Python 3',
  'Node.js',
  'requirements.txt',
  'package.json',
  'pyproject.toml',
  'ZIP upload',
  'Private storage',
  'Live logs',
  'Isolated builds',
  'Row-level security',
];

const steps = [
  {
    icon: UploadCloud,
    title: 'Upload your ZIP',
    text: 'Drag in your project archive. We verify the real ZIP signature and size before anything is stored.',
  },
  {
    icon: ServerCog,
    title: 'Build & deploy',
    text: 'The runtime is detected from your files and built in an isolated, resource-limited environment.',
  },
  {
    icon: Activity,
    title: 'Watch it run',
    text: 'Follow status and live logs from the console, then start, stop or restart whenever you need.',
  },
];

const freeIncludes = [
  'Python & Node.js hosting',
  'ZIP upload & one-click deploy',
  'Live log console',
  'File manager',
  'Deployment history',
  'Private, per-user storage',
];

const faqs = [
  {
    q: 'Which languages can I deploy?',
    a: 'Python (requirements.txt or pyproject.toml) and Node.js (package.json). The runtime is detected from the files in your ZIP.',
  },
  {
    q: 'What is the upload limit?',
    a: 'Archives up to 100 MB are accepted. Every upload is checked for a genuine ZIP signature and is never executed on the API server.',
  },
  {
    q: 'Are my files private?',
    a: 'Yes. Storage is private by default and namespaced per user, and access rules are enforced server-side with row-level security.',
  },
  {
    q: 'Do you show fake success messages?',
    a: 'Never. If a provider is not configured you get a clear error, and platform numbers show "—" until real data exists.',
  },
];

/* ───────────────────────── hero console mockup ───────────────────────── */

type Tone = 'dim' | 'ok' | 'info' | 'plain';

const consoleLines: { text: string; tone: Tone }[] = [
  { text: '$ zorvex deploy ./my-bot.zip', tone: 'plain' },
  { text: '✓ Archive verified (ZIP signature ok)', tone: 'ok' },
  { text: '✓ Runtime detected: python (requirements.txt)', tone: 'ok' },
  { text: '→ Building in isolated container…', tone: 'info' },
  { text: '✓ Dependencies installed', tone: 'ok' },
  { text: '→ Starting service', tone: 'info' },
  { text: '● Status: running', tone: 'ok' },
];

const toneClass: Record<Tone, string> = {
  dim: 'text-slate-600',
  ok: 'text-success',
  info: 'text-accent-300',
  plain: 'text-slate-200',
};

function DeployConsole() {
  return (
    <div className="relative">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-accent-500/20 blur-3xl" />
      <div className="window">
        <div className="window-bar">
          <span className="window-dot" />
          <span className="window-dot" />
          <span className="window-dot" />
          <span className="ml-3 flex-1 truncate rounded-md bg-white/[0.04] px-3 py-1 text-center font-mono text-[11px] text-slate-500">
            console · my-bot
          </span>
        </div>
        <div className="space-y-2.5 p-5 font-mono text-[12.5px] leading-6 sm:p-6">
          {consoleLines.map((line, i) => (
            <motion.div
              key={line.text}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 + i * 0.45, duration: 0.35 }}
              className={toneClass[line.tone]}
            >
              {line.text}
            </motion.div>
          ))}
          <div className="flex items-center gap-1 pt-1 text-slate-500">
            <span>$</span>
            <span className="h-4 w-2 animate-blink bg-accent-300/80" />
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-white/[0.07] bg-white/[0.02] px-5 py-3 text-[10px] uppercase tracking-[0.2em] text-slate-600">
          <span>Example deployment</span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-success" /> live logs
          </span>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── small pieces ───────────────────────── */

function SectionHead({ eyebrow, title, text, center = false }: { eyebrow: string; title: string; text?: string; center?: boolean }) {
  return (
    <div className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p className={`eyebrow ${center ? 'justify-center' : ''}`}>{eyebrow}</p>
      <h2 className="section-heading mt-4">{title}</h2>
      {text && <p className="mt-4 text-base leading-7 text-slate-400">{text}</p>}
    </div>
  );
}

const reveal = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-60px' },
  transition: { duration: 0.5 },
};

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="px-6 py-7">
      <p className="font-display text-4xl font-bold tracking-tight text-white">{value}</p>
      <p className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">{label}</p>
    </div>
  );
}

/* ───────────────────────── page ───────────────────────── */

export default function LandingPage() {
  const { stats, configured } = usePublicStats();
  const show = (n: number | null) => (configured && n !== null ? String(n) : '—');

  return (
    <div className="relative overflow-hidden">
      {/* ── Hero ── */}
      <section className="relative">
        <div className="hero-grid pointer-events-none absolute inset-x-0 top-0 h-[44rem]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-36 sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:gap-12 lg:pb-28 lg:pt-44">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1.5 pl-2 pr-4 text-xs text-slate-300">
              <span className="rounded-full bg-accent-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-accent-300">New</span>
              Python &amp; Node.js hosting from a ZIP
            </span>
            <h1 className="mt-7 text-5xl font-extrabold leading-[0.98] text-white sm:text-6xl lg:text-[4.5rem]" style={{ letterSpacing: '-0.04em' }}>
              Host your apps.
              <span className="text-gradient-accent mt-1 block">Keep full control.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-slate-400 sm:text-lg">
              Upload a ZIP, deploy in one click and manage files, logs and status from a single, clean dashboard — built for developers who want speed without giving up ownership.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link to="/register" className="btn-primary !px-6 !py-3.5">
                Start for free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/docs" className="btn-secondary !px-6 !py-3.5">
                Read the docs
              </Link>
            </div>
            <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-slate-500">
              {['Private by default', 'No fake deployments', 'Owner-only access'].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-success" strokeWidth={3} /> {t}
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.15 }}>
            <DeployConsole />
          </motion.div>
        </div>
      </section>

      {/* ── Tech marquee ── */}
      <section aria-label="Supported stack" className="border-y border-white/[0.06] bg-white/[0.015] py-5">
        <div className="marquee-mask overflow-hidden">
          <div className="flex w-max animate-marquee gap-12 whitespace-nowrap">
            {[...stack, ...stack].map((item, i) => (
              <span key={i} className="flex items-center gap-12 font-mono text-xs uppercase tracking-[0.22em] text-slate-500">
                {item}
                <span className="h-1 w-1 rounded-full bg-accent-400/60" />
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
        <div className="glass-card grid divide-y divide-white/[0.07] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <Stat value={show(stats.users)} label="Registered users" />
          <Stat value={show(stats.projects)} label="Projects created" />
          <Stat value={show(stats.running)} label="Running now" />
        </div>
        {!configured && (
          <p className="mt-3 text-center text-[11px] text-warning/80">Development mode — live platform numbers appear once the backend is connected.</p>
        )}
      </section>

      {/* ── Bento features ── */}
      <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:py-32">
        <SectionHead eyebrow="Platform" title="Everything between a ZIP and a running app." text="One workspace for uploading, deploying and operating your projects — nothing bolted on, nothing hidden." />

        <div className="mt-14 grid gap-4 md:grid-cols-6">
          <motion.div {...reveal} className="glass-card group overflow-hidden p-7 md:col-span-4">
            <div className="flex items-center gap-3">
              <span className="rounded-xl border border-accent-500/25 bg-accent-500/10 p-2.5 text-accent-300"><Rocket className="h-5 w-5" /></span>
              <h3 className="text-xl font-semibold text-white">One-click deployment</h3>
            </div>
            <p className="mt-3 max-w-lg text-sm leading-6 text-slate-400">
              Pick a runtime, press deploy. Build workers run in isolated, resource-limited containers and the status you see is the real status from the provider.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 font-mono text-[11px]">
              {['upload', 'verify', 'build', 'deploy', 'running'].map((s, i, arr) => (
                <span key={s} className="flex items-center gap-2">
                  <span className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-slate-300">{s}</span>
                  {i < arr.length - 1 && <ArrowRight className="h-3 w-3 text-slate-600" />}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div {...reveal} className="glass-card p-7 md:col-span-2">
            <span className="inline-flex rounded-xl border border-accent-500/25 bg-accent-500/10 p-2.5 text-accent-300"><Terminal className="h-5 w-5" /></span>
            <h3 className="mt-5 text-lg font-semibold text-white">Live logs</h3>
            <p className="mt-2 text-sm leading-6 text-slate-400">Searchable terminal console with pause and download. Secrets are masked automatically.</p>
          </motion.div>

          <motion.div {...reveal} className="glass-card p-7 md:col-span-2">
            <span className="inline-flex rounded-xl border border-accent-500/25 bg-accent-500/10 p-2.5 text-accent-300"><FolderTree className="h-5 w-5" /></span>
            <h3 className="mt-5 text-lg font-semibold text-white">File manager</h3>
            <p className="mt-2 text-sm leading-6 text-slate-400">Browse, download and remove project files through ownership-verified storage.</p>
          </motion.div>

          <motion.div {...reveal} className="glass-card p-7 md:col-span-2">
            <span className="inline-flex rounded-xl border border-accent-500/25 bg-accent-500/10 p-2.5 text-accent-300"><FileArchive className="h-5 w-5" /></span>
            <h3 className="mt-5 text-lg font-semibold text-white">Python &amp; Node.js</h3>
            <p className="mt-2 text-sm leading-6 text-slate-400">Runtime detection from requirements.txt, pyproject.toml or package.json.</p>
          </motion.div>

          <motion.div {...reveal} className="glass-card p-7 md:col-span-2">
            <span className="inline-flex rounded-xl border border-accent-500/25 bg-accent-500/10 p-2.5 text-accent-300"><ShieldCheck className="h-5 w-5" /></span>
            <h3 className="mt-5 text-lg font-semibold text-white">Secure by default</h3>
            <p className="mt-2 text-sm leading-6 text-slate-400">Private storage, row-level security and server-side ban enforcement on every request.</p>
          </motion.div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="border-y border-white/[0.06] bg-white/[0.015]">
        <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:py-28">
          <SectionHead center eyebrow="How it works" title="Three steps. No server wrangling." />
          <div className="relative mt-16 grid gap-6 md:grid-cols-3">
            <div className="pointer-events-none absolute left-[16%] right-[16%] top-7 hidden h-px bg-gradient-to-r from-transparent via-accent-400/40 to-transparent md:block" />
            {steps.map(({ icon: Icon, title, text }, i) => (
              <motion.div key={title} {...reveal} transition={{ duration: 0.5, delay: i * 0.08 }} className="relative text-center">
                <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-accent-400/30 bg-charcoal-900 text-accent-300 shadow-glow-sm">
                  <Icon className="h-6 w-6" />
                  <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-accent-500 text-[10px] font-bold text-white">{i + 1}</span>
                </div>
                <h3 className="mt-6 text-lg font-semibold text-white">{title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-slate-400">{text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Security band ── */}
      <section className="mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:py-32">
        <div className="glass-card grid items-center gap-10 overflow-hidden p-8 sm:p-12 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Security</p>
            <h2 className="section-heading mt-4">Built so your data stays yours.</h2>
            <p className="mt-4 text-base leading-7 text-slate-400">
              Every table has row-level security, storage is private and namespaced per user, and uploads are validated but never executed on our API.
            </p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {[
              'Row-level security everywhere',
              'Private, per-user storage',
              'Server-checked roles & bans',
              'Secrets masked in logs',
            ].map((t) => (
              <li key={t} className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3.5 text-sm text-slate-200">
                <Lock className="h-4 w-4 shrink-0 text-accent-300" /> {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6 lg:pb-32">
        <SectionHead center eyebrow="Pricing" title="Free. No credit card." text="ZORVEX HOST is free to use. No paid plans, no hidden charges." />
        <motion.div {...reveal} className="glass-card neon-border mx-auto mt-14 max-w-xl p-8 sm:p-10">
          <div className="flex items-baseline justify-between">
            <h3 className="text-xl font-semibold text-white">Free</h3>
            <p className="flex items-baseline gap-1">
              <span className="font-display text-5xl font-bold tracking-tight text-white">$0</span>
              <span className="text-sm text-slate-500">forever</span>
            </p>
          </div>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {freeIncludes.map((f) => (
              <li key={f} className="flex items-center gap-2.5 text-sm text-slate-300">
                <Check className="h-4 w-4 shrink-0 text-accent-300" strokeWidth={3} /> {f}
              </li>
            ))}
          </ul>
          <Link to="/register" className="btn-primary mt-8 w-full !py-3.5">
            Create free account <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>
      </section>

      {/* ── FAQ ── */}
      <section className="mx-auto max-w-3xl px-4 pb-24 sm:px-6 lg:pb-32">
        <SectionHead center eyebrow="FAQ" title="Questions, answered." />
        <div className="mt-12 space-y-3">
          {faqs.map(({ q, a }) => (
            <details key={q} className="glass-card group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium text-white">
                {q}
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-6 text-slate-400">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-accent-400/25 bg-charcoal-900 px-6 py-16 text-center sm:px-12">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(79,130,245,0.28),transparent_65%)]" />
          <div className="relative">
            <h2 className="section-heading mx-auto max-w-2xl">Ready to put your project online?</h2>
            <p className="mx-auto mt-4 max-w-lg text-slate-400">Create a free account and deploy your first ZIP in minutes.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/register" className="btn-primary !px-7 !py-3.5">
                Create free account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/contact" className="btn-secondary !px-7 !py-3.5">
                Talk to us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
