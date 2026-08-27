"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, ShieldCheck, User2, Wrench } from "lucide-react";
import { useRole } from "@/lib/role-context";
import { cn, formatPoints } from "@/lib/utils";
import type { Role } from "@/lib/types";

const ROLE_LABEL: Record<Role, string> = {
  citizen: "Građanin",
  staff: "Komunalna služba",
  admin: "Gradska uprava",
};

const ROLE_HINT: Record<Role, string> = {
  citizen: "Prijave, parking, tereni, bodovi",
  staff: "Queue prijava, rasvjeta, navodnjavanje",
  admin: "KPI-evi, statistika, sustav",
};

const ROLE_ICON: Record<Role, React.ComponentType<{ className?: string }>> = {
  citizen: User2,
  staff: Wrench,
  admin: ShieldCheck,
};

/** Landing route per role, so switching never leaves you on a forbidden page. */
const ROLE_HOME: Record<Role, string> = {
  citizen: "/",
  staff: "/staff",
  admin: "/admin",
};

export function RoleSwitcher() {
  const { user, allUsers, switchTo, loading } = useRole();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (loading && !user) {
    return <div className="skeleton h-11 w-[168px] rounded-xl" />;
  }
  if (!user) return null;

  const Icon = ROLE_ICON[user.role];

  function select(id: string, role: Role) {
    switchTo(id);
    setOpen(false);
    router.push(ROLE_HOME[role]);
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "flex items-center gap-2.5 h-11 pl-2 pr-2.5 rounded-xl surface surface-interactive",
          "text-sm text-ink-50",
        )}
      >
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-sun-400/15 text-base ring-1 ring-sun-400/25">
          {user.avatar_emoji}
        </span>
        <span className="hidden sm:flex flex-col items-start leading-tight">
          <span className="font-semibold">{user.name}</span>
          <span className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-sun-400">
            <Icon className="h-3 w-3" /> {ROLE_LABEL[user.role]}
          </span>
        </span>
        <ChevronDown className={cn("h-4 w-4 text-ink-400 transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Promijeni ulogu"
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-[300px] rounded-2xl surface p-2 shadow-lift animate-scale-in"
        >
          <div className="px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-400">
            Pregledaj kao
          </div>

          {(["citizen", "staff", "admin"] as Role[]).map((r) => {
            const RoleIcon = ROLE_ICON[r];
            const people = allUsers.filter((u) => u.role === r);
            if (people.length === 0) return null;
            return (
              <div key={r} className="mb-1 last:mb-0">
                <div className="flex items-center gap-1.5 px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-sun-400/80">
                  <RoleIcon className="h-3 w-3" /> {ROLE_LABEL[r]}
                </div>
                <div className="px-3 pb-1.5 text-[11px] text-ink-500">{ROLE_HINT[r]}</div>
                {people.map((u) => {
                  const active = u.id === user.id;
                  return (
                    <button
                      key={u.id}
                      role="menuitemradio"
                      aria-checked={active}
                      onClick={() => select(u.id, r)}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-colors",
                        active ? "bg-sun-400/12 ring-1 ring-sun-400/30" : "hover:bg-white/[0.06]",
                      )}
                    >
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/[0.05] text-base">
                        {u.avatar_emoji}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block truncate text-sm text-ink-50">{u.name}</span>
                        {u.role === "citizen" && (
                          <span className="block text-[11px] text-ink-400 tabular">
                            {formatPoints(u.points)}
                          </span>
                        )}
                      </span>
                      {active && <Check className="h-4 w-4 shrink-0 text-sun-400" />}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
