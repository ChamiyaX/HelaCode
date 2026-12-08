"use client";

import Link from "next/link";
import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminResponsiveList, AdminTextAction } from "@/admin/ui/AdminResponsiveList";
import { AdminButton, EmptyState, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { answerTypeLabels, type QuestionDefinition } from "@/lib/questions/types";

export default function AdminQuestionsPage() {
  const { data, error, loading, reload, setData } = useAdminQuery<QuestionDefinition[]>("/api/admin/questions");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");

  if (loading) return <LoadingState label="Loading questions…" />;
  if (error || !data) {
    return <ErrorState message={error || "Could not load questions."} onRetry={() => void reload()} />;
  }

  async function toggleActive(question: QuestionDefinition) {
    setBusyId(question.id);
    setActionError("");
    try {
      const updated = await adminJson<QuestionDefinition>(`/api/admin/questions/${question.id}`, {
        method: "PATCH",
        body: JSON.stringify({ active: !question.active }),
      });
      setData(data!.map((item) => (item.id === question.id ? updated : item)));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not update.");
    } finally {
      setBusyId(null);
    }
  }

  async function onDelete(question: QuestionDefinition) {
    if (!window.confirm(`Delete “${question.label}”? Prefer Disable if answers already exist.`)) return;
    setBusyId(question.id);
    setActionError("");
    try {
      await adminJson(`/api/admin/questions/${question.id}`, { method: "DELETE" });
      setData(data!.filter((item) => item.id !== question.id));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not delete.");
    } finally {
      setBusyId(null);
    }
  }

  async function move(index: number, direction: -1 | 1) {
    if (!data) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= data.length) return;
    const ordered = [...data];
    const [item] = ordered.splice(index, 1);
    ordered.splice(nextIndex, 0, item);
    setData(ordered);
    setActionError("");
    try {
      const saved = await adminJson<QuestionDefinition[]>("/api/admin/questions", {
        method: "POST",
        body: JSON.stringify({ reorder: ordered.map((row) => row.id) }),
      });
      setData(saved);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not reorder.");
      await reload();
    }
  }

  return (
    <div>
      <PageHeader
        title="Brief Questions"
        description="Reusable questionnaire engine for Start a Project. Add conditions like Website Type = E-commerce to reveal related fields."
        action={<AdminButton href="/admin/questions/new">Add question</AdminButton>}
      />
      {actionError ? <p className="mb-4 text-sm text-red-300">{actionError}</p> : null}
      {data.length === 0 ? (
        <EmptyState
          title="No questions yet"
          body="Seed from the default brief or add your first question."
          action={<AdminButton href="/admin/questions/new">Add question</AdminButton>}
        />
      ) : (
        <AdminResponsiveList
          rows={data}
          rowKey={(question) => question.id}
          rowClassName={(question) => (question.active ? undefined : "opacity-55")}
          mobileTitle={(question) => (
            <>
              <span className="block">{question.label}</span>
              <span className="mt-0.5 block font-mono text-[11px] font-normal text-white/35">{question.key}</span>
            </>
          )}
          mobileHref={(question) => `/admin/questions/${question.id}`}
          mobileAside={(question) => (
            <span className="text-[11px] font-medium text-gold">{question.active ? "ACTIVE" : "DISABLED"}</span>
          )}
          columns={[
            {
              id: "order",
              header: "Order",
              cell: (question) => {
                const index = data.findIndex((item) => item.id === question.id);
                return (
                  <div className="flex flex-col">
                    <button
                      type="button"
                      className="min-h-11 min-w-11 text-[12px] text-white/50 hover:text-white disabled:opacity-30"
                      onClick={() => void move(index, -1)}
                      disabled={index === 0}
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      className="min-h-11 min-w-11 text-[12px] text-white/50 hover:text-white disabled:opacity-30"
                      onClick={() => void move(index, 1)}
                      disabled={index === data.length - 1}
                    >
                      Down
                    </button>
                  </div>
                );
              },
            },
            {
              id: "question",
              header: "Question",
              cell: (question) => (
                <>
                  <Link
                    href={`/admin/questions/${question.id}`}
                    className="inline-flex min-h-11 items-center text-white hover:underline"
                  >
                    {question.label}
                  </Link>
                  <p className="font-mono text-[11px] text-white/35">{question.key}</p>
                </>
              ),
            },
            {
              id: "category",
              header: "Category",
              mobileLabel: "Category",
              cell: (question) => (
                <div className="text-white/65">
                  <p>{question.category}</p>
                  <p className="text-[11px] text-white/35">Step {question.step}</p>
                </div>
              ),
            },
            {
              id: "type",
              header: "Type",
              mobileLabel: "Type",
              cell: (question) => (
                <span className="text-white/65">{answerTypeLabels[question.answerType]}</span>
              ),
            },
            {
              id: "required",
              header: "Required",
              mobileLabel: "Required",
              cell: (question) => <span className="text-white/55">{question.required ? "Yes" : "No"}</span>,
            },
            {
              id: "active",
              header: "Active",
              cell: (question) => (
                <span className="text-[12px] text-gold">{question.active ? "ACTIVE" : "DISABLED"}</span>
              ),
            },
            {
              id: "conditions",
              header: "Conditions",
              mobileLabel: "Conditions",
              cell: (question) => (
                <span className="text-white/55">
                  {question.conditions.length
                    ? question.conditions
                        .map(
                          (rule) =>
                            `${rule.dependsOnLabel || rule.dependsOnKey || "?"} ${rule.operator} ${rule.expectedValue}`,
                        )
                        .join("; ")
                    : "—"}
                </span>
              ),
            },
          ]}
          actions={(question) => {
            const index = data.findIndex((item) => item.id === question.id);
            return (
              <>
                <Link
                  href={`/admin/questions/${question.id}`}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-[13px] font-medium text-[#93c5fd] hover:text-white"
                >
                  Edit
                </Link>
                <AdminTextAction
                  disabled={busyId === question.id}
                  onClick={() => void toggleActive(question)}
                >
                  {question.active ? "Disable" : "Enable"}
                </AdminTextAction>
                <AdminTextAction
                  danger
                  disabled={busyId === question.id}
                  onClick={() => void onDelete(question)}
                >
                  Delete
                </AdminTextAction>
                <span className="md:hidden">
                  <AdminTextAction disabled={index === 0} onClick={() => void move(index, -1)}>
                    Move up
                  </AdminTextAction>
                  <AdminTextAction disabled={index === data.length - 1} onClick={() => void move(index, 1)}>
                    Move down
                  </AdminTextAction>
                </span>
              </>
            );
          }}
        />
      )}
    </div>
  );
}
