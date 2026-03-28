/**
 * Normalize a phone number by stripping non-digit characters except leading +.
 * WhatsApp API expects digits only (no +, spaces, or dashes).
 */
export function formatPhoneNumber(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}
