import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({
  title: "Start a Project",
  description:
    "A guided project brief for HelaCode. Answer a few steps and only the questions that match the website you want.",
  path: "/start",
});

export default function StartProjectPage() {
  return (
    <main id="content" className="flex-1">
      <section className="bg-graphite pb-8 pt-28 sm:pt-36">
        <Container>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-gold">Start a project</p>
          <Heading as="h1" size="xl" className="mt-4 max-w-3xl">
            Tell me what you want to build.
          </Heading>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-cool">
            Answer a few steps. You’ll see an estimate, receive a project reference, and follow quotation, payment,
            and delivery in your client portal.
          </p>
        </Container>
      </section>
      <section className="pb-24 pt-10 sm:pt-14">
        <Container>
          <OnboardingWizard />
        </Container>
      </section>
    </main>
  );
}
