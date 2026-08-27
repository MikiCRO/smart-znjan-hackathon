import { cn } from "@/lib/utils";

/**
 * Authored sport icons — one family, 24px grid, 1.75 stroke, currentColor.
 * Emoji were standing in for an icon system here; these draw the same objects
 * at the same weight as the lucide set used everywhere else.
 */
type IconProps = { className?: string };

const BASE = "h-5 w-5";
const STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function Frame({ className, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn(BASE, className)} {...STROKE}>
      {children}
    </svg>
  );
}

export function TennisIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M4.6 7.8a8.5 8.5 0 0 1 4.7 12.9" />
      <path d="M19.4 16.2a8.5 8.5 0 0 0-4.7-12.9" />
    </Frame>
  );
}

export function BasketballIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v17M3.5 12h17" />
      <path d="M6 5.6c2.2 1.7 3.4 3.9 3.4 6.4S8.2 16.7 6 18.4" />
      <path d="M18 5.6c-2.2 1.7-3.4 3.9-3.4 6.4s1.2 4.7 3.4 6.4" />
    </Frame>
  );
}

export function FootballIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m12 8.2 3.3 2.4-1.3 3.9h-4l-1.3-3.9z" />
      <path d="M12 3.5v4.7M4.4 9.6l4.3 1M19.6 9.6l-4.3 1M8 14.5l-2.6 3.6M16 14.5l2.6 3.6" />
    </Frame>
  );
}

export function VolleyballIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 12c-2.6-2.1-4-5-4.2-8.4" />
      <path d="M12 12c3.3-.5 6.2.4 8.5 2.6" />
      <path d="M12 12c-.7 3.3-2.5 5.7-5.3 7.4" />
    </Frame>
  );
}

export function PadelIcon({ className }: IconProps) {
  return (
    <Frame className={className}>
      <path d="M12 2.8c3.6 0 6.2 2.7 6.2 6.4 0 3.2-2 5.7-4.7 6.3l-.4 3.1a1.4 1.4 0 0 1-1.4 1.2h-.4a1.4 1.4 0 0 1-1.4-1.2l-.4-3.1C7 14.9 5 12.4 5 9.2 5 5.5 8 2.8 12 2.8Z" />
      <path d="M9.6 8.4h.01M12 6.6h.01M14.4 8.4h.01M10.6 11.2h.01M13.4 11.2h.01" />
    </Frame>
  );
}

const SPORT_ICON: Record<string, (p: IconProps) => React.ReactElement> = {
  tenis: TennisIcon,
  "košarka": BasketballIcon,
  nogomet: FootballIcon,
  odbojka: VolleyballIcon,
  padel: PadelIcon,
};

/** Falls back to the volleyball glyph for an unknown sport — never an emoji. */
export function SportIcon({ sport, className }: { sport: string; className?: string }) {
  const Icon = SPORT_ICON[sport] ?? VolleyballIcon;
  return <Icon className={className} />;
}
