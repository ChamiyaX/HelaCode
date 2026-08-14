"use client";

import { useState } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { formatPackagePrice } from "@/lib/packages";
import { isPlaceholder } from "@/lib/about";
import { useCatalog } from "@/components/providers/CatalogProvider";
import { contactInquiryPath } from "@/lib/inquiry";
import { cn } from "@/lib/cn";

const rows = [
  { key: "price", label: "Investment" },
  { key: "deliveryTime", label: "Delivery" },
  { key: "revisions", label: "Revisions" },
  { key: "support", label: "Support" },
  { key: "idealFor", label: "Best for" },
] as const;

export function PackagesCompare() {
  const { packages } = useCatalog();
  const [active, setActive] = useState(
    packages.find((pkg) => pkg.recommended)?.slug ?? packages[0]?.slug ?? "",
  );

  return (
    <section className="border-y border-white/[0.06] py-20 sm:py-28">
      <Container>
        <Reveal>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            Compare
          </p>
          <Heading as="h2" size="xl" className="mt-4 max-w-2xl">
            Compare the packages.
          </Heading>
        </Reveal>

        <div className="mt-10 flex gap-2 overflow-x-auto pb-2 lg:hidden">
          {packages.map((pkg) => (
            <button
              key={pkg.slug}
              type="button"
              onClick={() => setActive(pkg.slug)}
              className={cn(
                "shrink-0 border-b px-3 py-2 text-sm",
                pkg.slug === active
                  ? "border-violet text-cyan"
                  : "border-white/[0.06] text-cool",
              )}
            >
              {pkg.name}
            </button>
          ))}
        </div>

        <div className="mt-8 lg:hidden">
          {packages
            .filter((pkg) => pkg.slug === active)
            .map((pkg) => (
              <dl key={pkg.slug} className="space-y-5">
                {rows.map((row) => (
                  <div key={row.key} className="border-t border-white/[0.06] pt-4">
                    <dt className="font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cyan">
                      {row.label}
                    </dt>
                    <dd className="mt-2 text-soft">
                      {row.key === "price"
                        ? formatPackagePrice(pkg)
                        : isPlaceholder(String(pkg[row.key]))
                          ? "—"
                          : pkg[row.key]}
                    </dd>
                  </div>
                ))}
                <Link href={contactInquiryPath({ package: pkg.slug })} className="inline-flex pt-2 text-sm text-cyan">
                  Request {pkg.name}
                </Link>
              </dl>
            ))}
        </div>

        <div className="mt-12 hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[52rem] border-collapse text-left">
            <thead>
              <tr>
                <th className="w-40 pb-6 font-mono text-[0.65rem] uppercase tracking-[0.2em] text-cool">
                  &nbsp;
                </th>
                {packages.map((pkg) => (
                  <th key={pkg.slug} className="px-4 pb-6 align-bottom">
                    <Link href={`#${pkg.slug}`} className="hover:text-cyan">
                      <span className="font-display text-2xl tracking-[-0.03em]">{pkg.name}</span>
                    </Link>
                    {pkg.recommended ? (
                      <p className="mt-2 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-cyan">
                        Recommended
                      </p>
                    ) : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key} className="border-t border-white/[0.06]">
                  <th className="py-5 pr-4 font-mono text-[0.65rem] uppercase tracking-[0.18em] text-cool">
                    {row.label}
                  </th>
                  {packages.map((pkg) => (
                    <td
                      key={`${pkg.slug}-${row.key}`}
                      className={cn(
                        "px-4 py-5 text-sm leading-relaxed",
                        pkg.recommended ? "text-soft" : "text-cool",
                      )}
                    >
                      {row.key === "price"
                        ? formatPackagePrice(pkg)
                        : isPlaceholder(String(pkg[row.key]))
                          ? "—"
                          : pkg[row.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Container>
    </section>
  );
}
