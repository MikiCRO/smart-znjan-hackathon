"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Health, Role, User } from "./types";
import { api, errorMessage } from "./api";

interface RoleState {
  user: User | null;
  role: Role;
  allUsers: User[];
  loading: boolean;
  /** Set when the backend could not be reached / returned an error. */
  error: string | null;
  health: Health | null;
  switchTo: (userId: string) => void;
  /** Re-reads the active user (points change after every paid action). */
  refresh: () => Promise<void>;
  /** Full reload of users + health — used by the offline retry button. */
  reload: () => Promise<void>;
}

const Ctx = createContext<RoleState | null>(null);

const STORAGE_KEY = "smart-znjan-active-user";

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<Health | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [users, h] = await Promise.all([
        api.listUsers(),
        api.health().catch(() => null),
      ]);
      setAllUsers(users);
      setHealth(h);

      setActiveId((current) => {
        if (current && users.some((u) => u.id === current)) return current;
        const stored = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
        return (
          (stored && users.find((u) => u.id === stored)?.id) ??
          users.find((u) => u.role === "citizen")?.id ??
          users[0]?.id ??
          null
        );
      });
    } catch (e) {
      setError(errorMessage(e));
      setAllUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const switchTo = useCallback((userId: string) => {
    setActiveId(userId);
    if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, userId);
  }, []);

  const refresh = useCallback(async () => {
    if (!activeId) return;
    try {
      const u = await api.getUser(activeId);
      setAllUsers((prev) => prev.map((x) => (x.id === u.id ? u : x)));
    } catch {
      /* a stale points badge is not worth interrupting the flow for */
    }
  }, [activeId]);

  const value = useMemo<RoleState>(() => {
    const user = allUsers.find((u) => u.id === activeId) ?? null;
    return {
      user,
      role: user?.role ?? "citizen",
      allUsers,
      loading,
      error,
      health,
      switchTo,
      refresh,
      reload: load,
    };
  }, [allUsers, activeId, loading, error, health, switchTo, refresh, load]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRole() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useRole must be used within RoleProvider");
  return v;
}
