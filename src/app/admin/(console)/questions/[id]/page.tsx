"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { QuestionForm } from "@/admin/ui/QuestionForm";
import type { QuestionDefinition, QuestionInput } from "@/lib/questions/types";

export default function EditQuestionPage() {
  const params = useParams<{ id: string }>();
  const question = useAdminQuery<QuestionDefinition>(params.id ? `/api/admin/questions/${params.id}` : null);
  const list = useAdminQuery<QuestionDefinition[]>("/api/admin/questions");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState(false);

  if (question.loading || list.loading) return <LoadingState label="Loading question…" />;
  if (question.error || !question.data) {
    return <ErrorState message={question.error || "Question not found."} onRetry={() => void question.reload()} />;
  }
  if (list.error || !list.data) {
    return <ErrorState message={list.error || "Could not load questions."} onRetry={() => void list.reload()} />;
  }

  return (
    <div>
      <PageHeader
        title={question.data.label}
        description={`Edit · ${question.data.key}`}
        action={
          <Link href="/admin/questions" className="text-[13px] text-[#93c5fd]">
            Back to list
          </Link>
        }
      />
      {saved ? <p className="mb-4 text-sm text-emerald-300">Saved.</p> : null}
      <QuestionForm
        key={question.data.updatedAt || question.data.id}
        initial={question.data}
        allQuestions={list.data}
        busy={busy}
        error={formError}
        onSubmit={async (input: QuestionInput) => {
          setBusy(true);
          setFormError("");
          setSaved(false);
          try {
            const updated = await adminJson<QuestionDefinition>(`/api/admin/questions/${question.data!.id}`, {
              method: "PUT",
              body: JSON.stringify(input),
            });
            question.setData(updated);
            setSaved(true);
            await list.reload();
          } catch (err) {
            setFormError(err instanceof Error ? err.message : "Could not save.");
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
