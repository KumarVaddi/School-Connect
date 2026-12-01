/**
 * Phone helpers. Numbers are stored in E.164 (+91XXXXXXXXXX).
 * Indian mobiles: 10 digits starting 6-9, optionally prefixed by 0, 91 or +91.
 */
export function normalizeIndianMobile(input: string | undefined | null): string | null {
  if (!input) return null;
  let digits = String(input).replace(/[\s\-().]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (!/^\d+$/.test(digits)) return null;
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(digits)) return null;
  return `+91${digits}`;
}

/** +919876543210 -> +91 98XXXXX210 */
export function maskPhone(e164: string | undefined | null): string {
  if (!e164) return "";
  const m = e164.match(/^\+(\d{1,3}?)(\d{10})$/);
  if (!m) return e164.replace(/\d(?=\d{3})/g, "X");
  const [, cc, n] = m;
  return `+${cc} ${n.slice(0, 2)}XXXXX${n.slice(7)}`;
}

/** Digits only, without "+", as most provider APIs expect (919876543210). */
export function toProviderNumber(e164: string): string {
  return e164.replace(/^\+/, "");
}
