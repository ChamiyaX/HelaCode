"use client";

import { createContext, useContext } from "react";
import type { PublicCatalog } from "@/lib/data/public";

const CatalogContext = createContext<PublicCatalog | null>(null);

export function CatalogProvider({
  catalog,
  children,
}: {
  catalog: PublicCatalog;
  children: React.ReactNode;
}) {
  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const catalog = useContext(CatalogContext);
  if (!catalog) {
    throw new Error("useCatalog must be used within CatalogProvider");
  }
  return catalog;
}
