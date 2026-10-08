"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { portalRoute } from "@/lib/routes";

export function PortalLogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    try {
      await fetch("/api/portal/logout", { method: "POST", credentials: "same-origin" });
    } finally {
      router.replace(portalRoute);
      router.refresh();
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void logout()}
      disabled={pending}
      className="inline-flex min-h-11 items-center px-2 text-[13px] text-cool transition hover:text-gold disabled:opacity-50"
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
