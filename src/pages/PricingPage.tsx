import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';

const included = [
  'Python & Node.js hosting',
  'ZIP upload & one-click deploy',
  'Live log console',
  'File manager',
  'Deployment history',
  'Private, per-user storage',
];

const limits = [
  { label: 'Projects', value: '3' },
  { label: 'Storage', value: '512 MB' },
  { label: 'Upload size', value: '100 MB' },
];

export default function PricingPage() {
  return (
    <div className="pt-24">
      <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <p className="eyebrow justify-center">Pricing</p>
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="section-heading mt-4">
          Free. No credit card.
        </motion.h1>
        <p className="mx-auto mt-4 max-w-xl text-slate-400">
          ZORVEX HOST is free to use. Create an account, upload your ZIP and deploy. There are no paid plans and no hidden charges.
        </p>
      </section>

      <section className="mx-auto max-w-xl px-4 pb-24 sm:px-6">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass-card neon-border p-8 sm:p-10">
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl font-semibold text-white">Free</h2>
            <p className="flex items-baseline gap-1">
              <span className="font-display text-5xl font-bold tracking-tight text-white">$0</span>
              <span className="text-sm text-slate-500">forever</span>
            </p>
          </div>

          <ul className="mt-8 space-y-3">
            {included.map((f) => (
              <li key={f} className="flex items-center gap-3 text-sm text-slate-300">
                <Check className="h-4 w-4 shrink-0 text-accent-300" strokeWidth={3} />
                {f}
              </li>
            ))}
          </ul>

          <div className="mt-8 grid grid-cols-3 divide-x divide-white/[0.08] rounded-xl border border-white/[0.08] bg-white/[0.03]">
            {limits.map(({ label, value }) => (
              <div key={label} className="px-4 py-4 text-center">
                <p className="font-display text-lg font-bold text-white">{value}</p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-slate-500">{label}</p>
              </div>
            ))}
          </div>

          <Link to="/register" className="btn-primary mt-8 w-full !py-3.5">
            Create free account <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>
      </section>
    </div>
  );
}
