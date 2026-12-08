"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AdminApiError, adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminResponsiveList, AdminTextAction } from "@/admin/ui/AdminResponsiveList";
import { AdminButton, EmptyState, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { ConfirmDialog } from "@/admin/ui/ConfirmDialog";
import {
  pricingCategories,
  pricingCategoryLabels,
  type PricingCategory,
} from "@/lib/pricing/categories";
import {
  formatAdminPrice,
  formatCategory,
  formatConditionSummary,
  formatRuleType,
} from "@/lib/pricing/format";
import type { PricingRule } from "@/lib/pricing/types";
import { cn } from "@/lib/cn";

type Filter = "all" | PricingCategory | "active" | "inactive";

function ActiveToggle({
  rule,
  busy,
  onToggle,
}: {
  rule: PricingRule;
  busy: boolean;
  onToggle: (rule: PricingRule) => Promise<void>;
}) {
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => void onToggle(rule)}
      className={cn(
        "inline-flex min-h-11 items-center rounded-full px-3 text-[11px] font-medium transition disabled:opacity-50",
        rule.active ? "bg-emerald-500/15 text-emerald-200" : "bg-white/8 text-white/45",
      )}
      title={rule.active ? "Disable rule" : "Enable rule"}
    >
      {busy ? "…" : rule.active ? "Enabled" : "Disabled"}
    </button>
  );
}

export default function AdminPricingPage() {
  const { data, error, loading, reload } = useAdminQuery<PricingRule[]>("/api/admin/pricing");
  const [filter, setFilter] = useState<Filter>("all");
  const [pendingDelete, setPendingDelete] = useState<PricingRule | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const rows = useMemo(() => {
    if (!data) return [];
    return data.filter((rule) => {
      if (filter === "all") return true;
      if (filter === "active") return rule.active;
      if (filter === "inactive") return !rule.active;
      return rule.category === filter;
    });
  }, [data, filter]);

  async function toggleActive(rule: PricingRule) {
    setBusyId(rule.id);
    setActionError("");
    setNotice("");
    try {
      await adminJson(`/api/admin/pricing/${rule.id}`, {
        method: "PATCH",
        body: JSON.stringify({ active: !rule.active }),
      });
      setNotice(
        rule.active
          ? `“${rule.name}” disabled. It will no longer affect customer estimates.`
          : `“${rule.name}” enabled. Future estimates will include it.`,
      );
      await reload();
    } catch (err) {
      setActionError(err instanceof AdminApiError || err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <LoadingState label="Loading pricing rules…" />;
  if (error || !data) return <ErrorState message={error || "Could not load pricing rules."} onRetry={() => void reload()} />;

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "active", label: "Active" },
    { id: "inactive", label: "Disabled" },
    ...pricingCategories.map((category) => ({ id: category as Filter, label: pricingCategoryLabels[category] })),
  ];

  return (
    <div>
      <PageHeader
        title="Pricing Rules"
        description="Manage Estimated Project Cost on /start. Edit a price here — no code deploy needed. Amounts are LKR (Rs.)."
        action={<AdminButton href="/admin/pricing/new">Add pricing rule</AdminButton>}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-[12px] font-medium transition",
              filter === item.id ? "bg-maroon/25 text-gold" : "bg-white/5 text-white/55 hover:bg-white/8 hover:text-white",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {notice ? <p className="mb-4 text-sm text-emerald-300">{notice}</p> : null}
      {actionError ? <p className="mb-4 text-sm text-red-300">{actionError}</p> : null}

      {data.length === 0 ? (
        <EmptyState
          title="No pricing rules"
          body="Apply the pricing migrations, or add the first rule."
          action={<AdminButton href="/admin/pricing/new">Add pricing rule</AdminButton>}
        />
      ) : rows.length === 0 ? (
        <EmptyState title="No rules in this filter" body="Try another category or status." />
      ) : (
        <AdminResponsiveList
          rows={rows}
          rowKey={(rule) => rule.id}
          rowClassName={(rule) => (rule.active ? undefined : "opacity-60")}
          mobileTitle={(rule) => (
            <>
              <span className="block">{rule.name}</span>
              {rule.code ? (
                <span className="mt-0.5 block font-mono text-[11px] font-normal text-white/35">{rule.code}</span>
              ) : null}
            </>
          )}
          mobileHref={(rule) => `/admin/pricing/${rule.id}`}
          mobileAside={(rule) => <ActiveToggle rule={rule} busy={busyId === rule.id} onToggle={toggleActive} />}
          columns={[
            {
              id: "name",
              header: "Name",
              cell: (rule) => (
                <>
                  <Link
                    href={`/admin/pricing/${rule.id}`}
                    className="inline-flex min-h-11 items-center font-medium text-white hover:underline"
                  >
                    {rule.name}
                  </Link>
                  {rule.code ? <p className="font-mono text-[11px] text-white/35">{rule.code}</p> : null}
                </>
              ),
            },
            {
              id: "category",
              header: "Category",
              mobileLabel: "Category",
              cell: (rule) => (
                <span className="inline-flex rounded-md bg-white/6 px-2 py-0.5 text-[12px] text-white/70">
                  {formatCategory(rule)}
                </span>
              ),
            },
            {
              id: "ruleType",
              header: "Rule type",
              mobileLabel: "Rule type",
              cell: (rule) => <span className="text-white/65">{formatRuleType(rule)}</span>,
            },
            {
              id: "price",
              header: "Price",
              mobileLabel: "Price",
              cell: (rule) => (
                <span className="tabular-nums text-white/80">{formatAdminPrice(rule.amount, rule.ruleKind)}</span>
              ),
            },
            {
              id: "condition",
              header: "Condition",
              mobileLabel: "Condition",
              className: "max-w-[16rem]",
              cell: (rule) => (
                <span className="line-clamp-2 font-mono text-[11px] text-white/45">
                  {formatConditionSummary(rule)}
                </span>
              ),
            },
            {
              id: "order",
              header: "Order",
              mobileLabel: "Order",
              cell: (rule) => <span className="tabular-nums text-white/55">{rule.sortOrder}</span>,
            },
            {
              id: "active",
              header: "Active",
              cell: (rule) => <ActiveToggle rule={rule} busy={busyId === rule.id} onToggle={toggleActive} />,
            },
          ]}
          actions={(rule) => (
            <>
              <Link
                href={`/admin/pricing/${rule.id}`}
                className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-[13px] font-medium text-gold hover:underline"
              >
                Edit
              </Link>
              <span title={rule.active ? "Disable the rule before deleting" : "Delete rule"}>
                <AdminTextAction danger disabled={rule.active} onClick={() => setPendingDelete(rule)}>
                  Delete
                </AdminTextAction>
              </span>
            </>
          )}
        />
      )}

      <p className="mt-4 text-[12px] text-white/35">
        Delete is available only after a rule is disabled. Active rules keep applying to customer estimates until turned off.
      </p>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete pricing rule"
        body={
          pendingDelete
            ? `Permanently delete “${pendingDelete.name}”? This cannot be undone. Prefer Disable if you might need it later.`
            : ""
        }
        busy={Boolean(busyId)}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) return;
          setBusyId(pendingDelete.id);
          setActionError("");
          void adminJson(`/api/admin/pricing/${pendingDelete.id}`, { method: "DELETE" })
            .then(() => {
              setNotice(`“${pendingDelete.name}” deleted.`);
              setPendingDelete(null);
              return reload();
            })
            .catch((err: unknown) => {
              setActionError(err instanceof Error ? err.message : "Could not delete.");
            })
            .finally(() => setBusyId(null));
        }}
      />
    </div>
  );
}
