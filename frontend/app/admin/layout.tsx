import { RoleGate } from "@/components/role-gate";

export const metadata = { title: "Gradska uprava" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <RoleGate role="admin">{children}</RoleGate>;
}
