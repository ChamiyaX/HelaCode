import { redirect } from "next/navigation";
import { PortalLoginForm } from "@/components/portal/PortalLoginForm";
import { resolvePortalAuth } from "@/server/portal/auth";

export default async function PortalLoginPage() {
  const auth = await resolvePortalAuth();
  if (auth) redirect("/portal/project");

  return <PortalLoginForm />;
}
