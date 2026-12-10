import { AdminShell } from "@/admin/ui/AdminShell";

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminShell>
      {children}
    </AdminShell>
  );
}
