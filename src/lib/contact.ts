import { siteConfig } from "@/lib/site";

export const budgetRanges = [
  { id: "talk", label: "Let’s talk" },
  { id: "focused", label: "A focused website" },
  { id: "full", label: "A full custom website" },
  { id: "product", label: "A web application / larger build" },
] as const;

export type InquiryPayload = {
  name: string;
  email: string;
  phone: string;
  company: string;
  websiteType: string;
  package: string;
  demo: string;
  budget: string;
  description: string;
  project?: string;
  startedAt: number;
  website?: string;
};

export type ContactChannel = {
  id: string;
  label: string;
  href: string;
};

function whatsappHref(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("http")) return trimmed;
  const digits = trimmed.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : "";
}

export function getContactChannels(
  social: { facebook: string; instagram: string; linkedin: string; github: string; whatsapp: string } = siteConfig.profiles,
  email: string = siteConfig.contact.email,
): ContactChannel[] {
  return [
    {
      id: "whatsapp",
      label: "WhatsApp",
      href: whatsappHref(social.whatsapp),
    },
    {
      id: "email",
      label: "Email",
      href: email.trim() ? `mailto:${email.trim()}` : "",
    },
    {
      id: "facebook",
      label: "Facebook",
      href: social.facebook.trim(),
    },
    {
      id: "instagram",
      label: "Instagram",
      href: social.instagram.trim(),
    },
    {
      id: "linkedin",
      label: "LinkedIn",
      href: social.linkedin.trim(),
    },
    {
      id: "github",
      label: "GitHub",
      href: social.github.trim(),
    },
  ];
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateInquiry(payload: InquiryPayload) {
  if (!payload.name.trim() || payload.name.trim().length < 2) {
    return "Please add your name.";
  }
  if (!emailPattern.test(payload.email.trim())) {
    return "Please add a valid email.";
  }
  if (!payload.description.trim() || payload.description.trim().length < 12) {
    return "A short project description helps me reply with intent.";
  }
  return null;
}
