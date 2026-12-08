"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { QuestionForm } from "@/admin/ui/QuestionForm";
import type { QuestionDefinition, QuestionInput } from "@/lib/questions/types";

export default function NewQuestionPage() {
  const router = useRouter();
  const { data, error, loading, reload } = useAdminQuery<QuestionDefinition[]>("/api/admin/questions");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  if (loading) return <LoadingState label="Loading questions…" />;
  if (error || !data) {
    return <ErrorState message={error || "Could not load questions."} onRetry={() => void reload()} />;
  }

  return (
    <div>
      <PageHeader
        title="Add Question"
        description="Create a reusable questionnaire field with optional show-when logic."
        action={
          <Link href="/admin/questions" className="text-[13px] text-[#93c5fd]">
            Back to list
          </Link>
        }
      />
      <QuestionForm
        allQuestions={data}
        busy={busy}
        error={formError}
        onSubmit={async (input: QuestionInput) => {
          setBusy(true);
          setFormError("");
          try {
            const created = await adminJson<QuestionDefinition>("/api/admin/questions", {
              method: "POST",
              body: JSON.stringify(input),
            });
            router.push(`/admin/questions/${created.id}`);
          } catch (err) {
            setFormError(err instanceof Error ? err.message : "Could not create.");
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
