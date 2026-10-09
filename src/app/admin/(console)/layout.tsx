import { AdminShell } from "@/admin/ui/AdminShell";
import { SessionExpiryWarning } from "@/components/security/SessionExpiryWarning";

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminShell>
      {children}
      <SessionExpiryWarning
        sessionEndpoint="/api/admin/auth/session"
        logoutEndpoint="/api/admin/auth/logout"
        loginHref="/admin/login"
      />
    </AdminShell>
  );
}
