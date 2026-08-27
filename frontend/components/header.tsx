"use client";

import Link from "next/link";
import { Sparkles, WifiOff } from "lucide-react";
import { RoleSwitcher } from "./role-switcher";
import { Nav } from "./nav";
import { BrandLockup } from "./brand";
import { useRole } from "@/lib/role-context";
import { cn } from "@/lib/utils";

/** Small pill telling you whether real Claude or the offline heuristic is answering. */
export function AiStatusChip({ className }: { className?: string }) {
  const { health } = useRole();
  const live = health?.ai === true;

  if (!health) {
    return (
      <span
        className={cn(
          "hidden lg:inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-white/12 bg-white/[0.04] text-[11px] text-ink-400",
          className,
        )}
      >
        <WifiOff className="h-3 w-3" /> Backend offline
      </span>
    );
  }

  return (
    <span
      title={live ? `Claude model: ${health.model}` : "Nema API ključa — koristi se offline heuristika"}
      className={cn(
        "hidden lg:inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-[11px] font-medium",
        live
          ? "border-sun-400/30 bg-sun-400/10 text-sun-300"
          : "border-white/12 bg-white/[0.04] text-ink-300",
        className,
      )}
    >
      <span className="relative flex h-1.5 w-1.5">
        <span
          className={cn(
            "absolute inline-flex h-full w-full rounded-full opacity-70",
            live ? "bg-sun-400 animate-pulse-ring" : "bg-ink-400",
          )}
        />
        <span className={cn("relative inline-flex h-1.5 w-1.5 rounded-full", live ? "bg-sun-400" : "bg-ink-400")} />
      </span>
      {live ? "Claude online" : "Offline heuristika"}
      <Sparkles className="h-3 w-3 opacity-70" />
    </span>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-ink-950/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-400">
          <BrandLockup />
        </Link>

        <div className="flex items-center gap-3">
          <AiStatusChip />
          <RoleSwitcher />
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] px-4 pb-2.5 sm:px-6">
        <Nav />
      </div>
    </header>
  );
}
