import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";

const offerings = [
  {
    n: "01",
    title: "Websites",
    body: "Responsive websites designed around your brand, content, and goals.",
    href: "/services",
  },
  {
    n: "02",
    title: "Web applications",
    body: "Custom web applications built around your workflow and requirements.",
    href: "/services",
  },
  {
    n: "03",
    title: "AI chatbots",
    body: "Helixa AI: AI-powered WhatsApp customer support, trained on your business and backed by your team.",
    href: "#ai-chatbot",
  },
  {
    n: "04",
    title: "Custom builds",
    body: "Custom digital solutions built around your specific requirements.",
    href: "/services",
  },
];

export function HomeWhatIBuild() {
  return (
    <section className="border-y border-white/[0.06] py-16 sm:py-24 lg:py-28 xl:py-32">
      <Container>
        <Reveal>
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
            What I build
          </p>
          <Heading as="h2" size="xl" className="mt-4 max-w-2xl">
            Websites, web apps, and AI chatbots.
          </Heading>
        </Reveal>

        <ol className="mt-14 divide-y divide-white/[0.06]">
          {offerings.map((item, index) => (
            <Reveal key={item.n} delay={index * 0.06}>
              <li className="grid gap-2 py-6 sm:grid-cols-[6rem_minmax(0,0.8fr)_minmax(0,1.2fr)] sm:items-baseline sm:gap-4 sm:py-8">
                <p className="font-mono text-sm text-amber">{item.n}</p>
                <Heading as="h3" size="sm">
                  <Link href={item.href} className="hover:text-cyan">
                    {item.title}
                  </Link>
                </Heading>
                <p className="text-cool">{item.body}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}
