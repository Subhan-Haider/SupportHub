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
  _theme: EmailThemeType = 'minimal_light',
  _options: ThemeOptions = {}
): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <title>Support</title>
</head>
<body style="margin:0;padding:24px 16px;background-color:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="width:100%;background-color:#ffffff;border:0;">
    <tr>
      <td align="left" style="padding:0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="width:100%;max-width:580px;background-color:#ffffff;border:0;">
          <tr>
            <td bgcolor="#ffffff" style="padding:0;color:#1e293b;background-color:#ffffff;font-size:15px;line-height:1.6;">
              ${contentHtml}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
