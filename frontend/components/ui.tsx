"use client";

import * as React from "react";
import { Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

/* ═══════════════════════════════════════════════════════════════ Button */

type BtnVariant = "primary" | "secondary" | "ghost" | "outline" | "danger";
type BtnSize = "xs" | "sm" | "md" | "lg";

const BTN_BASE =
  "relative inline-flex items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap " +
  "transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-out " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-400 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950 " +
  "disabled:pointer-events-none disabled:opacity-40 active:translate-y-px select-none";

const BTN_VARIANT: Record<BtnVariant, string> = {
  primary: "bg-sun-400 text-ink-950 hover:bg-sun-300 shadow-sun font-semibold",
  secondary:
    "bg-white/[0.07] text-ink-50 border border-white/12 hover:bg-white/[0.12] hover:border-white/20",
  outline:
    "bg-transparent text-sun-300 border border-sun-400/40 hover:bg-sun-400/10 hover:border-sun-400/70",
  ghost: "text-ink-200 hover:text-ink-50 hover:bg-white/[0.07]",
  danger: "bg-danger-500/90 text-white hover:bg-danger-500 border border-danger-400/30",
};

const BTN_SIZE: Record<BtnSize, string> = {
  xs: "h-7 px-2.5 text-[11px] rounded-lg gap-1.5",
  sm: "h-9 px-3.5 text-xs",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-[15px]",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  size?: BtnSize;
  loading?: boolean;
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", loading, fullWidth, children, disabled, type, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type ?? "button"}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(BTN_BASE, BTN_VARIANT[variant], BTN_SIZE[size], fullWidth && "w-full", className)}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
});

/* ═══════════════════════════════════════════════════════════ IconButton */

export const IconButton = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; size?: "sm" | "md" }
>(function IconButton({ className, label, size = "md", type, ...rest }, ref) {
  return (
    <button
      ref={ref}
      type={type ?? "button"}
      title={label}
      aria-label={label}
      className={cn(
        "inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-ink-200",
        "transition-colors hover:bg-white/[0.1] hover:text-ink-50",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-400",
        size === "sm" ? "h-8 w-8" : "h-10 w-10",
        className,
      )}
      {...rest}
    />
  );
});

/* ═════════════════════════════════════════════════════════════════ Card */

export function Card({
  className,
  interactive,
  selected,
  ...rest
}: React.HTMLAttributes<HTMLDivElement> & {
  interactive?: boolean;
  selected?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl surface",
        interactive && "surface-interactive",
        selected && "surface-selected",
        className,
      )}
      {...rest}
    />
  );
}

export function CardHeader({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-5 pt-5 pb-4", className)} {...rest} />;
}

export function CardTitle({ className, ...rest }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("text-[15px] font-semibold text-ink-50 tracking-[-0.01em] leading-snug", className)}
      {...rest}
    />
  );
}

export function CardDescription({ className, ...rest }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-[13px] text-ink-300 mt-1 leading-relaxed", className)} {...rest} />;
}

export function CardContent({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-5 pb-5", className)} {...rest} />;
}

export function CardFooter({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-5 py-4 border-t border-white/[0.07]", className)} {...rest} />;
}

/* ════════════════════════════════════════════════════════════════ Badge */

export type BadgeTone = "neutral" | "accent" | "ai" | "ok" | "warn" | "danger" | "outline";

const BADGE_TONE: Record<BadgeTone, string> = {
  neutral: "bg-white/[0.06] text-ink-200 border-white/12",
  accent: "bg-sun-400/14 text-sun-300 border-sun-400/30",
  ai: "bg-sun-400/12 text-sun-200 border-sun-300/25",
  ok: "bg-ok-400/12 text-ok-300 border-ok-400/28",
  warn: "bg-sun-500/14 text-sun-200 border-sun-500/30",
  danger: "bg-danger-500/14 text-danger-300 border-danger-400/30",
  outline: "bg-transparent text-ink-300 border-white/15",
};

export function Badge({
  tone = "neutral",
  className,
  ...rest
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-[3px] text-[11px] font-medium leading-none tracking-wide",
        BADGE_TONE[tone],
        className,
      )}
      {...rest}
    />
  );
}

/* ═══════════════════════════════════════════════════════════════ Fields */

/** Stable across server/client render — never derive ids from a counter. */
function useFieldId(explicit?: string) {
  const reactId = React.useId();
  return explicit ?? `f${reactId.replace(/:/g, "")}`;
}

export function Label({ className, ...rest }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        "flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-ink-400 mb-1.5",
        className,
      )}
      {...rest}
    />
  );
}

/**
 * Label + control + hint/error, wired with matching `id` / `aria-describedby`.
 * `children` receives the generated id so any control can be used.
 */
export function Field({
  label,
  hint,
  error,
  required,
  className,
  children,
  id: explicitId,
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: string | null;
  required?: boolean;
  className?: string;
  id?: string;
  children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => React.ReactNode;
}) {
  const id = useFieldId(explicitId);
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;

  return (
    <div className={className}>
      <Label htmlFor={id}>
        {label}
        {required && <span className="text-sun-400">*</span>}
      </Label>
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-xs text-danger-300">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-ink-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const CONTROL_BASE =
  "block w-full rounded-xl bg-white/[0.04] border border-white/12 text-sm text-ink-50 " +
  "placeholder:text-ink-500 transition-colors " +
  "hover:border-white/20 " +
  "focus:outline-none focus:border-sun-400/60 focus:ring-2 focus:ring-sun-400/25 " +
  "disabled:opacity-50 disabled:cursor-not-allowed " +
  "aria-[invalid=true]:border-danger-400/60 aria-[invalid=true]:ring-danger-400/20";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...rest }, ref) {
    return <input ref={ref} className={cn(CONTROL_BASE, "h-11 px-3.5", className)} {...rest} />;
  },
);

export const TextArea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function TextArea({ className, ...rest }, ref) {
    return (
      <textarea
        ref={ref}
        className={cn(CONTROL_BASE, "px-3.5 py-3 resize-y min-h-[104px] leading-relaxed", className)}
        {...rest}
      />
    );
  },
);

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...rest }, ref) {
    return (
      <select
        ref={ref}
        className={cn(
          CONTROL_BASE,
          "h-11 px-3 pr-9 appearance-none cursor-pointer",
          "bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%23a8aeb9%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22><polyline points=%226 9 12 15 18 9%22/></svg>')] bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat",
          "[&>option]:bg-ink-900 [&>option]:text-ink-50",
          className,
        )}
        {...rest}
      >
        {children}
      </select>
    );
  },
);

/* ═══════════════════════════════════════════════════════════════ Banner */

export type BannerTone = "info" | "warn" | "danger" | "ok";

const BANNER_TONE: Record<BannerTone, string> = {
  info: "bg-white/[0.05] border-white/12 text-ink-100",
  warn: "bg-sun-400/[0.09] border-sun-400/28 text-sun-100",
  danger: "bg-danger-500/[0.10] border-danger-400/30 text-danger-100",
  ok: "bg-ok-400/[0.09] border-ok-400/28 text-ok-100",
};

export function Banner({
  tone = "info",
  icon,
  title,
  onDismiss,
  children,
  className,
  role,
}: {
  tone?: BannerTone;
  icon?: React.ReactNode;
  title?: React.ReactNode;
  onDismiss?: () => void;
  children?: React.ReactNode;
  className?: string;
  role?: "status" | "alert";
}) {
  return (
    <div
      role={role ?? (tone === "danger" ? "alert" : "status")}
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed",
        BANNER_TONE[tone],
        className,
      )}
    >
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0 flex-1">
        {title && <div className="font-semibold">{title}</div>}
        {children}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Zatvori"
          className="shrink-0 rounded-md p-1 text-current/70 transition-colors hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════ Metric */

export function Metric({
  label,
  value,
  sub,
  icon,
  tone = "neutral",
  loading,
  className,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: "neutral" | "accent" | "ok" | "danger";
  loading?: boolean;
  className?: string;
}) {
  const valueCls =
    tone === "accent"
      ? "text-sun-300"
      : tone === "ok"
        ? "text-ok-300"
        : tone === "danger"
          ? "text-danger-300"
          : "text-ink-50";

  return (
    <div className={cn("rounded-2xl surface p-4 flex flex-col gap-1", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-ink-400">{label}</span>
        {icon && <span className="text-ink-400">{icon}</span>}
      </div>
      {loading ? (
        <div className="skeleton h-8 w-20 rounded-lg mt-1" />
      ) : (
        <div className={cn("text-[26px] leading-tight font-semibold tabular tracking-[-0.02em]", valueCls)}>
          {value}
        </div>
      )}
      {sub && <div className="text-xs text-ink-400">{sub}</div>}
    </div>
  );
}

/* ═════════════════════════════════════════════════════════════ Progress */

export function ProgressBar({
  value,
  max = 100,
  tone = "accent",
  size = "md",
  className,
  label,
}: {
  value: number;
  max?: number;
  tone?: "accent" | "ok" | "danger" | "neutral";
  size?: "sm" | "md" | "lg";
  className?: string;
  label?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
  const barTone =
    tone === "ok"
      ? "bg-ok-400"
      : tone === "danger"
        ? "bg-danger-400"
        : tone === "neutral"
          ? "bg-white/35"
          : "bg-gradient-to-r from-sun-500 to-sun-300";
  const h = size === "sm" ? "h-1.5" : size === "lg" ? "h-3" : "h-2";

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("w-full rounded-full bg-white/[0.07] overflow-hidden", h, className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-700 ease-out", barTone)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/** Circular score ring — priority, occupancy, milestone progress. */
export function Ring({
  value,
  max = 100,
  size = 48,
  stroke = 3.5,
  tone,
  children,
  label,
  className,
}: {
  value: number;
  max?: number;
  size?: number;
  stroke?: number;
  /** Explicit colour; defaults to a value-derived accent → danger ramp. */
  tone?: "accent" | "ok" | "danger" | "auto";
  children?: React.ReactNode;
  label?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
  const r = 18 - stroke / 2;
  const circumference = 2 * Math.PI * r;
  const color =
    tone === "ok"
      ? "#4fd6a0"
      : tone === "danger"
        ? "#ff6b70"
        : tone === "accent"
          ? "#ffd028"
          : pct >= 80
            ? "#ff6b70"
            : pct >= 50
              ? "#ffd028"
              : "#4fd6a0";

  return (
    <div
      className={cn("relative shrink-0 grid place-items-center", className)}
      style={{ height: size, width: size }}
      title={label}
    >
      <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
        <circle cx="18" cy="18" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
        <circle
          cx="18"
          cy="18"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * circumference} ${circumference}`}
          style={{ transition: "stroke-dasharray 800ms cubic-bezier(0.16,1,0.3,1), stroke 300ms" }}
        />
      </svg>
      <span className="relative text-[11px] font-semibold tabular text-ink-50">
        {children ?? Math.round(pct)}
      </span>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════ Toggle */

export function Toggle({
  on,
  onChange,
  disabled,
  label,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-300 ease-out",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-400 focus-visible:ring-offset-2 focus-visible:ring-offset-ink-950",
        on ? "bg-sun-400 shadow-sun" : "bg-white/[0.12]",
        disabled && "opacity-40 cursor-not-allowed",
      )}
    >
      <span
        className={cn(
          "inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow-md transition-transform duration-300 ease-out",
          on ? "translate-x-[22px]" : "translate-x-[3px]",
        )}
      />
    </button>
  );
}

/* ════════════════════════════════════════════════════════════ Skeletons */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-xl", className)} />;
}

export function SkeletonCard({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("rounded-2xl surface p-5 space-y-3", className)}>
      <Skeleton className="h-4 w-1/3" />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn("h-3", i === lines - 1 ? "w-1/2" : "w-full")} />
      ))}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════ Tabs */

export function Pill({
  active,
  onClick,
  children,
  count,
  className,
}: {
  active?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  count?: number;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-xs font-medium",
        "transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-400",
        active
          ? "bg-sun-400 text-ink-950 font-semibold"
          : "bg-white/[0.05] text-ink-200 border border-white/12 hover:bg-white/[0.1] hover:text-ink-50",
        className,
      )}
    >
      {children}
      {count !== undefined && (
        <span
          className={cn(
            "tabular rounded-full px-1.5 py-px text-[10px]",
            active ? "bg-ink-950/20 text-ink-950" : "bg-white/10 text-ink-300",
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}

export function PillGroup({ className, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-wrap items-center gap-2", className)} role="group" {...rest} />;
}

/* ═════════════════════════════════════════════════════════ Empty states */

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center px-6 py-14", className)}>
      {icon && (
        <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-ink-400">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-ink-50">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-ink-400 text-pretty">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════ Dialog */

export function Modal({
  open,
  onClose,
  title,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  React.useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="absolute inset-0 bg-ink-950/85 backdrop-blur-sm" onClick={onClose} />
      <div className={cn("relative w-full max-w-3xl rounded-2xl surface animate-scale-in", className)}>
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/[0.07]">
          <h2 className="text-sm font-semibold text-ink-50">{title}</h2>
          <IconButton label="Zatvori" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </IconButton>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════ Section header */

export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-wrap items-end justify-between gap-x-8 gap-y-4", className)}>
      <div className="min-w-0">
        <h1 className="font-display text-[30px] leading-[1.08] tracking-[-0.03em] text-ink-50 text-balance sm:text-[38px]">
          {title}
        </h1>
        {description && (
          <p className="mt-2.5 max-w-[62ch] text-[15px] leading-relaxed text-ink-300 text-pretty">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function SectionTitle({
  icon,
  children,
  action,
  className,
}: {
  icon?: React.ReactNode;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-4 mb-4 mt-2", className)}>
      <h2 className="flex items-center gap-2 font-display text-xl tracking-[-0.02em] text-ink-50">
        {icon && <span className="text-sun-400">{icon}</span>}
        {children}
      </h2>
      {action}
    </div>
  );
}
