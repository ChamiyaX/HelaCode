export type WhatsAppButtonConfig = {
  enabled: boolean;
  phone: string;
  message: string;
  tooltip: string;
};

export const defaultWhatsAppButton: WhatsAppButtonConfig = {
  enabled: true,
  phone: "",
  message: "Hi Chamidu, I'm interested in building a website. I'd like to discuss my project.",
  tooltip: "Chat on WhatsApp",
};

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export function normalizeWhatsAppButton(
  input: unknown,
  fallbackPhone = "",
): WhatsAppButtonConfig {
  const row = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const phone = digitsOnly(String(row.phone ?? fallbackPhone ?? ""));
  return {
    enabled: row.enabled !== false && row.enabled !== "false",
    phone,
    message: String(row.message ?? defaultWhatsAppButton.message).trim() || defaultWhatsAppButton.message,
    tooltip: String(row.tooltip ?? defaultWhatsAppButton.tooltip).trim() || defaultWhatsAppButton.tooltip,
  };
}

export function validateWhatsAppButton(input: unknown) {
  const config = normalizeWhatsAppButton(input);
  if (config.enabled && !config.phone) {
    return "Add a WhatsApp number, or turn the button off.";
  }
  if (config.phone && (config.phone.length < 10 || config.phone.length > 15)) {
    return "Use the full number with country code, digits only (e.g. 947XXXXXXXX).";
  }
  if (!config.message.trim()) return "Add a default message.";
  if (!config.tooltip.trim()) return "Add tooltip text.";
  return null;
}

export type PublicWhatsAppButton = {
  href: string;
  tooltip: string;
  label: string;
};

export function publicWhatsAppButton(config: WhatsAppButtonConfig): PublicWhatsAppButton | null {
  if (!config.enabled || !config.phone) return null;
  const text = encodeURIComponent(config.message);
  return {
    href: `https://wa.me/${config.phone}?text=${text}`,
    tooltip: config.tooltip,
    label: "Chat with Chamidu on WhatsApp",
  };
}
