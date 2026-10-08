export function projectSubmittedEmail(input: {
  clientName: string;
  reference: string;
  phone: string;
  accessCode: string;
  portalUrl: string;
}) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Project Submitted - HelaCode</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0a0a0a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0a0a0a; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="100%" max-width="560" cellpadding="0" cellspacing="0" style="max-width: 560px;">
          <!-- Header -->
          <tr>
            <td style="padding-bottom: 32px;">
              <h1 style="margin: 0; color: #d4af37; font-size: 24px; font-weight: 600;">HelaCode</h1>
            </td>
          </tr>
          
          <!-- Main Content -->
          <tr>
            <td style="background-color: #141414; border-radius: 12px; padding: 32px;">
              <h2 style="margin: 0 0 16px 0; color: #ffffff; font-size: 20px; font-weight: 600;">
                Thank you, ${escapeHtml(input.clientName)}!
              </h2>
              <p style="margin: 0 0 24px 0; color: #a0a0a0; font-size: 15px; line-height: 1.6;">
                Your project brief has been submitted successfully. We'll review it and get back to you soon.
              </p>
              
              <!-- Credentials Box -->
              <div style="background-color: #1a1a1a; border: 1px solid #2a2a2a; border-radius: 8px; padding: 24px; margin-bottom: 24px;">
                <p style="margin: 0 0 16px 0; color: #d4af37; font-size: 12px; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">
                  Your Portal Access Details
                </p>
                
                <table width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="padding: 8px 0; border-bottom: 1px solid #2a2a2a;">
                      <span style="color: #707070; font-size: 13px;">Project Reference</span><br>
                      <span style="color: #ffffff; font-size: 16px; font-weight: 600; font-family: monospace;">${escapeHtml(input.reference)}</span>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; border-bottom: 1px solid #2a2a2a;">
                      <span style="color: #707070; font-size: 13px;">Phone Number</span><br>
                      <span style="color: #ffffff; font-size: 16px; font-weight: 600; font-family: monospace;">${escapeHtml(input.phone)}</span>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0;">
                      <span style="color: #707070; font-size: 13px;">Portal Access Code</span><br>
                      <span style="color: #d4af37; font-size: 18px; font-weight: 700; font-family: monospace; letter-spacing: 2px;">${escapeHtml(input.accessCode)}</span>
                    </td>
                  </tr>
                </table>
              </div>
              
              <p style="margin: 0 0 24px 0; color: #a0a0a0; font-size: 14px; line-height: 1.6;">
                <strong style="color: #ffffff;">Important:</strong> Save these details! You'll need them to access your client portal and track your project progress.
              </p>
              
              <!-- CTA Button -->
              <a href="${escapeHtml(input.portalUrl)}" style="display: inline-block; background-color: #d4af37; color: #0a0a0a; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-weight: 600; font-size: 15px;">
                Access Client Portal
              </a>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="padding-top: 32px; text-align: center;">
              <p style="margin: 0; color: #505050; font-size: 13px;">
                © ${new Date().getFullYear()} HelaCode. All rights reserved.
              </p>
              <p style="margin: 8px 0 0 0; color: #404040; font-size: 12px;">
                This email was sent because you submitted a project brief on helacode.lk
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
Thank you, ${input.clientName}!

Your project brief has been submitted successfully. We'll review it and get back to you soon.

YOUR PORTAL ACCESS DETAILS
--------------------------
Project Reference: ${input.reference}
Phone Number: ${input.phone}
Portal Access Code: ${input.accessCode}

Important: Save these details! You'll need them to access your client portal and track your project progress.

Access your portal: ${input.portalUrl}

© ${new Date().getFullYear()} HelaCode
  `.trim();

  return { html, text };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
