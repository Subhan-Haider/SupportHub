export type EmailThemeType = 'minimal_light' | 'modern_business' | 'premium_dark' | 'corporate_blue';

export interface ThemeOptions {
  companyName?: string;
  logoUrl?: string;
  brandColor?: string;
  footerText?: string;
  supportEmail?: string;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });

export function wrapInTheme(
  contentHtml: string,
  theme: EmailThemeType = 'minimal_light',
  options: ThemeOptions = {}
): string {
  const companyName = escapeHtml(options.companyName || 'SupportHub');
  const supportEmail = escapeHtml(options.supportEmail || 'hello@subhanh.com');
  const requestedBrand = options.brandColor || '#059669';
  const brandColor = /^#[0-9a-fA-F]{6}$/.test(requestedBrand) ? requestedBrand : '#059669';
  const darkHeader = theme === 'premium_dark';
  const blueTheme = theme === 'corporate_blue';
  const accent = blueTheme ? '#2563eb' : brandColor;
  const headerBackground = darkHeader ? '#111827' : '#ffffff';
  const headerText = darkHeader ? '#f8fafc' : '#0f172a';
  const shellBackground = darkHeader ? '#111827' : '#ffffff';
  const shellBorder = darkHeader ? '#273449' : '#e2e8f0';
  const outerBackground = darkHeader ? '#0b1220' : '#f3f6f5';
  const footerBackground = darkHeader ? '#0b1220' : '#f8fafc';
  const footerText = darkHeader ? '#94a3b8' : '#64748b';
  const logoInitial = companyName.trim().charAt(0).toUpperCase() || 'S';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <title>${companyName}</title>
</head>
<body style="margin:0;padding:0;background-color:${outerBackground};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${outerBackground}" style="width:100%;background-color:${outerBackground};">
    <tr>
      <td align="center" style="padding:36px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="${shellBackground}" style="width:100%;max-width:600px;background-color:${shellBackground};border:1px solid ${shellBorder};border-radius:16px;overflow:hidden;">
          <tr><td height="4" bgcolor="${accent}" style="height:4px;background-color:${accent};font-size:0;line-height:0;">&nbsp;</td></tr>
          <tr>
            <td bgcolor="${headerBackground}" style="padding:22px 32px;border-bottom:1px solid ${shellBorder};background-color:${headerBackground};">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td valign="middle">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td width="34" height="34" align="center" valign="middle" bgcolor="${accent}" style="width:34px;height:34px;border-radius:10px;background-color:${accent};color:#ffffff;font-size:15px;font-weight:700;">${logoInitial}</td>
                        <td style="padding-left:11px;color:${headerText};font-size:16px;font-weight:700;letter-spacing:-0.2px;">${companyName}</td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" valign="middle" style="color:${darkHeader ? '#94a3b8' : '#64748b'};font-size:11px;font-weight:600;letter-spacing:0.5px;text-transform:uppercase;">Support</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td bgcolor="#ffffff" style="padding:32px;color:#334155;background-color:#ffffff;font-size:15px;line-height:1.7;">
              ${contentHtml}
            </td>
          </tr>
          <tr>
            <td bgcolor="${footerBackground}" style="padding:20px 32px;border-top:1px solid ${shellBorder};background-color:${footerBackground};color:${footerText};font-size:12px;line-height:1.6;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="color:${footerText};">Need help? <a href="mailto:${supportEmail}" style="color:${accent};font-weight:600;text-decoration:none;">${supportEmail}</a></td>
                  <td align="right" style="color:${footerText};">&copy; ${new Date().getFullYear()} ${companyName}</td>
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
