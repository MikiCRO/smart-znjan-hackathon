"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  CircleParking,
  LayoutDashboard,
  Lightbulb,
  Megaphone,
  ServerCog,
  Trophy,
  Trees,
  Volleyball,
} from "lucide-react";
import type { Role } from "@/lib/types";
import { useRole } from "@/lib/role-context";
import { cn } from "@/lib/utils";

export interface NavItem {
  href: string;
  label: string;
  /** Shorter label for the mobile tab bar. */
  short: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CITIZEN_NAV: NavItem[] = [
  { href: "/", label: "Naslovnica", short: "Početna", icon: LayoutDashboard },
  { href: "/citizen/prijava", label: "Prijava problema", short: "Prijavi", icon: Megaphone },
  { href: "/citizen/parking", label: "Parking", short: "Parking", icon: CircleParking },
  { href: "/citizen/tereni", label: "Sportski tereni", short: "Tereni", icon: Volleyball },
  { href: "/citizen/zauzetost", label: "Zauzetost", short: "Gužve", icon: Activity },
  { href: "/citizen/loyalty", label: "Loyalty", short: "Bodovi", icon: Trophy },
];

const STAFF_NAV: NavItem[] = [
  { href: "/staff", label: "Prijave (queue)", short: "Queue", icon: Megaphone },
  { href: "/staff/rasvjeta", label: "Rasvjeta", short: "Rasvjeta", icon: Lightbulb },
  { href: "/staff/navodnjavanje", label: "Navodnjavanje", short: "Voda", icon: Trees },
  { href: "/staff/tereni", label: "Sportski tereni", short: "Tereni", icon: Volleyball },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", short: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/statistika", label: "Statistika", short: "Statistika", icon: BarChart3 },
  { href: "/admin/loyalty", label: "Loyalty pregled", short: "Loyalty", icon: Trophy },
  { href: "/admin/sustav", label: "Sustav", short: "Sustav", icon: ServerCog },
];

export function navForRole(role: Role): NavItem[] {
  return role === "admin" ? ADMIN_NAV : role === "staff" ? STAFF_NAV : CITIZEN_NAV;
}

export function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/staff") return pathname === "/staff";
  if (href === "/admin") return pathname === "/admin";
  return pathname.startsWith(href);
}

/** Desktop / tablet navigation row. */
export function Nav() {
  const { role } = useRole();
  const pathname = usePathname();
  const items = navForRole(role);

  return (
    <nav aria-label="Glavna navigacija" className="hidden md:block">
      <ul className="flex items-center gap-1 overflow-x-auto no-scrollbar">
        {items.map(({ href, label, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex items-center gap-2 h-10 px-3.5 rounded-xl text-[13px] font-medium whitespace-nowrap",
                  "transition-colors duration-200",
                  active
                    ? "text-ink-950 bg-sun-400 font-semibold"
                    : "text-ink-300 hover:text-ink-50 hover:bg-white/[0.06]",
                )}
              >
                <Icon className={cn("h-4 w-4", active ? "text-ink-950" : "text-ink-400 group-hover:text-sun-400")} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Mobile bottom tab bar — thumb-reachable, safe-area aware. */
export function MobileNav() {
  const { role } = useRole();
  const pathname = usePathname();
  const items = navForRole(role);

  return (
    <nav
      aria-label="Glavna navigacija"
      className="md:hidden fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-ink-950/92 backdrop-blur-xl"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="flex items-stretch">
        {items.map(({ href, short, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors",
                  active ? "text-sun-400" : "text-ink-400",
                )}
              >
                <span
                  className={cn(
                    "grid h-8 w-12 place-items-center rounded-lg transition-colors",
                    active && "bg-sun-400/15",
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                {short}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
