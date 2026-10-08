import type { QuotationContent, QuotationItemInput } from "@/lib/quotations/types";

export const defaultPaymentTerms =
  "50% advance payment to begin the project. 50% balance payment before final deployment / handover.";

export const defaultRevisionPolicy =
  "This quotation includes up to two rounds of design revisions within the agreed scope. Additional revisions or material scope changes may require an updated quotation.";

export const defaultClientResponsibilities =
  "Provide brand assets, content, and timely feedback. Confirm decisions within agreed response windows so the timeline can be met.";

export const defaultExclusions =
  "Third-party licence fees, paid stock assets, paid advertising, domain/hosting renewals after the first term (unless listed), and work outside the stated scope.";

export const defaultTerms =
  "Work begins after the advance payment clears. Timelines depend on content and feedback. Intellectual property for the delivered website transfers after final payment, except for third-party tools and HelaCode reusable components.";

export function defaultQuotationContent(partial?: Partial<QuotationContent>): QuotationContent {
  const today = new Date().toISOString().slice(0, 10);
  return {
    overview: "",
    scopeOfWork: "",
    pagesText: "",
    featuresText: "",
    discountAmount: 0,
    discountLabel: "",
    advancePercent: 50,
    balancePercent: 50,
    timeline: "Typically 2–6 weeks after advance payment and content readiness, depending on scope.",
    revisionPolicy: defaultRevisionPolicy,
    clientResponsibilities: defaultClientResponsibilities,
    exclusions: defaultExclusions,
    terms: defaultTerms,
    paymentTerms: defaultPaymentTerms,
    clientNote: "",
    internalNote: "",
    validUntil: null,
    issuedOn: today,
    ...partial,
  };
}

export function defaultItemsFromEstimate(estimatedPrice: number | null): QuotationItemInput[] {
  if (estimatedPrice && estimatedPrice > 0) {
    return [{ label: "Website design & development", quantity: 1, unitAmount: Math.round(estimatedPrice), sortOrder: 0 }];
  }
  return [{ label: "Website design & development", quantity: 1, unitAmount: 0, sortOrder: 0 }];
}
