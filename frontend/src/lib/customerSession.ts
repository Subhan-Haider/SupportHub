/**
 * Customer Ticket Authentication & 3-Day Session Management
 *
 * Provides 3-day (72-hour) cookie and persistent storage tokens so that
 * once a customer verifies their email, they can view their ticket without
 * re-entering an OTP code for 2 to 3 days.
 */

export const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
export const THREE_DAYS_SEC = 3 * 24 * 60 * 60;

export interface ActiveTicketSession {
  reference: string;
  token: string;
  email?: string;
  subject?: string;
  expiresAt: number;
}

export function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp('(?:^|;\\s*)' + encodeURIComponent(name) + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

export function setCookie(name: string, value: string, maxAgeSeconds: number = THREE_DAYS_SEC) {
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; max-age=${maxAgeSeconds}; path=/; SameSite=Lax`;
}

export function removeCookie(name: string) {
  document.cookie = `${encodeURIComponent(name)}=; max-age=0; path=/; SameSite=Lax`;
}

export function getStoredTicketToken(reference: string): string | null {
  if (!reference) return null;
  const cleanRef = reference.trim().toUpperCase();

  // 1. Check local session storage
  const localData = localStorage.getItem(`supporthub_session_${cleanRef}`);
  if (localData) {
    try {
      const parsed: ActiveTicketSession = JSON.parse(localData);
      if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
        clearStoredTicketToken(cleanRef);
        return null;
      }
      return parsed.token;
    } catch {
      // Fallback
    }
  }

  // 2. Check cookie
  const cookieVal = getCookie(`supporthub_tkt_${cleanRef}`);
  if (cookieVal) {
    return cookieVal;
  }

  // 3. Fallback to legacy sessionStorage if any
  return sessionStorage.getItem(`tkt_token_${cleanRef}`);
}

export function saveCustomerTicketSession(
  reference: string,
  token: string,
  email?: string,
  subject?: string,
  expiresAtMs?: number
) {
  if (!reference || !token) return;
  const cleanRef = reference.trim().toUpperCase();
  const expiresAt = expiresAtMs || Date.now() + THREE_DAYS_MS;
  const remainingSec = Math.max(60, Math.round((expiresAt - Date.now()) / 1000));

  // 1. Set Cookies (valid for 3 days)
  setCookie(`supporthub_tkt_${cleanRef}`, token, remainingSec);
  if (email) {
    setCookie('supporthub_customer_email', email.trim(), THREE_DAYS_SEC);
    localStorage.setItem('supporthub_customer_email', email.trim());
  }

  // 2. Local storage
  localStorage.setItem(
    `supporthub_session_${cleanRef}`,
    JSON.stringify({
      reference: cleanRef,
      token,
      email: email?.trim(),
      subject: subject?.trim(),
      expiresAt,
    })
  );

  // 3. Active tickets index
  try {
    const raw = localStorage.getItem('supporthub_active_tickets') || '[]';
    let list: ActiveTicketSession[] = JSON.parse(raw);
    list = list.filter((i) => i.reference !== cleanRef && i.expiresAt > Date.now());
    list.unshift({
      reference: cleanRef,
      token,
      email: email?.trim(),
      subject: subject?.trim(),
      expiresAt,
    });
    localStorage.setItem('supporthub_active_tickets', JSON.stringify(list.slice(0, 10)));
  } catch {
    // Ignore
  }
}

export function clearStoredTicketToken(reference: string) {
  if (!reference) return;
  const cleanRef = reference.trim().toUpperCase();
  removeCookie(`supporthub_tkt_${cleanRef}`);
  localStorage.removeItem(`supporthub_session_${cleanRef}`);
  sessionStorage.removeItem(`tkt_token_${cleanRef}`);

  try {
    const raw = localStorage.getItem('supporthub_active_tickets') || '[]';
    let list: ActiveTicketSession[] = JSON.parse(raw);
    list = list.filter((i) => i.reference !== cleanRef);
    localStorage.setItem('supporthub_active_tickets', JSON.stringify(list));
  } catch {
    // Ignore
  }
}

export function getSavedCustomerEmail(): string {
  const cookieEmail = getCookie('supporthub_customer_email');
  if (cookieEmail) return cookieEmail;
  return localStorage.getItem('supporthub_customer_email') || '';
}

export function getActiveVerifiedSessions(): ActiveTicketSession[] {
  try {
    const raw = localStorage.getItem('supporthub_active_tickets') || '[]';
    const list: ActiveTicketSession[] = JSON.parse(raw);
    const now = Date.now();
    return list.filter((item) => item.expiresAt > now);
  } catch {
    return [];
  }
}

