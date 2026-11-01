import sanitizeHtml from 'sanitize-html';
import { wrapInTheme, EmailThemeType, ThemeOptions } from './themes';

export interface TemplateVariables {
  customer_name?: string;
  customer_email?: string;
  ticket_id?: string;
  ticket_subject?: string;
  ticket_status?: string;
  ticket_priority?: string;
  project_name?: string;
  agent_name?: string;
  message?: string;
  ticket_url?: string;
  company_name?: string;
  code?: string;
  [key: string]: string | undefined;
}

/**
 * Replaces {{variable}} placeholders with actual sanitized values
 */
export function renderTemplateString(rawText: string, variables: TemplateVariables): string {
  if (!rawText) return '';
  return rawText.replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, (match, varName) => {
    const val = variables[varName];
    if (val !== undefined && val !== null) {
      return String(val);
    }
    return match; // Keep unresolved variables or blank
  });
}

/**
 * Sanitizes HTML to prevent malicious code injection while keeping styling tags
 */
export function sanitizeEmailHtml(rawHtml: string): string {
  return sanitizeHtml(rawHtml, {
    allowedTags: [
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'a', 'b', 'i', 'strong', 'em', 'span',
      'ul', 'ol', 'li', 'table', 'tbody', 'thead', 'tr', 'td', 'th', 'div', 'hr', 'br',
      'img', 'pre', 'code', 'blockquote',
    ],
    allowedAttributes: {
      a: ['href', 'target', 'style', 'title'],
      img: ['src', 'alt', 'width', 'height', 'style'],
      table: ['width', 'cellpadding', 'cellspacing', 'border', 'style', 'align'],
      td: ['width', 'style', 'align', 'valign', 'colspan', 'rowspan'],
      th: ['width', 'style', 'align', 'valign', 'colspan', 'rowspan'],
      div: ['style', 'class'],
      span: ['style', 'class'],
      p: ['style'],
      h1: ['style'],
      h2: ['style'],
      h3: ['style'],
      h4: ['style'],
      ul: ['style'],
      ol: ['style'],
      li: ['style'],
      blockquote: ['style'],
      pre: ['style'],
      code: ['style'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
  });
}

/**
 * Renders an email template with variable substitution and theme wrapping
 */
export function renderEmail(
  bodyHtml: string,
  variables: TemplateVariables,
  theme: EmailThemeType = 'minimal_light',
  themeOptions: ThemeOptions = {}
): string {
  const populatedHtml = renderTemplateString(bodyHtml, variables);
  const cleanHtml = sanitizeEmailHtml(populatedHtml);
  return wrapInTheme(cleanHtml, theme, themeOptions);
}

