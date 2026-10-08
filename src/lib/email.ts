function resendApiKey() {
  return (process.env.RESEND_API_KEY ?? "").trim();
}

function fromEmail() {
  const configured = (process.env.EMAIL_FROM ?? "").trim();
  if (!configured || /noreply@/i.test(configured)) return "HelaCode <hello@helacode.lk>";
  return configured;
}

export function isEmailConfigured() {
  return Boolean(resendApiKey());
}

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text?: string;
};

export async function sendEmail(input: SendEmailInput): Promise<{ ok: boolean; error?: string }> {
  const apiKey = resendApiKey();
  if (!apiKey) {
    console.error("[email] RESEND_API_KEY is not set");
    return { ok: false, error: "RESEND_API_KEY is not set" };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        from: fromEmail(),
        to: input.to.trim(),
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
    });

    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
      const detail = data.message || data.error || `Resend returned ${response.status}`;
      console.error("[email] Send failed:", detail);
      return { ok: false, error: detail };
    }

    return { ok: true };
  } catch (error) {
    console.error("[email] Error:", error);
    return { ok: false, error: "Email service error" };
  }
}
