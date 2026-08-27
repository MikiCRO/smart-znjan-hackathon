import { RoleGate } from "@/components/role-gate";

export const metadata = { title: "Komunalna služba" };

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return <RoleGate role="staff">{children}</RoleGate>;
}
