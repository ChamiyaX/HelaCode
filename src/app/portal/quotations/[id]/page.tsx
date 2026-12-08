import Link from "next/link";
import { notFound } from "next/navigation";
import { QuotationDocument } from "@/components/quotations/QuotationDocument";
import { QuotationActions } from "@/components/portal/QuotationActions";
import { Heading } from "@/components/ui/Typography";
import { requirePortalAuth } from "@/server/portal/auth";
import { markQuotationViewed } from "@/server/quotations/store";

export const metadata = { title: "Quotation" };

type Ctx = { params: Promise<{ id: string }> };

export default async function PortalQuotationPage({ params }: Ctx) {
  const { id } = await params;
  const { session } = await requirePortalAuth();
  const quotation = await markQuotationViewed(id, session.projectId);
  if (!quotation) notFound();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-gold">Official quotation</p>
          <Heading as="h1" size="lg" className="mt-3">
            {quotation.number}
          </Heading>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={`/api/portal/quotations/${quotation.id}/pdf`}
            className="inline-flex min-h-11 items-center rounded-full border border-gold/30 px-4 text-sm text-gold transition hover:bg-gold/10"
          >
            Download PDF
          </a>
          <Link href="/portal/project/quotation" className="inline-flex min-h-11 items-center text-sm text-cool hover:text-gold">
            ← Back
          </Link>
        </div>
      </div>

      <QuotationDocument quotation={quotation} />
      <QuotationActions quotation={quotation} />
    </div>
  );
}
