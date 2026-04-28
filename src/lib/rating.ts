/** Clamp to 0–5 and snap to nearest half star. */
export function normalizeRating(value: number): number {
  if (Number.isNaN(value)) return 0;
  const clamped = Math.min(5, Math.max(0, value));
  return Math.round(clamped * 2) / 2;
}

export function formatRating(value: number): string {
  const n = normalizeRating(value);
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}
