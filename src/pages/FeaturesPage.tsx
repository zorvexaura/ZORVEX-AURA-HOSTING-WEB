import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Globe, Monitor, Server, ShieldCheck, Terminal, Zap, FileArchive, ArrowRight } from 'lucide-react';

const runtimes = [
  {
    icon: Globe,
    name: 'Python Hosting',
    tag: 'python',
    points: [
      'Automatic detection via requirements.txt or pyproject.toml',
      'Application entry point configuration',
      'Isolated, resource-limited build containers',
      'Start, stop and restart from the dashboard',
    ],
  },
  {
    icon: Server,
    name: 'Node.js Hosting',
    tag: 'nodejs',
    points: [
      'Detected from package.json / package-lock.json',
      'Deterministic installs from your lockfile',
      'Private container image registry',
      'Deployment history with status polling',
    ],
  },
];

const platformFeatures = [
  { icon: Zap, title: 'One-click deployment', text: 'Upload a ZIP archive and the build pipeline validates, containerizes and pushes your app.' },
  { icon: FileArchive, title: 'File Manager', text: 'Per-project file browsing with sizes, dates, search, download and delete — all ownership-verified.' },
  { icon: Terminal, title: 'Live Logs', text: 'Terminal-style console with timestamps, levels, search, auto-scroll, pause and download.' },
  { icon: Monitor, title: 'Project Monitoring', text: 'Real status from the hosting provider: running, stopped, building, deploying, failed or unknown.' },
  { icon: ShieldCheck, title: 'Secure by default', text: 'Private storage, owner-only access, server-side ban enforcement, and no user-supplied shell commands — ever.' },
];

export default function FeaturesPage() {
  return (
    <div className="pt-24">
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16 text-center">
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="section-heading">
          Features
        </motion.h1>
        <p className="mx-auto mt-4 max-w-2xl text-slate-400">
          ZORVEX HOST is a full control plane for application hosting — built for developers who
          want their files, their servers, their control.
        </p>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-16">
        <div className="grid gap-6 lg:grid-cols-2">
          {runtimes.map(({ icon: Icon, name, tag, points }) => (
            <div key={name} className="glass-card p-8">
              <div className="flex items-center gap-4">
                <div className="rounded-xl border border-accent-500/20 bg-accent-500/10 p-3">
                  <Icon className="h-6 w-6 text-accent-400" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-white">{name}</h2>
                  <p className="text-xs uppercase tracking-widest text-slate-500">runtime: {tag}</p>
                </div>
              </div>
              <ul className="mt-6 space-y-3">
                {points.map((p) => (
                  <li key={p} className="flex items-start gap-2.5 text-sm text-slate-300">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-400" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-24">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {platformFeatures.map(({ icon: Icon, title, text }) => (
            <div key={title} className="glass-card p-6 hover:border-accent-500/40 transition-colors">
              <Icon className="h-6 w-6 text-accent-400" />
              <h3 className="mt-4 font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm text-slate-400">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-12 text-center">
          <Link to="/register" className="btn-primary !px-8 !py-3">
            Start deploying <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
