// Accepts the ways Kenyans actually type a number (0712…, 712…, 254712…,
// +254 712 …, 0110…) and returns the +254XXXXXXXXX form Paystack asks for.
export function normalizeKenyanPhone(input: string): string | null {
  const digits = input.replace(/[^\d]/g, "");
  const local = digits.startsWith("254")
    ? digits.slice(3)
    : digits.startsWith("0")
      ? digits.slice(1)
      : digits;
  return /^[17]\d{8}$/.test(local) ? `+254${local}` : null;
}
