import Link from "next/link";
import { PageHeader } from "@/admin/ui/chrome";

const choices = [
  {
    href: "/admin/invoices/new/project",
    title: "Existing project invoice",
    body: "Load the client and project, then add the bill items. The invoice stays linked to that project.",
  },
  {
    href: "/admin/invoices/new/custom",
    title: "Custom / new invoice",
    body: "Bill any service without a quotation or project. A project link is optional.",
  },
];

export default function NewInvoiceChooserPage() {
  return (
    <div>
      <PageHeader
        title="Create invoice"
        description="Quotations stay separate. An invoice is the bill HelaCode issues for payment."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {choices.map((choice) => (
          <Link
            key={choice.href}
            href={choice.href}
            className="rounded-xl border border-white/10 bg-graphite p-5 transition hover:border-gold/40"
          >
            <h2 className="text-base font-medium text-white">{choice.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/50">{choice.body}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
