import { cn } from '@/lib/utils';

// Original logomark for TextileOps Intelligence: an abstract woven-thread
// motif (interlacing warp/weft lines, as on a loom) inside a rounded
// square — a nod to textile manufacturing without referencing any real
// company's mark. Used in the sidebar, login page and favicon.
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={cn('h-9 w-9', className)}>
      <rect width="40" height="40" rx="10" fill="url(#logoGradient)" />
      <g stroke="white" strokeWidth="1.8" strokeLinecap="round" opacity="0.95">
        <path d="M9 13 L31 13" strokeOpacity="0.55" />
        <path d="M9 20 L31 20" />
        <path d="M9 27 L31 27" strokeOpacity="0.55" />
        <path d="M14 8 L14 32" strokeOpacity="0.55" />
        <path d="M20 8 L20 32" />
        <path d="M26 8 L26 32" strokeOpacity="0.55" />
      </g>
      <circle cx="20" cy="20" r="2.6" fill="white" />
      <defs>
        <linearGradient id="logoGradient" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#e8675e" />
          <stop offset="1" stopColor="#8f211a" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function LogoLockup({ className, subtitle = 'INTELLIGENCE' }: { className?: string; subtitle?: string }) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <LogoMark />
      <div className="leading-tight">
        <div className="font-display font-bold text-slate-900 dark:text-white tracking-tight">TextileOps</div>
        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">{subtitle}</div>
      </div>
    </div>
  );
}
