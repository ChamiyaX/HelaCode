"use client";

import { usePathname } from "next/navigation";
import { HelaCodePageTransition } from "@/components/brand/HelaCodePageTransition";
import { FirstLoadContext } from "@/components/providers/FirstLoad";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) {
    return (
      <FirstLoadContext.Provider value={{ finished: true }}>{children}</FirstLoadContext.Provider>
    );
  }

  return <HelaCodePageTransition>{children}</HelaCodePageTransition>;
}
