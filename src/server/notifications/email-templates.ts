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
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #09090b; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;">
  
  <!-- Preheader Text (hidden) -->
  <div style="display: none; max-height: 0; overflow: hidden;">
    Your project ${escapeHtml(input.reference)} has been received. Here are your portal access details.
  </div>
  
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #09090b;">
    <tr>
      <td align="center" style="padding: 48px 16px;">
        
        <!-- Main Container -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 520px;">
          
          <!-- Logo Section -->
          <tr>
            <td align="center" style="padding-bottom: 40px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background: linear-gradient(135deg, #d4af37 0%, #f5d76e 50%, #d4af37 100%); -webkit-background-clip: text; padding: 8px 0;">
                    <h1 style="margin: 0; font-family: 'Georgia', serif; font-size: 32px; font-weight: 700; color: #d4af37; letter-spacing: -0.5px;">
                      ⟨H⟩ HelaCode
                    </h1>
                  </td>
                </tr>
                <tr>
                  <td align="center">
                    <p style="margin: 8px 0 0 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; color: #52525b; text-transform: uppercase; letter-spacing: 2px;">
                      Web Design Studio
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- Main Card -->
          <tr>
            <td>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #18181b; border-radius: 16px; overflow: hidden; border: 1px solid #27272a;">
                
                <!-- Header Banner -->
                <tr>
                  <td style="background: linear-gradient(135deg, #1c1917 0%, #292524 100%); padding: 32px 32px 28px 32px; border-bottom: 1px solid #d4af3720;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td>
                          <p style="margin: 0 0 4px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; color: #a8a29e; text-transform: uppercase; letter-spacing: 1.5px;">
                            ✓ Project Received
                          </p>
                          <h2 style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 24px; font-weight: 600; color: #fafaf9;">
                            Welcome, ${escapeHtml(input.clientName)}!
                          </h2>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                
                <!-- Message -->
                <tr>
                  <td style="padding: 28px 32px;">
                    <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 15px; line-height: 1.7; color: #a1a1aa;">
                      Thank you for choosing HelaCode. Your project brief has been submitted successfully. Our team will review it carefully and get back to you within <strong style="color: #fafafa;">24-48 hours</strong>.
                    </p>
                  </td>
                </tr>
                
                <!-- Credentials Section -->
                <tr>
                  <td style="padding: 0 32px 32px 32px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #0c0a09; border-radius: 12px; border: 1px solid #292524;">
                      
                      <!-- Section Header -->
                      <tr>
                        <td style="padding: 20px 24px 16px 24px; border-bottom: 1px solid #292524;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td>
                                <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; font-weight: 600; color: #d4af37; text-transform: uppercase; letter-spacing: 1.5px;">
                                  🔐 Your Portal Access
                                </p>
                              </td>
                              <td align="right">
                                <span style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 10px; color: #52525b; background-color: #27272a; padding: 4px 8px; border-radius: 4px;">
                                  Save this email
                                </span>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      
                      <!-- Reference -->
                      <tr>
                        <td style="padding: 16px 24px; border-bottom: 1px solid #1c1917;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td width="40%" style="vertical-align: top;">
                                <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 12px; color: #71717a;">
                                  Project Reference
                                </p>
                              </td>
                              <td align="right">
                                <p style="margin: 0; font-family: 'SF Mono', 'Fira Code', monospace; font-size: 16px; font-weight: 600; color: #fafafa; letter-spacing: 0.5px;">
                                  ${escapeHtml(input.reference)}
                                </p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      
                      <!-- Phone -->
                      <tr>
                        <td style="padding: 16px 24px; border-bottom: 1px solid #1c1917;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td width="40%" style="vertical-align: top;">
                                <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 12px; color: #71717a;">
                                  Phone Number
                                </p>
                              </td>
                              <td align="right">
                                <p style="margin: 0; font-family: 'SF Mono', 'Fira Code', monospace; font-size: 16px; font-weight: 600; color: #fafafa;">
                                  ${escapeHtml(input.phone)}
                                </p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      
                      <!-- Access Code -->
                      <tr>
                        <td style="padding: 16px 24px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td width="40%" style="vertical-align: top;">
                                <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 12px; color: #71717a;">
                                  Access Code
                                </p>
                              </td>
                              <td align="right">
                                <p style="margin: 0; font-family: 'SF Mono', 'Fira Code', monospace; font-size: 18px; font-weight: 700; color: #d4af37; letter-spacing: 2px;">
                                  ${escapeHtml(input.accessCode)}
                                </p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      
                    </table>
                  </td>
                </tr>
                
                <!-- CTA Button -->
                <tr>
                  <td style="padding: 0 32px 32px 32px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="center">
                          <a href="${escapeHtml(input.portalUrl)}" target="_blank" style="display: inline-block; background: linear-gradient(135deg, #d4af37 0%, #b8962f 100%); color: #0c0a09; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; font-weight: 600; letter-spacing: 0.3px; box-shadow: 0 4px 14px rgba(212, 175, 55, 0.25);">
                            Access Client Portal →
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                
                <!-- Info Box -->
                <tr>
                  <td style="padding: 0 32px 28px 32px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #1c1917; border-radius: 8px; border-left: 3px solid #d4af37;">
                      <tr>
                        <td style="padding: 16px 20px;">
                          <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; line-height: 1.6; color: #a8a29e;">
                            <strong style="color: #fafaf9;">💡 Tip:</strong> Bookmark your portal or save this email. You'll need these credentials to check project updates, view quotations, and communicate with our team.
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                
              </table>
            </td>
          </tr>
          
          <!-- What's Next Section -->
          <tr>
            <td style="padding: 32px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding-bottom: 20px;">
                    <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; font-weight: 600; color: #52525b; text-transform: uppercase; letter-spacing: 1.5px;">
                      What happens next?
                    </p>
                  </td>
                </tr>
                <tr>
                  <td>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <!-- Step 1 -->
                      <tr>
                        <td style="padding: 12px 0;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td width="40" style="vertical-align: top;">
                                <div style="width: 28px; height: 28px; background-color: #27272a; border-radius: 50%; text-align: center; line-height: 28px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 12px; font-weight: 600; color: #d4af37;">1</div>
                              </td>
                              <td style="vertical-align: top; padding-left: 12px;">
                                <p style="margin: 0 0 2px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; font-weight: 600; color: #fafafa;">Review</p>
                                <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; color: #71717a;">We review your requirements</p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      <!-- Step 2 -->
                      <tr>
                        <td style="padding: 12px 0;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td width="40" style="vertical-align: top;">
                                <div style="width: 28px; height: 28px; background-color: #27272a; border-radius: 50%; text-align: center; line-height: 28px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 12px; font-weight: 600; color: #d4af37;">2</div>
                              </td>
                              <td style="vertical-align: top; padding-left: 12px;">
                                <p style="margin: 0 0 2px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; font-weight: 600; color: #fafafa;">Quotation</p>
                                <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; color: #71717a;">You receive a detailed quote</p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      <!-- Step 3 -->
                      <tr>
                        <td style="padding: 12px 0;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td width="40" style="vertical-align: top;">
                                <div style="width: 28px; height: 28px; background-color: #27272a; border-radius: 50%; text-align: center; line-height: 28px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 12px; font-weight: 600; color: #d4af37;">3</div>
                              </td>
                              <td style="vertical-align: top; padding-left: 12px;">
                                <p style="margin: 0 0 2px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; font-weight: 600; color: #fafafa;">Build</p>
                                <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; color: #71717a;">We bring your vision to life</p>
                              </td>
                            </tr>
                          </table>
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
            <td style="padding-top: 16px; border-top: 1px solid #27272a;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding: 24px 0;">
                    <p style="margin: 0 0 8px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; color: #52525b;">
                      Questions? Reply to this email or reach us at
                    </p>
                    <a href="mailto:hello@helacode.lk" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 13px; color: #d4af37; text-decoration: none;">
                      hello@helacode.lk
                    </a>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-bottom: 16px;">
                    <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 12px; color: #3f3f46;">
                      © ${year} HelaCode. Crafted in Sri Lanka 🇱🇰
                    </p>
                  </td>
                </tr>
              </table>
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
═══════════════════════════════════════
        HELACODE - Web Design Studio
═══════════════════════════════════════

✓ PROJECT RECEIVED

Welcome, ${input.clientName}!

Thank you for choosing HelaCode. Your project brief has been submitted successfully. Our team will review it carefully and get back to you within 24-48 hours.

───────────────────────────────────────
🔐 YOUR PORTAL ACCESS
───────────────────────────────────────

Project Reference:  ${input.reference}
Phone Number:       ${input.phone}
Access Code:        ${input.accessCode}

⚠️  IMPORTANT: Save these details! You'll need them to access your client portal.

───────────────────────────────────────

👉 ACCESS YOUR PORTAL: ${input.portalUrl}

───────────────────────────────────────
WHAT HAPPENS NEXT?
───────────────────────────────────────

1. REVIEW     → We review your requirements
2. QUOTATION  → You receive a detailed quote
3. BUILD      → We bring your vision to life

───────────────────────────────────────

Questions? Reply to this email or reach us at hello@helacode.lk

© ${year} HelaCode. Crafted in Sri Lanka 🇱🇰
  `.trim();

  return { html, text };
}
