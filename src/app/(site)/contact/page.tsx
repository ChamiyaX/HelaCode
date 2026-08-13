import { ContactHero } from "@/components/contact/ContactHero";
import { ContactForm } from "@/components/contact/ContactForm";
import { ContactChannels } from "@/components/contact/ContactChannels";
import { Container } from "@/components/ui/Container";
import { createMetadata } from "@/lib/seo";
import { getPublicCatalog } from "@/lib/data/public";

export const metadata = createMetadata({
  title: "Contact",
  description:
    "Start a conversation with Chamidu at HelaCode. Share the website or product you want to build.",
  path: "/contact",
});

type ContactPageProps = {
  searchParams: Promise<{
    package?: string;
    service?: string;
    project?: string;
    demo?: string;
  }>;
};

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const params = await searchParams;
  const catalog = await getPublicCatalog();
  const selectedPackage = params.package
    ? catalog.packages.find((item) => item.slug === params.package)
    : undefined;
  const selectedService = params.service
    ? catalog.services.find((item) => item.slug === params.service)
    : undefined;
  const selectedProject = params.project
    ? catalog.projects.find((item) => item.slug === params.project)
    : undefined;
  const selectedDemo = params.demo
    ? catalog.demos.find((item) => item.slug === params.demo)
    : undefined;

  const note = selectedDemo
    ? `You chose ${selectedDemo.name}. Tell me about the brand and we will make it yours.`
    : selectedPackage
      ? `You selected ${selectedPackage.name}. Add a few details and I will come back with next steps.`
      : selectedProject
        ? `You want something in the spirit of ${selectedProject.title}. A short brief is enough.`
        : selectedService
          ? `You selected ${selectedService.name}. Tell me about the brand and I will follow up.`
          : undefined;

  return (
    <main id="content" className="flex-1">
      <ContactHero note={note} />
      <section className="py-12 sm:py-24">
        <Container className="grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
              The brief
            </p>
            <p className="mt-4 max-w-xl text-lg text-cool">
              This is the start of the work — not a ticket. Fill what you know; leave
              the rest blank.
            </p>
            <div className="mt-12">
              <ContactForm
                defaultPackage={selectedPackage?.slug}
                defaultDemo={selectedDemo?.slug}
                defaultWebsiteType={selectedService?.slug}
                defaultProject={selectedProject?.slug}
              />
            </div>
          </div>
          <div className="lg:col-span-4 lg:col-start-9">
            <ContactChannels />
          </div>
        </Container>
      </section>
    </main>
  );
}
