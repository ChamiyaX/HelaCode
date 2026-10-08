"use client";

import { usePathname } from "next/navigation";
import { HelaCodePageTransition } from "@/components/brand/HelaCodePageTransition";
import { FirstLoadContext } from "@/components/providers/FirstLoad";
import { isPrivateAppPath } from "@/platform/surfaces";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPrivate = isPrivateAppPath(pathname);

  if (isPrivate) {
    return (
      <FirstLoadContext.Provider value={{ finished: true }}>{children}</FirstLoadContext.Provider>
    );
  }

  return <HelaCodePageTransition>{children}</HelaCodePageTransition>;
}
