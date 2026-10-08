const RESEND_API_KEY = process.env.RESEND_API_KEY ?? "";
const FROM_EMAIL = process.env.EMAIL_FROM ?? "HelaCode <noreply@helacode.lk>";

export function isEmailConfigured() {
  return Boolean(RESEND_API_KEY.trim());
}

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export async function sendEmail(input: SendEmailInput): Promise<{ ok: boolean; error?: string }> {
  if (!isEmailConfigured()) {
    console.warn("[email] RESEND_API_KEY not configured, skipping email");
    return { ok: false, error: "Email not configured" };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      console.error("[email] Send failed:", data);
      return { ok: false, error: "Failed to send email" };
    }

    return { ok: true };
  } catch (error) {
    console.error("[email] Error:", error);
    return { ok: false, error: "Email service error" };
  }
}
