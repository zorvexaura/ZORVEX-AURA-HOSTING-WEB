import { formatBytes } from '@/lib/format';

interface StorageBarProps {
  usedBytes: number;
  quotaBytes: number;
}

export default function StorageBar({ usedBytes, quotaBytes }: StorageBarProps) {
  const pct = quotaBytes > 0 ? Math.min(100, (usedBytes / quotaBytes) * 100) : 0;
  const barColor = pct >= 90 ? 'bg-error' : pct >= 70 ? 'bg-warning' : 'bg-accent-500';
  return (
    <div>
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{formatBytes(usedBytes)} used</span>
        <span>{formatBytes(quotaBytes)} quota</span>
      </div>
      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-charcoal-800">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
