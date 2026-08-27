"use client";

import * as React from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastTone = "ok" | "danger" | "warn" | "info";

export interface Toast {
  id: number;
  tone: ToastTone;
  title: string;
  description?: React.ReactNode;
}

interface ToastApi {
  push: (t: Omit<Toast, "id">) => void;
  ok: (title: string, description?: React.ReactNode) => void;
  error: (title: string, description?: React.ReactNode) => void;
  info: (title: string, description?: React.ReactNode) => void;
  dismiss: (id: number) => void;
}

const Ctx = React.createContext<ToastApi | null>(null);

const TONE_STYLE: Record<ToastTone, { ring: string; icon: React.ReactNode }> = {
  ok: { ring: "border-ok-400/35", icon: <CheckCircle2 className="h-4 w-4 text-ok-300" /> },
  danger: { ring: "border-danger-400/40", icon: <XCircle className="h-4 w-4 text-danger-300" /> },
  warn: { ring: "border-sun-400/40", icon: <AlertTriangle className="h-4 w-4 text-sun-300" /> },
  info: { ring: "border-white/15", icon: <Info className="h-4 w-4 text-ink-200" /> },
};

const TTL_MS = 5200;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);
  const seq = React.useRef(0);
  const timers = React.useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const dismiss = React.useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const push = React.useCallback<ToastApi["push"]>(
    (t) => {
      const id = ++seq.current;
      setToasts((prev) => [...prev.slice(-3), { ...t, id }]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), TTL_MS),
      );
    },
    [dismiss],
  );

  // Clear pending timers if the provider unmounts (fast refresh, route swap).
  React.useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach(clearTimeout);
      map.clear();
    };
  }, []);

  const api = React.useMemo<ToastApi>(
    () => ({
      push,
      dismiss,
      ok: (title, description) => push({ tone: "ok", title, description }),
      error: (title, description) => push({ tone: "danger", title, description }),
      info: (title, description) => push({ tone: "info", title, description }),
    }),
    [push, dismiss],
  );

  return (
    <Ctx.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[120] flex flex-col items-center gap-2 px-4 pb-5 sm:items-end sm:px-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border px-4 py-3",
              "surface animate-toast-in shadow-lift",
              TONE_STYLE[t.tone].ring,
            )}
          >
            <span className="mt-0.5 shrink-0">{TONE_STYLE[t.tone].icon}</span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-ink-50">{t.title}</div>
              {t.description && (
                <div className="mt-0.5 text-[13px] leading-relaxed text-ink-300">{t.description}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Zatvori obavijest"
              className="shrink-0 rounded-md p-1 text-ink-400 transition-colors hover:bg-white/10 hover:text-ink-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = React.useContext(Ctx);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
