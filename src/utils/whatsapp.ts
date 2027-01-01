export function normalizeWhatsAppDigits(raw?: string): string {
  if (!raw) return "";
  return raw.replace(/[^\d]/g, "").slice(0, 15);
}

export function buildWhatsAppTipUrl(
  rawPhone?: string,
  prefillText = "Hello ESANAD Check, please help verify this education claim or notice: "
): string | null {
  const digits = normalizeWhatsAppDigits(rawPhone);
  if (digits.length < 7) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(prefillText)}`;
}

export function buildWhatsAppForwardUrl(shareText: string): string {
  return `https://wa.me/?text=${encodeURIComponent(shareText)}`;
}
