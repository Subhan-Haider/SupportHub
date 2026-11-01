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
 * Normalizes template variables to prevent duplicate greetings and redundant sign-offs
 * when the message already includes them and the template also specifies them.
 */
export function normalizeTemplateVariables(
  templateHtml: string,
  templateText: string,
  variables: TemplateVariables
): TemplateVariables {
  if (!variables.message || typeof variables.message !== 'string') {
    return variables;
  }

  let cleanedMessage = variables.message.trimStart();

  // 1. Greeting Deduplication:
  // Check if template contains a greeting header targeting customer_name
  const templateHasGreeting =
    /(?:hi|hello|hey|dear)\s+({{\s*customer_name\s*}}|<strong>{{\s*customer_name\s*}}<\/strong>)/i.test(
      templateHtml
    ) ||
    /(?:hi|hello|hey|dear)\s+{{\s*customer_name\s*}}/i.test(templateText);

  if (templateHasGreeting) {
    // Check if the message starts with a greeting like "Hi LootOps,", "Hello John,\n\n", "Hi there,\n", "Greetings,"
    const lineGreetingRegex = /^(?:hi|hello|hey|dear|greetings)\b[^\n,]*[,!:]?\s*(\r?\n)+/i;
    if (lineGreetingRegex.test(cleanedMessage)) {
      cleanedMessage = cleanedMessage.replace(lineGreetingRegex, '').trimStart();
    } else if (variables.customer_name) {
      // Inline greeting, e.g. "Hi LootOps, our team..."
      const escapedName = variables.customer_name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const inlineGreetingRegex = new RegExp(
        `^(?:hi|hello|hey|dear|greetings)\\s+${escapedName}[,!:]?\\s+`,
        'i'
      );
      if (inlineGreetingRegex.test(cleanedMessage)) {
        cleanedMessage = cleanedMessage.replace(inlineGreetingRegex, '').trimStart();
        if (cleanedMessage.length > 0) {
          cleanedMessage = cleanedMessage.charAt(0).toUpperCase() + cleanedMessage.slice(1);
        }
      }
    }
  }

  // 2. Sign-off / Signature Deduplication:
  // Check if template already includes an agent sign-off or company footer
  const templateHasSignOff =
    /(?:&mdash;|—|-)\s*{{\s*agent_name\s*}}/i.test(templateHtml) ||
    /(?:&mdash;|—|-)\s*{{\s*agent_name\s*}}/i.test(templateText) ||
    /{{\s*company_name\s*}}\s*Support/i.test(templateHtml);

  if (templateHasSignOff) {
    // Check if message ends with a sign-off like "Best regards,\nSubhan", "Thanks,\nSupport Team", "Sincerely,\n..."
    const trailingSignOffRegex = /(\r?\n)+(?:best regards|warm regards|kind regards|regards|thanks|thank you|sincerely|cheers|best)[,\s]*(\r?\n)+[^\n]+$/i;
    if (trailingSignOffRegex.test(cleanedMessage)) {
      cleanedMessage = cleanedMessage.replace(trailingSignOffRegex, '').trimEnd();
    }
  }

  return {
    ...variables,
    message: cleanedMessage,
  };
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

