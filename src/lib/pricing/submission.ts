import { evaluateEstimate } from "@/lib/pricing/engine";
import { formatLkr } from "@/lib/pricing/format";
import type { PricingRule, ProjectEstimate } from "@/lib/pricing/types";
import type { Answers } from "@/lib/onboarding/types";

export type SubmissionEstimate = {
  estimatedPrice: number | null;
  isCustomQuote: boolean;
  currency: "LKR";
  display: string;
};

export function submissionEstimateFromAnswers(rules: PricingRule[], answers: Answers): SubmissionEstimate {
  const estimate = evaluateEstimate(rules, answers);
  return toSubmissionEstimate(estimate);
}

export function toSubmissionEstimate(estimate: ProjectEstimate): SubmissionEstimate {
  const isCustomQuote = estimate.isCustomQuote || !estimate.hasEstimate;
  const estimatedPrice = isCustomQuote ? null : estimate.total;
  return {
    estimatedPrice,
    isCustomQuote,
    currency: "LKR",
    display: isCustomQuote ? "Custom quote" : formatLkr(estimatedPrice),
  };
}
