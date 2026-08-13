import Link from "next/link";
import { SiteShell } from "@/components/layout/SiteShell";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Heading, Lead } from "@/components/ui/Typography";

export default function NotFound() {
  return (
    <SiteShell>
      <main id="content" className="flex min-h-[80svh] items-center pt-24">
        <Container className="space-y-6">
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            404
          </p>
          <Heading as="h1" size="xl">
            This page is not on HelaCode.
          </Heading>
          <Lead>The route does not exist yet — or it has moved.</Lead>
          <Button href="/" size="lg">
            Return home
          </Button>
          <p className="text-sm text-cool">
            Or{" "}
            <Link href="/contact" className="text-cyan underline-offset-4 hover:underline">
              request a website
            </Link>
            .
          </p>
        </Container>
      </main>
    </SiteShell>
  );
}
