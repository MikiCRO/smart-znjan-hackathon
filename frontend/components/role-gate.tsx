"use client";

import { UserCog } from "lucide-react";
import { Banner, Button } from "./ui";
import { useRole } from "@/lib/role-context";
import type { Role } from "@/lib/types";

const ROLE_NAME: Record<Role, string> = {
  citizen: "građane",
  staff: "komunalnu službu",
  admin: "gradsku upravu",
};

/**
 * Sections are role-scoped, but this is a demo — instead of blocking a direct
 * URL we show what you're looking at and offer a one-click identity switch.
 */
export function RoleGate({ role, children }: { role: Role; children: React.ReactNode }) {
  const { user, allUsers, switchTo, loading } = useRole();

  const mismatch = !loading && user && user.role !== role;
  const target = allUsers.find((u) => u.role === role);

  return (
    <>
      {mismatch && (
        <Banner
          tone="warn"
          icon={<UserCog className="h-4 w-4" />}
          title={`Ovaj pogled je namijenjen za ${ROLE_NAME[role]}`}
          className="mb-6"
        >
          <p className="mt-1">
            Prijavljen/a si kao <strong>{user.name}</strong>. Sve radnje i dalje rade — prebaci
            identitet ako želiš realan tok.
          </p>
          {target && (
            <Button size="sm" variant="secondary" className="mt-3" onClick={() => switchTo(target.id)}>
              Prebaci na {target.name}
            </Button>
          )}
        </Banner>
      )}
      {children}
    </>
  );
}
