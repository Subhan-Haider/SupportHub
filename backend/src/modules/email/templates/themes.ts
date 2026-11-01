export type EmailThemeType = 'minimal_light' | 'modern_business' | 'premium_dark' | 'corporate_blue';

export interface ThemeOptions {
  companyName?: string;
  logoUrl?: string;
  brandColor?: string;
  footerText?: string;
  supportEmail?: string;
}

export function wrapInTheme(
  contentHtml: string,
  theme: EmailThemeType = 'minimal_light',
  options: ThemeOptions = {}
): string {
  const companyName = options.companyName || 'SupportHub';
  const brandColor = options.brandColor || '#10b981';
  const supportEmail = options.supportEmail || 'support@subhanh.com';

  switch (theme) {
    case 'premium_dark':
      return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${companyName}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0b0f19; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #f1f5f9;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #0b0f19; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #111827; border: 1px solid #1f2937; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.5);">
          <!-- Header -->
          <tr>
            <td style="padding: 24px 32px; border-bottom: 1px solid #1f2937; background: linear-gradient(180deg, #1f2937 0%, #111827 100%);">
              <span style="font-size: 20px; font-weight: 700; color: #10b981; letter-spacing: -0.5px;">${companyName}</span>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding: 32px; color: #e2e8f0; font-size: 15px; line-height: 1.6;">
              ${contentHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding: 24px 32px; background-color: #0b0f19; border-top: 1px solid #1f2937; text-align: center; color: #64748b; font-size: 13px;">
              <p style="margin: 0 0 8px;">Sent by ${companyName} &bull; <a href="mailto:${supportEmail}" style="color: #10b981; text-decoration: none;">${supportEmail}</a></p>
              <p style="margin: 0;">&copy; ${new Date().getFullYear()} ${companyName}. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    case 'modern_business':
      return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${companyName}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f1f5f9; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
          <!-- Header Bar -->
          <tr>
            <td style="background-color: #0f172a; padding: 20px 32px;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td><span style="font-size: 18px; font-weight: 700; color: #ffffff;">${companyName}</span></td>
                  <td align="right"><span style="font-size: 12px; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px;">Customer Support</span></td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding: 32px; font-size: 15px; line-height: 1.6; color: #334155;">
              ${contentHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding: 20px 32px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 13px; color: #64748b; text-align: center;">
              <p style="margin: 0 0 6px;">Questions? Reach us at <a href="mailto:${supportEmail}" style="color: #0f172a; font-weight: 600; text-decoration: none;">${supportEmail}</a></p>
              <p style="margin: 0;">&copy; ${new Date().getFullYear()} ${companyName}. Support System</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    case 'corporate_blue':
      return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${companyName}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #eff6ff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e3a8a;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #eff6ff; padding: 32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border: 1px solid #bfdbfe; border-radius: 8px; overflow: hidden;">
          <!-- Top Accent Stripe -->
          <tr><td height="4" style="background-color: #2563eb;"></td></tr>
          <!-- Header -->
          <tr>
            <td style="padding: 24px 32px; border-bottom: 1px solid #e0e7ff;">
              <span style="font-size: 20px; font-weight: 700; color: #1e40af;">${companyName}</span>
            </td>
          </tr>
          <!-- Content -->
          <tr>
            <td style="padding: 32px; font-size: 15px; line-height: 1.6; color: #1e293b;">
              ${contentHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding: 20px 32px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center; color: #64748b; font-size: 13px;">
              <p style="margin: 0 0 4px;">${companyName} Global Support</p>
              <p style="margin: 0;"><a href="mailto:${supportEmail}" style="color: #2563eb; text-decoration: none;">${supportEmail}</a></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    case 'minimal_light':
    default:
      return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${companyName}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding: 32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
          <!-- Minimal top brand line -->
          <tr><td height="3" style="background-color: ${brandColor};"></td></tr>
          <tr>
            <td style="padding: 24px 32px 12px;">
              <span style="font-size: 18px; font-weight: 600; color: #0f172a;">${companyName}</span>
            </td>
          </tr>
          <tr>
            <td style="padding: 12px 32px 32px; font-size: 15px; line-height: 1.6; color: #334155;">
              ${contentHtml}
            </td>
          </tr>
          <tr>
            <td style="padding: 20px 32px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 13px; color: #64748b;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>&copy; ${new Date().getFullYear()} ${companyName}</td>
                  <td align="right"><a href="mailto:${supportEmail}" style="color: ${brandColor}; text-decoration: none;">${supportEmail}</a></td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }
}

