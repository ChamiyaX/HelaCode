function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function projectSubmittedEmail(input: {
  clientName: string;
  reference: string;
  phone: string;
  accessCode: string;
  portalUrl: string;
}) {
  const year = new Date().getFullYear();
  
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Welcome to HelaCode</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0d0b0e; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  
  <div style="display: none; max-height: 0; overflow: hidden;">
    Your project ${escapeHtml(input.reference)} has been received. Here are your portal access details.
  </div>
  
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #0d0b0e;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 520px;">
          
          <!-- Logo -->
          <tr>
            <td align="center" style="padding-bottom: 32px;">
              <img src="https://helacode.lk/brand/helacode-logo.png" alt="HelaCode" width="200" style="display: block; max-width: 200px; height: auto;" />
              <p style="margin: 10px 0 0 0; font-size: 10px; color: #756b72; text-transform: uppercase; letter-spacing: 2px;">
                Web Design Studio
              </p>
            </td>
          </tr>
          
          <!-- Main Card -->
          <tr>
            <td>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #151217; border-radius: 12px; border: 1px solid #3a3338;">
                
                <!-- Header -->
                <tr>
                  <td style="background-color: #1d181c; padding: 28px 28px 24px 28px; border-radius: 12px 12px 0 0;">
                    <p style="margin: 0 0 4px 0; font-size: 12px; color: #b7adb2; text-transform: uppercase; letter-spacing: 1px;">
                      ✓ Project Received
                    </p>
                    <h2 style="margin: 0; font-size: 22px; font-weight: 600; color: #f7f3ee;">
                      Welcome, ${escapeHtml(input.clientName)}!
                    </h2>
                  </td>
                </tr>
                
                <!-- Message -->
                <tr>
                  <td style="padding: 24px 28px;">
                    <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #b7adb2;">
                      Thank you for choosing HelaCode. Your project brief has been submitted successfully. Our team will review it and get back to you within <strong style="color: #f7f3ee;">24-48 hours</strong>.
                    </p>
                  </td>
                </tr>
                
                <!-- Credentials Box -->
                <tr>
                  <td style="padding: 0 28px 28px 28px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #0d0b0e; border-radius: 8px; border: 1px solid #3a3338;">
                      
                      <!-- Header -->
                      <tr>
                        <td style="padding: 16px 20px; border-bottom: 1px solid #3a3338;">
                          <p style="margin: 0; font-size: 11px; font-weight: 600; color: #d9a441; text-transform: uppercase; letter-spacing: 1px;">
                            🔐 Your Portal Access
                          </p>
                        </td>
                      </tr>
                      
                      <!-- Reference -->
                      <tr>
                        <td style="padding: 14px 20px; border-bottom: 1px solid #1d181c;">
                          <p style="margin: 0 0 4px 0; font-size: 11px; color: #756b72;">Project Reference</p>
                          <p style="margin: 0; font-family: monospace; font-size: 16px; font-weight: 600; color: #f7f3ee;">${escapeHtml(input.reference)}</p>
                        </td>
                      </tr>
                      
                      <!-- Access Code -->
                      <tr>
                        <td style="padding: 14px 20px;">
                          <p style="margin: 0 0 4px 0; font-size: 11px; color: #756b72;">Access Code</p>
                          <p style="margin: 0; font-family: monospace; font-size: 18px; font-weight: 700; color: #d9a441; letter-spacing: 1px;">${escapeHtml(input.accessCode)}</p>
                        </td>
                      </tr>
                      
                    </table>
                  </td>
                </tr>
                
                <!-- CTA Button -->
                <tr>
                  <td style="padding: 0 28px 28px 28px;" align="center">
                    <a href="${escapeHtml(input.portalUrl)}" target="_blank" style="display: inline-block; background-color: #8b1e3f; color: #f7f3ee; text-decoration: none; padding: 14px 32px; border-radius: 999px; font-size: 14px; font-weight: 600;">
                      Access Client Portal →
                    </a>
                  </td>
                </tr>
                
                <!-- Tip Box -->
                <tr>
                  <td style="padding: 0 28px 24px 28px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #1d181c; border-radius: 6px; border-left: 3px solid #d9a441;">
                      <tr>
                        <td style="padding: 14px 16px;">
                          <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #b7adb2;">
                            <strong style="color: #f7f3ee;">💡 Tip:</strong> Save this email. You'll need these credentials to access your portal.
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                
              </table>
            </td>
          </tr>
          
          <!-- What's Next -->
          <tr>
            <td style="padding: 28px 0;">
              <p style="margin: 0 0 16px 0; text-align: center; font-size: 10px; font-weight: 600; color: #756b72; text-transform: uppercase; letter-spacing: 1px;">
                What happens next?
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding: 8px 0;">
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="width: 28px; height: 28px; background-color: #3a3338; border-radius: 50%; text-align: center; vertical-align: middle; font-size: 12px; font-weight: 600; color: #d9a441;">1</td>
                        <td style="padding-left: 12px;">
                          <span style="font-size: 14px; font-weight: 600; color: #f7f3ee;">Review</span>
                          <span style="font-size: 13px; color: #756b72;"> — We review your requirements</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 8px 0;">
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="width: 28px; height: 28px; background-color: #3a3338; border-radius: 50%; text-align: center; vertical-align: middle; font-size: 12px; font-weight: 600; color: #d9a441;">2</td>
                        <td style="padding-left: 12px;">
                          <span style="font-size: 14px; font-weight: 600; color: #f7f3ee;">Quotation</span>
                          <span style="font-size: 13px; color: #756b72;"> — You receive a detailed quote</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 8px 0;">
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="width: 28px; height: 28px; background-color: #3a3338; border-radius: 50%; text-align: center; vertical-align: middle; font-size: 12px; font-weight: 600; color: #d9a441;">3</td>
                        <td style="padding-left: 12px;">
                          <span style="font-size: 14px; font-weight: 600; color: #f7f3ee;">Build</span>
                          <span style="font-size: 13px; color: #756b72;"> — We bring your vision to life</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td align="center" style="padding-top: 20px; border-top: 1px solid #3a3338;">
              <p style="margin: 0 0 10px 0; font-size: 13px; color: #756b72;">
                Questions? Contact us on WhatsApp
              </p>
              <a href="https://helacode.lk/contact" style="display: inline-block; background-color: #8b1e3f; color: #f7f3ee; text-decoration: none; padding: 10px 20px; border-radius: 999px; font-size: 13px; font-weight: 500;">
                💬 Contact HelaCode
              </a>
              <p style="margin: 20px 0 0 0; font-size: 11px; color: #756b72;">
                © ${year} HelaCode. All rights reserved.
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  const text = `
HELACODE - Web Design Studio
=============================

✓ PROJECT RECEIVED

Welcome, ${input.clientName}!

Thank you for choosing HelaCode. Your project brief has been submitted successfully. Our team will review it and get back to you within 24-48 hours.

---

YOUR PORTAL ACCESS
------------------
Project Reference: ${input.reference}
Access Code: ${input.accessCode}

IMPORTANT: Save these details to access your client portal.

---

ACCESS YOUR PORTAL: ${input.portalUrl}

---

WHAT HAPPENS NEXT?

1. Review - We review your requirements
2. Quotation - You receive a detailed quote
3. Build - We bring your vision to life

---

Questions? https://helacode.lk/contact

© ${year} HelaCode
  `.trim();

  return { html, text };
}

export function projectSubmittedStudioEmail(input: {
  clientName: string;
  clientEmail: string;
  phone: string;
  reference: string;
  projectName: string;
  estimate: string;
  adminUrl: string;
}) {
  const html = `
    <p>A new project brief was submitted on HelaCode.</p>
    <p><strong>${escapeHtml(input.reference)}</strong> · ${escapeHtml(input.projectName)}</p>
    <p>${escapeHtml(input.clientName)} · ${escapeHtml(input.clientEmail)} · ${escapeHtml(input.phone || "—")}</p>
    <p>Estimate: ${escapeHtml(input.estimate)}</p>
    <p><a href="${escapeHtml(input.adminUrl)}">Open in admin</a></p>
  `.trim();
  const text = [
    "New HelaCode project brief",
    `${input.reference} · ${input.projectName}`,
    `${input.clientName} · ${input.clientEmail} · ${input.phone || "—"}`,
    `Estimate: ${input.estimate}`,
    input.adminUrl,
  ].join("\n");
  return { html, text };
}
