// Limit applies to the whole data URL persisted in a ledger record.
export const receiptLimit = 350_000;
export const jpegPrefix = "data:image/jpeg;base64,";

export async function fitReceipt(
  encode: (edge: number, quality: number) => Promise<string | undefined>,
) {
  // Keep text sharp on normal receipts, with smaller fallbacks for noisy photos.
  for (const [edge, quality] of [
    [1800, 0.78],
    [1536, 0.66],
    [1280, 0.58],
    [1024, 0.53],
    [800, 0.48],
    [600, 0.42],
    [384, 0.35],
  ] as const) {
    const url = await encode(edge, quality);
    if (
      url?.startsWith(jpegPrefix) &&
      url.length > jpegPrefix.length &&
      url.length <= receiptLimit
    )
      return url;
  }
  return undefined;
}
