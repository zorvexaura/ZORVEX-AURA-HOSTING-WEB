import type { LucideIcon } from 'lucide-react';
import { clsx } from 'clsx';

interface DashboardCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  tone?: 'accent' | 'success' | 'warning' | 'error' | 'neutral';
  hint?: string;
}

const tones = {
  accent: 'text-accent-400 bg-accent-500/10 border-accent-500/20',
  success: 'text-success bg-success/10 border-success/20',
  warning: 'text-warning bg-warning/10 border-warning/20',
  error: 'text-error bg-error/10 border-error/20',
  neutral: 'text-slate-400 bg-charcoal-800 border-charcoal-600',
};

export default function DashboardCard({ title, value, icon: Icon, tone = 'neutral', hint }: DashboardCardProps) {
  return (
    <div className="glass-card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-400">{title}</p>
          <p className="mt-1 text-2xl font-bold text-white font-display">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        <div className={clsx('rounded-xl border p-2.5', tones[tone])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
