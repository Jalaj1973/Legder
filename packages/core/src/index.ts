// Parse the decimal digits directly. Never round a floating-point rupee amount.
export function parseINR(input: string): number | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  const value = Number(match[1] + (match[2] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}
export function formatINR(paise: number) {
  if (!Number.isSafeInteger(paise) || paise < 0)
    throw new RangeError("Invalid amount");
  const fraction = paise % 100;
  return (
    "₹" +
    ((paise - fraction) / 100).toLocaleString("en-IN") +
    "." +
    String(fraction).padStart(2, "0")
  );
}
