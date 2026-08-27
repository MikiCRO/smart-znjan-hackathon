import { cn } from "@/lib/utils";

/**
 * Smart Žnjan mark — sun over the three Žnjan bays.
 * Pure SVG so it stays crisp at any size and needs no asset request.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      role="img"
      aria-label="Smart Žnjan"
      className={cn("h-10 w-10", className)}
    >
      <defs>
        <linearGradient id="znjan-sun" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe066" />
          <stop offset="100%" stopColor="#f5bd00" />
        </linearGradient>
      </defs>
      <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="11" fill="#0b0c0e" />
      <rect
        x="0.75"
        y="0.75"
        width="38.5"
        height="38.5"
        rx="11"
        fill="none"
        stroke="rgba(255,208,40,0.45)"
        strokeWidth="1.5"
      />
      <circle cx="20" cy="16.5" r="6" fill="url(#znjan-sun)" />
      <path
        d="M6 25.5c2.6 0 2.6-2.2 5.2-2.2s2.6 2.2 5.2 2.2 2.6-2.2 5.2-2.2 2.6 2.2 5.2 2.2 2.6-2.2 5.2-2.2"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.85"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M6 30.5c2.6 0 2.6-2.2 5.2-2.2s2.6 2.2 5.2 2.2 2.6-2.2 5.2-2.2 2.6 2.2 5.2 2.2 2.6-2.2 5.2-2.2"
        fill="none"
        stroke="#ffd028"
        strokeOpacity="0.75"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BrandLockup({ compact }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <BrandMark className={compact ? "h-8 w-8" : "h-10 w-10"} />
      <span className="leading-tight">
        <span className="block text-[15px] font-semibold tracking-[-0.01em] text-ink-50">
          Smart <span className="text-sun-400">Žnjan</span>
        </span>
        <span className="block text-[10px] font-medium uppercase tracking-[0.2em] text-ink-400">
          Grad Split · pilot
        </span>
      </span>
    </span>
  );
}
