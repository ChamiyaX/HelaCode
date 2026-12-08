import { ArrowUpRight, Bot, Clock, Inbox, MessageSquareText, PlugZap, Sparkles } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { Heading } from "@/components/ui/Typography";
import { Reveal } from "@/components/motion/Reveal";
import { Button } from "@/components/ui/Button";
import { siteConfig } from "@/lib/site";

const benefits = [
  {
    icon: MessageSquareText,
    title: "Answers customer questions",
    body: "Replies to common questions about your products, services, prices, and hours, using your own business information.",
  },
  {
    icon: Clock,
    title: "Always available",
    body: "Customers get an answer even when you are busy or offline, instead of waiting or leaving.",
  },
  {
    icon: Inbox,
    title: "Turns chats into enquiries",
    body: "Collects names, contact details, and what the customer needs, so you can follow up.",
  },
  {
    icon: PlugZap,
    title: "Fits your website",
    body: "Added to your site with your brand, and set up around how your business actually works.",
  },
];

/** Home + Services feature block for the HelaCode AI chatbot product. */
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
              HelaCode AI
            </p>
            <Heading as="h2" size="xl" className="mt-4 max-w-xl">
              AI chatbots that talk to your customers.
            </Heading>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-cool sm:text-lg">
              Alongside websites and web apps, I build AI chatbots for businesses. Your chatbot learns your services,
              answers customers in seconds, and helps turn website visitors into real enquiries.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button href={siteConfig.aiChatbotUrl} size="lg" target="_blank">
                Visit {host}
                <ArrowUpRight className="size-4" aria-hidden />
              </Button>
              <Button href="/start" size="lg" variant="secondary">
                Get a chatbot quote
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
          Features, demos, and plans are on{" "}
          <a href={siteConfig.aiChatbotUrl} target="_blank" rel="noopener" className="text-gold underline-offset-4 hover:underline">
            {host}
          </a>
        </p>
      </Container>
    </section>
  );
}
