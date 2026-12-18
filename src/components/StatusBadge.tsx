import { clsx } from 'clsx';
import { AlertCircle, CheckCircle2, Clock, Loader2, Play, RefreshCw, Server, XCircle, HelpCircle } from 'lucide-react';
import type { ProjectStatus, DeploymentStatus } from '@/lib/types';

const projectStyles: Record<ProjectStatus, { label: string; dot: string; cls: string }> = {
  running: { label: 'Running', dot: 'bg-success', cls: 'text-success border-success/30 bg-success/10' },
  stopped: { label: 'Stopped', dot: 'bg-slate-400', cls: 'text-slate-400 border-slate-500/30 bg-slate-500/10' },
  building: { label: 'Building', dot: 'bg-warning', cls: 'text-warning border-warning/30 bg-warning/10' },
  deploying: { label: 'Deploying', dot: 'bg-accent-400', cls: 'text-accent-400 border-accent-400/30 bg-accent-400/10' },
  restarting: { label: 'Restarting', dot: 'bg-accent-300', cls: 'text-accent-300 border-accent-300/30 bg-accent-300/10' },
  failed: { label: 'Failed', dot: 'bg-error', cls: 'text-error border-error/30 bg-error/10' },
  unknown: { label: 'Unknown', dot: 'bg-slate-500', cls: 'text-slate-500 border-slate-600/30 bg-slate-600/10' },
};

export function StatusBadge({ status, className }: { status: ProjectStatus; className?: string }) {
  const s = projectStyles[status] ?? projectStyles.unknown;
  const spinning = status === 'building' || status === 'deploying' || status === 'restarting';
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        s.cls,
        className
      )}
    >
      {spinning ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : (
        <span className={clsx('h-1.5 w-1.5 rounded-full', s.dot)} />
      )}
      {s.label}
    </span>
  );
}

const deploymentStyles: Record<DeploymentStatus, { label: string; cls: string }> = {
  building: { label: 'Building', cls: 'text-warning border-warning/30 bg-warning/10' },
  deploying: { label: 'Deploying', cls: 'text-accent-400 border-accent-400/30 bg-accent-400/10' },
  live: { label: 'Live', cls: 'text-success border-success/30 bg-success/10' },
  failed: { label: 'Failed', cls: 'text-error border-error/30 bg-error/10' },
  unknown: { label: 'Unknown', cls: 'text-slate-500 border-slate-600/30 bg-slate-600/10' },
};

export function DeploymentBadge({ status, className }: { status: DeploymentStatus; className?: string }) {
  const s = deploymentStyles[status] ?? deploymentStyles.unknown;
  return (
    <span className={clsx('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium', s.cls, className)}>
      {s.label}
    </span>
  );
}
