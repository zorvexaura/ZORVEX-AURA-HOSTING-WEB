import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Globe } from 'lucide-react';

export default function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-charcoal-950 px-4 py-12">
      <div className="pointer-events-none absolute top-0 left-1/2 h-[400px] w-[700px] -translate-x-1/2 rounded-full bg-accent-500/10 blur-[120px]" />
      <div className="relative w-full max-w-md">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-500/15 border border-accent-500/30">
            <Globe className="h-4.5 w-4.5 text-accent-400" />
          </div>
          <span className="font-display text-lg font-bold text-white tracking-wide">ZORVEX HOST</span>
        </Link>
        <div className="glass-card neon-border p-8">
          <h1 className="text-2xl font-bold text-white">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-400">{subtitle}</p>
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </div>
  );
}
