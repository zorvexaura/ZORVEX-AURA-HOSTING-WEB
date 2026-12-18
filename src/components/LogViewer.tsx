import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Pause, Play, Search, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';
import type { ProjectLog } from '@/lib/types';
import { Button } from './Button';

interface LogViewerProps {
  logs: ProjectLog[];
  onClear?: () => void;
  emptyHint?: string;
}

const levelCls = {
  info: 'text-slate-300',
  warn: 'text-warning',
  error: 'text-error',
};

const levelTagCls = {
  info: 'text-accent-400',
  warn: 'text-warning',
  error: 'text-error',
};

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour12: false });
}

export default function LogViewer({ logs, onClear, emptyHint }: LogViewerProps) {
  const [query, setQuery] = useState('');
  const [paused, setPaused] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(
    () => (query ? logs.filter((l) => l.message.toLowerCase().includes(query.toLowerCase())) : logs),
    [logs, query]
  );

  useEffect(() => {
    if (autoScroll && !paused && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [filtered.length, autoScroll, paused]);

  const download = () => {
    const text = logs
      .map((l) => `[${fmtTime(l.created_at)}] [${l.level.toUpperCase()}] ${l.message}`)
      .join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logs-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="glass-card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-charcoal-700/60 px-4 py-2.5">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search logs..."
            className="w-full rounded-lg bg-charcoal-800 border border-charcoal-600 py-1.5 pl-9 pr-3 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-accent-500/40"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            className="!px-3 !py-1.5 text-xs"
            onClick={() => {
              setPaused((p) => !p);
              setAutoScroll(true);
            }}
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? 'Resume' : 'Pause'}
          </Button>
          <Button variant="secondary" className="!px-3 !py-1.5 text-xs" onClick={download}>
            <Download className="h-3.5 w-3.5" />
            Download
          </Button>
          {onClear && (
            <Button variant="secondary" className="!px-3 !py-1.5 text-xs" onClick={onClear}>
              <Trash2 className="h-3.5 w-3.5" />
              Clear
            </Button>
          )}
        </div>
      </div>

      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
          setAutoScroll(atBottom);
        }}
        className="h-[420px] overflow-y-auto bg-charcoal-950/80 p-4 font-mono text-xs leading-relaxed"
      >
        {filtered.length === 0 ? (
          <p className="text-slate-600">{emptyHint || 'No log entries.'}</p>
        ) : (
          filtered.map((l) => (
            <div key={l.id} className="flex gap-3 py-0.5">
              <span className="shrink-0 text-slate-600">{fmtTime(l.created_at)}</span>
              <span className={clsx('shrink-0 w-12', levelTagCls[l.level])}>
                {l.level.toUpperCase()}
              </span>
              <span className={clsx('whitespace-pre-wrap break-all', levelCls[l.level])}>
                {l.message}
              </span>
            </div>
          ))
        )}
        {paused && <div className="mt-2 text-slate-600 italic">— updates paused —</div>}
      </div>
    </div>
  );
}
