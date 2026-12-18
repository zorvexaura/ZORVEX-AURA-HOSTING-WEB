import { clsx } from 'clsx';
import { Zap } from 'lucide-react';

interface BrandLogoProps {
  compact?: boolean;
  showWordmark?: boolean;
  className?: string;
}

export default function BrandLogo({ compact = false, showWordmark = true, className }: BrandLogoProps) {
  return (
    <span className={clsx('inline-flex items-center gap-3', className)}>
      <span className={clsx('brand-mark', compact ? 'brand-mark-compact' : 'brand-mark-default')} aria-hidden="true">
        <span className="brand-mark-core">
          <Zap className={compact ? 'h-4 w-4' : 'h-5 w-5'} strokeWidth={2.6} fill="currentColor" />
        </span>
      </span>
      {showWordmark && (
        <span className="leading-none">
          <span className="block font-display text-[17px] font-extrabold tracking-[0.12em] text-white">ZORVEX</span>
          <span className="mt-1 block text-[9px] font-semibold tracking-[0.34em] text-accent-300/80">HOST</span>
        </span>
      )}
    </span>
  );
}
