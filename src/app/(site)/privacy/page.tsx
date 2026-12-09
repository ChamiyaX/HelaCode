import Link from "next/link";
import { PageShell } from "@/components/ui/PageShell";
import { Heading } from "@/components/ui/Typography";
import { getPublicCatalog } from "@/lib/data/public";
import { createMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

export const metadata = createMetadata({
  title: "Privacy Policy",
  description:
    "How HelaCode collects, uses, stores and protects the personal information you share through this website and the client portal.",
  path: "/privacy",
});

/** Update this date whenever the policy text changes. */
const LAST_UPDATED = "9 December 2026";
const FALLBACK_EMAIL = "hello@helacode.lk";

type Section = { id: string; title: string; body: React.ReactNode };

const linkClass = "text-cyan underline-offset-4 hover:underline";

function buildSections(email: string): Section[] {
  const mail = (
    <a href={`mailto:${email}`} className={linkClass}>
      {email}
    </a>
  );

  return [
    {
      id: "our-vision",
      title: "1. Our vision",
      body: (
        <>
          <p>
            Our vision is to help growing businesses succeed online with websites, web applications and AI chatbots
            that their customers can trust.
          </p>
          <p>
            That trust starts with privacy. We collect only what we need, keep it secure, and never sell it. This
            policy explains how we put that into practice. In this policy, “we”, “us” and “our” mean{" "}
            {siteConfig.name}. If you have any question about your information, contact us at {mail}.
          </p>
        </>
      ),
    },
    {
      id: "what-we-collect",
      title: "2. Information we collect",
      body: (
        <>
          <p>We only collect information you choose to give us, plus the minimum technical data needed to run the site safely.</p>
          <ul>
            <li>
              <strong>Contact and quote forms:</strong> your name, email address, phone number, company name, the
              kind of website or package you are interested in, your budget range and the project details you write.
            </li>
            <li>
              <strong>Project requirements and uploads:</strong> answers to our project questionnaire and any files
              you upload (for example logos, images or documents for your website).
            </li>
            <li>
              <strong>Client portal:</strong> if you become a client, your project details, quotations, invoices,
              payment records, messages and files shared through the portal.
            </li>
            <li>
              <strong>Technical data:</strong> your IP address and basic request information, used briefly to
              prevent spam and abuse (rate limiting) and kept in standard server logs by our hosting provider.
            </li>
          </ul>
          <p>
            We do not use advertising trackers or third-party analytics cookies, and we do not knowingly collect
            information from children.
          </p>
        </>
      ),
    },
    {
      id: "how-we-use",
      title: "3. How we use your information",
      body: (
        <ul>
          <li>To reply to your enquiry and prepare quotations and estimates.</li>
          <li>To plan, build, deliver and support the project you asked for.</li>
          <li>To issue invoices, record payments and keep business and tax records.</li>
          <li>To send you messages and notifications about your project.</li>
          <li>To keep the website, admin area and client portal secure.</li>
        </ul>
      ),
    },
    {
      id: "cookies",
      title: "4. Cookies and browser storage",
      body: (
        <>
          <p>We only use cookies and browser storage that the site needs to work:</p>
          <ul>
            <li>A secure session cookie that keeps you signed in to the client portal.</li>
            <li>Browser storage that saves your quote form progress so you do not lose it if you leave the page.</li>
            <li>Browser storage that remembers you have already seen the opening animation.</li>
          </ul>
          <p>These are not used to track you across other websites. You can clear them from your browser at any time.</p>
        </>
      ),
    },
    {
      id: "sharing",
      title: "5. Who we share it with",
      body: (
        <>
          <p>
            We do not sell or rent your personal information. We only share it with service providers that help us
            run the business, and only as much as they need:
          </p>
          <ul>
            <li>Website hosting.</li>
            <li>Secure database and file storage.</li>
            <li>Sending emails such as confirmations and project updates.</li>
            <li>Private notifications to us when a new enquiry arrives.</li>
            <li>Messaging apps, only if you choose to contact us there.</li>
          </ul>
          <p>
            Some of these providers store data on servers outside Sri Lanka. We may also share information if the
            law requires it.
          </p>
        </>
      ),
    },
    {
      id: "retention",
      title: "6. How long we keep it",
      body: (
        <p>
          We keep enquiry details for as long as we need them to respond and follow up. For clients, we keep project
          records, invoices and payment records for as long as the project is active and afterwards for the period
          required for business and tax purposes. Uploaded files we no longer need are cleaned up regularly. You can
          ask us to delete your information at any time (see below).
        </p>
      ),
    },
    {
      id: "security",
      title: "7. How we protect it",
      body: (
        <p>
          The site runs over HTTPS. Access to the admin area is protected with strong authentication, client portal
          access uses private access codes and signed sessions, and forms are rate limited against abuse. No system
          is perfectly secure, but we take reasonable steps to protect your information.
        </p>
      ),
    },
    {
      id: "your-rights",
      title: "8. Your rights",
      body: (
        <>
          <p>
            In line with Sri Lanka’s Personal Data Protection Act, No. 9 of 2022, you can ask us to:
          </p>
          <ul>
            <li>tell you what personal information we hold about you and give you a copy;</li>
            <li>correct information that is wrong or out of date;</li>
            <li>delete your information, where we are not required to keep it;</li>
            <li>stop using your information for a particular purpose.</li>
          </ul>
          <p>Email {mail} and we will reply as soon as we can.</p>
        </>
      ),
    },
    {
      id: "other-sites",
      title: "9. Other websites",
      body: (
        <p>
          This site links to other websites, including {siteConfig.aiChatbotName} ({siteConfig.aiChatbotUrl.replace(/^https?:\/\//, "")}),
          WhatsApp and social media. Those sites have their own privacy policies, and we are not responsible for how they handle your information.
        </p>
      ),
    },
    {
      id: "changes",
      title: "10. Changes to this policy",
      body: (
        <p>
          We may update this policy from time to time. The latest version will always be on this page, with the
          date it was last updated.
        </p>
      ),
    },
    {
      id: "contact",
      title: "11. Contact us",
      body: (
        <p>
          Questions about this policy or your information? Email {mail} or use the{" "}
          <Link href="/contact" className={linkClass}>
            contact page
          </Link>
          .
        </p>
      ),
    },
  ];
}

export default async function PrivacyPage() {
  const catalog = await getPublicCatalog();
  const email = catalog.settings.studioEmail.trim() || FALLBACK_EMAIL;
  const sections = buildSections(email);

  return (
    <PageShell
      eyebrow="Legal"
      title="Privacy Policy"
      description={`How ${siteConfig.name} collects, uses and protects your personal information. Last updated: ${LAST_UPDATED}.`}
    >
      <div className="max-w-3xl space-y-12">
        <nav aria-label="On this page" className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.24em] text-cyan">On this page</p>
          <ol className="mt-4 grid gap-2 sm:grid-cols-2">
            {sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="text-sm text-soft hover:text-cyan">
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {sections.map((section) => (
          <section key={section.id} id={section.id} className="scroll-mt-28 space-y-4">
            <Heading as="h2" size="md">
              {section.title}
            </Heading>
            <div className="space-y-4 text-base leading-relaxed text-cool [&_li]:pl-1 [&_strong]:font-medium [&_strong]:text-soft [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
              {section.body}
            </div>
          </section>
        ))}
      </div>
    </PageShell>
  );
}
