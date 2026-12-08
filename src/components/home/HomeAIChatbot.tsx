import { ArrowUpRight, BookOpen, Bot, Clock, MessageCircle, Sparkles, Users } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { Button } from "@/components/ui/Button";
import { siteConfig } from "@/lib/site";

const benefits = [
  {
    icon: MessageCircle,
    title: "Your WhatsApp Business number",
    body: "Connect the WhatsApp Business number your customers already use. No new app or number to share.",
  },
  {
    icon: BookOpen,
    title: "Trained on your knowledge",
    body: "Teach the assistant your own products, services, prices, and FAQs, so its answers match your business.",
  },
  {
    icon: Users,
    title: "Hand over to your team",
    body: "Pass any conversation to a real person on your team whenever it needs a human touch.",
  },
  {
    icon: Clock,
    title: "Replies in seconds",
    body: "Customers get an answer straight away, even when you are busy or offline.",
  },
];

/** Home + Services feature block for Helixa AI, the HelaCode WhatsApp AI support product. */
export function HomeAIChatbot({ id = "ai-chatbot" }: { id?: string }) {
  const host = siteConfig.aiChatbotUrl.replace(/^https?:\/\//, "");
  return (
    <section id={id} className="relative overflow-hidden py-16 sm:py-24 lg:py-28 xl:py-32">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_80%_20%,rgba(122,31,61,0.22),transparent_70%)]"
      />
      <Container className="relative">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-16">
          <Reveal>
            <p className="inline-flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
              <Sparkles className="size-3.5" aria-hidden />
              Helixa AI · by HelaCode
            </p>
            <Heading as="h2" size="xl" className="mt-4 max-w-xl">
              AI-powered WhatsApp customer support.
            </Heading>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-cool sm:text-lg">
              Helixa AI is the AI chatbot I build for growing businesses. Connect your existing WhatsApp Business
              number, train an assistant on your own knowledge, and hand conversations to your team whenever needed.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button href={siteConfig.aiChatbotUrl} size="lg" target="_blank">
                Try Helixa AI
                <ArrowUpRight className="size-4" aria-hidden />
              </Button>
              <Button href="/start" size="lg" variant="secondary">
                Talk about a custom chatbot
              </Button>
            </div>
          </Reveal>

          <ul className="grid gap-4 sm:grid-cols-2">
            {benefits.map((item, index) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.title} delay={index * 0.06}>
                  <li className="h-full rounded-2xl border border-white/[0.07] bg-white/[0.02] p-5 sm:p-6">
                    <span className="inline-flex size-10 items-center justify-center rounded-xl bg-maroon/25 text-gold">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <Heading as="h3" size="sm" className="mt-4">
                      {item.title}
                    </Heading>
                    <p className="mt-2 text-sm leading-relaxed text-cool">{item.body}</p>
                  </li>
                </Reveal>
              );
            })}
          </ul>
        </div>
        <p className="mt-10 text-sm text-cool">
          <Bot className="mr-2 inline size-4 align-[-2px] text-gold" aria-hidden />
          Create a workspace and learn how it works on{" "}
          <a href={siteConfig.aiChatbotUrl} target="_blank" rel="noopener" className="text-gold underline-offset-4 hover:underline">
            {host}
          </a>
        </p>
      </Container>
    </section>
  );
}
